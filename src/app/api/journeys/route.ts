import { NextResponse } from "next/server";
import { z } from "zod";
import { getStorageMode } from "@/server/db/client";
import { createJourney, getJourneyById, listJourneys } from "@/server/db/queries";

const createJourneySchema = z.object({
  user_id: z.string().min(1).max(120).optional(),
  user: z
    .object({
      name: z.string().min(1).max(120).optional(),
      language: z.string().min(2).max(10).optional(),
      telegram_id: z.string().min(1).max(120).optional(),
      family_contact: z.string().min(1).max(160).optional(),
    })
    .optional(),
  mode: z.enum(["train", "flight", "bus"]),
  number: z.string().trim().min(1).max(60),
  from: z.string().trim().min(1).max(120),
  to: z.string().trim().min(1).max(120),
  depart_time: z.string().trim().min(1).refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "depart_time must be a valid ISO date/time string",
  }),
  share_ttl_hours: z.number().finite().positive().max(168).optional(),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();

    if (id) {
      const journey = await getJourneyById(id);
      if (!journey) {
        return NextResponse.json({ error: "Journey not found" }, { status: 404 });
      }
      return NextResponse.json(journey);
    }

    const rawLimit = Number(searchParams.get("limit") ?? "20");
    const limit = Number.isFinite(rawLimit) ? rawLimit : 20;
    const journeys = await listJourneys(limit);

    return NextResponse.json({
      journeys,
      storage_mode: getStorageMode(),
    });
  } catch (error) {
    console.error("GET /api/journeys error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch journeys" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const parsed = createJourneySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid journey payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const normalizedDepartIso = new Date(parsed.data.depart_time).toISOString();
    const journey = await createJourney({
      ...parsed.data,
      depart_time: normalizedDepartIso,
    });

    return NextResponse.json(journey, { status: 201 });
  } catch (error) {
    console.error("POST /api/journeys error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save journey" },
      { status: 500 }
    );
  }
}

