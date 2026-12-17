/**
 * Rule Document Ingestion Script (Track 4: RAG Knowledge Base)
 *
 * Usage (once tsx or ts-node is added, or compiled):
 *   npx tsx scripts/ingest.ts
 *
 * Pipeline steps (Implementation Guide Section 5):
 * 1. Read curated official URLs from src/server/rag/sources.json (Indian Railways Apr 2026, DGCA Mar 2026, etc.)
 * 2. Extract text using `unpdf` (PDFs) or `cheerio` (HTML pages), preserving headings
 * 3. Split into 300-500 token chunks with metadata: source, url, transport_mode, effective_date, last_verified
 * 4. Compute SHA-256 hash using Node `crypto` and skip unchanged documents
 * 5. Generate embeddings (Gemini or Titan) and upsert into Supabase pgvector (`documents`, `chunks`, `changelog`)
 */
async function main() {
  console.log("Setu RAG ingest stub — Track 4 will implement unpdf/cheerio extraction + pgvector upsert.");
}

main().catch((err) => {
  console.error("Ingest failed:", err);
  process.exit(1);
});
