import type { RuleCitation, TransportMode } from "@/types/setu";

/**
 * Track 4 owns official rule ingestion (Indian Railways Apr 2026, DGCA Mar 2026),
 * embedding/vector search (pgvector / Chroma / local), and daily hash-based refresh.
 */
export async function searchRules(
  _query: string,
  _mode?: TransportMode
): Promise<{ last_verified: string; citations: RuleCitation[] }> {
  return {
    last_verified: "Not yet ingested — see src/server/rag/sources.json",
    citations: [],
  };
}

export async function refreshRuleDocuments(): Promise<{
  checked: number;
  updated: number;
  failed: number;
}> {
  // Track 4: fetch curated URLs, compare SHA-256 hashes, re-embed changed docs, log changelog.
  return { checked: 0, updated: 0, failed: 0 };
}
