import type { LlmClient, LlmContent, LlmPart } from "./llm";
import type { AgentTool } from "./tools";

export async function runAgent(options: {
    llm: LlmClient;
    system: string;
    message: string;
    tools: AgentTool[];
    maxSteps?: number;
}): Promise<{ reply: string; toolsUsed: string[] }> {
    const { llm, system, message, tools, maxSteps = 6 } = options;
    const contents: LlmContent[] = [{ role: "user", parts: [{ text: message }] }];
    const toolsUsed: string[] = [];

    for (let step = 1; step <= maxSteps; step++) {
        // The last step forbids tools so the user always gets an answer.
        const turn = await llm.generate({ system, contents, tools, allowTools: step < maxSteps });
        contents.push(turn);
        const calls = turn.parts.filter((p) => p.functionCall);

        if (!calls.length) {
            const reply = turn.parts
                .filter((p) => p.text && !p.thought)
                .map((p) => p.text)
                .join("")
                .trim();
            if (!reply) throw new Error("Model returned an empty reply");
            return { reply, toolsUsed };
        }

        const responses: LlmPart[] = await Promise.all(
            calls.map(async ({ functionCall }) => {
                const { id, name, args } = functionCall!;
                toolsUsed.push(name);
                let response: unknown;
                try {
                    const tool = tools.find((t) => t.name === name);
                    if (!tool) throw new Error(`Unknown tool: ${name}`);
                    response = { result: await tool.execute(args ?? {}) };
                } catch (err) {
                    response = { error: err instanceof Error ? err.message : "Tool failed" };
                }
                return { functionResponse: { id, name, response } };
            })
        );
        contents.push({ role: "user", parts: responses });
    }
    throw new Error("Agent did not finish");
}
