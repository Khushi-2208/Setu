import type {
  FogRiskResponse,
  Journey,
  JourneyAdvice,
  RecommendationAction,
  RuleCitation,
  TransportMode,
} from "@/types/setu";

export interface JourneyWithShare extends Journey {
  shareToken?: string;
  share_token?: string;
}

export interface NormalizedAdvice extends JourneyAdvice {
  dataSource?: "live" | "simulated" | string;
  lastVerified?: string;
  shareToken?: string;
}

export interface RulesStatusData {
  lastVerified: string;
  sourceCount: number;
  sources: Array<{
    source_name: string;
    url: string;
    transport_mode?: string;
  }>;
  isLive: boolean;
}

export interface StructuredChatPayload {
  reply: string;
  situation?: string;
  fogOutlook?: string;
  fogRiskScore?: number;
  action?: RecommendationAction;
  deadline?: string;
  checklist?: string[];
  citations: RuleCitation[];
  lastVerified?: string;
  isSimulated?: boolean;
}

const DEMO_SHARE_CACHE_PREFIX = "setu_demo_share_";

export function cacheDemoShare(token: string, advice: NormalizedAdvice): void {
  if (typeof window === "undefined" || !token) return;
  try {
    window.localStorage.setItem(`${DEMO_SHARE_CACHE_PREFIX}${token}`, JSON.stringify(advice));
  } catch {
    // Ignore storage quota errors
  }
}

export function readDemoShare(token: string): NormalizedAdvice | null {
  if (typeof window === "undefined" || !token) return null;
  try {
    const raw = window.localStorage.getItem(`${DEMO_SHARE_CACHE_PREFIX}${token}`);
    if (!raw) return null;
    return JSON.parse(raw) as NormalizedAdvice;
  } catch {
    return null;
  }
}

export function createDemoJourney(overrides?: Partial<JourneyWithShare>): JourneyWithShare {
  const depart = new Date();
  depart.setHours(21, 0, 0, 0);
  const id = overrides?.id ?? "demo-journey-12302";
  const shareToken = overrides?.shareToken ?? overrides?.share_token ?? "demo-token";

  return {
    id,
    shareToken,
    mode: overrides?.mode ?? "train",
    number: overrides?.number ?? "12302",
    from: overrides?.from ?? "NDLS",
    to: overrides?.to ?? "PNBE",
    depart_time: overrides?.depart_time ?? depart.toISOString(),
    status: overrides?.status ?? "SIMULATED: Delayed ~360 min due to dense fog",
    delay_minutes: overrides?.delay_minutes ?? 360,
    last_checked: overrides?.last_checked ?? new Date().toISOString(),
  };
}

export function createDemoAdvice(journeyInput?: Partial<JourneyWithShare>): NormalizedAdvice {
  const journey = createDemoJourney(journeyInput);
  const nowIso = new Date().toISOString();

  const isFlight = journey.mode === "flight";
  const isBus = journey.mode === "bus";

  const fogRisk: FogRiskResponse = {
    place: `${journey.from} → ${journey.to}`,
    score: isFlight ? 0.78 : 0.86,
    visibility_m: isFlight ? 250 : 140,
    temperature_c: 7,
    dew_point_c: 6,
    wind_kmh: 3,
    reasons: [
      "Low visibility (< 200 m) along North India winter fog corridor.",
      "Temperature–dew point spread is 1°C with calm surface winds (3 km/h).",
      "Overnight radiative cooling likely to prolong fog past 03:00 IST.",
    ],
    source: "SIMULATED (Open-Meteo fallback)",
    fetched_at: nowIso,
  };

  const citations: RuleCitation[] = isFlight
    ? [
        {
          source_name: "DGCA Passenger Charter — Flight Delays & Cancellations",
          url: "https://www.dgca.gov.in/",
          transport_mode: "flight",
          effective_date: "2026-03-01",
          last_verified: "Pending RAG ingest (sample reference)",
          snippet:
            "For delays beyond 6 hours or cancellations caused by weather/fog, airlines must offer meals/refreshments or full refund / alternate flight options per DGCA CAR.",
        },
      ]
    : [
        {
          source_name: "Indian Railways Refund & TDR Rules",
          url: "https://www.indianrailways.gov.in/",
          transport_mode: "train",
          effective_date: "2026-04-01",
          last_verified: "Pending RAG ingest (sample reference)",
          snippet:
            "If a train is running more than 3 hours late and the passenger chooses not to travel, TDR must be filed online before the actual departure of the train for a full refund.",
        },
        {
          source_name: "IRCTC Official e-Ticket TDR Portal",
          url: "https://www.irctc.co.in/",
          transport_mode: "train",
          effective_date: "2026-04-01",
          last_verified: "Pending RAG ingest (sample reference)",
          snippet:
            "TDR filing window closes strictly at actual train departure from the boarding station.",
        },
      ];

  const action: RecommendationAction = isFlight ? "rebook" : isBus ? "switch" : "wait";

  const deadline = isFlight
    ? "Request airline rebooking or full refund before check-in counter closes (confirm on airline portal)."
    : isBus
      ? "Check operator cancellation cutoff at least 2 hours before rescheduled departure."
      : `File TDR before actual departure from ${journey.from} if you decide not to board (confirm on IRCTC/NTES).`;

  return {
    journey,
    situation: `${journey.mode.toUpperCase()} ${journey.number} (${journey.from} → ${journey.to}) is currently tracking ${
      journey.delay_minutes ?? 360
    } minutes late in simulated fog mode.`,
    outlook:
      "Dense winter fog is reducing station and runway visibility below 200 m; gradual clearing expected only after sunrise.",
    action,
    deadline,
    checklist: [
      "Verify live running status on NTES / airline app before leaving for the station.",
      isFlight
        ? "Ask airline desk for zero-fee rebooking or full refund under fog delay policy."
        : "Compare morning trains or daytime flights before cancelling your confirmed ticket.",
      "Keep warm layers, drinking water, power bank, and digital ID ready.",
      "Share your read-only Family Link so relatives can track updates without calling.",
    ],
    citations,
    fog_risk: fogRisk,
    is_simulated: true,
    dataSource: "simulated",
    lastVerified: "Pending RAG ingest (verify on official portal)",
    shareToken: journey.shareToken,
  };
}

