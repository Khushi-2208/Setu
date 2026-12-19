import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";
import { getJourneyById, type PersistedJourney } from "@/server/db/queries";
import { searchRules } from "@/server/rag/search";
import { searchFlights } from "@/server/tools/flights";
import { computeFogRisk, getLiveFogRisk } from "@/server/tools/fog";
import { searchTrains } from "@/server/tools/trains";
import type {
  FogRiskResponse,
  Journey,
  JourneyAdvice,
  RecommendationAction,
  RuleCitation,
  TransportMode,
} from "@/types/setu";
import {
  calculateTdrDeadline,
  computeDeterministicGuidance,
} from "./deadlines";
import { buildCopilotTools, createAgentRunContext } from "./tools";

export { calculateTdrDeadline };

/**
 * System prompt & deterministic deadline engine (Section 7).
 * Deadlines MUST be calculated in TypeScript code, never by the LLM.
 * Track 7 owns agent tool-calling orchestration and grounded citation formatting.
 */
export const SETU_SYSTEM_PROMPT = `You are Setu, a travel-disruption assistant for fog season in India.
Use tools for weather, status, availability, routes, nearby services, crowd reports, and rules before answering.
Answer rule questions ONLY from retrieved rule chunks returned by search_rules; if relevant rule text is missing, say so clearly and point the user to the official IRCTC / Indian Railways / DGCA / state RTC portal.
Cite source name and last verified date for every rule statement.
Give a clear action (wait, rebook, cancel, or switch) and include the code-calculated deadline when one exists — never invent or guess deadlines.
Order of checks: if a train is over 3 hours late, check alternatives first (search_trains / search_flights), then remind the user to file the TDR before actual departure if they will not travel. Do not advise cancelling until the refund effect is known.
Label simulated data explicitly (e.g., SIMULATED mock trains/flights). Flight search shows fares on offer, not free seat counts. Never invent seats, fares, or crowd levels (say "no data" when there are no crowd reports).
Never promise a refund; ask the user to confirm on the official site.
Reply in the user's language (English or Hindi).`;

const GEMINI_TIMEOUT_MS = 25000;

function canonicalFunctionCallKey(fc: { name?: unknown; args?: unknown }): string {
  const rawArgs = fc.args;
  const sortedArgs =
    rawArgs && typeof rawArgs === "object" && !Array.isArray(rawArgs)
      ? Object.keys(rawArgs as Record<string, unknown>)
          .sort()
          .reduce<Record<string, unknown>>((acc, key) => {
            acc[key] = (rawArgs as Record<string, unknown>)[key];
            return acc;
          }, {})
      : rawArgs;
  return JSON.stringify({ name: fc.name, args: sortedArgs });
}

/**
 * Wraps fetch for @ai-sdk/google v1.x so Gemini 3.x `thoughtSignature` tokens on
 * `functionCall` parts are preserved across multi-step tool-calling rounds.
 */
function createThoughtAwareFetch(): typeof fetch {
  const thoughtSigMap = new Map<string, string>();

  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    let nextInit = init;

    if (nextInit && typeof nextInit.body === "string") {
      try {
        const parsed = JSON.parse(nextInit.body) as {
          contents?: Array<{
            role?: string;
            parts?: Array<{
              functionCall?: { name?: unknown; args?: unknown };
              thoughtSignature?: string;
            }>;
          }>;
        };

        if (Array.isArray(parsed.contents)) {
          let modified = false;
          for (const content of parsed.contents) {
            if (content.role === "model" && Array.isArray(content.parts)) {
              for (const part of content.parts) {
                if (part.functionCall && !part.thoughtSignature) {
                  const sig = thoughtSigMap.get(canonicalFunctionCallKey(part.functionCall));
                  if (sig) {
                    part.thoughtSignature = sig;
                    modified = true;
                  }
                }
              }
            }
          }
          if (modified) {
            nextInit = { ...nextInit, body: JSON.stringify(parsed) };
          }
        }
      } catch {
        // Leave body untouched if not JSON
      }
    }

    const res = await fetch(input, nextInit);
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      return res;
    }

    const rawText = await res.text();
    try {
      const json = JSON.parse(rawText) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              functionCall?: { name?: unknown; args?: unknown };
              thoughtSignature?: string;
            }>;
          };
        }>;
      };

      for (const candidate of json.candidates ?? []) {
        for (const part of candidate.content?.parts ?? []) {
          if (part.functionCall && part.thoughtSignature) {
            thoughtSigMap.set(
              canonicalFunctionCallKey(part.functionCall),
              part.thoughtSignature
            );
          }
        }
      }
    } catch {
      // Non-JSON body; return as-is
    }

    return new Response(rawText, {
      status: res.status,
      statusText: res.statusText,
      headers: res.headers,
    });
  };
}

function getConfiguredGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

function detectLanguage(message: string, requested?: string): "en" | "hi" {
  if (requested === "hi" || requested === "hindi") return "hi";
  if (/[\u0900-\u097F]/.test(message)) return "hi";
  if (/\b(hindi|हिंदी|हिन्दी|kya|kaise|kitna|batao|train late hai|refund milega)\b/i.test(message)) {
    return "hi";
  }
  return "en";
}

function inferModeFromMessage(message: string, fallbackMode?: TransportMode): TransportMode {
  if (/\b(flight|airline|airport|dgca|indigo|air india|spicejet|akasa|del|pat|lko)\b/i.test(message)) {
    return "flight";
  }
  if (/\b(bus|upsrtc|rsrtc|hrtc|road|highway|isbt|cab|drive)\b/i.test(message)) {
    return "bus";
  }
  if (/\b(train|tdr|irctc|ntes|rajdhani|vande bharat|rac|waitlist|wl|platform|station)\b/i.test(message)) {
    return "train";
  }
  return fallbackMode ?? "train";
}

function inferDelayMinutesFromMessage(message: string, fallbackDelay = 0): number {
  const hourMatch = message.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|hr|घंटे|घंटा)/i);
  if (hourMatch) {
    return Math.round(Number(hourMatch[1]) * 60);
  }
  const minMatch = message.match(/(\d+)\s*(?:minutes?|mins?|min|मिनट)/i);
  if (minMatch) {
    return Math.round(Number(minMatch[1]));
  }
  return fallbackDelay;
}

