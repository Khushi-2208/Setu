import { NextResponse } from "next/server";
import { z } from "zod";

const reportSchema = z.object({
  station: z.string().min(1),
  text: z.string().min(3).max(500),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = reportSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid crowd report" }, { status: 400 });
  }

  // Track 3: persist crowd report in DB
  return NextResponse.json(
    {
      id: crypto.randomUUID(),
      ...parsed.data,
      created_at: new Date().toISOString(),
      votes: 0,
    },
    { status: 201 }
  );
}
