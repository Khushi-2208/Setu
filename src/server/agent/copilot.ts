import type { RuleCitation } from "@/types/setu";
export { calculateTdrDeadline } from "./deadlines";
import { mockJourneyRepository, type JourneyRepository } from "./journeys";
import { GeminiClient, type LlmClient } from "./llm";
import { runAgent } from "./orchestrator";
import { SETU_SYSTEM_PROMPT } from "./prompts";
import { defaultServices, type AgentServices } from "./services";
import { createTools } from "./tools";

export interface CopilotDeps {
  services: AgentServices;
  journeys: JourneyRepository;
  llm: LlmClient | null;
}

function defaultDeps(): CopilotDeps {
  const key = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  return { services: defaultServices, journeys: mockJourneyRepository, llm: key ? new GeminiClient(key) : null };
}

export async function chat(message: string, journeyId?: string, deps: CopilotDeps = defaultDeps()) {
  const journey = journeyId ? await deps.journeys.findById(journeyId) : null;
  const citations = new Map<string, RuleCitation>();
  const collect = (found: RuleCitation[]) => found.forEach((c) => citations.set(c.url + c.snippet, c));
  const respond = (reply: string, toolsUsed: string[]) => {
    const list = [...citations.values()];
    const lastVerified = list.map((c) => c.last_verified).sort()[0] ?? "No matching official rule ingested";
    return { reply, citations: list, last_verified: lastVerified, tools_used: toolsUsed };
  };

  if (deps.llm) {
    const context = [
      `Current time: ${new Date().toISOString()}`,
      journey ? `User's saved journey: ${JSON.stringify(journey)}` : "No saved journey is attached.",
      `User message: ${message}`,
    ].join("\n");
    try {
      const { reply, toolsUsed } = await runAgent({
        llm: deps.llm,
        system: SETU_SYSTEM_PROMPT,
        message: context,
        tools: createTools(deps.services, collect),
      });
      return respond(reply, toolsUsed);
    } catch (err) {
      console.error("Agent failed, falling back to rule search:", err);
    }
  }

  // No key or model failure: show retrieved text only, never a made-up answer.
  const found = await deps.services.searchRules(message, journey?.mode);
  collect(found.citations);
  const reply = found.citations.length
    ? `The AI assistant is unavailable. Closest rule text found (verify on the official site):\n\n${found.citations[0].snippet}`
    : "The AI assistant is unavailable and no matching rule was found. Check IRCTC or DGCA directly. Railway helpline: 139.";
  return respond(reply, []);
}
