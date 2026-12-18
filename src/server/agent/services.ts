/**
 * The one place the agent touches other tracks' code. When Tracks 5 and 6 finish, change only this file.
 */
import { searchRules } from "@/server/rag/search";
import { searchFlights } from "@/server/tools/flights";
import { computeFogRisk } from "@/server/tools/fog";
import { findNearbyServices, planFogSafeRoutes } from "@/server/tools/routes";
import { searchTrains } from "@/server/tools/trains";
import type { FogRiskResponse, TransportMode } from "@/types/setu";
import { liveData, type StatusQuery, type StatusResult } from "@/server/live-data";

export interface AgentServices {
    searchRules: (query: string, mode?: TransportMode) => ReturnType<typeof searchRules>;
    getLiveStatus: (query: StatusQuery) => Promise<StatusResult>;
    getFogRisk(place: string): Promise<FogRiskResponse>;
    searchTrains: typeof searchTrains;
    searchFlights: typeof searchFlights;
    planRoutes: typeof planFogSafeRoutes;
    findNearby: typeof findNearbyServices;
}

export const defaultServices: AgentServices = {
    searchRules: (query, mode) => searchRules(query, mode),
    getLiveStatus: (query) => liveData.getJourneyStatus(query),
    async getFogRisk(place) {
        // Track 5: replace these fixed numbers with live Open-Meteo data.
        const risk = computeFogRisk({ place, visibilityM: 180, tempC: 8, dewPointC: 7, windKmh: 3, month: 12, hour: 23 });
        return { ...risk, source: "SIMULATED" };
    },
    searchTrains,
    searchFlights,
    planRoutes: planFogSafeRoutes,
    findNearby: findNearbyServices,
};
