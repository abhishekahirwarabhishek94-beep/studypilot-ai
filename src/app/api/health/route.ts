import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    service: "StudyPilot AI",
    version: "1.0.0",
    status: "ok",
    timestamp: new Date().toISOString(),
  });
}
