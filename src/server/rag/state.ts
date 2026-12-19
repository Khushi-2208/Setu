import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getSupabaseAdminClient } from "@/server/db/client";
import { listIndexedDocumentsFromQdrant } from "./qdrant";
import sourcesConfig from "./sources.json";
import type {
  RuleChangelogEntry,
  RuleDocumentStatus,
  RuleSourceConfig,
  RulesStateSnapshot,
} from "./types";

const MAX_CHANGELOG_ENTRIES = 100;

function getRulesStatePath(): string {
  const custom = process.env.SETU_RULES_STATE_PATH?.trim();
  if (custom) return custom;
  return path.join(os.tmpdir(), "setu-rules-state.json");
}

export function getConfiguredRuleSources(): RuleSourceConfig[] {
  return sourcesConfig as RuleSourceConfig[];
}

export async function readRulesState(): Promise<RulesStateSnapshot> {
  const statePath = getRulesStatePath();
  try {
    const raw = await readFile(statePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<RulesStateSnapshot>;
    return {
      last_verified: parsed.last_verified || "",
      documents: parsed.documents && typeof parsed.documents === "object" ? parsed.documents : {},
      changelog: Array.isArray(parsed.changelog) ? parsed.changelog : [],
    };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      return { last_verified: "", documents: {}, changelog: [] };
    }
    throw error;
  }
}

export async function writeRulesState(state: RulesStateSnapshot): Promise<void> {
  const statePath = getRulesStatePath();
  await mkdir(path.dirname(statePath), { recursive: true });
  const tmpPath = `${statePath}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmpPath, JSON.stringify(state, null, 2), "utf8");
  await rename(tmpPath, statePath);
}

/**
 * Hydrates document verification metadata from live Qdrant payloads + local state
 * so serverless cold starts still show accurate `last_verified` timestamps.
 */
export async function getHydratedRulesState(): Promise<RulesStateSnapshot> {
  const state = await readRulesState();
  let qdrantDocs: RuleDocumentStatus[] = [];

  try {
    qdrantDocs = await listIndexedDocumentsFromQdrant();
  } catch {
    qdrantDocs = [];
  }

  const mergedDocs: Record<string, RuleDocumentStatus> = { ...state.documents };

  for (const qDoc of qdrantDocs) {
    const existing = mergedDocs[qDoc.document_id];
    if (!existing || Date.parse(qDoc.last_verified) >= Date.parse(existing.last_verified || "0")) {
      mergedDocs[qDoc.document_id] = {
        ...existing,
        ...qDoc,
        status: existing?.status === "preserved_on_error" ? "preserved_on_error" : "indexed",
      };
    }
  }

  const timestamps = Object.values(mergedDocs)
    .map((d) => d.last_verified)
    .filter((ts) => ts && !Number.isNaN(Date.parse(ts)))
    .sort((a, b) => Date.parse(b) - Date.parse(a));

  const latestVerified =
    timestamps[0] || state.last_verified || "Not yet ingested — run scripts/ingest.ts";

  return {
    last_verified: latestVerified,
    documents: mergedDocs,
    changelog: state.changelog.slice(0, MAX_CHANGELOG_ENTRIES),
  };
}

export async function syncDocumentAndChangelogToSupabase(params: {
  doc: RuleDocumentStatus;
  changelogEntry?: RuleChangelogEntry;
}): Promise<void> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return;

  try {
    await supabase.from("documents").upsert(
      {
        id: params.doc.document_id,
        source_name: params.doc.source_name,
        url: params.doc.url,
        hash: params.doc.hash,
        last_verified: params.doc.last_verified,
        version: params.doc.version,
      },
      { onConflict: "id" }
    );

    if (params.changelogEntry) {
      await supabase.from("changelog").insert({
        id: params.changelogEntry.id,
        document_id: params.changelogEntry.document_id,
        changed_at: params.changelogEntry.changed_at,
        summary: params.changelogEntry.summary,
        reviewed: params.changelogEntry.reviewed,
      });
    }
  } catch (error) {
    console.warn("Optional Supabase documents/changelog sync skipped:", error);
  }
}
