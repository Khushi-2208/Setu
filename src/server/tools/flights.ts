import fs from "node:fs/promises";
import path from "node:path";
import type { FlightOption } from "@/types/setu";

export interface FlightSearchResult {
  source: string;
  fetched: string;
  cached: boolean;
  flights: FlightOption[];
  fallback_reason?: string;
}

interface RawMockFlightRow {
  from: string;
  to: string;
  date: string;
  airline: string;
  flight_number: string;
  dep: string;
  arr: string;
  duration?: string;
  stops?: number;
  fare_inr: number;
  currency?: string;
  note: string;
}

interface SerpApiFlightLeg {
  airline?: string;
  flight_number?: string;
  departure_airport?: { time?: string };
  arrival_airport?: { time?: string };
}

interface SerpApiFlightGroup {
  flights?: SerpApiFlightLeg[];
  total_duration?: number;
  price?: number;
}

interface SerpApiFlightsResponse {
  error?: string;
  best_flights?: SerpApiFlightGroup[];
  other_flights?: SerpApiFlightGroup[];
}

interface DuffelSegment {
  departing_at?: string;
  arriving_at?: string;
  operating_carrier?: { name?: string; iata_code?: string };
  marketing_carrier?: { name?: string; iata_code?: string };
  marketing_carrier_flight_number?: string;
}

interface DuffelOffer {
  total_amount?: string;
  total_currency?: string;
  slices?: Array<{
    duration?: string;
    segments?: DuffelSegment[];
  }>;
}

interface DuffelOfferRequestResponse {
  data?: {
    offers?: DuffelOffer[];
  };
  errors?: Array<{ message?: string }>;
}

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const CACHE_MAX_ENTRIES = 200;
const REQUEST_TIMEOUT_MS = 10000;

interface CacheEntry {
  expiresAt: number;
  result: FlightSearchResult;
}

const flightCache = new Map<string, CacheEntry>();

function isValidCalendarDate(dateStr: string): boolean {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

function getCachedFlightResult(key: string): FlightSearchResult | null {
  const entry = flightCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    flightCache.delete(key);
    return null;
  }
  return {
    ...entry.result,
    cached: true,
  };
}

function setCachedFlightResult(key: string, result: FlightSearchResult): void {
  const now = Date.now();
  for (const [existingKey, existingEntry] of flightCache.entries()) {
    if (now > existingEntry.expiresAt) {
      flightCache.delete(existingKey);
    }
  }
  if (flightCache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = flightCache.keys().next().value;
    if (oldestKey !== undefined) {
      flightCache.delete(oldestKey);
    }
  }
  flightCache.set(key, {
    expiresAt: now + CACHE_TTL_MS,
    result,
  });
}

function extractTimePart(isoOrTime?: string): string {
  if (!isoOrTime) return "--:--";
  const match = isoOrTime.match(/(\d{2}:\d{2})/);
  return match ? match[1] : isoOrTime;
}

async function loadMockFlights(
  from: string,
  to: string,
  date: string,
  fetched: string,
  fallbackReason?: string
): Promise<FlightSearchResult> {
  const filePath = path.join(process.cwd(), "data", "mock", "flights.json");
  const raw = await fs.readFile(filePath, "utf-8");
  const rows = JSON.parse(raw) as RawMockFlightRow[];

  const hits: FlightOption[] = rows
    .filter(
      (f) =>
        f.from.toUpperCase() === from &&
        f.to.toUpperCase() === to &&
        f.date === date
    )
    .map((f) => ({
      from: f.from,
      to: f.to,
      date: f.date,
      airline: f.airline,
      flight_number: f.flight_number,
      dep: f.dep,
      arr: f.arr,
      fare_inr: f.fare_inr,
      note: f.note,
      source: "SIMULATED",
      fetched_at: fetched,
    }));

  return {
    source: "SIMULATED",
    fetched,
    cached: false,
    flights: hits,
    ...(fallbackReason ? { fallback_reason: fallbackReason } : {}),
  };
}

async function fetchSerpApiFlights(
  from: string,
  to: string,
  date: string,
  fetched: string
): Promise<FlightSearchResult> {
  const apiKey = process.env.SERPAPI_KEY?.trim();
  if (!apiKey) {
    throw new Error("SERPAPI_KEY is not configured");
  }

  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google_flights");
  url.searchParams.set("departure_id", from);
  url.searchParams.set("arrival_id", to);
  url.searchParams.set("outbound_date", date);
  url.searchParams.set("type", "2");
  url.searchParams.set("currency", "INR");
  url.searchParams.set("hl", "en");
  url.searchParams.set("api_key", apiKey);

  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`SerpApi returned HTTP ${res.status}`);
  }

  const data = (await res.json()) as SerpApiFlightsResponse;
  if (data.error) {
    throw new Error(data.error);
  }

  const groups = [...(data.best_flights ?? []), ...(data.other_flights ?? [])];
  const providerLabel = "SerpApi Google Flights";

  const flights: FlightOption[] = groups
    .filter((g) => Array.isArray(g.flights) && g.flights.length > 0)
    .slice(0, 15)
    .map((group) => {
      const legs = group.flights!;
      const firstLeg = legs[0];
      const lastLeg = legs[legs.length - 1];
      const stops = Math.max(0, legs.length - 1);
      const stopText = stops === 0 ? "Nonstop" : `${stops} stop${stops > 1 ? "s" : ""}`;

      return {
        from,
        to,
        date,
        airline: firstLeg.airline || "Airline",
        flight_number: firstLeg.flight_number || "N/A",
        dep: extractTimePart(firstLeg.departure_airport?.time),
        arr: extractTimePart(lastLeg.arrival_airport?.time),
        fare_inr: typeof group.price === "number" ? Math.round(group.price) : 0,
        note: `${stopText} • Fares on offer via SerpApi (seat count unavailable)`,
        source: providerLabel,
        fetched_at: fetched,
      };
    });

  return {
    source: providerLabel,
    fetched,
    cached: false,
    flights,
  };
}

