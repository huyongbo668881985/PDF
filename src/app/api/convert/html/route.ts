import { NextRequest, NextResponse } from "next/server";
import {
  consumeDailyQuotaAsync,
  getClientIp,
  getGotenbergConfig,
  peekDailyQuotaAsync,
  readBodyWithLimit,
  refundDailyQuotaAsync,
  validatePublicUrlWithDns,
} from "@/lib/security";

export const runtime = "nodejs";
export const maxDuration = 60;

interface HtmlConvertPayload {
  mode?: "url" | "html";
  targetUrl?: string;
  html?: string;
  paperFormat?: "A4" | "Letter";
  landscape?: boolean;
  printBackground?: boolean;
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

  const bodyRead = await readBodyWithLimit(req, 2 * 1024 * 1024);
  if (!bodyRead.ok) {
    return NextResponse.json(
      { error: "PAYLOAD_TOO_LARGE", message: "Request payload too large." },
      { status: 413 }
    );
  }

  let body: HtmlConvertPayload;
  try {
    body = JSON.parse(new TextDecoder().decode(bodyRead.bytes)) as HtmlConvertPayload;
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  let quotaConsumed = false;

  try {
    const mode = body.mode === "html" ? "html" : "url";
    const outboundForm = new FormData();

    // 纸张尺寸（单位：英寸，Gotenberg Chromium 标准参数）
    if (body.paperFormat === "Letter") {
      outboundForm.append("paperWidth", "8.5");
      outboundForm.append("paperHeight", "11");
    } else {
      outboundForm.append("paperWidth", "8.27");
      outboundForm.append("paperHeight", "11.7");
    }

    outboundForm.append("landscape", body.landscape ? "true" : "false");
    outboundForm.append("printBackground", body.printBackground !== false ? "true" : "false");
    outboundForm.append("marginTop", "0.4");
    outboundForm.append("marginBottom", "0.4");
    outboundForm.append("marginLeft", "0.4");
    outboundForm.append("marginRight", "0.4");

    let endpoint = `${gotenbergUrl}/forms/chromium/convert/url`;

    if (mode === "url") {
      const check = await validatePublicUrlWithDns(
        typeof body.targetUrl === "string" ? body.targetUrl : ""
      );
      if (!check.ok) {
        return NextResponse.json(
          { error: "INVALID_URL", reasonCode: check.reasonCode, message: check.reason },
          { status: 400 }
        );
      }
      outboundForm.append("url", check.url.toString());
    } else {
      const rawHtml = typeof body.html === "string" ? body.html.trim() : "";
      if (!rawHtml || rawHtml.length > 500_000) {
        return NextResponse.json(
          { error: "INVALID_HTML", message: "HTML content must be 1 to 500,000 characters." },
          { status: 400 }
        );
      }
      endpoint = `${gotenbergUrl}/forms/chromium/convert/html`;
      const htmlBlob = new Blob([rawHtml], { type: "text/html;charset=utf-8" });
      outboundForm.append("files", htmlBlob, "index.html");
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

    const headers: Record<string, string> = {};
    if (authHeader) {
      headers["Authorization"] = authHeader;
    }

    const upstreamRes = await fetch(endpoint, {
      method: "POST",
      headers,
      body: outboundForm,
      signal: AbortSignal.timeout(48_000),
    });

    if (!upstreamRes.ok) {
      const detail = await upstreamRes.text().catch(() => "");
      console.error("Gotenberg Chromium render failed:", upstreamRes.status, detail);
      await refundDailyQuotaAsync(ip);
      quotaConsumed = false;
      return NextResponse.json(
        {
          error: "UPSTREAM_ERROR",
          message: "Webpage rendering failed on the conversion engine. Please try again.",
        },
        { status: 502 }
      );
    }

    const resBody = upstreamRes.body ?? (await upstreamRes.arrayBuffer());
    return new NextResponse(resBody, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="rendered-page.pdf"',
        "X-Quota-Remaining": String(quota.remaining),
      },
    });
  } catch (err) {
    if (quotaConsumed) {
      await refundDailyQuotaAsync(ip);
    }
    console.error("HTML/URL conversion error:", err);

    if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
      return NextResponse.json(
        { error: "UPSTREAM_TIMEOUT", message: "Page rendering timed out. Please try again." },
        { status: 504 }
      );
    }

    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Unexpected conversion error." },
      { status: 500 }
    );
  }
}
