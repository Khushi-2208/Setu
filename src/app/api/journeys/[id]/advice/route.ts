// import { NextResponse } from "next/server";
// import { computeFogRisk } from "@/server/tools/fog";
// import { calculateTdrDeadline } from "@/server/agent/copilot";
// import { searchRules } from "@/server/rag/search";

// interface RouteContext {
//   params: Promise<{ id: string }>;
// }

// export async function GET(_req: Request, context: RouteContext) {
//   const { id } = await context.params;
//   const nowIso = new Date().toISOString();

//   // Track 7: combine live weather, journey status, availability, and RAG citations
//   const fogRisk = computeFogRisk({
//     place: "NDLS (sample)",
//     visibilityM: 180,
//     tempC: 8,
//     dewPointC: 7,
//     windKmh: 3,
//     month: 12,
//     hour: 23,
//   });

//   const rules = await searchRules("train delayed more than 3 hours TDR refund", "train");

//   return NextResponse.json({
//     journey: {
//       id,
//       mode: "train",
//       number: "00000",
//       from: "NDLS",
//       to: "PNBE",
//       depart_time: nowIso,
//       status: "SIMULATED: delayed ~360 min",
//       delay_minutes: 360,
//       last_checked: nowIso,
//     },
//     situation: "Scaffold response — connect Track 7 agent orchestration.",
//     outlook: "Dense fog conditions simulated (visibility < 200 m).",
//     action: "wait",
//     deadline: calculateTdrDeadline(nowIso),
//     checklist: [
//       "Check alternative trains or flights before cancelling.",
//       "If not travelling on a train >3 hours late, file TDR before actual departure.",
//       "Locate station waiting room and restrooms via Nearby tab.",
//     ],
//     citations: rules.citations,
//     fog_risk: fogRisk,
//     is_simulated: true,
//   });
// }
import { NextResponse } from "next/server";
import { buildAdvice } from "@/server/agent/advice";
import { mockJourneyRepository } from "@/server/agent/journeys";
import { defaultServices } from "@/server/agent/services";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  const { id } = await context.params;
  const journey = await mockJourneyRepository.findById(id);
  if (!journey) {
    return NextResponse.json({ error: "Journey not found. Mock ids: demo-train, demo-flight." }, { status: 404 });
  }
  return NextResponse.json(await buildAdvice(journey, defaultServices));
}
