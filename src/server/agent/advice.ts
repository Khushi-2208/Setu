/** Full recommendation built in code (no model), so the same inputs always give the same advice. */
import type { JourneyAdvice, RecommendationAction } from "@/types/setu";
import { calculateDeadlines } from "./deadlines";
import type { AgentJourney } from "./journeys";
import type { AgentServices } from "./services";

const istDate = (iso: string) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(iso));

async function findAlternatives(journey: AgentJourney, services: AgentServices, now: Date): Promise<string[]> {
    const date = istDate(journey.depart_time);
    const notDeparted = (dep: string) => Date.parse(`${date}T${dep}:00+05:30`) > now.getTime();
    if (journey.mode === "train") {
        const { trains } = await services.searchTrains(journey.from, journey.to, date, journey.class);
        return trains
            .filter((t) => t.number !== journey.number && /^available/i.test(t.status) && notDeparted(t.dep))
            .map((t) => `${t.name} (${t.number}) at ${t.dep}: ${t.status} [${t.source}]`);
    }
    if (journey.mode === "flight") {
        const { flights } = await services.searchFlights(journey.from, journey.to, date);
        return flights
            .filter((f) => f.flight_number !== journey.number && notDeparted(f.dep))
            .map((f) => `${f.airline} ${f.flight_number} at ${f.dep}, fare Rs ${f.fare_inr} [${f.source}]`);
    }
    return [];
}

export async function buildAdvice(
    journey: AgentJourney,
    services: AgentServices,
    now = new Date()
): Promise<JourneyAdvice> {
    const delay = journey.delay_minutes;
    const query =
        journey.mode === "train"
            ? "train late more than 3 hours full refund TDR cancellation"
            : journey.mode === "flight"
                ? "flight delayed refund or alternative flight"
                : "bus cancellation refund";

    // A failing provider must not take down the whole advice screen.
    const [fog, rules, alternatives] = await Promise.all([
        services.getFogRisk(journey.from),
        services.searchRules(query, journey.mode).catch(() => ({ citations: [] })),
        findAlternatives(journey, services, now).catch(() => null),
    ]);

    const deadlines = calculateDeadlines(
        {
            mode: journey.mode,
            scheduledDeparture: journey.depart_time,
            delayMinutes: delay,
            ticketStatus: journey.ticket_status,
            tatkal: journey.tatkal,
        },
        now
    );

    const severe = (journey.mode === "train" && (delay ?? 0) > 180) || (journey.mode === "flight" && (delay ?? 0) > 360);
    // Never auto-recommends "cancel": the guide says not until the refund effect is confirmed.
    const action: RecommendationAction = severe && alternatives?.length ? "rebook" : "wait";
    const next = deadlines.find((d) => !d.passed);

    const checklist = [
        ...(alternatives === null
            ? ["Alternatives could not be checked. Look on the official booking site."]
            : alternatives.length
                ? alternatives.slice(0, 3).map((a) => `Alternative: ${a}`)
                : ["No available alternative found in current data."]),
        ...deadlines.map((d) => `${d.label}. ${d.note}`),
        "Check the live running status on the official site.",
        "Ask station or airport staff about restrooms and waiting rooms.",
        journey.mode === "train" ? "Railway helpline: 139. Emergency: 112." : "Emergency: 112.",
    ];

    return {
        journey,
        situation:
            delay === undefined
                ? `No delay information for ${journey.number}.`
                : `${journey.number} (${journey.from} to ${journey.to}) is about ${delay} minutes late.`,
        outlook: `Fog risk ${fog.score} of 1 at ${fog.place}: ${fog.reasons.join(", ") || "no major factors"}. Source: ${fog.source}.`,
        action,
        deadline: next?.label,
        checklist,
        citations: rules.citations,
        fog_risk: fog,
        is_simulated: fog.source === "SIMULATED" || journey.status.startsWith("SIMULATED"),
    };
}
