import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "setu-nextjs-fullstack",
    timestamp: new Date().toISOString(),
  });
}