function buildSimulatedFogFallback(place: string): FogRiskResponse {
  const now = new Date();
  const base = computeFogRisk({
    place,
    visibilityM: 180,
    tempC: 8,
    dewPointC: 7,
    windKmh: 3,
    month: now.getMonth() + 1,
    hour: now.getHours(),
  });
  return {
    ...base,
    source: "SIMULATED (Open-Meteo fallback)",
  };
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export interface CopilotChatResult {
  reply: string;
  situation: string;
  fogOutlook: string;
  fogRisk: FogRiskResponse;
  action: RecommendationAction;
  deadline: string;
  checklist: string[];
  citations: RuleCitation[];
  last_verified: string;
  is_simulated: boolean;
  tools_used: string[];
}

export async function runCopilotChat(params: {
  message: string;
  journeyId?: string;
  language?: string;
}): Promise<CopilotChatResult> {
  const lang = detectLanguage(params.message, params.language);

  let savedJourney: PersistedJourney | null = null;
  if (params.journeyId?.trim()) {
    try {
      savedJourney = await getJourneyById(params.journeyId.trim());
    } catch {
      savedJourney = null;
    }
  }

  const mode = inferModeFromMessage(params.message, savedJourney?.mode);
  const inferredDelay = inferDelayMinutesFromMessage(
    params.message,
    savedJourney?.delay_minutes ?? (mode === "train" ? 240 : 0)
  );
  const departIso = savedJourney?.depart_time ?? new Date().toISOString();
  const origin = savedJourney?.from ?? (mode === "flight" ? "DEL" : "New Delhi");

  const ctx = createAgentRunContext();

  // Pre-compute deterministic deadline & baseline rules/weather so even if LLM skips a tool,
  // hard rules and deadlines remain strictly grounded and deterministic.
  const deterministic = computeDeterministicGuidance({
    mode,
    scheduledDepartureIso: departIso,
    delayMinutes: inferredDelay,
    origin,
    language: lang,
  });

  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  let llmStructured: Record<string, unknown> | null = null;
  let llmPlainReply = "";

  if (apiKey) {
    try {
      const googleProvider = createGoogleGenerativeAI({
        apiKey,
        fetch: createThoughtAwareFetch(),
      });
      const tools = buildCopilotTools(ctx);

      const journeyBlock = savedJourney
        ? `Saved Journey Context:
- id: ${savedJourney.id}
- mode: ${savedJourney.mode}
- number: ${savedJourney.number}
- from: ${savedJourney.from} -> to: ${savedJourney.to}
- depart_time: ${savedJourney.depart_time}
- status: ${savedJourney.status}
- delay_minutes: ${savedJourney.delay_minutes ?? 0}`
        : `No saved journey ID attached; inferred mode="${mode}", origin="${origin}", delay_minutes≈${inferredDelay}.`;

      const prompt = `${journeyBlock}

Deterministic Deadline (calculated in TypeScript — use verbatim, do not alter numbers/times):
- Recommended action baseline: ${deterministic.action}
- Deadline: ${deterministic.deadline}
- Cancellation window reference: ${deterministic.cancellationWindowNote}

User Language: ${lang === "hi" ? "Hindi (Devanagari)" : "English"}
User Question: ${params.message}

Instructions:
1. Call relevant tools first: always call search_rules for rule/refund questions and get_fog_risk for weather/visibility; call search_trains / search_flights / plan_routes / find_nearby / get_crowd_reports when relevant.
2. Return ONLY a JSON object with keys:
{
  "reply": "Clear grounded answer in the user's language citing source_name and last_verified date, labelling any simulated data",
  "situation": "1-2 sentence summary of current journey/delay/rules context",
  "fogOutlook": "1-2 sentence fog and visibility outlook from get_fog_risk",
  "action": "wait | rebook | cancel | switch",
  "checklist": ["3 to 4 concrete while-you-wait steps"]
}`;

      const result = await generateText({
        model: googleProvider(getConfiguredGeminiModel()),
        system: SETU_SYSTEM_PROMPT,
        tools,
        toolChoice: "auto",
        maxSteps: 6,
        temperature: 0.2,
        prompt,
        abortSignal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      });

      llmPlainReply = result.text.trim();
      llmStructured = extractJsonObject(llmPlainReply);
    } catch (error) {
      console.warn("Gemini tool-calling copilot fallback activated:", error);
    }
  }

  // Ensure RAG rules and fog risk are always populated even if LLM skipped or failed
  if (ctx.citations.length === 0) {
    const rag = await searchRules(`${params.message} ${mode} refund delay cancellation`, mode, 4);
    ctx.citations.push(...rag.citations);
    ctx.lastVerified = rag.last_verified;
  }

  if (!ctx.fogRisk) {
    try {
      ctx.fogRisk = await getLiveFogRisk(origin, departIso);
      ctx.toolsUsed.push("get_fog_risk(fallback)");
    } catch {
      ctx.fogRisk = buildSimulatedFogFallback(origin);
      ctx.hasSimulatedData = true;
    }
  }

  // Re-compute deterministic guidance using actual fog score from live weather
  const finalDeterministic = computeDeterministicGuidance({
    mode,
    scheduledDepartureIso: departIso,
    delayMinutes: inferredDelay,
    fogScore: ctx.fogRisk.score,
    origin,
    language: lang,
  });

  const rawAction = typeof llmStructured?.action === "string"
    ? llmStructured.action.toLowerCase()
    : "";
  const action: RecommendationAction =
    rawAction === "wait" || rawAction === "rebook" || rawAction === "cancel" || rawAction === "switch"
      ? rawAction
      : finalDeterministic.action;

  const situation =
    typeof llmStructured?.situation === "string" && llmStructured.situation.trim()
      ? llmStructured.situation.trim()
      : savedJourney
        ? `${savedJourney.mode.toUpperCase()} ${savedJourney.number} (${savedJourney.from} → ${savedJourney.to}) — ${savedJourney.status}.`
        : lang === "hi"
          ? `${mode.toUpperCase()} यात्रा (${origin}) — अनुमानित देरी ~${inferredDelay} मिनट के आधार पर विश्लेषण।`
          : `Analysed ${mode.toUpperCase()} query for ${origin} (estimated delay ~${inferredDelay} min).`;

  const fogOutlook =
    typeof llmStructured?.fogOutlook === "string" && llmStructured.fogOutlook.trim()
      ? llmStructured.fogOutlook.trim()
      : `${ctx.fogRisk.place}: fog risk ${ctx.fogRisk.score.toFixed(2)}/1.00 (${ctx.fogRisk.risk_level ?? "Moderate"}), visibility ${ctx.fogRisk.visibility_m ?? "N/A"} m. ${ctx.fogRisk.reasons.join("; ")}.`;

  const checklist =
    Array.isArray(llmStructured?.checklist) && llmStructured.checklist.length > 0
      ? llmStructured.checklist.map(String)
      : finalDeterministic.checklist;

  const lastVerified =
    ctx.lastVerified ||
    ctx.citations[0]?.last_verified ||
    "Not yet ingested — verify on official portal";

  const fallbackReply =
    ctx.citations.length > 0
      ? lang === "hi"
        ? `${situation} ${finalDeterministic.deadline} (स्रोत: ${ctx.citations[0].source_name}, सत्यापित: ${lastVerified})।`
        : `${situation} ${finalDeterministic.deadline} Source: ${ctx.citations[0].source_name} (verified: ${lastVerified}). Always confirm on the official portal.`
      : lang === "hi"
        ? `${situation} ${finalDeterministic.deadline} आधिकारिक नियम डेटाबेस में नहीं मिले — कृपया IRCTC / DGCA पोर्टल पर पुष्टि करें।`
        : `${situation} ${finalDeterministic.deadline} No matching official rule chunks retrieved — please confirm directly on the official IRCTC / DGCA portal.`;

  const reply =
    typeof llmStructured?.reply === "string" && llmStructured.reply.trim()
      ? llmStructured.reply.trim()
      : !llmStructured && llmPlainReply
        ? llmPlainReply
        : fallbackReply;

  return {
    reply,
    situation,
    fogOutlook,
    fogRisk: ctx.fogRisk,
    action,
    deadline: finalDeterministic.deadline,
    checklist,
    citations: ctx.citations,
    last_verified: lastVerified,
    is_simulated: ctx.hasSimulatedData || /simulated/i.test(ctx.fogRisk.source),
    tools_used: Array.from(new Set(ctx.toolsUsed)),
  };
}

export async function generateJourneyAdvice(journeyId: string): Promise<
  JourneyAdvice & { last_verified: string; cancellation_window_note: string }
> {
  const nowIso = new Date().toISOString();
  const persisted = await getJourneyById(journeyId).catch(() => null);

  const journey: Journey = persisted
    ? {
        id: persisted.id,
        user_id: persisted.user_id,
        mode: persisted.mode,
        number: persisted.number,
        from: persisted.from,
        to: persisted.to,
        depart_time: persisted.depart_time,
        status: persisted.status,
        delay_minutes: persisted.delay_minutes ?? 0,
        last_checked: persisted.last_checked ?? nowIso,
      }
    : {
        id: journeyId,
        mode: "train",
        number: "00000",
        from: "NDLS",
        to: "PNBE",
        depart_time: nowIso,
        status: "SIMULATED: delayed ~360 min (sample journey)",
        delay_minutes: 360,
        last_checked: nowIso,
      };

  const delayMinutes = journey.delay_minutes ?? 0;
  const departDate = journey.depart_time.slice(0, 10);

  const [fogResult, rulesResult, altResult] = await Promise.all([
    getLiveFogRisk(journey.from, journey.depart_time).catch(() =>
      buildSimulatedFogFallback(journey.from)
    ),
    searchRules(
      journey.mode === "train"
        ? "train delayed more than 3 hours TDR refund cancellation 72 24 8 hours"
        : journey.mode === "flight"
          ? "domestic flight delayed more than 6 hours alternate flight full refund DGCA"
          : "bus ticket cancellation refund fog delay",
      journey.mode,
      4
    ),
    journey.mode === "train"
      ? searchTrains(journey.from, journey.to, departDate, "3A").catch(() => null)
      : journey.mode === "flight"
        ? searchFlights(journey.from, journey.to, departDate).catch(() => null)
        : Promise.resolve(null),
  ]);

  const deterministic = computeDeterministicGuidance({
    mode: journey.mode,
    scheduledDepartureIso: journey.depart_time,
    delayMinutes,
    fogScore: fogResult.score,
    origin: journey.from,
    language: "en",
  });

  const altCount =
    altResult && "trains" in altResult
      ? altResult.trains.length
      : altResult && "flights" in altResult
        ? altResult.flights.length
        : 0;
  const altSource = altResult?.source ?? "SIMULATED";

  const statusIsSimulated =
    !persisted || /simulated/i.test(journey.status) || altSource === "SIMULATED";

  const situation =
    delayMinutes > 0
      ? `${journey.mode.toUpperCase()} ${journey.number} (${journey.from} → ${journey.to}) is tracking ~${delayMinutes} min delayed (${journey.status}). ${altCount > 0 ? `${altCount} alternative option(s) found (${altSource}).` : ""}`
      : `${journey.mode.toUpperCase()} ${journey.number} (${journey.from} → ${journey.to}) — ${journey.status}. ${altCount > 0 ? `${altCount} alternative option(s) checked (${altSource}).` : ""}`;

  const outlook = `Origin ${fogResult.place}: fog risk ${fogResult.score.toFixed(2)}/1.00 (${fogResult.risk_level ?? "Moderate"}), visibility ${fogResult.visibility_m ?? "N/A"} m. ${fogResult.reasons.join("; ")}.`;

  return {
    journey,
    situation: situation.trim(),
    outlook,
    action: deterministic.action,
    deadline: deterministic.deadline,
    checklist: deterministic.checklist,
    citations: rulesResult.citations,
    fog_risk: fogResult,
    is_simulated: statusIsSimulated || /simulated/i.test(fogResult.source),
    last_verified: rulesResult.last_verified,
    cancellation_window_note: deterministic.cancellationWindowNote,
  };
}
