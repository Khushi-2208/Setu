import { NextResponse } from "next/server";
import { refreshRuleDocuments } from "@/server/rag/search";

export async function POST() {
  // Track 4 & Track 8: verify CRON_SECRET before running scheduled refresh
  const summary = await refreshRuleDocuments();
  return NextResponse.json({ ok: true, summary });
}
