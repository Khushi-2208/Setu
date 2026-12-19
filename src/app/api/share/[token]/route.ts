import { NextResponse } from "next/server";
import { calculateTdrDeadline } from "@/server/agent/copilot";
import { getJourneyByShareToken, type PersistedJourney } from "@/server/db/queries";
import { searchRules } from "@/server/rag/search";
import { computeFogRisk, getLiveFogRisk } from "@/server/tools/fog";
import type { FogRiskResponse, RecommendationAction } from "@/types/setu";

interface RouteContext {
  params: Promise<{ token: string }>;
}

const SHARE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{8,128}$/;

function buildFallbackFogRisk(place: string): FogRiskResponse {
  const now = new Date();
  const risk = computeFogRisk({
    place,
    visibilityM: 350,
    tempC: 9,
    dewPointC: 8,
    windKmh: 4,
    month: now.getMonth() + 1,
    hour: now.getHours(),
  });
  return {
    ...risk,
    source: "SIMULATED (Open-Meteo fallback)",
  };
}

function deriveShareGuidance(journey: PersistedJourney, fogRisk: FogRiskResponse): {
  action: RecommendationAction;
  situation: string;
  outlook: string;
  deadline?: string;
  checklist: string[];
} {
  const delayMin = journey.delay_minutes ?? 0;
  const highFog = fogRisk.score >= 0.6;

  let action: RecommendationAction = "wait";
  if (journey.mode === "flight" && delayMin >= 360) {
    action = "rebook";
  } else if (journey.mode === "bus" && fogRisk.score >= 0.75) {
    action = "switch";
  } else if (journey.mode === "train" && delayMin > 180) {
    action = "wait";
  }

  const delaySummary =
    delayMin > 0
      ? `currently delayed by ~${delayMin} minutes`
      : `status: ${journey.status}`;

  const situation = `${journey.mode.toUpperCase()} ${journey.number} (${journey.from} → ${journey.to}) — ${delaySummary}.`;

  const outlook = highFog
    ? `Elevated fog risk (${fogRisk.score.toFixed(2)} / 1.00) near ${fogRisk.place}; visibility disruptions may continue.`
    : `Current fog risk score near ${fogRisk.place} is ${fogRisk.score.toFixed(2)} / 1.00 (${fogRisk.risk_level ?? "Moderate"}).`;

  let deadline: string | undefined;
  if (journey.mode === "train") {
    deadline = calculateTdrDeadline(journey.depart_time);
  } else if (journey.mode === "flight") {
    deadline =
      "If delayed > 6 hours, confirm alternate flight or full refund options with the airline before counter closure.";
  } else {
    deadline = "Confirm bus departure and operator cancellation cutoff on the official operator portal.";
  }

  const checklist = [
    journey.mode === "train"
      ? "Check live running status on NTES / IRCTC before heading to the station."
      : "Confirm live departure updates directly on the carrier portal.",
    journey.mode === "train"
      ? "If delayed > 3 hours and choosing not to travel, file TDR before actual departure."
      : "Compare safer daytime alternatives before cancelling an existing booking.",
    "Keep warm layers, drinking water, and a charged power bank handy.",
  ];

  return { action, situation, outlook, deadline, checklist };
}

export async function GET(_req: Request, context: RouteContext) {
  const { token } = await context.params;
  const trimmedToken = token?.trim() ?? "";

  if (!SHARE_TOKEN_PATTERN.test(trimmedToken)) {
    return NextResponse.json(
      {
        error: "Invalid share token",
        valid: false,
        read_only: true,
      },
      { status: 400 }
    );
  }

  try {
    const lookup = await getJourneyByShareToken(trimmedToken);

    if (lookup.status === "not_found") {
      return NextResponse.json(
        {
          error: "Family share link not found",
          valid: false,
          read_only: true,
        },
        { status: 404 }
      );
    }

    if (lookup.status === "expired") {
      return NextResponse.json(
        {
          error: "This family share link has expired",
          valid: false,
          expired: true,
          expired_at: lookup.expired_at,
          read_only: true,
        },
        { status: 410 }
      );
    }

    const { journey } = lookup;

    let fogRisk: FogRiskResponse;
    let fogSimulated = false;
    try {
      fogRisk = await getLiveFogRisk(journey.from, journey.depart_time);
    } catch {
      fogRisk = buildFallbackFogRisk(journey.from);
      fogSimulated = true;
    }

    const rules = await searchRules(
      `${journey.mode} delay refund cancellation fog rules`,
      journey.mode
    );
    const guidance = deriveShareGuidance(journey, fogRisk);
    const statusIsSimulated = /simulated/i.test(journey.status);

    // Strip user_id and private identifiers for read-only public family view
    const publicJourney = {
      id: journey.id,
      mode: journey.mode,
      number: journey.number,
      from: journey.from,
      to: journey.to,
      depart_time: journey.depart_time,
      status: journey.status,
      delay_minutes: journey.delay_minutes ?? 0,
      last_checked: journey.last_checked,
    };

    return NextResponse.json({
      valid: true,
      read_only: true,
      share_token: journey.share_token,
      share_expires_at: journey.share_expires_at,
      journey: publicJourney,
      situation: guidance.situation,
      outlook: guidance.outlook,
      action: guidance.action,
      deadline: guidance.deadline,
      checklist: guidance.checklist,
      citations: rules.citations,
      last_verified: rules.last_verified,
      fog_risk: fogRisk,
      is_simulated: fogSimulated || statusIsSimulated,
    });
  } catch (error) {
    console.error("GET /api/share/[token] error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to load shared journey",
        valid: false,
        read_only: true,
      },
      { status: 500 }
    );
  }
}
