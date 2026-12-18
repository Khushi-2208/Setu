export type EmbeddingTask = "document" | "query";

export interface Embedder {
    id: string;
    /** Matches below this cosine similarity are treated as "nothing relevant". */
    minScore: number;
    embed(texts: string[], task: EmbeddingTask): Promise<number[][]>;
}

export class GeminiEmbedder implements Embedder {
    readonly id: string;
    // Starting value only. Tune it with your 10 test questions.
    readonly minScore = 0.55;

    constructor(
        private apiKey: string,
        private model = process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001",
        private dimensions = 768, // matches VECTOR(768) in schema.sql
        private fetchFn: typeof fetch = fetch
    ) {
        this.id = `${model}:${dimensions}`;
    }

    async embed(texts: string[], task: EmbeddingTask): Promise<number[][]> {
        const vectors: number[][] = [];
        for (let i = 0; i < texts.length; i += 100) {
            const res = await this.fetchFn(
                `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:batchEmbedContents`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey },
                    body: JSON.stringify({
                        requests: texts.slice(i, i + 100).map((text) => ({
                            model: `models/${this.model}`,
                            content: { parts: [{ text }] },
                            taskType: task === "query" ? "RETRIEVAL_QUERY" : "RETRIEVAL_DOCUMENT",
                            outputDimensionality: this.dimensions,
                        })),
                    }),
                }
            );
            if (!res.ok) throw new Error(`Gemini embeddings ${res.status}: ${await res.text()}`);
            const json = (await res.json()) as { embeddings: { values: number[] }[] };
            vectors.push(...json.embeddings.map((e) => e.values));
        }
        return vectors;
    }
}

/** Offline stand-in that matches on shared words. For development and tests, not for real answers. */
export class KeywordEmbedder implements Embedder {
    readonly id = "keyword-mock:512";
    readonly minScore = 0.12;

    async embed(texts: string[]): Promise<number[][]> {
        return texts.map((text) => {
            const vector = new Array<number>(512).fill(0);
            for (const word of text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []) {
                if (STOP_WORDS.has(word)) continue;
                let h = 0;
                for (const c of word.replace(/(ing|ed|s)$/, "")) h = (h * 31 + c.charCodeAt(0)) >>> 0;
                vector[h % 512] += 1;
            }
            return vector;
        });
    }
}

const STOP_WORDS = new Set(
    "a an and are as at be by can do for from get how i if in is it my of on or the to what when will with".split(" ")
);

export function createEmbedder(): Embedder {
    const key = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    return key ? new GeminiEmbedder(key) : new KeywordEmbedder();
}
