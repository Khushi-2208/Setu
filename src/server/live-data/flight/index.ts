import { MockStatusProvider } from "../mock";
import { LiveDataError, type StatusProvider } from "../types";
import { AviationstackProvider } from "./aviationstack";

/** FLIGHT_STATUS_PROVIDER = mock (default) | aviationstack. To add one, implement StatusProvider and add a case. */
export function createFlightProvider(env: NodeJS.ProcessEnv = process.env): StatusProvider {
  switch (env.FLIGHT_STATUS_PROVIDER ?? "mock") {
    case "mock":
      return new MockStatusProvider("flight", { DA402: { state: "delayed", delay_minutes: 420 } });
    case "aviationstack": {
      if (!env.AVIATIONSTACK_API_KEY) {
        throw new LiveDataError("not_configured", "AVIATIONSTACK_API_KEY is not set");
      }
      return new AviationstackProvider(env.AVIATIONSTACK_API_KEY);
    }
    default:
      throw new LiveDataError("not_configured", `Unknown FLIGHT_STATUS_PROVIDER "${env.FLIGHT_STATUS_PROVIDER}"`);
  }
}
