import { NextResponse } from "next/server";
import { generateJourneyAdvice } from "@/server/agent/copilot";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  const { id } = await context.params;

  if (!id || !id.trim()) {
    return NextResponse.json({ error: "Journey ID is required" }, { status: 400 });
  }

  try {
    const advice = await generateJourneyAdvice(id.trim());
    return NextResponse.json(advice);
  } catch (error) {
    console.error("GET /api/journeys/[id]/advice error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to compute journey advice" },
      { status: 500 }
    );
  }
}
