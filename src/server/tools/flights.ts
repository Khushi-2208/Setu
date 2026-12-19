import fs from "node:fs/promises";
import path from "node:path";
import type { FlightOption } from "@/types/setu";

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes to protect API quota
const flightCache = new Map<
  string,
  { expiresAt: number; payload: { source: string; fetched: string; flights: FlightOption[] } }
>();

interface SerpApiFlightLeg {
  airline?: string;
  flight_number?: string;
  departure_airport?: { id?: string; time?: string };
  arrival_airport?: { id?: string; time?: string };
}

interface SerpApiFlightEntry {
  flights?: SerpApiFlightLeg[];
  price?: number;
}

interface SerpApiResponse {
  best_flights?: SerpApiFlightEntry[];
  other_flights?: SerpApiFlightEntry[];
}

interface DuffelOffer {
  total_amount?: string;
  total_currency?: string;
  slices?: Array<{
    segments?: Array<{
      operating_carrier?: { name?: string };
      marketing_carrier?: { name?: string };
      marketing_carrier_flight_number?: string;
      origin?: { iata_code?: string };
      destination?: { iata_code?: string };
      departing_at?: string;
      arriving_at?: string;
    }>;
  }>;
}

async function searchSerpApiFlights(
  src: string,
  dst: string,
  date: string,
  fetched: string
): Promise<{ source: string; fetched: string; flights: FlightOption[] }> {
  const apiKey = process.env.SERPAPI_KEY?.trim();
  if (!apiKey) {
    throw new Error("SERPAPI_KEY is required when FLIGHT_PROVIDER=serpapi");
  }

  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google_flights");
  url.searchParams.set("departure_id", src);
  url.searchParams.set("arrival_id", dst);
  url.searchParams.set("outbound_date", date);
  url.searchParams.set("currency", "INR");
  url.searchParams.set("type", "2");
  url.searchParams.set("api_key", apiKey);

  const res = await fetch(url, { signal: AbortSignal.timeout(10000), cache: "no-store" });
  if (!res.ok) {
    throw new Error(`SerpApi flights HTTP ${res.status}`);
  }

  const data = (await res.json()) as SerpApiResponse;
  const combined = [...(data.best_flights ?? []), ...(data.other_flights ?? [])];
  const flights: FlightOption[] = combined.slice(0, 12).map((entry) => {
    const first = entry.flights?.[0];
    const last = entry.flights?.[entry.flights.length - 1] ?? first;
    return {
      from: first?.departure_airport?.id ?? src,
      to: last?.arrival_airport?.id ?? dst,
      date,
      airline: first?.airline ?? "Unknown Airline",
      flight_number: first?.flight_number ?? "N/A",
      dep: first?.departure_airport?.time?.slice(-5) ?? "N/A",
      arr: last?.arrival_airport?.time?.slice(-5) ?? "N/A",
      fare_inr: typeof entry.price === "number" ? entry.price : 0,
      note: "Fare on offer (not free seat count)",
      source: "SerpApi (Google Flights)",
      fetched_at: fetched,
    };
  });

  return { source: "SerpApi (Google Flights)", fetched, flights };
}

async function searchDuffelFlights(
  src: string,
  dst: string,
  date: string,
  fetched: string
): Promise<{ source: string; fetched: string; flights: FlightOption[] }> {
  const apiKey = process.env.DUFFEL_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("DUFFEL_API_KEY is required when FLIGHT_PROVIDER=duffel");
  }

  const res = await fetch("https://api.duffel.com/air/offer_requests", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Duffel-Version": "v2",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      data: {
        slices: [{ origin: src, destination: dst, departure_date: date }],
        passengers: [{ type: "adult" }],
        cabin_class: "economy",
      },
    }),
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Duffel offer_requests HTTP ${res.status}`);
  }

  const json = (await res.json()) as { data?: { offers?: DuffelOffer[] } };
  const offers = json.data?.offers ?? [];

  const flights: FlightOption[] = offers.slice(0, 12).map((offer) => {
    const segs = offer.slices?.[0]?.segments ?? [];
    const first = segs[0];
    const last = segs[segs.length - 1] ?? first;
    return {
      from: first?.origin?.iata_code ?? src,
      to: last?.destination?.iata_code ?? dst,
      date,
      airline: first?.operating_carrier?.name ?? first?.marketing_carrier?.name ?? "Unknown Airline",
      flight_number: first?.marketing_carrier_flight_number ?? "N/A",
      dep: first?.departing_at?.slice(11, 16) ?? "N/A",
      arr: last?.arriving_at?.slice(11, 16) ?? "N/A",
      fare_inr: Number(offer.total_amount ?? 0),
      note: `Offer in ${offer.total_currency ?? "INR"} (not free seat count)`,
      source: "Duffel",
      fetched_at: fetched,
    };
  });

  return { source: "Duffel", fetched, flights };
}

/**
 * Single provider adapter for flight fares on offer with route+date caching.
 * Note: Amadeus Self-Service shut down on 17 July 2026; use SerpApi, Duffel, or mock mode.
 */
export async function searchFlights(
  src: string,
  dst: string,
  date: string
): Promise<{ source: string; fetched: string; flights: FlightOption[] }> {
  const provider = (process.env.FLIGHT_PROVIDER ?? "mock").trim().toLowerCase();
  const normalizedSrc = src.trim().toUpperCase();
  const normalizedDst = dst.trim().toUpperCase();
  const normalizedDate = date.trim();

  const cacheKey = `${provider}:${normalizedSrc}:${normalizedDst}:${normalizedDate}`;
  const cached = flightCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  const fetched = new Date().toISOString();

  if (provider === "mock") {
    const filePath = path.join(process.cwd(), "data", "mock", "flights.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const rows = JSON.parse(raw) as Array<Omit<FlightOption, "source" | "fetched_at">>;
    const hits: FlightOption[] = rows
      .filter(
        (f) =>
          f.from.toUpperCase() === normalizedSrc &&
          f.to.toUpperCase() === normalizedDst &&
          f.date === normalizedDate
      )
      .map((f) => ({ ...f, source: "SIMULATED", fetched_at: fetched }));

    const payload = { source: "SIMULATED", fetched, flights: hits };
    flightCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
    return payload;
  }

  if (provider === "serpapi") {
    const payload = await searchSerpApiFlights(normalizedSrc, normalizedDst, normalizedDate, fetched);
    flightCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
    return payload;
  }

  if (provider === "duffel") {
    const payload = await searchDuffelFlights(normalizedSrc, normalizedDst, normalizedDate, fetched);
    flightCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
    return payload;
  }

  throw new Error(
    `Unsupported FLIGHT_PROVIDER="${provider}". Use "mock", "serpapi", or "duffel".`
  );
}
