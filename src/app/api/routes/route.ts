import { NextResponse } from "next/server";
import { ToolHttpError } from "@/server/tools/fog";
import { planFogSafeRoutes } from "@/server/tools/routes";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const from = searchParams.get("from")?.trim() || "New Delhi";
    const to = searchParams.get("to")?.trim() || "Agra";
    const departTime = searchParams.get("depart_time")?.trim() || undefined;

    const routes = await planFogSafeRoutes(from, to, departTime);
    return NextResponse.json({ routes });
  } catch (error) {
    console.error("Routes API error:", error);

    if (error instanceof ToolHttpError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to plan fog-safe routes" },
      { status: 500 }
    );
  }
}