/**
 * Normalizes flexible backend payloads (snake_case or camelCase) into NormalizedAdvice.
 */
export function normalizeAdvicePayload(
  raw: Record<string, unknown>,
  fallbackJourney?: JourneyWithShare | null
): NormalizedAdvice | null {
  if (!raw || typeof raw !== "object") return null;

  const rawJourney = (raw.journey as Partial<JourneyWithShare> | undefined) ?? undefined;
  const rawFog = (raw.fog_risk ?? raw.fogRisk) as Partial<FogRiskResponse> | undefined;

  if (!rawJourney && !rawFog && !raw.situation) {
    return null;
  }

  const shouldOverlayFallback =
    fallbackJourney &&
    (!rawJourney || rawJourney.number === "00000" || !rawJourney.number);

  const mergedJourney: JourneyWithShare = {
    id: rawJourney?.id ?? fallbackJourney?.id ?? "unknown-journey",
    mode: (rawJourney?.mode ?? fallbackJourney?.mode ?? "train") as TransportMode,
    number: shouldOverlayFallback
      ? fallbackJourney!.number
      : (rawJourney?.number ?? fallbackJourney?.number ?? "N/A"),
    from: shouldOverlayFallback
      ? fallbackJourney!.from
      : (rawJourney?.from ?? fallbackJourney?.from ?? "Origin"),
    to: shouldOverlayFallback
      ? fallbackJourney!.to
      : (rawJourney?.to ?? fallbackJourney?.to ?? "Destination"),
    depart_time: shouldOverlayFallback
      ? fallbackJourney!.depart_time
      : (rawJourney?.depart_time ?? fallbackJourney?.depart_time ?? new Date().toISOString()),
    status: rawJourney?.status ?? fallbackJourney?.status ?? "Monitoring",
    delay_minutes: rawJourney?.delay_minutes ?? fallbackJourney?.delay_minutes,
    last_checked: rawJourney?.last_checked ?? new Date().toISOString(),
    shareToken:
      (raw.shareToken as string | undefined) ??
      (raw.share_token as string | undefined) ??
      rawJourney?.shareToken ??
      rawJourney?.share_token ??
      fallbackJourney?.shareToken,
  };

  const validActions: RecommendationAction[] = ["wait", "rebook", "cancel", "switch"];
  const rawAction = String(raw.action ?? "wait").toLowerCase() as RecommendationAction;
  const action: RecommendationAction = validActions.includes(rawAction) ? rawAction : "wait";

  const fogRisk: FogRiskResponse = {
    place: rawFog?.place ?? `${mergedJourney.from} → ${mergedJourney.to}`,
    score: typeof rawFog?.score === "number" ? Math.max(0, Math.min(1, rawFog.score)) : 0.65,
    reasons: Array.isArray(rawFog?.reasons) ? rawFog.reasons.map(String) : [],
    visibility_m: typeof rawFog?.visibility_m === "number" ? rawFog.visibility_m : undefined,
    temperature_c: typeof rawFog?.temperature_c === "number" ? rawFog.temperature_c : undefined,
    dew_point_c: typeof rawFog?.dew_point_c === "number" ? rawFog.dew_point_c : undefined,
    wind_kmh: typeof rawFog?.wind_kmh === "number" ? rawFog.wind_kmh : undefined,
    source: rawFog?.source ?? "Unknown",
    fetched_at: rawFog?.fetched_at ?? new Date().toISOString(),
  };

  const citations = Array.isArray(raw.citations) ? (raw.citations as RuleCitation[]) : [];
  const checklist = Array.isArray(raw.checklist) ? raw.checklist.map(String) : [];

  const dataSource =
    typeof raw.dataSource === "string"
      ? raw.dataSource
      : raw.is_simulated
        ? "simulated"
        : "live";

  const isSimulated =
    typeof raw.is_simulated === "boolean"
      ? raw.is_simulated
      : String(dataSource).toLowerCase().includes("sim");

  return {
    journey: mergedJourney,
    situation: String(raw.situation ?? mergedJourney.status),
    outlook: String(raw.outlook ?? ""),
    action,
    deadline: typeof raw.deadline === "string" ? raw.deadline : undefined,
    checklist,
    citations,
    fog_risk: fogRisk,
    is_simulated: isSimulated,
    dataSource,
    lastVerified:
      (raw.lastVerified as string | undefined) ??
      (raw.last_verified as string | undefined) ??
      citations[0]?.last_verified,
    shareToken: mergedJourney.shareToken,
  };
}
