import { NextResponse } from "next/server";
import { runTripWatcher } from "@/server/jobs/tripWatcher";

/**
 * Scheduled Trip Watcher endpoint (Implementation Guide Section 12).
 * Vercel Hobby cron runs only ~once/day; call this endpoint every 30 min from
 * GitHub Actions cron or AWS EventBridge with `x-cron-secret: <CRON_SECRET>`.
 */
export async function POST(req: Request) {
  const expectedSecret = process.env.CRON_SECRET;
  const providedSecret = req.headers.get("x-cron-secret");

  if (expectedSecret && providedSecret !== expectedSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runTripWatcher();
  return NextResponse.json({ ok: true, ...result });
}
