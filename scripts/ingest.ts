/**
 * Loads rule documents into the local store.
 *   npx tsx scripts/ingest.ts            official sources (src/server/rag/sources.json)
 *   npx tsx scripts/ingest.ts --sample   labelled sample data, for development
 */
import sample from "../src/server/rag/sources.sample.json";
import official from "../src/server/rag/sources.json";
import { createEmbedder } from "../src/server/rag/embeddings";
import { ingestAll } from "../src/server/rag/ingest";
import { createStore } from "../src/server/rag/store";
import type { SourceDefinition } from "../src/server/rag/types";

async function main() {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // No .env.local: the offline keyword embedder is used.
  }

  const useSample = process.argv.includes("--sample");
  const sources = (useSample ? sample : official) as SourceDefinition[];
  const enabled = sources.filter((s) => s.enabled !== false);
  if (!enabled.length) {
    console.log("No enabled sources. See data/rules/README.md, or run with --sample.");
    return;
  }

  const store = createStore();
  // Remove anything outside this list, so sample text never mixes with official rules.
  for (const doc of await store.listDocuments()) {
    if (!enabled.some((s) => s.id === doc.id)) await store.deleteDocument(doc.id);
  }

  const embedder = createEmbedder();
  console.log(`Embedder: ${embedder.id}`);
  const summary = await ingestAll(enabled, { store, embedder });
  console.log(summary);
  if (summary.failed) process.exitCode = 1;
}

main().catch((err) => {
  console.error("Ingest failed:", err);
  process.exit(1);
});
