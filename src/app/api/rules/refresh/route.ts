// import { NextResponse } from "next/server";
// import { refreshRuleDocuments } from "@/server/rag/search";

// export async function POST() {
//   // Track 4 & Track 8: verify CRON_SECRET before running scheduled refresh
//   const summary = await refreshRuleDocuments();
//   return NextResponse.json({ ok: true, summary });
// }
import { NextResponse } from "next/server";
import { refreshRuleDocuments } from "@/server/rag/search";

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  // Open only in local development without a secret; refreshing costs API quota.
  const allowed = secret
    ? req.headers.get("x-cron-secret") === secret
    : process.env.NODE_ENV !== "production";
  if (!allowed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const summary = await refreshRuleDocuments();
  return NextResponse.json({ ok: summary.failed === 0, summary });
}
