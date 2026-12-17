import fs from "node:fs/promises";
import path from "node:path";
import type { FlightOption } from "@/types/setu";

/**
 * Single provider adapter for flight fares on offer.
 * Note: Amadeus Self-Service shut down on 17 July 2026; use SerpApi, Duffel, or mock mode.
 * Track 6 owns live adapters and route/date caching.
 */
export async function searchFlights(
  src: string,
  dst: string,
  date: string
): Promise<{ source: string; fetched: string; flights: FlightOption[] }> {
  const provider = process.env.FLIGHT_PROVIDER ?? "mock";
  const fetched = new Date().toISOString();

  if (provider === "mock") {
    const filePath = path.join(process.cwd(), "data", "mock", "flights.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const rows = JSON.parse(raw) as Array<Omit<FlightOption, "source" | "fetched_at">>;
    const hits: FlightOption[] = rows
      .filter(
        (f) =>
          f.from.toUpperCase() === src.toUpperCase() &&
          f.to.toUpperCase() === dst.toUpperCase() &&
          f.date === date
      )
      .map((f) => ({ ...f, source: "SIMULATED", fetched_at: fetched }));

    return { source: "SIMULATED", fetched, flights: hits };
  }

  throw new Error(`Unsupported FLIGHT_PROVIDER="${provider}". Implement adapter in src/server/tools/flights.ts.`);
}
