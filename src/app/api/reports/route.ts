import { NextResponse } from "next/server";
import { z } from "zod";
import {
  CROWD_REPORT_MAX_AGE_HOURS,
  CROWD_REPORT_MIN_VISIBLE_VOTES,
  createCrowdReport,
  listVisibleCrowdReports,
  voteCrowdReport,
} from "@/server/db/queries";

const reportSchema = z.object({
  station: z.string().trim().min(1).max(120),
  text: z.string().trim().min(3).max(500),
});

const voteSchema = z.union([
  z.object({
    id: z.string().trim().min(1),
    vote: z.enum(["up", "down"]),
  }),
  z.object({
    id: z.string().trim().min(1),
    delta: z.union([z.literal(1), z.literal(-1)]),
  }),
]);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const station = searchParams.get("station")?.trim() || undefined;
    const rawLimit = Number(searchParams.get("limit") ?? "50");
    const limit = Number.isFinite(rawLimit) ? rawLimit : 50;

    const reports = await listVisibleCrowdReports({ station, limit });

    return NextResponse.json({
      reports,
      filters: {
        max_age_hours: CROWD_REPORT_MAX_AGE_HOURS,
        min_votes: CROWD_REPORT_MIN_VISIBLE_VOTES,
      },
    });
  } catch (error) {
    console.error("GET /api/reports error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch crowd reports" },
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

  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid crowd report", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const report = await createCrowdReport(parsed.data);
    return NextResponse.json(report, { status: 201 });
  } catch (error) {
    console.error("POST /api/reports error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to store crowd report" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const parsed = voteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid vote payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const delta: 1 | -1 =
      "delta" in parsed.data ? parsed.data.delta : parsed.data.vote === "up" ? 1 : -1;

    const updated = await voteCrowdReport(parsed.data.id, delta);
    if (!updated) {
      return NextResponse.json({ error: "Crowd report not found" }, { status: 404 });
    }

    return NextResponse.json({
      ...updated,
      hidden: updated.votes < CROWD_REPORT_MIN_VISIBLE_VOTES,
    });
  } catch (error) {
    console.error("PATCH /api/reports error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update report vote" },
      { status: 500 }
    );
  }
}
