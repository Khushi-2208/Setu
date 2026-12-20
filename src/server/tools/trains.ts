import fs from "node:fs/promises";
import path from "node:path";
import type { TrainOption } from "@/types/setu";

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const trainCache = new Map<
  string,
  { expiresAt: number; payload: { source: string; fetched: string; trains: TrainOption[] } }
>();
const stationTrainsCache = new Map<
  string,
  { expiresAt: number; entries: RailRadarStationTrain[] }
>();

interface RailRadarStationTrain {
  train: {
    number: string;
    name: string;
    type?: string;
    source?: { code?: string; name?: string };
    destination?: { code?: string; name?: string };
    runDays?: string[];
  };
  stop: {
    sequence?: number;
    arrival?: string | null;
    departure?: string | null;
    arrivalDay?: number;
    departureDay?: number;
    distance?: number;
    stopType?: string;
  };
}

interface RailRadarStationResponse {
  success?: boolean;
  data?: {
    trains?: RailRadarStationTrain[];
  };
}

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

async function fetchStationTrains(code: string): Promise<RailRadarStationTrain[]> {
  const cached = stationTrainsCache.get(code);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.entries;
  }

  const apiKey = process.env.RAIL_API_KEY?.trim();
  const baseUrl = (process.env.RAIL_API_BASE_URL?.trim() || "https://api.railradar.in").replace(
    /\/+$/,
    ""
  );
  if (!apiKey) {
    throw new Error("RAIL_API_KEY is missing in .env");
  }

  const res = await fetch(`${baseUrl}/v1/stations/${encodeURIComponent(code)}/trains`, {
    headers: {
      "X-API-Key": apiKey,
      Accept: "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) {
    throw new Error(`RailRadar station lookup failed for ${code} (HTTP ${res.status})`);
  }

  const data = (await res.json()) as RailRadarStationResponse;
  const entries = data.data?.trains ?? [];
  stationTrainsCache.set(code, { expiresAt: Date.now() + CACHE_TTL_MS, entries });
  return entries;
}

async function searchRailRadarTrains(
  src: string,
  dst: string,
  date: string,
  cls: string,
  fetched: string
): Promise<{ source: string; fetched: string; trains: TrainOption[] }> {
  const [srcEntries, dstEntries] = await Promise.all([
    fetchStationTrains(src),
    fetchStationTrains(dst),
  ]);

  const dstMap = new Map<string, RailRadarStationTrain>();
  for (const item of dstEntries) {
    if (item.train?.number) {
      dstMap.set(item.train.number, item);
    }
  }

  const parsedDate = Date.parse(`${date}T00:00:00+05:30`);
  const dayKey = Number.isNaN(parsedDate) ? null : WEEKDAYS[new Date(parsedDate).getDay()];

  const matches: Array<{ opt: TrainOption; depSort: string }> = [];

  for (const srcItem of srcEntries) {
    const num = srcItem.train?.number;
    if (!num) continue;
    const dstItem = dstMap.get(num);
    if (!dstItem) continue;

    // Ensure train runs in the requested direction (src -> dst)
    const srcDist = srcItem.stop?.distance ?? -1;
    const dstDist = dstItem.stop?.distance ?? -1;
    const srcSeq = srcItem.stop?.sequence ?? -1;
    const dstSeq = dstItem.stop?.sequence ?? -1;

    const goesForward =
      srcDist >= 0 && dstDist >= 0 && dstDist !== srcDist
        ? dstDist > srcDist
        : dstSeq > srcSeq;
    if (!goesForward) continue;

    // Filter by operating day if available
    const runDays = srcItem.train.runDays;
    if (dayKey && Array.isArray(runDays) && runDays.length > 0) {
      const normalizedDays = runDays.map((d) => d.slice(0, 3).toLowerCase());
      if (!normalizedDays.includes(dayKey)) continue;
    }

    const depTime = srcItem.stop?.departure || srcItem.stop?.arrival || "—";
    const arrTime = dstItem.stop?.arrival || dstItem.stop?.departure || "—";

    matches.push({
      depSort: depTime,
      opt: {
        from: src,
        to: dst,
        date,
        class: cls,
        number: num,
        name: srcItem.train.name || `Train ${num}`,
        dep: depTime,
        arr: arrTime,
        status: `${srcItem.train.type || "Express"} · Check seat on IRCTC`,
        delay_min: 0,
        source: "RailRadar (Live)",
        fetched_at: fetched,
      },
    });
  }

  matches.sort((a, b) => a.depSort.localeCompare(b.depSort));
  return {
    source: "RailRadar (Live)",
    fetched,
    trains: matches.slice(0, 40).map((m) => m.opt),
  };
}

/**
 * Single provider adapter for train search with in-memory route+date caching.
 * Uses live RailRadar station intersection when `TRAIN_PROVIDER=railradar` (or RAIL_API_KEY is set),
 * with explicit fallback to labelled `SIMULATED` mock data.
 * Never asks for IRCTC passwords; booking always links out to IRCTC.
 */
export async function searchTrains(
  src: string,
  dst: string,
  date: string,
  cls = "3A"
): Promise<{ source: string; fetched: string; trains: TrainOption[] }> {
  const configured = (process.env.TRAIN_PROVIDER ?? "").trim().toLowerCase();
  const provider = configured || (process.env.RAIL_API_KEY?.trim() ? "railradar" : "mock");

  const normalizedSrc = src.trim().toUpperCase();
  const normalizedDst = dst.trim().toUpperCase();
  const normalizedDate = date.trim();
  const normalizedCls = cls.trim().toUpperCase();

  const cacheKey = `${provider}:${normalizedSrc}:${normalizedDst}:${normalizedDate}:${normalizedCls}`;
  const cached = trainCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  const fetched = new Date().toISOString();

  if (provider === "railradar") {
    try {
      const payload = await searchRailRadarTrains(
        normalizedSrc,
        normalizedDst,
        normalizedDate,
        normalizedCls,
        fetched
      );
      trainCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
      return payload;
    } catch (err) {
      console.warn("RailRadar live search failed, falling back to simulated dataset:", err);
      // Fall through to mock mode clearly labelled as SIMULATED
    }
  }

  const filePath = path.join(process.cwd(), "data", "mock", "trains.json");
  const raw = await fs.readFile(filePath, "utf-8");
  const rows = JSON.parse(raw) as Array<Omit<TrainOption, "source" | "fetched_at">>;
  const hits: TrainOption[] = rows
    .filter(
      (t) =>
        t.from.toUpperCase() === normalizedSrc &&
        t.to.toUpperCase() === normalizedDst &&
        t.date === normalizedDate &&
        t.class.toUpperCase() === normalizedCls
    )
    .map((t) => ({ ...t, source: "SIMULATED", fetched_at: fetched }));

  const payload = { source: "SIMULATED", fetched, trains: hits };
  trainCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
  return payload;
}
