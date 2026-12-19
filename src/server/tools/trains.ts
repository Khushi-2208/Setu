import fs from "node:fs/promises";
import path from "node:path";
import type { TrainOption } from "@/types/setu";

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const trainCache = new Map<
  string,
  { expiresAt: number; payload: { source: string; fetched: string; trains: TrainOption[] } }
>();

/**
 * Single provider adapter for train search with in-memory route+date caching.
 * Defaults to labelled mock mode (`TRAIN_PROVIDER=mock`).
 * Never asks for IRCTC passwords; booking always links out to IRCTC.
 */
export async function searchTrains(
  src: string,
  dst: string,
  date: string,
  cls = "3A"
): Promise<{ source: string; fetched: string; trains: TrainOption[] }> {
  const provider = (process.env.TRAIN_PROVIDER ?? "mock").trim().toLowerCase();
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

  if (provider === "mock") {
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

  throw new Error(
    `Unsupported TRAIN_PROVIDER="${provider}". IRCTC has no open public API — set TRAIN_PROVIDER=mock or add a licensed third-party adapter in src/server/tools/trains.ts.`
  );
}
