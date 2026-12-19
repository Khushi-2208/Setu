import { getLiveFogRisk } from "@/server/tools/fog";
import { calculateTdrDeadline } from "@/server/agent/deadlines";
import { publishSnsAlert } from "@/server/aws/sns";

export interface WatchedJourney {
  id: string;
  mode: "train" | "flight" | "bus";
  number: string;
  from: string;
  to: string;
  depart_time: string;
  delay_minutes: number;
  last_fog_level?: string;
  telegram_chat_id?: string;
}

const lastSentState = new Map<string, string>();

async function sendTelegramAlert(chatId: string, text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token || !chatId) return false;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch (err) {
    console.warn("Telegram alert failed:", err);
    return false;
  }
}

/**
 * Delta-only trip watcher (Track 8).
 * Sends at most one Telegram / AWS SNS alert when a journey's fog risk or delay state changes.
 */
export async function runTripWatcher(
  journeys?: WatchedJourney[]
): Promise<{ checkedJourneys: number; alertsSent: number; details: string[] }> {
  const list: WatchedJourney[] = journeys ?? [
    {
      id: "demo-train",
      mode: "train",
      number: "12310",
      from: "New Delhi",
      to: "Patna",
      depart_time: new Date(Date.now() + 2 * 3600_000).toISOString(),
      delay_minutes: 210,
      telegram_chat_id: process.env.TELEGRAM_DEFAULT_CHAT_ID?.trim(),
    },
  ];

  let alertsSent = 0;
  const details: string[] = [];

  for (const j of list) {
    try {
      const fog = await getLiveFogRisk(j.from, j.depart_time);
      const riskLevel = fog.risk_level ?? (fog.score >= 0.75 ? "Very High" : fog.score >= 0.5 ? "High" : "Moderate");
      const fingerprint = `${riskLevel}|${j.delay_minutes}`;
      const previous = lastSentState.get(j.id);

      if (previous === fingerprint) {
        details.push(`${j.id}: unchanged (${fingerprint})`);
        continue;
      }

      lastSentState.set(j.id, fingerprint);

      const shouldAlert = fog.score >= 0.5 || j.delay_minutes >= 180;
      if (!shouldAlert) {
        details.push(`${j.id}: below alert threshold (${riskLevel}, delay ${j.delay_minutes}m)`);
        continue;
      }

      const deadlineText =
        j.mode === "train" ? calculateTdrDeadline(j.depart_time, j.delay_minutes) : "Check airline portal for refund/rebook window.";

      const message = [
        `Setu Fog Alert — ${j.mode.toUpperCase()} ${j.number} (${j.from} -> ${j.to})`,
        `Fog risk: ${riskLevel} (${fog.score.toFixed(2)}/1.00)`,
        `Delay: ~${j.delay_minutes} min`,
        `Action deadline: ${deadlineText}`,
        `Verify on IRCTC/NTES or airline site. Railway helpline: 139 | Emergency: 112`,
      ].join("\n");

      const sentTg = j.telegram_chat_id ? await sendTelegramAlert(j.telegram_chat_id, message) : false;
      const sentSns = await publishSnsAlert(`Setu Fog Alert: ${j.number}`, message);

      if (sentTg || sentSns) {
        alertsSent += 1;
        details.push(`${j.id}: alert sent (telegram=${sentTg}, sns=${sentSns})`);
      } else {
        details.push(`${j.id}: state changed (${fingerprint}), no delivery channel configured`);
      }
    } catch (err) {
      details.push(`${j.id}: error (${err instanceof Error ? err.message : String(err)})`);
    }
  }

  return { checkedJourneys: list.length, alertsSent, details };
}
