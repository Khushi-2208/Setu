import { normalizeNumber, type LiveStatus, type StatusProvider, type StatusQuery } from "./types";

interface MockEntry {
  state: LiveStatus["state"];
  delay_minutes?: number;
}

/** Fixed, clearly labelled demo data. Unknown numbers are "not found", never invented. */
export class MockStatusProvider implements StatusProvider {
  readonly name = "SIMULATED";

  constructor(
    private mode: StatusQuery["mode"],
    private entries: Record<string, MockEntry>
  ) {}

  async getStatus(query: StatusQuery): Promise<LiveStatus | null> {
    const entry = this.entries[normalizeNumber(query.number)];
    if (!entry || query.mode !== this.mode) return null;
    return {
      mode: this.mode,
      number: normalizeNumber(query.number),
      date: query.date,
      ...entry,
      note: "Demo data, not a real status.",
      source: "SIMULATED",
      simulated: true,
      fetched_at: new Date().toISOString(),
    };
  }
}
