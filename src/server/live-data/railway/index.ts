// import { MockStatusProvider } from "../mock";
// import { LiveDataError, type StatusProvider } from "../types";

// /**
//  * TRAIN_STATUS_PROVIDER = mock (default).
//  * IRCTC and CRIS (NTES) offer no open public API; access needs their authorization. Once you have it,
//  * add a file here that implements StatusProvider and one more case below. Nothing else changes.
//  */
// export function createTrainProvider(env: NodeJS.ProcessEnv = process.env): StatusProvider {
//   switch (env.TRAIN_STATUS_PROVIDER ?? "mock") {
//     case "mock":
//       return new MockStatusProvider("train", { "00000": { state: "delayed", delay_minutes: 360 } });
//     default:
//       throw new LiveDataError(
//         "not_configured",
//         `TRAIN_STATUS_PROVIDER "${env.TRAIN_STATUS_PROVIDER}" has no adapter yet. See src/server/live-data/railway/index.ts.`
//       );
//   }
// }

import { MockStatusProvider } from "../mock";
import { LiveDataError, type StatusProvider } from "../types";
import { RailRadarProvider } from "./railradar";

export function createTrainProvider(env: NodeJS.ProcessEnv = process.env): StatusProvider {
  switch (env.TRAIN_STATUS_PROVIDER ?? "mock") {
    case "mock":
      return new MockStatusProvider("train", { "00000": { state: "delayed", delay_minutes: 360 } });
    case "railradar": {
      if (!env.RAIL_API_KEY) {
        throw new LiveDataError("not_configured", "RAIL_API_KEY is not set");
      }
      return new RailRadarProvider(env.RAIL_API_KEY, env.RAIL_API_BASE_URL || "https://api.railradar.in");
    }
    default:
      throw new LiveDataError(
        "not_configured",
        `TRAIN_STATUS_PROVIDER "${env.TRAIN_STATUS_PROVIDER}" has no adapter yet. See src/server/live-data/railway/index.ts.`
      );
  }
}