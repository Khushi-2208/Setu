import type { RuleCitation, TransportMode } from "@/types/setu";
import { createEmbedder, type Embedder } from "./embeddings";
import { ingestAll, type RefreshSummary } from "./ingest";
import sources from "./sources.json";
import { createStore, type RuleStore } from "./store";
import type { SourceDefinition } from "./types";

export interface SearchDeps {
  store: RuleStore;
  embedder: Embedder;
}

const defaults = (): SearchDeps => ({ store: createStore(), embedder: createEmbedder() });

export async function searchRules(
  query: string,
  mode?: TransportMode,
  deps: SearchDeps = defaults()
): Promise<{ last_verified: string; citations: RuleCitation[] }> {
  const [vector] = await deps.embedder.embed([query], "query");
  const hits = await deps.store.search(vector, deps.embedder.id, mode, 4);
  const citations = hits
    .filter((h) => h.score >= deps.embedder.minScore)
    .map(({ document: d, chunk }) => ({
      source_name: d.source_name,
      url: d.url,
      transport_mode: d.transport_mode,
      effective_date: d.effective_date,
      last_verified: d.last_verified,
      snippet: chunk.text,
    }));

  // Report the oldest date among what is cited, so staleness is never hidden.
  const oldest = citations.map((c) => c.last_verified).sort()[0];
  return { last_verified: oldest ?? "No matching official rule ingested", citations };
}

export async function refreshRuleDocuments(deps: SearchDeps = defaults()): Promise<RefreshSummary> {
  return ingestAll(sources as SourceDefinition[], deps);
}

export async function getRulesStatus(deps: SearchDeps = defaults()) {
  const documents = await deps.store.listDocuments();
  return {
    last_verified: documents.map((d) => d.last_verified).sort()[0] ?? "Not yet ingested",
    documents: documents.map(({ chunks, hash: _hash, ...d }) => ({ ...d, chunk_count: chunks.length })),
    changes: (await deps.store.listChanges()).slice(-20).reverse(),
  };
}
