import { NextResponse } from "next/server";
import { getDailyServerConvertLimit, getGotenbergConfig } from "@/lib/security";
import { MAX_OFFICE_MB } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const { url } = getGotenbergConfig();
  return NextResponse.json({
    gotenbergConfigured: Boolean(url),
    dailyLimit: getDailyServerConvertLimit(),
    maxOfficeMb: MAX_OFFICE_MB,
  });
}
