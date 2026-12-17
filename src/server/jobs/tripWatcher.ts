/**
 * Track 8 owns background trip checks (every 30 min) and Telegram/Web Push/Email alerts.
 * Invoked via POST /api/jobs/trip-watcher (e.g., GitHub Actions cron or Vercel Cron).
 */
export async function runTripWatcher(): Promise<{ checkedJourneys: number; alertsSent: number }> {
  return { checkedJourneys: 0, alertsSent: 0 };
}
