import type { TransportMode } from "@/types/setu";

export interface SourceDefinition {
    id: string;
    source_name: string;
    url: string;
    transport_mode: TransportMode;
    /** "unknown" until someone confirms it from the document itself. */
    effective_date: string;
    format: "pdf" | "docx" | "html" | "text";
    /** Repo-relative path to a manually downloaded copy. Used instead of fetching `url`. */
    file?: string;
    enabled?: boolean;
}

export interface Chunk {
    chunk_index: number;
    section: string;
    text: string;
    token_count: number;
}

export interface StoredChunk extends Chunk {
    embedding: number[];
}

export interface StoredDocument {
    id: string;
    source_name: string;
    url: string;
    transport_mode: TransportMode;
    effective_date: string;
    last_verified: string;
    hash: string;
    /** Which embedding model produced the vectors. Vectors from different models are not comparable. */
    embedder_id: string;
    version: number;
    chunks: StoredChunk[];
}

export interface ChangelogEntry {
    document_id: string;
    changed_at: string;
    summary: string;
    reviewed: boolean;
}
