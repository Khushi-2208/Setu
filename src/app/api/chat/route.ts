import { NextResponse } from "next/server";
import { z } from "zod";
import { runCopilotChat } from "@/server/agent/copilot";

const chatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  journey_id: z.string().trim().min(1).optional(),
  journeyId: z.string().trim().min(1).optional(),
  language: z.string().trim().min(2).max(12).optional(),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Message is required", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const journeyId = parsed.data.journey_id ?? parsed.data.journeyId;
    const result = await runCopilotChat({
      message: parsed.data.message,
      journeyId,
      language: parsed.data.language,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/chat error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate copilot response" },
      { status: 500 }
    );
  }
}
