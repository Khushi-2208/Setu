/**
 * Deterministic deadline engine. No model, no I/O: every date the user sees comes from here.
 * The rule values come from the team guide and press reports, NOT from official text.
 * Confirm them against the ingested circulars before a real traveller relies on them.
 */
export interface TrainInput {
    mode: "train";
    scheduledDeparture: string; // ISO with offset, at the boarding station
    delayMinutes?: number;
    ticketStatus?: "confirmed" | "rac" | "waitlist";
    tatkal?: boolean;
}

export interface FlightInput {
    mode: "flight";
    scheduledDeparture: string;
    delayMinutes?: number;
    bookedAt?: string;
    bookedDirect?: boolean;
    international?: boolean;
}

export type DeadlineInput = TrainInput | FlightInput | { mode: "bus"; scheduledDeparture: string };

export interface Deadline {
    label: string;
    /** Absent when something applies but has no fixed time. */
    at?: string;
    passed: boolean;
    note: string;
}

const HOUR = 3_600_000;
const CONFIRM = "Confirm on the official site; rule values are not yet verified against official text.";

const formatIst = (time: number) =>
    new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    }).format(time) + " IST";

function parseTime(value: string): number {
    // Without an offset the server's time zone would silently shift every deadline.
    if (!/(Z|[+-]\d{2}:?\d{2})$/.test(value)) throw new Error(`Time needs an offset such as +05:30: ${value}`);
    const time = Date.parse(value);
    if (Number.isNaN(time)) throw new Error(`Invalid time: ${value}`);
    return time;
}

export function calculateDeadlines(input: DeadlineInput, now = new Date()): Deadline[] {
    const departure = parseTime(input.scheduledDeparture);
    const current = now.getTime();
    const deadline = (label: string, time: number, note: string): Deadline => ({
        label: `${label}: before ${formatIst(time)}`,
        at: new Date(time).toISOString(),
        passed: current >= time,
        note,
    });

    if (input.mode === "bus") return [];

    if (input.mode === "flight") {
        const out: Deadline[] = [];
        if ((input.delayMinutes ?? 0) > 360) {
            out.push({
                label: "Delay over 6 hours: ask the airline for an alternative flight or a full refund",
                passed: false,
                note: CONFIRM,
            });
        }
        if (input.bookedAt && input.bookedDirect) {
            const booked = parseTime(input.bookedAt);
            const minimumNotice = (input.international ? 15 : 7) * 24 * HOUR;
            if (departure - booked >= minimumNotice) {
                out.push(deadline("Free cancel or change window (48 hours from booking)", booked + 48 * HOUR, CONFIRM));
            }
        }
        return out;
    }

    const out: Deadline[] = [];
    const delay = input.delayMinutes ?? 0;

    if (delay > 180) {
        const expected = departure + delay * 60_000;
        out.push(
            deadline(
                "Train over 3 hours late, if you will not travel: claim full refund (TDR)",
                expected,
                `Uses the current delay estimate, which can shrink. File as early as you can. Check whether IRCTC now refunds e-tickets automatically. ${CONFIRM}`
            )
        );
    }

    if (input.ticketStatus === "rac" || input.ticketStatus === "waitlist") {
        out.push(deadline("Cancel RAC or waitlisted ticket", departure - HOUR / 2, CONFIRM));
    } else if (input.tatkal) {
        out.push({ label: "Confirmed Tatkal: normally no refund on voluntary cancellation", passed: false, note: CONFIRM });
    } else if (input.ticketStatus === "confirmed") {
        const slabs: [number, string][] = [
            [72, "Cancel with only the flat charge"],
            [24, "Cancel with a 25% deduction"],
            [8, "Cancel with a 50% deduction (no refund after this)"],
        ];
        const next = slabs.find(([hours]) => current < departure - hours * HOUR);
        if (next) out.push(deadline(next[1], departure - next[0] * HOUR, CONFIRM));
        else if (delay <= 180) {
            out.push({ label: "No refund for voluntary cancellation now (under 8 hours)", passed: true, note: CONFIRM });
        }
    }
    return out;
}

/**
 * Convenience helper for the read-only family share route and legacy callers.
 */
export function calculateTdrDeadline(scheduledDepartureIso: string, delayMinutes = 0): string {
    const deadlines = calculateDeadlines({
        mode: "train",
        scheduledDeparture: scheduledDepartureIso,
        delayMinutes: Math.max(delayMinutes, 181),
    });
    if (deadlines.length > 0) {
        return deadlines[0].label;
    }
    return "If the train is over 3 hours late and you will not travel, file TDR before actual departure. Confirm on IRCTC/NTES.";
}
