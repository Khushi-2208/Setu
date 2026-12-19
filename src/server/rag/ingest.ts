import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { chunkDocument } from "./chunking";
import type { Embedder } from "./embeddings";
import { getExtractor } from "./extractors";
import type { RuleStore } from "./store";
import type { SourceDefinition } from "./types";

export interface IngestDeps {
    store: RuleStore;
    embedder: Embedder;
    load?: (source: SourceDefinition) => Promise<Uint8Array>;
}

export interface RefreshSummary {
    checked: number;
    updated: number;
    failed: number;
    errors: { id: string; error: string }[];
}

export async function loadSource(source: SourceDefinition): Promise<Uint8Array> {
    if (source.file) return fs.readFile(path.join(process.cwd(), source.file));
    const res = await fetch(source.url, {
        headers: { "User-Agent": "SetuRuleBot/0.1" },
        signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${source.url}`);
    return new Uint8Array(await res.arrayBuffer());
}

/** Re-embeds only when the extracted text or the embedding model changed. Returns true if it did. */
async function ingestSource(source: SourceDefinition, deps: IngestDeps): Promise<boolean> {
    const data = await (deps.load ?? loadSource)(source);
    const text = (await (await getExtractor(source.format))(data)).trim();
    // Guards against scanned PDFs and JavaScript-only pages wiping a good copy.
    if (text.length < 200) throw new Error("Too little text extracted (scanned PDF or script-rendered page?)");

    const hash = createHash("sha256").update(text).digest("hex");
    const previous = await deps.store.getDocument(source.id);
    const now = new Date().toISOString();
    const metadata = {
        id: source.id,
        source_name: source.source_name,
        url: source.url,
        transport_mode: source.transport_mode,
        effective_date: source.effective_date,
        last_verified: now,
    };

    if (previous && previous.hash === hash && previous.embedder_id === deps.embedder.id) {
        await deps.store.saveDocument({ ...previous, ...metadata });
        return false;
    }

    const chunks = chunkDocument(text);
    const vectors = await deps.embedder.embed(chunks.map((c) => c.text), "document");
    if (vectors.length !== chunks.length) throw new Error("Embedding count does not match chunk count");

    const version = (previous?.version ?? 0) + 1;
    await deps.store.saveDocument(
        {
            ...metadata,
            hash,
            embedder_id: deps.embedder.id,
            version,
            chunks: chunks.map((c, i) => ({ ...c, embedding: vectors[i] })),
        },
        {
            document_id: source.id,
            changed_at: now,
            summary: previous
                ? `Updated to version ${version} (${previous.chunks.length} -> ${chunks.length} chunks). Needs human review.`
                : `First ingest (${chunks.length} chunks).`,
            reviewed: false,
        }
    );
    return true;
}

/** A failed source keeps its old copy and old last_verified date. */
export async function ingestAll(sources: SourceDefinition[], deps: IngestDeps): Promise<RefreshSummary> {
    const summary: RefreshSummary = { checked: 0, updated: 0, failed: 0, errors: [] };
    for (const source of sources.filter((s) => s.enabled !== false)) {
        summary.checked++;
        try {
            if (await ingestSource(source, deps)) summary.updated++;
        } catch (err) {
            summary.failed++;
            summary.errors.push({ id: source.id, error: err instanceof Error ? err.message : String(err) });
        }
    }
    return summary;
}
