import { NextResponse } from "next/server";
import { z } from "zod";
import { searchRules } from "@/server/rag/search";

const chatSchema = z.object({
  message: z.string().min(1),
  journey_id: z.string().optional(),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = chatSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 });
  }

  // Track 7: invoke LLM with tool calls + RAG context-only grounding
  const rules = await searchRules(parsed.data.message);

  return NextResponse.json({
    reply:
      "Copilot scaffold active. Connect Gemini/Bedrock + tool calling in src/server/agent/copilot.ts. No official rule chunks ingested yet — verify refund rules on official IRCTC/DGCA portals.",
    citations: rules.citations,
    last_verified: rules.last_verified,
  });
}
