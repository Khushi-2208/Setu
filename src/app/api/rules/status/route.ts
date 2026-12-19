import { NextResponse } from "next/server";
import { getRulesStatusSummary } from "@/server/rag/search";

export async function GET() {
  try {
    const status = await getRulesStatusSummary();
    return NextResponse.json(status);
  } catch (error) {
    console.error("GET /api/rules/status error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to load rules status",
        last_verified: "Unavailable",
        documents: [],
        changelog: [],
      },
      { status: 500 }
    );
  }
}
