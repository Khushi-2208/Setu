import crypto from "node:crypto";
import type { TransportMode } from "@/types/setu";
import { EMBEDDING_DIMENSIONS } from "./embeddings";
import type { QdrantRulePayload, RuleDocumentStatus } from "./types";

const QDRANT_TIMEOUT_MS = 12000;

export interface QdrantConfig {
  url: string;
  apiKey: string;
  collection: string;
}

export interface QdrantSearchHit {
  id: string;
  score: number;
  payload: QdrantRulePayload;
}

export function getQdrantConfig(): QdrantConfig | null {
  const url = process.env.QDRANT_URL?.trim().replace(/\/+$/, "");
  const apiKey = process.env.QDRANT_API_KEY?.trim() ?? "";
  const collection = process.env.QDRANT_COLLECTION?.trim() || "setu_rules";

  if (!url) return null;
  return { url, apiKey, collection };
}

async function qdrantFetch<T>(
  config: QdrantConfig,
  endpointPath: string,
  init?: RequestInit
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(config.apiKey ? { "api-key": config.apiKey } : {}),
    ...(init?.headers as Record<string, string> | undefined),
  };

  const res = await fetch(`${config.url}${endpointPath}`, {
    ...init,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(QDRANT_TIMEOUT_MS),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Qdrant ${endpointPath} failed (HTTP ${res.status}): ${body.slice(0, 200)}`);
  }

  return (await res.json()) as T;
}

/**
 * Generates deterministic UUIDv5-style point IDs from (document_id, chunk_index)
 * so repeated upserts remain idempotent.
 */
export function buildChunkPointId(documentId: string, chunkIndex: number): string {
  const hash = crypto
    .createHash("sha256")
    .update(`${documentId}::${chunkIndex}`)
    .digest("hex");
  // Format as UUID v5-compatible string
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `5${hash.slice(13, 16)}`,
    `a${hash.slice(17, 20)}`,
    hash.slice(20, 32),
  ].join("-");
}

export async function ensureQdrantCollection(): Promise<void> {
  const config = getQdrantConfig();
  if (!config) {
    throw new Error("QDRANT_URL is not configured");
  }

  try {
    await qdrantFetch(config, `/collections/${encodeURIComponent(config.collection)}`);
  } catch {
    await qdrantFetch(config, `/collections/${encodeURIComponent(config.collection)}`, {
      method: "PUT",
      body: JSON.stringify({
        vectors: {
          size: EMBEDDING_DIMENSIONS,
          distance: "Cosine",
        },
      }),
    });
  }

  // Ensure keyword payload indexes exist for filtered retrieval & deletes
  for (const field of ["transport_mode", "document_id", "embedder_id"]) {
    await qdrantFetch(
      config,
      `/collections/${encodeURIComponent(config.collection)}/index`,
      {
        method: "PUT",
        body: JSON.stringify({ field_name: field, field_schema: "keyword" }),
      }
    ).catch(() => undefined);
  }
}

export async function deleteDocumentPoints(documentId: string): Promise<void> {
  const config = getQdrantConfig();
  if (!config) return;

  await qdrantFetch(
    config,
    `/collections/${encodeURIComponent(config.collection)}/points/delete?wait=true`,
    {
      method: "POST",
      body: JSON.stringify({
        filter: {
          must: [{ key: "document_id", match: { value: documentId } }],
        },
      }),
    }
  );
}

export async function upsertDocumentPoints(
  points: Array<{ id: string; vector: number[]; payload: QdrantRulePayload }>
): Promise<void> {
  if (points.length === 0) return;
  const config = getQdrantConfig();
  if (!config) {
    throw new Error("QDRANT_URL is not configured");
  }

  const batchSize = 50;
  for (let i = 0; i < points.length; i += batchSize) {
    const batch = points.slice(i, i + batchSize);
    await qdrantFetch(
      config,
      `/collections/${encodeURIComponent(config.collection)}/points?wait=true`,
      {
        method: "PUT",
        body: JSON.stringify({ points: batch }),
      }
    );
  }
}

export async function queryQdrantRules(params: {
  vector: number[];
  mode?: TransportMode;
  limit?: number;
}): Promise<QdrantSearchHit[]> {
  const config = getQdrantConfig();
  if (!config) {
    return [];
  }

  const limit = Math.min(Math.max(params.limit ?? 5, 1), 15);
  const filter = params.mode
    ? { must: [{ key: "transport_mode", match: { value: params.mode } }] }
    : undefined;

  const response = await qdrantFetch<{
    result?: {
      points?: Array<{ id: string; score: number; payload?: QdrantRulePayload }>;
    };
  }>(config, `/collections/${encodeURIComponent(config.collection)}/points/query`, {
    method: "POST",
    body: JSON.stringify({
      query: params.vector,
      ...(filter ? { filter } : {}),
      limit,
      with_payload: true,
      with_vector: false,
    }),
  });

  const points = response.result?.points ?? [];
  return points
    .filter((p): p is { id: string; score: number; payload: QdrantRulePayload } => Boolean(p.payload))
    .map((p) => ({
      id: String(p.id),
      score: p.score,
      payload: p.payload,
    }));
}

export async function listIndexedDocumentsFromQdrant(): Promise<RuleDocumentStatus[]> {
  const config = getQdrantConfig();
  if (!config) return [];

  const docs = new Map<string, RuleDocumentStatus>();
  let offset: string | number | null = null;

  interface QdrantScrollPage {
    result?: {
      points?: Array<{ id: string; payload?: Partial<QdrantRulePayload> }>;
      next_page_offset?: string | number | null;
    };
  }

  do {
    const res: QdrantScrollPage = await qdrantFetch<QdrantScrollPage>(
      config,
      `/collections/${encodeURIComponent(config.collection)}/points/scroll`,
      {
        method: "POST",
        body: JSON.stringify({
          limit: 100,
          ...(offset !== null ? { offset } : {}),
          with_payload: true,
          with_vector: false,
        }),
      }
    );

    for (const pt of res.result?.points ?? []) {
      const pl = pt.payload;
      if (!pl?.document_id) continue;

      const existing = docs.get(pl.document_id);
      if (existing) {
        existing.chunks += 1;
        continue;
      }

      docs.set(pl.document_id, {
        document_id: pl.document_id,
        source_name: pl.source_name || pl.document_id,
        url: pl.url || "",
        transport_mode: pl.transport_mode || "train",
        effective_date: pl.effective_date || "unknown",
        last_verified: pl.last_verified || new Date().toISOString(),
        hash: pl.hash || "",
        embedder_id: pl.embedder_id || "gemini-embedding-001:768",
        version: typeof pl.version === "number" ? pl.version : 1,
        chunks: 1,
        status: "indexed",
      });
    }

    offset = res.result?.next_page_offset ?? null;
  } while (offset !== null && offset !== undefined);

  return Array.from(docs.values());
}

export async function scrollAllRulePayloads(limit = 200): Promise<QdrantRulePayload[]> {
  const config = getQdrantConfig();
  if (!config) return [];

  const res = await qdrantFetch<{
    result?: {
      points?: Array<{ payload?: QdrantRulePayload }>;
    };
  }>(config, `/collections/${encodeURIComponent(config.collection)}/points/scroll`, {
    method: "POST",
    body: JSON.stringify({
      limit,
      with_payload: true,
      with_vector: false,
    }),
  });

  return (res.result?.points ?? [])
    .map((p) => p.payload)
    .filter((p): p is QdrantRulePayload => Boolean(p));
}
