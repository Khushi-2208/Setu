export const DEFAULT_EMBEDDING_MODEL =
  process.env.GEMINI_EMBEDDING_MODEL?.trim() || "gemini-embedding-001";
export const EMBEDDING_DIMENSIONS = 768;
export const EMBEDDER_ID = `${DEFAULT_EMBEDDING_MODEL}:${EMBEDDING_DIMENSIONS}`;

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const EMBED_TIMEOUT_MS = 15000;

export type EmbeddingTaskType = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

function getGeminiApiKey(): string {
  const key = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  if (!key) {
    throw new Error("GOOGLE_GENERATIVE_AI_API_KEY is not configured");
  }
  return key;
}

export async function embedText(
  text: string,
  taskType: EmbeddingTaskType = "RETRIEVAL_QUERY"
): Promise<number[]> {
  const apiKey = getGeminiApiKey();
  const modelName = DEFAULT_EMBEDDING_MODEL.replace(/^models\//, "");
  const url = `${GEMINI_API_BASE}/models/${encodeURIComponent(modelName)}:embedContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: `models/${modelName}`,
      content: { parts: [{ text }] },
      taskType,
      outputDimensionality: EMBEDDING_DIMENSIONS,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(EMBED_TIMEOUT_MS),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Gemini embedContent failed (HTTP ${res.status}): ${body.slice(0, 200)}`);
  }

  const data = (await res.json()) as { embedding?: { values?: number[] } };
  const values = data.embedding?.values;
  if (!Array.isArray(values) || values.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(
      `Unexpected embedding dimensionality: got ${values?.length ?? 0}, expected ${EMBEDDING_DIMENSIONS}`
    );
  }
  return values;
}

export async function embedBatch(
  texts: string[],
  taskType: EmbeddingTaskType = "RETRIEVAL_DOCUMENT"
): Promise<number[][]> {
  if (texts.length === 0) return [];

  const apiKey = getGeminiApiKey();
  const modelName = DEFAULT_EMBEDDING_MODEL.replace(/^models\//, "");
  const url = `${GEMINI_API_BASE}/models/${encodeURIComponent(modelName)}:batchEmbedContents?key=${encodeURIComponent(apiKey)}`;

  const batchSize = 25;
  const allEmbeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const slice = texts.slice(i, i + batchSize);
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requests: slice.map((text) => ({
          model: `models/${modelName}`,
          content: { parts: [{ text }] },
          taskType,
          outputDimensionality: EMBEDDING_DIMENSIONS,
        })),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(EMBED_TIMEOUT_MS * 2),
    });

    if (!res.ok) {
      // Fallback to sequential single calls if batch endpoint rejects
      for (const item of slice) {
        allEmbeddings.push(await embedText(item, taskType));
      }
      continue;
    }

    const json = (await res.json()) as {
      embeddings?: Array<{ values?: number[] }>;
    };
    const embeddings = json.embeddings ?? [];
    if (embeddings.length !== slice.length) {
      throw new Error("Gemini batchEmbedContents count mismatch");
    }

    for (const emb of embeddings) {
      if (!Array.isArray(emb.values) || emb.values.length !== EMBEDDING_DIMENSIONS) {
        throw new Error("Unexpected embedding vector returned by batchEmbedContents");
      }
      allEmbeddings.push(emb.values);
    }
  }

  return allEmbeddings;
}
