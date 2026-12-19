import { NextResponse } from "next/server";
import { z } from "zod";
import { chat } from "@/server/agent/copilot";

const chatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  journey_id: z.string().max(100).optional(),
});

export async function POST(req: Request) {
  const parsed = chatSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "A message of up to 2000 characters is required" }, { status: 400 });
  }
  return NextResponse.json(await chat(parsed.data.message, parsed.data.journey_id));
}
