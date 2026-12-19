import type { TransportMode } from "@/types/setu";

export interface RuleSourceConfig {
  document_id: string;
  source_name: string;
  url: string;
  transport_mode: TransportMode;
  effective_date: string;
  format?: "pdf" | "html";
}

export interface QdrantRulePayload {
  document_id: string;
  source_name: string;
  url: string;
  transport_mode: TransportMode;
  effective_date: string;
  last_verified: string;
  hash: string;
  embedder_id: string;
  version: number;
  chunk_index: number;
  section: string;
  text: string;
  token_count: number;
}

export interface RuleDocumentStatus {
  document_id: string;
  source_name: string;
  url: string;
  transport_mode: TransportMode;
  effective_date: string;
  last_verified: string;
  hash: string;
  embedder_id: string;
  version: number;
  chunks: number;
  status: "indexed" | "pending" | "preserved_on_error";
  last_error?: string;
}

export interface RuleChangelogEntry {
  id: string;
  document_id: string;
  source_name: string;
  changed_at: string;
  summary: string;
  previous_hash?: string;
  new_hash: string;
  version: number;
  needs_human_review: boolean;
  reviewed: boolean;
}

export interface RulesStateSnapshot {
  last_verified: string;
  documents: Record<string, RuleDocumentStatus>;
  changelog: RuleChangelogEntry[];
}

export interface ChunkedSection {
  chunk_index: number;
  section: string;
  text: string;
  token_count: number;
}
