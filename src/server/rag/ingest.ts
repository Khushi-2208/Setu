import crypto from "node:crypto";
import { chunkRuleDocument, extractHtmlSections, extractPdfSections } from "./chunker";
import { EMBEDDER_ID, embedBatch } from "./embeddings";
import {
  buildChunkPointId,
  deleteDocumentPoints,
  ensureQdrantCollection,
  getQdrantConfig,
  upsertDocumentPoints,
} from "./qdrant";
import {
  getConfiguredRuleSources,
  getHydratedRulesState,
  syncDocumentAndChangelogToSupabase,
  writeRulesState,
} from "./state";
import type {
  QdrantRulePayload,
  RuleChangelogEntry,
  RuleDocumentStatus,
  RuleSourceConfig,
} from "./types";

const FETCH_TIMEOUT_MS = 20000;
const FETCH_USER_AGENT = "Setu-Fog-Journey-Copilot/0.1 (+https://github.com/Khushi-2208/Setu)";

export interface IngestRunSummary {
  checked: number;
  updated: number;
  unchanged: number;
  failed: number;
  preserved: number;
  last_verified: string;
  details: Array<{
    document_id: string;
    outcome: "updated" | "unchanged" | "preserved_on_error" | "failed";
    chunks: number;
    version: number;
    message?: string;
  }>;
}

function sha256Hex(buffer: ArrayBuffer): string {
  return crypto.createHash("sha256").update(Buffer.from(buffer)).digest("hex");
}

function detectFormat(
  source: RuleSourceConfig,
  contentType: string | null,
  buffer: ArrayBuffer
): "pdf" | "html" {
  const bytes = new Uint8Array(buffer.slice(0, 5));
  const magic = String.fromCharCode(...bytes);
  if (magic === "%PDF-") return "pdf";
  if (contentType && /application\/pdf/i.test(contentType)) return "pdf";
  if (source.format === "pdf" && !/text\/html/i.test(contentType ?? "")) return "pdf";
  return "html";
}

function isMajorRuleChange(prevChunks: number, nextChunks: number): boolean {
  if (prevChunks === 0) return false;
  const ratio = Math.abs(nextChunks - prevChunks) / Math.max(prevChunks, 1);
  return ratio >= 0.2;
}

