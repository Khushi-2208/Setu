import { NextResponse } from "next/server";
import { findNearbyServices } from "@/server/tools/routes";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const place = searchParams.get("place") || "New Delhi Railway Station";
  const type = searchParams.get("type") || "all";

  const result = await findNearbyServices(place, type);
  return NextResponse.json(result);
}
