import { NextResponse } from "next/server";
import { searchFlights } from "@/server/tools/flights";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") || "DEL";
  const to = searchParams.get("to") || "PAT";
  const date = searchParams.get("date") || "2026-12-20";

  const result = await searchFlights(from, to, date);
  return NextResponse.json(result);
}
