/**
 * System prompt & deterministic deadline engine (Section 7).
 * Deadlines MUST be calculated in TypeScript code, never by the LLM.
 * Track 7 owns agent tool-calling orchestration and grounded citation formatting.
 */
export const SETU_SYSTEM_PROMPT = `You are Setu, a travel-disruption assistant for fog season in India.
Use tools for weather, status, availability and rules before answering.
Answer rule questions only from retrieved text; if it is missing, say so.
Cite source name and last verified date.
Give a clear action and a deadline when one exists.
Label simulated data. Never invent seats, fares or crowd levels.
Never promise a refund; ask the user to confirm on the official site.
Reply in the user's language.`;

export function calculateTdrDeadline(scheduledDepartureIso: string): string {
  // For trains >3 hours late where passenger does not travel, TDR must be filed BEFORE actual departure.
  // Track 7 should refine with live expected departure time and deterministic 72h/24h/8h windows.
  return `File TDR before actual departure (scheduled: ${scheduledDepartureIso}) — confirm on IRCTC/NTES.`;
}
