import { z } from "zod";
import { getJson } from "../http";
import { LiveDataError, normalizeNumber, type LiveState, type LiveStatus, type StatusProvider, type StatusQuery } from "../types";

/** Delays under this many minutes are reported as on time. */
const DELAYED_FROM_MINUTES = 15;

const Leg = z
  .object({
    scheduled: z.string().nullish(),
    estimated: z.string().nullish(),
    actual: z.string().nullish(),
    delay: z.number().nullish(),
    gate: z.string().nullish(),
    terminal: z.string().nullish(),
  })
  .nullish();

const Row = z.object({
  flight_date: z.string().nullish(),
  flight_status: z.string().nullish(),
  departure: Leg,
  flight: z.object({ iata: z.string().nullish() }).nullish(),
});

const ErrorBody = z.object({ error: z.object({ code: z.string().optional(), message: z.string().optional() }) });
const Body = z.object({ data: z.array(z.unknown()) });

const minutesBetween = (later: string, earlier: string): number | undefined => {
  const a = Date.parse(later);
  const b = Date.parse(earlier);
  if (Number.isNaN(a) || Number.isNaN(b)) return undefined;
  return Math.round((a - b) / 60_000);
};

function stateOf(status: string | null | undefined, delay: number | undefined): LiveState {
  switch (status) {
    case "cancelled":
      return "cancelled";
    case "diverted":
      return "diverted";
    case "landed":
      return "arrived";
    case "active":
      return "departed";
    case "scheduled":
      return (delay ?? 0) >= DELAYED_FROM_MINUTES ? "delayed" : "on_time";
    default:
      return "unknown";
  }
}

/**
 * Aviationstack real-time flights (https://aviationstack.com).
 * Free plan: 100 requests per month, non-commercial use, current flights only.
 * Only differences between times are used, so a wrong time-zone label on the provider's side cancels out.
 * UNVERIFIED against live responses: run it once with your key and compare with the airline's site.
 */
export class AviationstackProvider implements StatusProvider {
  readonly name = "Aviationstack";

  constructor(
    private apiKey: string,
    private fetchFn: typeof fetch = fetch
  ) {}

  async getStatus(query: StatusQuery): Promise<LiveStatus | null> {
    const number = normalizeNumber(query.number);
    const url = `https://api.aviationstack.com/v1/flights?${new URLSearchParams({
      access_key: this.apiKey,
      flight_iata: number,
    })}`;

    const json = await getJson(url, { secrets: [this.apiKey], fetchFn: this.fetchFn });

    const failure = ErrorBody.safeParse(json);
    if (failure.success) {
      throw new LiveDataError("provider_error", `Aviationstack: ${failure.data.error.message ?? failure.data.error.code ?? "error"}`);
    }
    const body = Body.safeParse(json);
    if (!body.success) throw new LiveDataError("provider_error", "Aviationstack returned an unexpected response");

    const rows = body.data.data.flatMap((row) => {
      const parsed = Row.safeParse(row);
      return parsed.success ? [parsed.data] : [];
    });
    // The free plan lists current flights only, so the date has to match what the traveller asked for.
    const match = rows.find((r) => r.flight_date === query.date);
    if (!match) return null;

    const dep = match.departure;
    let delay = dep?.delay ?? undefined;
    if (delay === undefined && dep?.estimated && dep.scheduled) delay = minutesBetween(dep.estimated, dep.scheduled);

    return {
      mode: "flight",
      number,
      date: query.date,
      state: stateOf(match.flight_status, delay),
      delay_minutes: delay === undefined ? undefined : Math.max(0, delay),
      gate: dep?.gate ?? undefined,
      terminal: dep?.terminal ?? undefined,
      note: match.flight_status === "incident" ? "The provider reports an incident for this flight." : undefined,
      source: this.name,
      simulated: false,
      fetched_at: new Date().toISOString(),
    };
  }
}
