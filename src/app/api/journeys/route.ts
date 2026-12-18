import { NextResponse } from "next/server";
import { z } from "zod";

const createJourneySchema = z.object({
  mode: z.enum(["train", "flight", "bus"]),
  number: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  depart_time: z.string().min(1),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = createJourneySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid journey payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  // Track 3: persist in database and generate share_token
  const journey = {
    id: crypto.randomUUID(),
    ...parsed.data,
    status: "SIMULATED: monitoring initialized",
    last_checked: new Date().toISOString(),
  };

  return NextResponse.json(journey, { status: 201 });
}

