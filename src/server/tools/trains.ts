import fs from "node:fs/promises";
import path from "node:path";
import type { TrainOption } from "@/types/setu";

export interface TrainSearchResult {
  source: string;
  fetched: string;
  cached: boolean;
  trains: TrainOption[];
  fallback_reason?: string;
}

interface RawMockTrainRow {
  from: string;
  to: string;
  date: string;
  class: string;
  number: string;
  name: string;
  dep: string;
  arr?: string;
  duration?: string;
  available_classes?: string[];
  status: string;
  fare?: number;
  delay_min: number;
}

interface RapidApiTrainRecord {
  train_number?: string;
  train_name?: string;
  from_std?: string;
  to_sta?: string;
  class_type?: string[];
}

interface RapidApiTrainResponse {
  status?: boolean;
  message?: string;
  data?: RapidApiTrainRecord[];
}

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const CACHE_MAX_ENTRIES = 200;
const REQUEST_TIMEOUT_MS = 8000;

interface CacheEntry {
  expiresAt: number;
  result: TrainSearchResult;
}

const trainCache = new Map<string, CacheEntry>();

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

function getCachedTrainResult(key: string): TrainSearchResult | null {
  const entry = trainCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    trainCache.delete(key);
    return null;
  }
  return {
    ...entry.result,
    cached: true,
  };
}

function setCachedTrainResult(key: string, result: TrainSearchResult): void {
  const now = Date.now();
  for (const [existingKey, existingEntry] of trainCache.entries()) {
    if (now > existingEntry.expiresAt) {
      trainCache.delete(existingKey);
    }
  }
  if (trainCache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = trainCache.keys().next().value;
    if (oldestKey !== undefined) {
      trainCache.delete(oldestKey);
    }
  }
  trainCache.set(key, {
    expiresAt: now + CACHE_TTL_MS,
    result,
  });
}

async function loadMockTrains(
  from: string,
  to: string,
  date: string,
  cls: string,
  fetched: string,
  fallbackReason?: string
): Promise<TrainSearchResult> {
  const filePath = path.join(process.cwd(), "data", "mock", "trains.json");
  const raw = await fs.readFile(filePath, "utf-8");
  const rows = JSON.parse(raw) as RawMockTrainRow[];

  const hits: TrainOption[] = rows
    .filter((t) => {
      const routeMatch =
        t.from.toUpperCase() === from &&
        t.to.toUpperCase() === to &&
        t.date === date;
      if (!routeMatch) return false;
      if (cls === "ALL") return true;
      return t.class.toUpperCase() === cls;
    })
    .map((t) => ({
      from: t.from,
      to: t.to,
      date: t.date,
      class: t.class,
      number: t.number,
      name: t.name,
      dep: t.dep,
      ...(t.arr ? { arr: t.arr } : {}),
      status: t.status,
      ...(typeof t.fare === "number" ? { fare: t.fare } : {}),
      delay_min: t.delay_min,
      source: "SIMULATED",
      fetched_at: fetched,
    }));

  return {
    source: "SIMULATED",
    fetched,
    cached: false,
    trains: hits,
    ...(fallbackReason ? { fallback_reason: fallbackReason } : {}),
  };
}

async function fetchRapidApiTrains(
  from: string,
  to: string,
  date: string,
  cls: string,
  fetched: string
): Promise<TrainSearchResult> {
  const apiKey = process.env.RAPIDAPI_KEY?.trim();
  if (!apiKey) {
    throw new Error("RAPIDAPI_KEY is not configured");
  }

  const host = process.env.RAPIDAPI_TRAIN_HOST?.trim() || "irctc1.p.rapidapi.com";
  const url = new URL(`https://${host}/api/v3/trainBetweenStations`);
  url.searchParams.set("fromStationCode", from);
  url.searchParams.set("toStationCode", to);
  url.searchParams.set("dateOfJourney", date);

  const res = await fetch(url, {
    headers: {
      "x-rapidapi-key": apiKey,
      "x-rapidapi-host": host,
      Accept: "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`RapidAPI train provider returned HTTP ${res.status}`);
  }

  const payload = (await res.json()) as RapidApiTrainResponse;
  if (!payload.status || !Array.isArray(payload.data)) {
    throw new Error(payload.message || "Unexpected response from RapidAPI train provider");
  }

  const providerLabel = "RapidAPI IRCTC";
  const trains: TrainOption[] = payload.data
    .filter((item) => {
      if (cls === "ALL") return true;
      if (!Array.isArray(item.class_type) || item.class_type.length === 0) return true;
      return item.class_type.some((c) => c.toUpperCase() === cls);
    })
    .map((item) => ({
      from,
      to,
      date,
      class: cls === "ALL" ? item.class_type?.[0] || "3A" : cls,
      number: String(item.train_number ?? "UNKNOWN"),
      name: String(item.train_name ?? "Train"),
      dep: String(item.from_std ?? "--:--"),
      ...(item.to_sta ? { arr: String(item.to_sta) } : {}),
      status: "Check live seat status on IRCTC",
      delay_min: 0,
      source: providerLabel,
      fetched_at: fetched,
    }));

  return {
    source: providerLabel,
    fetched,
    cached: false,
    trains,
  };
}

/**
 * Single-function adapter for train availability (`TRAIN_PROVIDER`).
 * Supports `mock` (default) and `rapidapi`, with 5-minute route+date caching
 * and automatic fallback to `SIMULATED` mock data when live credentials fail.
 */
export async function searchTrains(
  src: string,
  dst: string,
  date: string,
  cls = "3A"
): Promise<TrainSearchResult> {
  const from = src.trim().toUpperCase();
  const to = dst.trim().toUpperCase();
  const travelDate = date.trim();
  const travelClass = (cls || "3A").trim().toUpperCase();

  if (!from || !to || from === to) {
    throw new Error("Valid distinct origin and destination station codes are required");
  }
  if (!isValidCalendarDate(travelDate)) {
    throw new Error("Invalid travel date; expected YYYY-MM-DD");
  }

  const provider = (process.env.TRAIN_PROVIDER ?? "mock").trim().toLowerCase();
  const cacheKey = `${provider}:${from}:${to}:${travelDate}:${travelClass}`;
  const cached = getCachedTrainResult(cacheKey);
  if (cached) {
    return cached;
  }

  const fetched = new Date().toISOString();
  let result: TrainSearchResult;

  if (provider === "mock") {
    result = await loadMockTrains(from, to, travelDate, travelClass, fetched);
  } else if (provider === "rapidapi") {
    try {
      result = await fetchRapidApiTrains(from, to, travelDate, travelClass, fetched);
    } catch (error) {
      const reason =
        error instanceof Error ? error.message : "Live train provider request failed";
      console.warn("Train provider fallback to SIMULATED:", reason);
      result = await loadMockTrains(
        from,
        to,
        travelDate,
        travelClass,
        fetched,
        `Live provider unavailable (${reason}); showing SIMULATED fallback`
      );
    }
  } else {
    throw new Error(
      `Unsupported TRAIN_PROVIDER="${provider}". Expected "mock" or "rapidapi".`
    );
  }

  setCachedTrainResult(cacheKey, result);
  return result;
}
