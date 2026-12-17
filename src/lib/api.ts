import type {
  CrowdReport,
  FlightOption,
  FogRiskResponse,
  Journey,
  JourneyAdvice,
  NearbyPlace,
  RouteOption,
  TrainOption,
} from "@/types/setu";

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    throw new Error(`API error (${res.status}): ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export const setuApi = {
  health: () => apiFetch<{ status: string; service: string }>("/api/health"),

  createJourney: (payload: Omit<Journey, "id" | "status" | "last_checked">) =>
    apiFetch<Journey>("/api/journeys", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getJourneyAdvice: (id: string) =>
    apiFetch<JourneyAdvice>(`/api/journeys/${encodeURIComponent(id)}/advice`),

  chat: (message: string, journeyId?: string) =>
    apiFetch<{ reply: string; citations: unknown[] }>("/api/chat", {
      method: "POST",
      body: JSON.stringify({ message, journey_id: journeyId }),
    }),

  getFogRisk: (place: string, time?: string) =>
    apiFetch<FogRiskResponse>(
      `/api/fog-risk?place=${encodeURIComponent(place)}${time ? `&time=${encodeURIComponent(time)}` : ""}`
    ),

  searchTrains: (from: string, to: string, date: string, cls = "3A") =>
    apiFetch<{ source: string; fetched: string; trains: TrainOption[] }>(
      `/api/trains?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${encodeURIComponent(date)}&cls=${encodeURIComponent(cls)}`
    ),

  searchFlights: (from: string, to: string, date: string) =>
    apiFetch<{ source: string; fetched: string; flights: FlightOption[] }>(
      `/api/flights?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${encodeURIComponent(date)}`
    ),

  planRoutes: (from: string, to: string) =>
    apiFetch<{ routes: RouteOption[] }>(
      `/api/routes?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
    ),

  findNearby: (place: string, type = "all") =>
    apiFetch<{ notice: string; places: NearbyPlace[] }>(
      `/api/nearby?place=${encodeURIComponent(place)}&type=${encodeURIComponent(type)}`
    ),

  getRulesStatus: () =>
    apiFetch<{ last_verified: string; documents: unknown[] }>("/api/rules/status"),

  submitCrowdReport: (station: string, text: string) =>
    apiFetch<CrowdReport>("/api/reports", {
      method: "POST",
      body: JSON.stringify({ station, text }),
    }),

  getSharedJourney: (token: string) =>
    apiFetch<JourneyAdvice>(`/api/share/${encodeURIComponent(token)}`),
};
