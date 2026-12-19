import { TtlCache } from "./cache";
import { createFlightProvider } from "./flight";
import { createTrainProvider } from "./railway";
import { LiveDataError, type StatusProvider, type StatusQuery, type StatusResult } from "./types";

export type { LiveState, LiveStatus, StatusQuery, StatusResult } from "./types";

export interface LiveData {
  getJourneyStatus(query: StatusQuery): Promise<StatusResult>;
}

export interface LiveDataOptions {
  /** Lazy, so a missing key fails one lookup instead of the whole app. */
  providers?: { train: () => StatusProvider; flight: () => StatusProvider };
  cache?: TtlCache<StatusResult>;
  /** How long a result is reused. Failures are never cached. */
  foundTtlMs?: number;
  notFoundTtlMs?: number;
}

export function createLiveData(options: LiveDataOptions = {}): LiveData {
  const providers = options.providers ?? { train: createTrainProvider, flight: createFlightProvider };
  const cache = options.cache ?? new TtlCache<StatusResult>();
  const { foundTtlMs = 5 * 60_000, notFoundTtlMs = 60_000 } = options;

  return {
    async getJourneyStatus(query) {
      if (query.mode !== "train" && query.mode !== "flight") {
        return { ok: false, reason: "unsupported", message: `No live status for mode "${String(query.mode)}"` };
      }
      const key = `${query.mode}:${query.number.replace(/[\s-]/g, "").toUpperCase()}:${query.date}`;
      const cached = cache.get(key);
      if (cached) return cached;

      try {
        const status = await providers[query.mode]().getStatus(query);
        const result: StatusResult = status
          ? { ok: true, status }
          : { ok: false, reason: "not_found", message: `No live record found for ${query.number} on ${query.date}` };
        cache.set(key, result, status ? foundTtlMs : notFoundTtlMs);
        return result;
      } catch (err) {
        if (err instanceof LiveDataError) return { ok: false, reason: err.reason, message: err.message };
        return { ok: false, reason: "provider_error", message: "Live status lookup failed" };
      }
    },
  };
}

/** Shared instance, so the cache is shared across requests. */
export const liveData = createLiveData();
