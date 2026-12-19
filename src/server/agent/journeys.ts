import type { Journey } from "@/types/setu";

/** Extra ticket facts the deadline engine needs. Track 3 can add these columns later. */
export type AgentJourney = Journey & {
    ticket_status?: "confirmed" | "rac" | "waitlist";
    tatkal?: boolean;
    class?: string;
};

export interface JourneyRepository {
    findById(id: string): Promise<AgentJourney | null>;
}

const DEMO_JOURNEYS: AgentJourney[] = [
    {
        id: "demo-train",
        mode: "train",
        number: "00000",
        from: "NDLS",
        to: "PNBE",
        depart_time: "2026-12-20T21:00:00+05:30",
        status: "SIMULATED: delayed about 360 min",
        delay_minutes: 360,
        ticket_status: "confirmed",
        class: "3A",
    },
    {
        id: "demo-flight",
        mode: "flight",
        number: "DA-402",
        from: "DEL",
        to: "PAT",
        depart_time: "2026-12-20T09:15:00+05:30",
        status: "SIMULATED: delayed about 420 min",
        delay_minutes: 420,
    },
];

/** Mock until Track 3 provides a database lookup. */
export const mockJourneyRepository: JourneyRepository = {
    async findById(id) {
        return DEMO_JOURNEYS.find((j) => j.id === id) ?? null;
    },
};
