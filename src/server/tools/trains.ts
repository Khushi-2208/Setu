import fs from "node:fs/promises";
import path from "node:path";
import type { TrainOption } from "@/types/setu";

/**
 * Single provider adapter for train search.
 * Defaults to labelled mock mode (`TRAIN_PROVIDER=mock`).
 * Track 6 owns caching and live third-party provider adapters.
 */
export async function searchTrains(
  src: string,
  dst: string,
  date: string,
  cls = "3A"
): Promise<{ source: string; fetched: string; trains: TrainOption[] }> {
  const provider = process.env.TRAIN_PROVIDER ?? "mock";
  const fetched = new Date().toISOString();

  if (provider === "mock") {
    const filePath = path.join(process.cwd(), "data", "mock", "trains.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const rows = JSON.parse(raw) as Array<Omit<TrainOption, "source" | "fetched_at">>;
    const hits: TrainOption[] = rows
      .filter(
        (t) =>
          t.from.toUpperCase() === src.toUpperCase() &&
          t.to.toUpperCase() === dst.toUpperCase() &&
          t.date === date &&
          t.class.toUpperCase() === cls.toUpperCase()
      )
      .map((t) => ({ ...t, source: "SIMULATED", fetched_at: fetched }));

    return { source: "SIMULATED", fetched, trains: hits };
  }

  throw new Error(`Unsupported TRAIN_PROVIDER="${provider}". Implement adapter in src/server/tools/trains.ts.`);
}
