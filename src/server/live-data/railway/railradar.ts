import { z } from "zod";
import { getJson } from "../http";
import {
    LiveDataError,
    normalizeNumber,
    type LiveState,
    type LiveStatus,
    type StatusProvider,
    type StatusQuery,
} from "../types";

const DELAYED_FROM_MINUTES = 15;

const RailRadarStop = z
    .object({
        status: z.string().nullish(),
        platform: z.union([z.string(), z.number()]).nullish(),
        scheduledArrival: z.string().nullish(),
        actualArrival: z.string().nullish(),
        delayArrival: z.number().nullish(),
        provenance: z.string().nullish(),
        isHalt: z.boolean().nullish(),
    })
    .passthrough();

const RailRadarResponse = z.object({
    success: z.boolean().optional(),
    status: z.string().optional(),
    data: z
        .object({
            delay_minutes: z.number().nullish(),
            platform: z.union([z.string(), z.number()]).nullish(),
            note: z.string().nullish(),
            state: z.string().nullish(),
            route: z.array(RailRadarStop).nullish(),
            stops: z.array(RailRadarStop).nullish(),
        })
        .passthrough()
        .nullish(),
    meta: z
        .object({
            timestamp: z.string().nullish(),
            source: z.string().nullish(),
        })
        .passthrough()
        .nullish(),
});

function mapTrainState(rawState: string | null | undefined, delayMinutes: number | undefined): LiveState {
    const s = (rawState ?? "").toLowerCase();
    if (s.includes("cancel")) return "cancelled";
    if (s.includes("divert")) return "diverted";
    if (s.includes("arriv") || s.includes("terminat")) return "arrived";
    if (s.includes("depart") || s.includes("running") || s.includes("active")) {
        return (delayMinutes ?? 0) >= DELAYED_FROM_MINUTES ? "delayed" : "departed";
    }
    if ((delayMinutes ?? 0) >= DELAYED_FROM_MINUTES) return "delayed";
    if (s.includes("sched") || s.includes("upcoming")) return "scheduled";
    return "unknown";
}

export class RailRadarProvider implements StatusProvider {
    readonly name = "RailRadar";

    constructor(
        private apiKey: string,
        private baseUrl = "https://api.railradar.in",
        private fetchFn: typeof fetch = fetch
    ) { }

    async getStatus(query: StatusQuery): Promise<LiveStatus | null> {
        const number = normalizeNumber(query.number);
        const url = `${this.baseUrl.replace(/\/+$/, "")}/v1/trains/${encodeURIComponent(number)}/live?${new URLSearchParams({
            date: query.date,
        })}`;

        const authedFetch: typeof fetch = (input, init) => {
            const headers = new Headers(init?.headers);
            headers.set("X-RailCore-Key", this.apiKey);
            headers.set("Accept", "application/json");
            return this.fetchFn(input, { ...init, headers });
        };

        const raw = await getJson(url, {
            secrets: [this.apiKey],
            fetchFn: authedFetch,
        });

        const parsed = RailRadarResponse.safeParse(raw);
        if (!parsed.success) {
            throw new LiveDataError("provider_error", "RailRadar returned an unexpected response");
        }

        const data = parsed.data.data;
        if (!data) return null;

        const stops = data.stops ?? data.route ?? [];
        const stop =
            stops.find((st) => st.status?.toLowerCase() === "upcoming" && st.isHalt) ??
            stops[0];

        const rawDelay = data.delay_minutes ?? stop?.delayArrival ?? undefined;
        const delayMinutes = rawDelay === undefined ? undefined : Math.max(0, Math.round(rawDelay));
        const platform = data.platform ?? stop?.platform;
        const provenance = stop?.provenance;

        const noteParts: string[] = [];
        if (data.note) noteParts.push(data.note);
        if (platform != null) noteParts.push(`Platform ${platform}`);
        if (stop?.actualArrival) noteParts.push(`ETA ${stop.actualArrival}`);
        if (provenance) noteParts.push(`(${provenance})`);

        return {
            mode: "train",
            number,
            date: query.date,
            state: mapTrainState(data.state ?? stop?.status ?? parsed.data.status, delayMinutes),
            delay_minutes: delayMinutes,
            note: noteParts.length ? noteParts.join(" · ") : undefined,
            source: parsed.data.meta?.source ? `${this.name} (${parsed.data.meta.source})` : this.name,
            simulated: false,
            fetched_at: parsed.data.meta?.timestamp ?? new Date().toISOString(),
        };
    }
}