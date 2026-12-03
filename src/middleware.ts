import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_LOCALE, isValidLocale, Locale } from "@/lib/i18n";

const BOT_UA_REGEX =
  /bot|crawler|spider|slurp|googlebot|bingbot|baiduspider|yandex|duckduckbot|facebookexternalhit|twitterbot/i;

const STATIC_EXT_REGEX =
  /\.(?:ico|png|jpg|jpeg|gif|webp|svg|css|js|map|txt|xml|json|woff2?|ttf|eot|webmanifest)$/i;

const CHINESE_REGIONS = new Set(["CN", "TW", "HK", "MO"]);

export function parseAcceptLanguage(header: string): Locale | null {
  if (!header.trim()) return null;

  const candidates = header
    .split(",")
    .map((entry, idx) => {
      const [rawTag, ...params] = entry.trim().toLowerCase().split(";");
      let q = 1.0;
      for (const param of params) {
        const match = param.trim().match(/^q=([0-9.]+)$/);
        if (match) {
          const parsed = Number(match[1]);
          if (Number.isFinite(parsed)) {
            q = parsed;
          }
        }
      }
      return { tag: rawTag.trim(), q, idx };
    })
    .filter((item) => item.tag && item.q > 0)
    .sort((a, b) => (b.q !== a.q ? b.q - a.q : a.idx - b.idx));

  for (const { tag } of candidates) {
    if (tag === "zh" || tag.startsWith("zh-")) {
      return "zh";
    }
    if (tag === "en" || tag.startsWith("en-")) {
      return "en";
    }
  }

  return null;
}

function detectHumanLocale(req: NextRequest): Locale {
  // 1. 优先尊重用户手动切换后写入的 Cookie
  const cookieLocale = req.cookies.get("NEXT_LOCALE")?.value;
  if (cookieLocale && isValidLocale(cookieLocale)) {
    return cookieLocale;
  }

  // 2. 其次按权重解析浏览器 Accept-Language 请求头
  const acceptLang = req.headers.get("accept-language") || "";
  const headerLocale = parseAcceptLanguage(acceptLang);
  if (headerLocale) {
    return headerLocale;
  }

  // 3. 再参考 Vercel / Cloudflare 注入的地区头
  const country = (
    req.headers.get("x-vercel-ip-country") ||
    req.headers.get("cf-ipcountry") ||
    ""
  ).toUpperCase();
  if (CHINESE_REGIONS.has(country)) {
    return "zh";
  }

  return DEFAULT_LOCALE;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 跳过 API、Next 内部文件、静态资源与 SEO 文件
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt" ||
    pathname === "/ads.txt" ||
    pathname === "/favicon.ico" ||
    STATIC_EXT_REGEX.test(pathname)
  ) {
    return NextResponse.next();
  }

  const firstSegment = pathname.split("/")[1];
  if (isValidLocale(firstSegment)) {
    return NextResponse.next();
  }

  // SEO 关键策略：搜索引擎爬虫访问根路径时，一律固定引导到默认英文版（再通过 hreflang 发现 /zh），绝不按爬虫 IP 乱跳
  const ua = req.headers.get("user-agent") || "";
  const targetLocale: Locale = BOT_UA_REGEX.test(ua)
    ? DEFAULT_LOCALE
    : detectHumanLocale(req);

  const url = req.nextUrl.clone();
  url.pathname = `/${targetLocale}${pathname === "/" ? "" : pathname}`;
  const res = NextResponse.redirect(url, 302);
  res.headers.set("Vary", "Accept-Language, Cookie, x-vercel-ip-country, cf-ipcountry");
  return res;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|ads.txt).*)"],
};
