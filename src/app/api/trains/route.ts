import { NextResponse } from "next/server";
import { searchTrains } from "@/server/tools/trains";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") || "NDLS";
  const to = searchParams.get("to") || "PNBE";
  const date = searchParams.get("date") || "2026-12-20";
  const cls = searchParams.get("cls") || "3A";

  const result = await searchTrains(from, to, date, cls);
  return NextResponse.json(result);
}
