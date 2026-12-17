import { NextResponse } from "next/server";
import { ToolHttpError } from "@/server/tools/fog";
import { findNearbyServices } from "@/server/tools/routes";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const place = searchParams.get("place")?.trim() || "New Delhi Railway Station";
    const type = searchParams.get("type")?.trim() || "all";
    const latParam = searchParams.get("lat");
    const lonParam = searchParams.get("lon");

    let coords: { lat: number; lon: number } | undefined;
    if (latParam !== null || lonParam !== null) {
      if (latParam === null || lonParam === null) {
        return NextResponse.json(
          { error: "Both lat and lon parameters must be provided together" },
          { status: 400 }
        );
      }
      const lat = Number(latParam);
      const lon = Number(lonParam);
      coords = { lat, lon };
    }

    const result = await findNearbyServices(place, type, coords);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Nearby API error:", error);

    if (error instanceof ToolHttpError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to fetch nearby services" },
      { status: 500 }
    );
  }
}
