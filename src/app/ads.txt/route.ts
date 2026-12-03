import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const customContent = process.env.ADS_TXT_CONTENT?.trim();
  if (customContent) {
    return new NextResponse(`${customContent}\n`, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim() || "";
  const normalizedPubId = clientId.replace(/^ca-/, "");
  if (/^pub-\d+$/.test(normalizedPubId)) {
    return new NextResponse(`google.com, ${normalizedPubId}, DIRECT, f08c47fec0942fa0\n`, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  return new NextResponse("ads.txt is not configured.\n", {
    status: 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
