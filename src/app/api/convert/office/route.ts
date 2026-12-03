import { NextRequest, NextResponse } from "next/server";
import {
  consumeDailyQuotaAsync,
  getClientIp,
  getGotenbergConfig,
  peekDailyQuotaAsync,
  readBodyWithLimit,
  refundDailyQuotaAsync,
} from "@/lib/security";
import { ALLOWED_OFFICE_EXTENSIONS, MAX_OFFICE_BYTES, MAX_OFFICE_MB } from "@/lib/site";

export const runtime = "nodejs";
export const maxDuration = 60;

const ALLOWED_EXT_SET = new Set<string>(ALLOWED_OFFICE_EXTENSIONS);

function buildContentDisposition(filename: string): string {
  const asciiFallback =
    filename
      .replace(/[^\x20-\x7E]/g, "_")
      .replace(/["\\]/g, "_")
      .trim() || "converted.pdf";
  const encoded = encodeURIComponent(filename);
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

export async function POST(req: NextRequest) {
  const { url: gotenbergUrl, authHeader } = getGotenbergConfig();
  if (!gotenbergUrl) {
    return NextResponse.json(
      {
        error: "GOTENBERG_NOT_CONFIGURED",
        message: "Gotenberg backend URL is not configured on this server.",
      },
      { status: 503 }
    );
  }

  const ip = getClientIp(req);
  const precheck = await peekDailyQuotaAsync(ip);
  if (!precheck.allowed) {
    return NextResponse.json(
      {
        error: "DAILY_QUOTA_EXCEEDED",
        limit: precheck.limit,
        message: `Daily free limit (${precheck.limit} conversions/day) reached. Try again tomorrow.`,
      },
      { status: 429 }
    );
  }

  const contentType = req.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("multipart/form-data")) {
    return NextResponse.json(
      { error: "INVALID_CONTENT_TYPE", message: "Content-Type must be multipart/form-data." },
      { status: 400 }
    );
  }

  let quotaConsumed = false;

  try {
    const bodyRead = await readBodyWithLimit(req, MAX_OFFICE_BYTES + 1024 * 1024);
    if (!bodyRead.ok) {
      return NextResponse.json(
        {
          error: "PAYLOAD_TOO_LARGE",
          maxMb: MAX_OFFICE_MB,
          message: `File exceeds the server payload limit (${MAX_OFFICE_MB} MB).`,
        },
        { status: 413 }
      );
    }

    const incomingForm = await new Response(new Blob([bodyRead.bytes.buffer as ArrayBuffer]), {
      headers: { "content-type": contentType },
    }).formData();
    const file = incomingForm.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "MISSING_FILE", message: "Missing uploaded file." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_OFFICE_BYTES) {
      return NextResponse.json(
        {
          error: "INVALID_FILE_SIZE",
          maxMb: MAX_OFFICE_MB,
          message: `File size must be between 1 byte and ${MAX_OFFICE_MB} MB.`,
        },
        { status: 400 }
      );
    }

    const lowerName = file.name.toLowerCase();
    const dotIdx = lowerName.lastIndexOf(".");
    const ext = dotIdx > 0 ? lowerName.slice(dotIdx) : "";
    if (!ALLOWED_EXT_SET.has(ext)) {
      return NextResponse.json(
        { error: "UNSUPPORTED_FORMAT", message: "Unsupported Office file format." },
        { status: 400 }
      );
    }

    const quota = await consumeDailyQuotaAsync(ip);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: "DAILY_QUOTA_EXCEEDED",
          limit: quota.limit,
          message: `Daily free limit (${quota.limit} conversions/day) reached. Try again tomorrow.`,
        },
        { status: 429 }
      );
    }
    quotaConsumed = true;

    const outboundForm = new FormData();
    outboundForm.append("files", file, file.name);

    const headers: Record<string, string> = {};
    if (authHeader) {
      headers["Authorization"] = authHeader;
    }

    const upstreamRes = await fetch(`${gotenbergUrl}/forms/libreoffice/convert`, {
      method: "POST",
      headers,
      body: outboundForm,
      signal: AbortSignal.timeout(48_000),
    });

    if (!upstreamRes.ok) {
      const detail = await upstreamRes.text().catch(() => "");
      console.error("Gotenberg Office conversion failed:", upstreamRes.status, detail);
      await refundDailyQuotaAsync(ip);
      quotaConsumed = false;
      return NextResponse.json(
        {
          error: "UPSTREAM_ERROR",
          message: "Document conversion failed on the rendering engine. Please try again.",
        },
        { status: 502 }
      );
    }

    const baseName = file.name.replace(/\.[^/.]+$/, "") || "converted";
    const outName = `${baseName}.pdf`;
    const body = upstreamRes.body ?? (await upstreamRes.arrayBuffer());

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": buildContentDisposition(outName),
        "X-Quota-Remaining": String(quota.remaining),
      },
    });
  } catch (err) {
    if (quotaConsumed) {
      await refundDailyQuotaAsync(ip);
    }
    console.error("Office conversion error:", err);

    if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
      return NextResponse.json(
        { error: "UPSTREAM_TIMEOUT", message: "Conversion timed out. Please try a smaller file." },
        { status: 504 }
      );
    }

    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Unexpected conversion error." },
      { status: 500 }
    );
  }
}
