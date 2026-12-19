import { NextResponse } from "next/server";
import { refreshRuleDocuments } from "@/server/rag/search";

export async function POST(req: Request) {
  const expectedSecret = process.env.CRON_SECRET?.trim();
  const providedSecret = req.headers.get("x-cron-secret")?.trim();

  if (expectedSecret && providedSecret !== expectedSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let force = false;
  try {
    const { searchParams } = new URL(req.url);
    force = searchParams.get("force") === "true";
  } catch {
    force = false;
  }

  try {
    const summary = await refreshRuleDocuments({ force });
    return NextResponse.json({ ok: true, summary });
  } catch (error) {
    console.error("POST /api/rules/refresh error:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Failed to refresh rule documents",
      },
      { status: 500 }
    );
  }
}
