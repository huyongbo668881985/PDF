import dns from "node:dns/promises";
import net from "node:net";
import type { NextRequest } from "next/server";

/**
 * 内存级单 IP 每日限流器（适合单节点/轻量实例防刷；大规模多实例部署建议替换为 Upstash Redis）
 */
const dailyUsageMap = new Map<string, { date: string; count: number }>();
const MAX_TRACKED_IPS = 10_000;
let lastPrunedDate = "";

export interface QuotaCheckResult {
  allowed: boolean;
  remaining: number;
  limit: number;
}

export function getDailyServerConvertLimit(): number {
  const raw = process.env.DAILY_SERVER_CONVERT_LIMIT;
  if (raw === undefined || raw.trim() === "") {
    return 5;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return 5;
  }
  return Math.max(0, Math.floor(parsed));
}

function extractIpFromHeader(req: NextRequest, headerName: string): string | null {
  const raw = req.headers.get(headerName);
  if (!raw) return null;
  const parts = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;
  return headerName === "x-forwarded-for" ? parts[parts.length - 1] : parts[0];
}

export function getClientIp(req: NextRequest): string {
  const trustedHeader = process.env.TRUSTED_IP_HEADER?.trim().toLowerCase();
  if (trustedHeader) {
    return extractIpFromHeader(req, trustedHeader) ?? "unknown";
  }

  if (process.env.VERCEL === "1") {
    return (
      extractIpFromHeader(req, "x-vercel-forwarded-for") ??
      extractIpFromHeader(req, "x-real-ip") ??
      extractIpFromHeader(req, "x-forwarded-for") ??
      "unknown"
    );
  }

  return (
    extractIpFromHeader(req, "x-real-ip") ??
    extractIpFromHeader(req, "x-forwarded-for") ??
    "unknown"
  );
}

/**
 * 流式读取请求体并严格限制最大字节数，避免超大请求体先被完整读入内存引发 OOM
 */
export async function readBodyWithLimit(
  req: NextRequest,
  maxBytes: number
): Promise<{ ok: true; bytes: Uint8Array } | { ok: false }> {
  const rawContentLength = req.headers.get("content-length");
  if (rawContentLength !== null && rawContentLength.trim() !== "") {
    const contentLength = Number(rawContentLength);
    if (!Number.isFinite(contentLength) || contentLength < 0 || contentLength > maxBytes) {
      return { ok: false };
    }
  }

  const reader = req.body?.getReader();
  if (!reader) {
    return { ok: true, bytes: new Uint8Array(0) };
  }

  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value || value.byteLength === 0) continue;

    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      return { ok: false };
    }
    chunks.push(value);
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, bytes: merged };
}

function pruneStaleQuotaEntries(today: string): void {
  if (lastPrunedDate !== today || dailyUsageMap.size > 1000) {
    for (const [key, entry] of dailyUsageMap.entries()) {
      if (entry.date !== today) {
        dailyUsageMap.delete(key);
      }
    }
    lastPrunedDate = today;
  }

  if (dailyUsageMap.size >= MAX_TRACKED_IPS) {
    const oldestKey = dailyUsageMap.keys().next().value;
    if (oldestKey !== undefined) {
      dailyUsageMap.delete(oldestKey);
    }
  }
}

export function peekDailyQuota(ip: string): QuotaCheckResult {
  const limit = getDailyServerConvertLimit();
  if (limit <= 0) {
    return { allowed: false, remaining: 0, limit: 0 };
  }

  const today = new Date().toISOString().slice(0, 10);
  const current = dailyUsageMap.get(ip);
  const used = current && current.date === today ? current.count : 0;

  return {
    allowed: used < limit,
    remaining: Math.max(0, limit - used),
    limit,
  };
}

export function consumeDailyQuota(ip: string): QuotaCheckResult {
  const limit = getDailyServerConvertLimit();
  if (limit <= 0) {
    return { allowed: false, remaining: 0, limit: 0 };
  }

  const today = new Date().toISOString().slice(0, 10);
  pruneStaleQuotaEntries(today);

  const current = dailyUsageMap.get(ip);
  if (!current || current.date !== today) {
    dailyUsageMap.set(ip, { date: today, count: 1 });
    return { allowed: true, remaining: Math.max(0, limit - 1), limit };
  }

  if (current.count >= limit) {
    return { allowed: false, remaining: 0, limit };
  }

  current.count += 1;
  return { allowed: true, remaining: Math.max(0, limit - current.count), limit };
}

