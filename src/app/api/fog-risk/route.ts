import { NextResponse } from "next/server";
import { computeFogRisk } from "@/server/tools/fog";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const place = searchParams.get("place") || "New Delhi";

  // Track 5: replace stub numbers with live Open-Meteo geocoding + forecast fetch
  const risk = computeFogRisk({
    place,
    visibilityM: 350,
    tempC: 9,
    dewPointC: 8,
    windKmh: 4,
    month: 12,
    hour: 22,
  });

  return NextResponse.json(risk);
}
