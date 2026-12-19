import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export type StorageMode = "supabase" | "local";

export interface LocalUserRecord {
  id: string;
  name: string;
  language: string;
  telegram_id?: string | null;
  family_contact?: string | null;
}

export interface LocalJourneyRecord {
  id: string;
  user_id?: string | null;
  mode: "train" | "flight" | "bus";
  number: string;
  origin: string;
  destination: string;
  depart_time: string;
  status: string;
  delay_minutes: number;
  share_token: string;
  share_expires_at: string;
  last_checked: string;
  created_at: string;
}

export interface LocalCrowdReportRecord {
  id: string;
  station: string;
  text: string;
  created_at: string;
  votes: number;
}

export interface LocalDatabaseSnapshot {
  users: LocalUserRecord[];
  journeys: LocalJourneyRecord[];
  crowd_reports: LocalCrowdReportRecord[];
}

export interface DatabaseHealthStatus {
  mode: StorageMode;
  connected: boolean;
  error?: string;
}

const EMPTY_LOCAL_DB: LocalDatabaseSnapshot = {
  users: [],
  journeys: [],
  crowd_reports: [],
};

let cachedSupabaseClient: { url: string; key: string; client: SupabaseClient } | null = null;
let localWriteQueue: Promise<unknown> = Promise.resolve();

function getLocalDbPath(): string {
  const custom = process.env.SETU_LOCAL_DB_PATH?.trim();
  if (custom) return custom;
  return path.join(os.tmpdir(), "setu-local-db.json");
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Returns a cached Supabase admin client when `SUPABASE_URL` and
 * `SUPABASE_SERVICE_ROLE_KEY` are configured; otherwise returns `null` so
 * callers cleanly use the zero-setup local persistence store.
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim();

  if (!url || !key || !isValidHttpUrl(url)) {
    return null;
  }

  if (cachedSupabaseClient && cachedSupabaseClient.url === url && cachedSupabaseClient.key === key) {
    return cachedSupabaseClient.client;
  }

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  cachedSupabaseClient = { url, key, client };
  return client;
}

export function getStorageMode(): StorageMode {
  return getSupabaseAdminClient() ? "supabase" : "local";
}

async function readLocalDbUnlocked(): Promise<LocalDatabaseSnapshot> {
  const dbPath = getLocalDbPath();
  try {
    const raw = await readFile(dbPath, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalDatabaseSnapshot>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      journeys: Array.isArray(parsed.journeys) ? parsed.journeys : [],
      crowd_reports: Array.isArray(parsed.crowd_reports) ? parsed.crowd_reports : [],
    };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      return {
        users: [...EMPTY_LOCAL_DB.users],
        journeys: [...EMPTY_LOCAL_DB.journeys],
        crowd_reports: [...EMPTY_LOCAL_DB.crowd_reports],
      };
    }
    throw error;
  }
}

async function writeLocalDbUnlocked(snapshot: LocalDatabaseSnapshot): Promise<void> {
  const dbPath = getLocalDbPath();
  const dir = path.dirname(dbPath);
  await mkdir(dir, { recursive: true });

  const tmpPath = `${dbPath}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmpPath, JSON.stringify(snapshot, null, 2), "utf8");
  await rename(tmpPath, dbPath);
}

/**
 * Serializes local database read/write operations to prevent lost updates
 * under concurrent API requests.
 */
export async function withLocalDb<T>(
  operation: (db: LocalDatabaseSnapshot) => { result: T; mutate?: boolean } | Promise<{ result: T; mutate?: boolean }>
): Promise<T> {
  const run = localWriteQueue.then(async () => {
    const db = await readLocalDbUnlocked();
    const { result, mutate = false } = await operation(db);
    if (mutate) {
      await writeLocalDbUnlocked(db);
    }
    return result;
  });

  // Keep queue alive even if a single operation rejects
  localWriteQueue = run.catch(() => undefined);
  return run;
}

export async function checkDatabaseHealth(): Promise<DatabaseHealthStatus> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    try {
      await withLocalDb((db) => ({ result: db.journeys.length, mutate: false }));
      return { mode: "local", connected: true };
    } catch (error) {
      return {
        mode: "local",
        connected: false,
        error: error instanceof Error ? error.message : "Local store unavailable",
      };
    }
  }

  try {
    const { error } = await supabase
      .from("journeys")
      .select("id", { count: "exact", head: true });

    if (error) {
      return {
        mode: "supabase",
        connected: false,
        error: error.message,
      };
    }

    return { mode: "supabase", connected: true };
  } catch (error) {
    return {
      mode: "supabase",
      connected: false,
      error: error instanceof Error ? error.message : "Supabase connection failed",
    };
  }
}
