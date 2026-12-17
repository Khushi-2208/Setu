import type { RouteOption, NearbyPlace } from "@/types/setu";

/**
 * Route cost function from Implementation Guide Section 10.
 * Lowest cost wins. Track 5 owns OSRM/TomTom + weather sampling + crowd report counts.
 */
export function computeRouteCost(params: {
  minutes: number;
  trafficDelay: number;
  fogScores: number[];
  reportsCount: number;
}): number {
  const maxFog = params.fogScores.length > 0 ? Math.max(...params.fogScores) : 0;
  return params.minutes + params.trafficDelay + 60 * maxFog + 15 * params.reportsCount;
}

export async function planFogSafeRoutes(from: string, to: string): Promise<RouteOption[]> {
  // Stub response until Track 5 connects Nominatim + OSRM/TomTom + Open-Meteo sampling
  const sampleCost = computeRouteCost({
    minutes: 240,
    trafficDelay: 25,
    fogScores: [0.7],
    reportsCount: 1,
  });

  return [
    {
      id: "stub-route-1",
      summary: `${from} → ${to} (Scaffold sample — connect OSRM/TomTom)`,
      duration_minutes: 240,
      traffic_delay_minutes: 25,
      max_fog_score: 0.7,
      crowd_reports_count: 1,
      total_cost: sampleCost,
      advisory: "SIMULATED: High fog risk stretch — consider delaying road travel.",
    },
  ];
}

export async function findNearbyServices(
  _place: string,
  _type = "all"
): Promise<{ notice: string; places: NearbyPlace[] }> {
  // Track 5 owns Overpass API query integration
  return {
    notice: "OpenStreetMap coverage may be incomplete in India. Please also ask station staff.",
    places: [],
  };
}
