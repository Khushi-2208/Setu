import type { RuleCitation, TransportMode } from "@/types/setu";
import { embedText } from "./embeddings";
import { ingestRuleDocuments, type IngestRunSummary } from "./ingest";
import { getQdrantConfig, queryQdrantRules, scrollAllRulePayloads } from "./qdrant";
import { getConfiguredRuleSources, getHydratedRulesState } from "./state";
import type { QdrantRulePayload, RuleChangelogEntry, RuleDocumentStatus } from "./types";

const MIN_SEMANTIC_SCORE = 0.42;
const DEFAULT_TOP_K = 5;

function tokenizeForKeywordMatch(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3);
}

function buildSnippet(text: string, maxChars = 420): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxChars) return cleaned;
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`;
}

function payloadToCitation(payload: QdrantRulePayload): RuleCitation {
  return {
    source_name: payload.source_name,
    url: payload.url,
    transport_mode: payload.transport_mode,
    effective_date: payload.effective_date,
    last_verified: payload.last_verified,
    snippet: buildSnippet(payload.text),
  };
}

/**
 * Searches indexed official rule chunks in Qdrant (with keyword fallback over
 * Qdrant payloads if embedding fails), filtered by `transport_mode` when provided.
 */
export async function searchRules(
  query: string,
  mode?: TransportMode,
  limit = DEFAULT_TOP_K
): Promise<{
  last_verified: string;
  citations: RuleCitation[];
  matched_chunks: Array<QdrantRulePayload & { score: number }>;
}> {
  const trimmed = query.trim();
  const state = await getHydratedRulesState();

  if (!trimmed || !getQdrantConfig()) {
    return {
      last_verified: state.last_verified,
      citations: [],
      matched_chunks: [],
    };
  }

  try {
    const queryVector = await embedText(trimmed, "RETRIEVAL_QUERY");
    const hits = await queryQdrantRules({
      vector: queryVector,
      mode,
      limit: Math.min(Math.max(limit, 1), 8),
    });

    const filtered = hits.filter((h) => h.score >= MIN_SEMANTIC_SCORE);
    const chosen = filtered.length > 0 ? filtered : hits.slice(0, 3);

    const matchedChunks = chosen.map((h) => ({
      ...h.payload,
      score: Number(h.score.toFixed(4)),
    }));

    const verifiedDates = matchedChunks
      .map((c) => c.last_verified)
      .filter((d) => d && !Number.isNaN(Date.parse(d)))
      .sort((a, b) => Date.parse(b) - Date.parse(a));

    return {
      last_verified: verifiedDates[0] || state.last_verified,
      citations: matchedChunks.map(payloadToCitation),
      matched_chunks: matchedChunks,
    };
  } catch (error) {
    console.warn("Semantic Qdrant search failed, falling back to payload keyword search:", error);

    try {
      const payloads = await scrollAllRulePayloads(250);
      const terms = tokenizeForKeywordMatch(trimmed);
      const scoped = mode ? payloads.filter((p) => p.transport_mode === mode) : payloads;

      const ranked = scoped
        .map((p) => {
          const hay = `${p.source_name} ${p.section} ${p.text}`.toLowerCase();
          const overlap = terms.reduce((acc, term) => (hay.includes(term) ? acc + 1 : acc), 0);
          return { payload: p, score: terms.length > 0 ? overlap / terms.length : 0 };
        })
        .filter((r) => r.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

      const matchedChunks = ranked.map((r) => ({
        ...r.payload,
        score: Number(r.score.toFixed(4)),
      }));

      return {
        last_verified: state.last_verified,
        citations: matchedChunks.map(payloadToCitation),
        matched_chunks: matchedChunks,
      };
    } catch {
      return {
        last_verified: state.last_verified,
        citations: [],
        matched_chunks: [],
      };
    }
  }
}

export async function refreshRuleDocuments(options?: {
  force?: boolean;
}): Promise<IngestRunSummary> {
  return ingestRuleDocuments({ force: options?.force });
}

export async function getRulesStatusSummary(): Promise<{
  last_verified: string;
  vector_store: "qdrant" | "unconfigured";
  collection: string;
  documents: RuleDocumentStatus[];
  changelog: RuleChangelogEntry[];
}> {
  const qdrant = getQdrantConfig();
  const state = await getHydratedRulesState();
  const configuredSources = getConfiguredRuleSources();

  const mergedDocuments: RuleDocumentStatus[] = configuredSources.map((src) => {
    const indexed = state.documents[src.document_id];
    if (indexed) return indexed;
    return {
      document_id: src.document_id,
      source_name: src.source_name,
      url: src.url,
      transport_mode: src.transport_mode,
      effective_date: src.effective_date,
      last_verified: "Not yet ingested",
      hash: "",
      embedder_id: "gemini-embedding-001:768",
      version: 0,
      chunks: 0,
      status: "pending",
    };
  });

  // Include any indexed Qdrant docs that aren't in sources.json
  for (const doc of Object.values(state.documents)) {
    if (!mergedDocuments.some((d) => d.document_id === doc.document_id)) {
      mergedDocuments.push(doc);
    }
  }

  return {
    last_verified: state.last_verified,
    vector_store: qdrant ? "qdrant" : "unconfigured",
    collection: qdrant?.collection ?? "setu_rules",
    documents: mergedDocuments,
    changelog: state.changelog,
  };
}