async function fetchDuffelFlights(
  from: string,
  to: string,
  date: string,
  fetched: string
): Promise<FlightSearchResult> {
  const apiKey = process.env.DUFFEL_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("DUFFEL_API_KEY is not configured");
  }

  const res = await fetch(
    "https://api.duffel.com/air/offer_requests?return_offers=true",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Duffel-Version": "v2",
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        data: {
          slices: [{ origin: from, destination: to, departure_date: date }],
          passengers: [{ type: "adult" }],
          cabin_class: "economy",
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    }
  );

  const payload = (await res.json()) as DuffelOfferRequestResponse;
  if (!res.ok || payload.errors?.length) {
    const errMsg = payload.errors?.[0]?.message || `Duffel returned HTTP ${res.status}`;
    throw new Error(errMsg);
  }

  const offers = payload.data?.offers ?? [];
  const providerLabel = "Duffel";

  const flights: FlightOption[] = offers
    .filter((offer) => (offer.slices?.[0]?.segments?.length ?? 0) > 0)
    .slice(0, 15)
    .map((offer) => {
      const segments = offer.slices![0].segments!;
      const firstSeg = segments[0];
      const lastSeg = segments[segments.length - 1];
      const stops = Math.max(0, segments.length - 1);
      const stopText = stops === 0 ? "Nonstop" : `${stops} stop${stops > 1 ? "s" : ""}`;
      const carrierCode =
        firstSeg.marketing_carrier?.iata_code ||
        firstSeg.operating_carrier?.iata_code ||
        "";
      const flightNum = firstSeg.marketing_carrier_flight_number || "";
      const currency = offer.total_currency || "INR";
      const amount = Number(offer.total_amount ?? 0);

      return {
        from,
        to,
        date,
        airline:
          firstSeg.operating_carrier?.name ||
          firstSeg.marketing_carrier?.name ||
          "Airline",
        flight_number: carrierCode && flightNum ? `${carrierCode}-${flightNum}` : flightNum || "N/A",
        dep: extractTimePart(firstSeg.departing_at),
        arr: extractTimePart(lastSeg.arriving_at),
        fare_inr: Number.isFinite(amount) ? Math.round(amount) : 0,
        note: `${stopText} • Fares on offer (${currency}, seat count unavailable)`,
        source: providerLabel,
        fetched_at: fetched,
      };
    });

  return {
    source: providerLabel,
    fetched,
    cached: false,
    flights,
  };
}

/**
 * Single-function adapter for flight fares on offer (`FLIGHT_PROVIDER`).
 * Amadeus Self-Service shut down on 17 July 2026; supports `mock` (default), `serpapi`,
 * and `duffel`, with 5-minute route+date caching and automatic fallback to `SIMULATED`.
 */
export async function searchFlights(
  src: string,
  dst: string,
  date: string
): Promise<FlightSearchResult> {
  const from = src.trim().toUpperCase();
  const to = dst.trim().toUpperCase();
  const travelDate = date.trim();

  if (!from || !to || from === to) {
    throw new Error("Valid distinct origin and destination airport codes are required");
  }
  if (!isValidCalendarDate(travelDate)) {
    throw new Error("Invalid travel date; expected YYYY-MM-DD");
  }

  const provider = (process.env.FLIGHT_PROVIDER ?? "mock").trim().toLowerCase();
  const cacheKey = `${provider}:${from}:${to}:${travelDate}`;
  const cached = getCachedFlightResult(cacheKey);
  if (cached) {
    return cached;
  }

  const fetched = new Date().toISOString();
  let result: FlightSearchResult;

  if (provider === "mock") {
    result = await loadMockFlights(from, to, travelDate, fetched);
  } else if (provider === "serpapi" || provider === "duffel") {
    try {
      result =
        provider === "serpapi"
          ? await fetchSerpApiFlights(from, to, travelDate, fetched)
          : await fetchDuffelFlights(from, to, travelDate, fetched);
    } catch (error) {
      const reason =
        error instanceof Error ? error.message : "Live flight provider request failed";
      console.warn(`Flight provider (${provider}) fallback to SIMULATED:`, reason);
      result = await loadMockFlights(
        from,
        to,
        travelDate,
        fetched,
        `Live provider unavailable (${reason}); showing SIMULATED fallback`
      );
    }
  } else {
    throw new Error(
      `Unsupported FLIGHT_PROVIDER="${provider}". Expected "mock", "serpapi", or "duffel".`
    );
  }

  setCachedFlightResult(cacheKey, result);
  return result;
}
