import { NextResponse } from "next/server";
import { getLiveFogRisk, ToolHttpError } from "@/server/tools/fog";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const place = searchParams.get("place")?.trim() || "New Delhi";
    const time = searchParams.get("time")?.trim() || undefined;

    const risk = await getLiveFogRisk(place, time);
    return NextResponse.json(risk);
  } catch (error) {
    console.error("Fog risk API error:", error);

    if (error instanceof ToolHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to calculate fog risk",
      },
      { status: 500 }
    );
  }
}
