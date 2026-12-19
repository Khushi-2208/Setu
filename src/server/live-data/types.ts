export type LiveState =
  | "scheduled"
  | "on_time"
  | "delayed"
  | "departed"
  | "arrived"
  | "cancelled"
  | "diverted"
  | "unknown";

export interface StatusQuery {
  mode: "train" | "flight";
  /** Train number or flight number. Spaces and hyphens are ignored ("6E 2045" = "6E2045"). */
  number: string;
  /** Date of departure in India, YYYY-MM-DD. */
  date: string;
}

export interface LiveStatus {
  mode: StatusQuery["mode"];
  number: string;
  date: string;
  state: LiveState;
  /** Minutes late at departure. Negative never occurs: early is reported as 0. */
  delay_minutes?: number;
  gate?: string;
  terminal?: string;
  note?: string;
  /** "SIMULATED" or the provider's name. */
  source: string;
  simulated: boolean;
  fetched_at: string;
}

export type FailureReason =
  | "not_configured" // no provider or key set up
  | "not_found" // provider has no record of this service
  | "unsupported" // e.g. bus
  | "provider_error"; // network error, rate limit, bad key, unexpected response

export type StatusResult =
  | { ok: true; status: LiveStatus }
  | { ok: false; reason: FailureReason; message: string };

/** One data source. Throws LiveDataError on failure; returns null when the service is simply unknown. */
export interface StatusProvider {
  readonly name: string;
  getStatus(query: StatusQuery): Promise<LiveStatus | null>;
}

export class LiveDataError extends Error {
  constructor(
    readonly reason: FailureReason,
    message: string
  ) {
    super(message);
  }
}

export const normalizeNumber = (value: string) => value.replace(/[\s-]/g, "").toUpperCase();