export async function ingestRuleDocuments(options?: {
  force?: boolean;
  documentIds?: string[];
}): Promise<IngestRunSummary> {
  const qdrant = getQdrantConfig();
  if (!qdrant) {
    throw new Error("QDRANT_URL is not configured; cannot run RAG ingestion");
  }

  await ensureQdrantCollection();

  const allSources = getConfiguredRuleSources();
  const sources = options?.documentIds?.length
    ? allSources.filter((s) => options.documentIds!.includes(s.document_id))
    : allSources;

  const state = await getHydratedRulesState();
  const nowIso = new Date().toISOString();

  let updated = 0;
  let unchanged = 0;
  let failed = 0;
  let preserved = 0;
  const details: IngestRunSummary["details"] = [];

  for (const source of sources) {
    const existing = state.documents[source.document_id];

    try {
      const response = await fetch(source.url, {
        headers: {
          "User-Agent": FETCH_USER_AGENT,
          Accept: "application/pdf, text/html, application/xhtml+xml, */*",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }

      const buffer = await response.arrayBuffer();
      const contentHash = sha256Hex(buffer);

      if (
        !options?.force &&
        existing &&
        existing.hash === contentHash &&
        existing.embedder_id === EMBEDDER_ID &&
        existing.chunks > 0
      ) {
        const refreshedDoc: RuleDocumentStatus = {
          ...existing,
          last_verified: nowIso,
          status: "indexed",
          last_error: undefined,
        };
        state.documents[source.document_id] = refreshedDoc;
        unchanged += 1;
        details.push({
          document_id: source.document_id,
          outcome: "unchanged",
          chunks: existing.chunks,
          version: existing.version,
          message: "Hash matched existing Qdrant vectors",
        });
        await syncDocumentAndChangelogToSupabase({ doc: refreshedDoc });
        continue;
      }

      const format = detectFormat(source, response.headers.get("content-type"), buffer);
      const extractedText =
        format === "pdf"
          ? await extractPdfSections(buffer)
          : extractHtmlSections(new TextDecoder("utf-8").decode(buffer));

      if (!extractedText || extractedText.length < 150) {
        throw new Error("Extracted rule text is empty or blocked by portal challenge");
      }

      const chunks = chunkRuleDocument(extractedText, source.source_name);
      if (chunks.length === 0) {
        throw new Error("Document produced 0 text chunks after parsing");
      }

      const embeddings = await embedBatch(
        chunks.map((c) => c.text),
        "RETRIEVAL_DOCUMENT"
      );

      const nextVersion = existing ? existing.version + 1 : 1;
      const points = chunks.map((chunk, idx) => {
        const payload: QdrantRulePayload = {
          document_id: source.document_id,
          source_name: source.source_name,
          url: source.url,
          transport_mode: source.transport_mode,
          effective_date: source.effective_date,
          last_verified: nowIso,
          hash: contentHash,
          embedder_id: EMBEDDER_ID,
          version: nextVersion,
          chunk_index: chunk.chunk_index,
          section: chunk.section,
          text: chunk.text,
          token_count: chunk.token_count,
        };

        return {
          id: buildChunkPointId(source.document_id, chunk.chunk_index),
          vector: embeddings[idx],
          payload,
        };
      });

      // Only replace Qdrant vectors after extraction and embedding have succeeded
      await deleteDocumentPoints(source.document_id);
      await upsertDocumentPoints(points);

      const updatedDoc: RuleDocumentStatus = {
        document_id: source.document_id,
        source_name: source.source_name,
        url: source.url,
        transport_mode: source.transport_mode,
        effective_date: source.effective_date,
        last_verified: nowIso,
        hash: contentHash,
        embedder_id: EMBEDDER_ID,
        version: nextVersion,
        chunks: chunks.length,
        status: "indexed",
      };
      state.documents[source.document_id] = updatedDoc;

      const isUpdate = Boolean(existing?.hash);
      const needsHumanReview = isUpdate && isMajorRuleChange(existing?.chunks ?? 0, chunks.length);
      const changelogEntry: RuleChangelogEntry = {
        id: crypto.randomUUID(),
        document_id: source.document_id,
        source_name: source.source_name,
        changed_at: nowIso,
        summary: isUpdate
          ? `Content hash changed (v${nextVersion}, ${existing?.chunks ?? 0} -> ${chunks.length} chunks).`
          : `Initial ingestion (${chunks.length} chunks indexed in Qdrant).`,
        ...(existing?.hash ? { previous_hash: existing.hash } : {}),
        new_hash: contentHash,
        version: nextVersion,
        needs_human_review: needsHumanReview,
        reviewed: false,
      };
      state.changelog.unshift(changelogEntry);
      state.changelog = state.changelog.slice(0, 100);

      await syncDocumentAndChangelogToSupabase({ doc: updatedDoc, changelogEntry });

      updated += 1;
      details.push({
        document_id: source.document_id,
        outcome: "updated",
        chunks: chunks.length,
        version: nextVersion,
        message: changelogEntry.summary,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Unknown ingestion error";

      if (existing && existing.chunks > 0) {
        // Preserve existing vectors & original last_verified date when upstream fetch fails
        state.documents[source.document_id] = {
          ...existing,
          status: "preserved_on_error",
          last_error: msg,
        };
        preserved += 1;
        details.push({
          document_id: source.document_id,
          outcome: "preserved_on_error",
          chunks: existing.chunks,
          version: existing.version,
          message: `Fetch failed (${msg}); preserved existing indexed copy from ${existing.last_verified}`,
        });
      } else {
        failed += 1;
        details.push({
          document_id: source.document_id,
          outcome: "failed",
          chunks: 0,
          version: 0,
          message: msg,
        });
      }
    }
  }

  const verifiedDates = Object.values(state.documents)
    .map((d) => d.last_verified)
    .filter((d) => d && !Number.isNaN(Date.parse(d)))
    .sort((a, b) => Date.parse(b) - Date.parse(a));

  state.last_verified = verifiedDates[0] || state.last_verified || nowIso;
  await writeRulesState(state);

  return {
    checked: sources.length,
    updated,
    unchanged,
    failed,
    preserved,
    last_verified: state.last_verified,
    details,
  };
}
