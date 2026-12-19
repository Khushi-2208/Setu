/**
 * Minimal Gemini client. Model turns are stored and resent exactly as received, which keeps the
 * thought signatures that Gemini requires for tool calls. Swap providers by implementing LlmClient.
 */
import type { AgentTool } from "./tools";

export interface LlmPart {
    text?: string;
    thought?: boolean;
    thoughtSignature?: string;
    functionCall?: { id?: string; name: string; args?: unknown };
    functionResponse?: { id?: string; name: string; response: unknown };
}

export interface LlmContent {
    role: "user" | "model";
    parts: LlmPart[];
}

export interface LlmRequest {
    system: string;
    contents: LlmContent[];
    tools: AgentTool[];
    allowTools: boolean;
}

export interface LlmClient {
    generate(request: LlmRequest): Promise<LlmContent>;
}

export class GeminiClient implements LlmClient {
    constructor(
        private apiKey: string,
        private model = process.env.GEMINI_MODEL || "gemini-3.8-flash",
        private fetchFn: typeof fetch = fetch
    ) { }

    async generate({ system, contents, tools, allowTools }: LlmRequest): Promise<LlmContent> {
        const res = await this.fetchFn(
            `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey },
                signal: AbortSignal.timeout(60_000),
                body: JSON.stringify({
                    systemInstruction: { parts: [{ text: system }] },
                    contents,
                    tools: [
                        {
                            functionDeclarations: tools.map(({ name, description, parameters }) => ({
                                name,
                                description,
                                parameters,
                            })),
                        },
                    ],
                    toolConfig: { functionCallingConfig: { mode: allowTools ? "AUTO" : "NONE" } },
                }),
            }
        );
        if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
        const json = (await res.json()) as { candidates?: { content?: LlmContent }[] };
        const content = json.candidates?.[0]?.content;
        if (!content?.parts?.length) throw new Error("Gemini returned no content");
        return content;
    }
}
