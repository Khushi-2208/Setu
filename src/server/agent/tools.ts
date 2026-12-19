import { tool } from "ai";
import { z } from "zod";
import { getJourneyById, listVisibleCrowdReports } from "@/server/db/queries";
import { searchRules } from "@/server/rag/search";
import { searchFlights } from "@/server/tools/flights";
import { getLiveFogRisk } from "@/server/tools/fog";
import { findNearbyServices, planFogSafeRoutes } from "@/server/tools/routes";
import { searchTrains } from "@/server/tools/trains";
import type { FogRiskResponse, RuleCitation, TransportMode } from "@/types/setu";

export interface AgentRunContext {
  toolsUsed: string[];
  citations: RuleCitation[];
  lastVerified?: string;
  fogRisk?: FogRiskResponse;
  hasSimulatedData: boolean;
}

export function createAgentRunContext(): AgentRunContext {
  return {
    toolsUsed: [],
    citations: [],
    hasSimulatedData: false,
  };
}

function mergeCitations(target: RuleCitation[], incoming: RuleCitation[]) {
  for (const cite of incoming) {
    const exists = target.some(
      (c) => c.source_name === cite.source_name && c.snippet === cite.snippet
    );
    if (!exists) {
      target.push(cite);
    }
  }
}

export function buildCopilotTools(ctx: AgentRunContext) {
  return {
    get_fog_risk: tool({
      description:
        "Fetch live Open-Meteo weather and compute an explainable 0..1 fog risk score with visibility, temperature, dew point, wind, and reasons for a city, station, or airport.",
      parameters: z.object({
        place: z.string().min(1).describe("City, station, or airport name (e.g. New Delhi, Patna, DEL)"),
        time: z.string().optional().describe("Optional ISO timestamp for forecast lookup"),
      }),
      execute: async ({ place, time }) => {
        ctx.toolsUsed.push("get_fog_risk");
        try {
          const risk = await getLiveFogRisk(place, time);
          ctx.fogRisk = risk;
          return risk;
        } catch (error) {
          return {
            place,
            error: error instanceof Error ? error.message : "Weather lookup unavailable",
            source: "Weather lookup failed",
          };
        }
      },
    }),

    get_journey_status: tool({
      description:
        "Fetch saved journey details and current simulated/monitored status by journey ID.",
      parameters: z.object({
        journey_id: z.string().min(1).describe("Saved journey ID"),
      }),
      execute: async ({ journey_id }) => {
        ctx.toolsUsed.push("get_journey_status");
        const journey = await getJourneyById(journey_id);
        if (!journey) {
          return {
            found: false,
            note: "Journey ID not found in database; ask the user for train/flight number, origin, destination, and delay or use mock example.",
          };
        }
        if (/simulated/i.test(journey.status)) {
          ctx.hasSimulatedData = true;
        }
        return { found: true, journey };
      },
    }),

    search_trains: tool({
      description:
        "Search alternative trains between two station codes for a date and class. Always report `source` (SIMULATED when mock) and fetched timestamp.",
      parameters: z.object({
        from: z.string().min(2).describe("Origin station code, e.g. NDLS"),
        to: z.string().min(2).describe("Destination station code, e.g. PNBE"),
        date: z.string().min(8).describe("Travel date in YYYY-MM-DD format"),
        cls: z.string().default("3A").describe("Travel class, e.g. 3A, 2A, SL, CC"),
      }),
      execute: async ({ from, to, date, cls }) => {
        ctx.toolsUsed.push("search_trains");
        try {
          const result = await searchTrains(from, to, date, cls);
          if (result.source === "SIMULATED") ctx.hasSimulatedData = true;
          return result;
        } catch (error) {
          return {
            source: "unavailable",
            trains: [],
            error: error instanceof Error ? error.message : "Train search failed",
          };
        }
      },
    }),

    search_flights: tool({
      description:
        "Search flights and fares on offer (not free seat counts) between two airport codes on a date.",
      parameters: z.object({
        from: z.string().min(2).describe("Origin airport IATA code, e.g. DEL"),
        to: z.string().min(2).describe("Destination airport IATA code, e.g. PAT or LKO"),
        date: z.string().min(8).describe("Travel date in YYYY-MM-DD format"),
      }),
      execute: async ({ from, to, date }) => {
        ctx.toolsUsed.push("search_flights");
        try {
          const result = await searchFlights(from, to, date);
          if (result.source === "SIMULATED") ctx.hasSimulatedData = true;
          return result;
        } catch (error) {
          return {
            source: "unavailable",
            flights: [],
            error: error instanceof Error ? error.message : "Flight search failed",
          };
        }
      },
    }),

    plan_routes: tool({
      description:
        "Compare road routes ranked by duration, traffic delay, worst fog risk along the route, and crowd reports.",
      parameters: z.object({
        from: z.string().min(1).describe("Origin city or landmark"),
        to: z.string().min(1).describe("Destination city or landmark"),
        depart_time: z.string().optional().describe("Optional ISO departure time"),
      }),
      execute: async ({ from, to, depart_time }) => {
        ctx.toolsUsed.push("plan_routes");
        try {
          const routes = await planFogSafeRoutes(from, to, depart_time);
          return { routes };
        } catch (error) {
          return {
            routes: [],
            error: error instanceof Error ? error.message : "Route planning failed",
          };
        }
      },
    }),

    find_nearby: tool({
      description:
        "Find nearby restrooms, waiting rooms, restaurants, pharmacies, and taxis around a station or place via OpenStreetMap Overpass.",
      parameters: z.object({
        place: z.string().min(1).describe("Station, airport, or city name"),
        type: z
          .enum(["all", "toilets", "pharmacy", "restaurant", "taxi", "waiting_room"])
          .default("all"),
      }),
      execute: async ({ place, type }) => {
        ctx.toolsUsed.push("find_nearby");
        try {
          return await findNearbyServices(place, type);
        } catch (error) {
          return {
            notice: "OpenStreetMap coverage may be incomplete in India. Please ask station staff.",
            places: [],
            error: error instanceof Error ? error.message : "Nearby lookup failed",
          };
        }
      },
    }),

    search_rules: tool({
      description:
        "Search the official RAG knowledge base (Indian Railways Apr 2026, IRCTC TDR, DGCA Mar 2026, bus policies) filtered by transport mode. Always call this before answering refund/cancellation/passenger-rights questions.",
      parameters: z.object({
        query: z.string().min(3).describe("Rule question or keywords"),
        mode: z.enum(["train", "flight", "bus"]).optional().describe("Transport mode filter"),
      }),
      execute: async ({ query, mode }) => {
        ctx.toolsUsed.push("search_rules");
        const res = await searchRules(query, mode as TransportMode | undefined, 5);
        mergeCitations(ctx.citations, res.citations);
        if (res.last_verified) {
          ctx.lastVerified = res.last_verified;
        }
        return {
          last_verified: res.last_verified,
          citations: res.citations,
          chunks: res.matched_chunks.map((c) => ({
            source_name: c.source_name,
            url: c.url,
            transport_mode: c.transport_mode,
            effective_date: c.effective_date,
            last_verified: c.last_verified,
            section: c.section,
            score: c.score,
            text: c.text,
          })),
        };
      },
    }),

    get_crowd_reports: tool({
      description:
        "Retrieve recent, non-downvoted traveller crowd or closure reports for a station. Reports 'no data' if none exist.",
      parameters: z.object({
        station: z.string().min(1).describe("Station or corridor name"),
      }),
      execute: async ({ station }) => {
        ctx.toolsUsed.push("get_crowd_reports");
        const reports = await listVisibleCrowdReports({ station, limit: 10 });
        return {
          station,
          count: reports.length,
          notice: reports.length === 0 ? "No recent traveller crowd reports available." : undefined,
          reports,
        };
      },
    }),
  };
}
