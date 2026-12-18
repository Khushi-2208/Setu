import { z } from "zod";
import type { RuleCitation } from "@/types/setu";
import { calculateDeadlines } from "./deadlines";
import type { AgentServices } from "./services";

export interface AgentTool {
    name: string;
    description: string;
    /** JSON Schema shown to the model. */
    parameters: Record<string, unknown>;
    /** Validates the model's arguments, then runs. */
    execute(args: unknown): Promise<unknown>;
}

function tool<T extends z.ZodRawShape>(
    name: string,
    description: string,
    shape: T,
    execute: (args: z.infer<z.ZodObject<T>>) => Promise<unknown>
): AgentTool {
    const schema = z.object(shape);
    const properties: Record<string, unknown> = {};
    const required: string[] = [];
    for (const [key, field] of Object.entries(shape) as [string, z.ZodTypeAny][]) {
        const inner = field instanceof z.ZodOptional ? field.unwrap() : field;
        if (inner === field) required.push(key);
        const type = inner instanceof z.ZodNumber ? "number" : inner instanceof z.ZodBoolean ? "boolean" : "string";
        properties[key] = inner instanceof z.ZodEnum ? { type, enum: inner.options } : { type };
    }
    return {
        name,
        description,
        parameters: { type: "object", properties, required },
        execute: (args) => execute(schema.parse(args)),
    };
}

const place = z.string().min(1);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export function createTools(services: AgentServices, onCitations: (c: RuleCitation[]) => void): AgentTool[] {
    return [
        tool(
            "search_rules",
            "Search official refund and passenger-rights rules. Call before stating any rule. Query in English.",
            { query: z.string().min(3), mode: z.enum(["train", "flight", "bus"]).optional() },
            async ({ query, mode }) => {
                const result = await services.searchRules(query, mode);
                onCitations(result.citations);
                return result;
            }
        ),
        tool(
            "calculate_deadlines",
            "Compute refund deadlines. Never work out a deadline yourself. Times are ISO 8601 with offset (+05:30). Leave out unknown facts; do not guess them.",
            {
                mode: z.enum(["train", "flight", "bus"]),
                scheduledDeparture: z.string(),
                delayMinutes: z.number().optional(),
                ticketStatus: z.enum(["confirmed", "rac", "waitlist"]).optional(),
                tatkal: z.boolean().optional(),
                bookedAt: z.string().optional(),
                bookedDirect: z.boolean().optional(),
                international: z.boolean().optional(),
            },
            async (args) => ({ deadlines: calculateDeadlines(args) })
        ),
        tool(
            "get_live_status",
            "Fetch current live status, delay, cancellation, or gate/terminal for a train or flight on YYYY-MM-DD.",
            {
                mode: z.enum(["train", "flight"]),
                number: z.string().min(1),
                date,
            },
            (query) => services.getLiveStatus(query)
        ),
        tool("get_fog_risk", "Fog risk score and reasons for a place.", { place }, ({ place }) =>
            services.getFogRisk(place)
        ),
        tool(
            "search_trains",
            "Train availability between station codes on a date (YYYY-MM-DD).",
            { from: place, to: place, date, class: z.string().optional() },
            (a) => services.searchTrains(a.from, a.to, a.date, a.class)
        ),
        tool(
            "search_flights",
            "Flight fares between airport codes on a date (YYYY-MM-DD).",
            { from: place, to: place, date },
            (a) => services.searchFlights(a.from, a.to, a.date)
        ),
        tool("plan_routes", "Ranked road routes with fog and traffic notes.", { from: place, to: place }, async (a) => ({
            routes: await services.planRoutes(a.from, a.to),
            warning: "SIMULATED sample route data.",
        })),
        tool(
            "find_nearby",
            "Restrooms, pharmacy, food or taxi near a place. An empty list means no data.",
            { place, type: z.string().optional() },
            (a) => services.findNearby(a.place, a.type)
        ),
    ];
}