export function refundDailyQuota(ip: string): void {
  const today = new Date().toISOString().slice(0, 10);
  const current = dailyUsageMap.get(ip);
  if (current && current.date === today && current.count > 0) {
    current.count -= 1;
  }
}

export const checkAndConsumeDailyQuota = consumeDailyQuota;

function getUpstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url, token };
}

function getSecondsUntilUtcMidnight(): number {
  const now = new Date();
  const nextMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0
  );
  return Math.max(60, Math.ceil((nextMidnight - now.getTime()) / 1000));
}

function buildDailyQuotaKey(ip: string): string {
  const today = new Date().toISOString().slice(0, 10);
  return `swiftpdf:quota:${today}:${ip}`;
}

async function runUpstashPipeline(
  commands: Array<Array<string | number>>
): Promise<Array<{ result?: unknown; error?: string }>> {
  const cfg = getUpstashConfig();
  if (!cfg) {
    throw new Error("UPSTASH_NOT_CONFIGURED");
  }
  const res = await fetch(`${cfg.url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(3000),
  });
  if (!res.ok) {
    throw new Error(`Upstash HTTP ${res.status}`);
  }
  return (await res.json()) as Array<{ result?: unknown; error?: string }>;
}

const REDIS_REFUND_SCRIPT =
  "local v = tonumber(redis.call('GET', KEYS[1]) or '0'); if v > 0 then return redis.call('DECR', KEYS[1]) end; return 0";

/**
 * 分布式预检每日额度（配置 UPSTASH_REDIS_REST_URL/TOKEN 时走 Upstash REST，否则自动回退内存限流）
 */
export async function peekDailyQuotaAsync(ip: string): Promise<QuotaCheckResult> {
  const limit = getDailyServerConvertLimit();
  if (limit <= 0) {
    return { allowed: false, remaining: 0, limit: 0 };
  }

  if (!getUpstashConfig()) {
    return peekDailyQuota(ip);
  }

  try {
    const key = buildDailyQuotaKey(ip);
    const [getRes] = await runUpstashPipeline([["GET", key]]);
    if (getRes?.error) throw new Error(getRes.error);
    const used = Math.max(0, Number(getRes?.result ?? 0) || 0);
    return {
      allowed: used < limit,
      remaining: Math.max(0, limit - used),
      limit,
    };
  } catch (err) {
    console.error("Upstash peek failed, falling back to memory quota:", err);
    return peekDailyQuota(ip);
  }
}

/**
 * 分布式扣减每日额度（配置 UPSTASH_REDIS_REST_URL/TOKEN 时走 Upstash REST，否则自动回退内存限流）
 */
export async function consumeDailyQuotaAsync(ip: string): Promise<QuotaCheckResult> {
  const limit = getDailyServerConvertLimit();
  if (limit <= 0) {
    return { allowed: false, remaining: 0, limit: 0 };
  }

  if (!getUpstashConfig()) {
    return consumeDailyQuota(ip);
  }

  try {
    const key = buildDailyQuotaKey(ip);
    const ttl = getSecondsUntilUtcMidnight();
    const [incrRes] = await runUpstashPipeline([
      ["INCR", key],
      ["EXPIRE", key, ttl, "NX"],
    ]);
    if (incrRes?.error) throw new Error(incrRes.error);

    const count = Number(incrRes?.result ?? 0);
    if (count > limit) {
      await runUpstashPipeline([["EVAL", REDIS_REFUND_SCRIPT, 1, key]]).catch(() => {});
      return { allowed: false, remaining: 0, limit };
    }

    return {
      allowed: true,
      remaining: Math.max(0, limit - count),
      limit,
    };
  } catch (err) {
    console.error("Upstash consume failed, falling back to memory quota:", err);
    return consumeDailyQuota(ip);
  }
}

/**
 * 分布式退回一次每日额度（用于上游转换失败补偿）
 */
export async function refundDailyQuotaAsync(ip: string): Promise<void> {
  if (!getUpstashConfig()) {
    refundDailyQuota(ip);
    return;
  }

  try {
    const key = buildDailyQuotaKey(ip);
    await runUpstashPipeline([["EVAL", REDIS_REFUND_SCRIPT, 1, key]]);
  } catch (err) {
    console.error("Upstash refund failed, falling back to memory quota:", err);
    refundDailyQuota(ip);
  }
}

function parseIpv4Octets(ip: string): [number, number, number, number] | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    nums.push(n);
  }
  return [nums[0], nums[1], nums[2], nums[3]];
}

function isPrivateOrReservedIpv4Octets([a, b, c]: [number, number, number, number]): boolean {
  if (a === 0) return true; // 0.0.0.0/8 ("this network")
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local & cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24 (IETF protocol assignments)
  if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24 (TEST-NET-1)
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 (benchmarking)
  if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24 (TEST-NET-2)
  if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24 (TEST-NET-3)
  if (a >= 224) return true; // 224.0.0.0/4 multicast, 240.0.0.0/4 reserved, 255.255.255.255
  return false;
}

function expandIpv6(rawIp: string): number[] | null {
  const ip = rawIp.split("%")[0].toLowerCase();
  const halves = ip.split("::");
  if (halves.length > 2) return null;

  const parseSegment = (segment: string): number[] | null => {
    if (!segment) return [];
    const tokens = segment.split(":");
    const groups: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (token.includes(".")) {
        if (i !== tokens.length - 1) return null;
        const octets = parseIpv4Octets(token);
        if (!octets) return null;
        groups.push((octets[0] << 8) | octets[1], (octets[2] << 8) | octets[3]);
      } else {
        if (!/^[0-9a-f]{1,4}$/.test(token)) return null;
        groups.push(parseInt(token, 16));
      }
    }
    return groups;
  };

  if (halves.length === 1) {
    const groups = parseSegment(halves[0]);
    return groups && groups.length === 8 ? groups : null;
  }

  const left = parseSegment(halves[0]);
  const right = parseSegment(halves[1]);
  if (!left || !right) return null;

  const missing = 8 - left.length - right.length;
  if (missing < 1) return null;

  return [...left, ...new Array<number>(missing).fill(0), ...right];
}

export function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.replace(/^\[|\]$/g, "").split("%")[0].trim();
  const version = net.isIP(ip);
  if (version === 4) {
    const octets = parseIpv4Octets(ip);
    return octets ? isPrivateOrReservedIpv4Octets(octets) : true;
  }
  if (version !== 6) {
    return true;
  }

  const groups = expandIpv6(ip);
  if (!groups) return true;

  const isAllZeroPrefix =
    groups[0] === 0 &&
    groups[1] === 0 &&
    groups[2] === 0 &&
    groups[3] === 0 &&
    groups[4] === 0;

  // :: (unspecified) and ::1 (loopback)
  if (isAllZeroPrefix && groups[5] === 0 && groups[6] === 0 && (groups[7] === 0 || groups[7] === 1)) {
    return true;
  }

  // IPv4-mapped ::ffff:0:0/96
  if (isAllZeroPrefix && groups[5] === 0xffff) {
    return isPrivateOrReservedIpv4Octets([
      groups[6] >> 8,
      groups[6] & 0xff,
      groups[7] >> 8,
      groups[7] & 0xff,
    ]);
  }

  // IPv4-compatible ::/96 (deprecated)
  if (isAllZeroPrefix && groups[5] === 0 && (groups[6] !== 0 || groups[7] > 1)) {
    return isPrivateOrReservedIpv4Octets([
      groups[6] >> 8,
      groups[6] & 0xff,
      groups[7] >> 8,
      groups[7] & 0xff,
    ]);
  }

  // NAT64 well-known prefix 64:ff9b::/96
  if (
    groups[0] === 0x0064 &&
    groups[1] === 0xff9b &&
    groups[2] === 0 &&
    groups[3] === 0 &&
    groups[4] === 0 &&
    groups[5] === 0
  ) {
    return isPrivateOrReservedIpv4Octets([
      groups[6] >> 8,
      groups[6] & 0xff,
      groups[7] >> 8,
      groups[7] & 0xff,
    ]);
  }

  // fc00::/7 (Unique Local Addresses)
  if ((groups[0] & 0xfe00) === 0xfc00) return true;
  // fe80::/10 (Link-local unicast)
  if ((groups[0] & 0xffc0) === 0xfe80) return true;
  // ff00::/8 (Multicast)
  if ((groups[0] & 0xff00) === 0xff00) return true;
  // 2001:db8::/32 (Documentation)
  if (groups[0] === 0x2001 && groups[1] === 0x0db8) return true;

  return false;
}

const BLOCKED_HOSTNAME_SUFFIXES = [".localhost", ".local", ".internal", ".home.arpa"];

export type UrlValidationReasonCode =
  | "INVALID_FORMAT"
  | "INVALID_PROTOCOL"
  | "EMBEDDED_CREDENTIALS"
  | "INVALID_HOSTNAME"
  | "PRIVATE_IP"
  | "PRIVATE_HOST"
  | "DNS_RESOLVE_FAILED";

export type UrlValidationResult =
  | { ok: true; url: URL }
  | { ok: false; reason: string; reasonCode: UrlValidationReasonCode };

/**
 * 严格防 SSRF 基础校验：拒绝非 http/https、拒绝 URL 内嵌凭证、拒绝本机/内网域名、私有 IPv4/IPv6 与多播/保留地址
 */
export function validatePublicUrl(rawUrl: string): UrlValidationResult {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: "Invalid URL format.", reasonCode: "INVALID_FORMAT" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      ok: false,
      reason: "Only http:// and https:// URLs are allowed.",
      reasonCode: "INVALID_PROTOCOL",
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      reason: "URLs with embedded credentials are not allowed.",
      reasonCode: "EMBEDDED_CREDENTIALS",
    };
  }

  const normalizedHost = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  if (!normalizedHost) {
    return { ok: false, reason: "Invalid hostname.", reasonCode: "INVALID_HOSTNAME" };
  }

  const unbracketed = normalizedHost.replace(/^\[|\]$/g, "");
  if (net.isIP(unbracketed) !== 0) {
    if (isPrivateOrReservedIp(unbracketed)) {
      return {
        ok: false,
        reason: "Private or reserved IP addresses are blocked.",
        reasonCode: "PRIVATE_IP",
      };
    }
    return { ok: true, url: parsed };
  }

  if (
    normalizedHost === "localhost" ||
    BLOCKED_HOSTNAME_SUFFIXES.some((suffix) => normalizedHost.endsWith(suffix)) ||
    !normalizedHost.includes(".")
  ) {
    return {
      ok: false,
      reason: "Private or local network hostnames are blocked.",
      reasonCode: "PRIVATE_HOST",
    };
  }

  return { ok: true, url: parsed };
}

/**
 * 在静态校验基础上执行 DNS 解析检查，防止通过域名解析到内网 IP 绕过 SSRF 防护
 */
export async function validatePublicUrlWithDns(rawUrl: string): Promise<UrlValidationResult> {
  const baseCheck = validatePublicUrl(rawUrl);
  if (!baseCheck.ok) {
    return baseCheck;
  }

  const host = baseCheck.url.hostname.toLowerCase().replace(/\.+$/, "").replace(/^\[|\]$/g, "");
  if (net.isIP(host) !== 0) {
    return baseCheck;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const records = await Promise.race([
      dns.lookup(host, { all: true, verbatim: true }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("DNS_TIMEOUT")), 3000);
      }),
    ]);

    if (!records || records.length === 0) {
      return {
        ok: false,
        reason: "Could not resolve target hostname.",
        reasonCode: "DNS_RESOLVE_FAILED",
      };
    }

    for (const record of records) {
      if (isPrivateOrReservedIp(record.address)) {
        return {
          ok: false,
          reason: "Target hostname resolves to a private or reserved IP.",
          reasonCode: "PRIVATE_IP",
        };
      }
    }

    return baseCheck;
  } catch {
    return {
      ok: false,
      reason: "Failed to resolve target hostname.",
      reasonCode: "DNS_RESOLVE_FAILED",
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function getGotenbergConfig(): {
  url: string | null;
  authHeader: string | null;
} {
  const url = process.env.GOTENBERG_URL?.replace(/\/$/, "") || null;
  const user = process.env.GOTENBERG_BASIC_AUTH_USER;
  const pass = process.env.GOTENBERG_BASIC_AUTH_PASSWORD;
  const authHeader =
    user && pass ? `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}` : null;

  return { url, authHeader };
}
