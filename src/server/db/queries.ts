import crypto from "node:crypto";
import type { CrowdReport, Journey, TransportMode } from "@/types/setu";
import {
  getStorageMode,
  getSupabaseAdminClient,
  withLocalDb,
  type LocalCrowdReportRecord,
  type LocalJourneyRecord,
  type LocalUserRecord,
  type StorageMode,
} from "./client";

export const DEFAULT_SHARE_TTL_AFTER_DEPART_HOURS = 24;
export const CROWD_REPORT_MAX_AGE_HOURS = 6;
export const CROWD_REPORT_MIN_VISIBLE_VOTES = -2;

export interface DbUser {
  id: string;
  name: string;
  language: string;
  telegram_id?: string;
  family_contact?: string;
}

export interface PersistedJourney extends Journey {
  share_token: string;
  share_expires_at: string;
  created_at?: string;
  storage_mode: StorageMode;
}

export type ShareLookupResult =
  | { status: "found"; journey: PersistedJourney }
  | { status: "expired"; expired_at: string }
  | { status: "not_found" };

export interface CreateJourneyInput {
  user_id?: string;
  user?: {
    name?: string;
    language?: string;
    telegram_id?: string;
    family_contact?: string;
  };
  mode: TransportMode;
  number: string;
  from: string;
  to: string;
  depart_time: string;
  share_ttl_hours?: number;
}

interface SupabaseJourneyRow {
  id: string;
  user_id?: string | null;
  mode: TransportMode;
  number: string;
  origin: string;
  destination: string;
  depart_time: string;
  status?: string | null;
  delay_minutes?: number | null;
  share_token?: string | null;
  share_expires_at?: string | null;
  last_checked?: string | null;
  created_at?: string | null;
}

interface SupabaseCrowdReportRow {
  id: string;
  station: string;
  text: string;
  created_at: string;
  votes: number | null;
}

/**
 * Generates a 256-bit cryptographically random URL-safe share token.
 */
export function generateShareToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

/**
 * Computes share link expiration so links remain valid through the journey
 * and expire after the trip completes (or after a custom TTL when supplied).
 */
export function computeShareExpiresAt(departTimeIso: string, customTtlHours?: number): string {
  const nowMs = Date.now();
  if (typeof customTtlHours === "number" && Number.isFinite(customTtlHours)) {
    return new Date(nowMs + customTtlHours * 60 * 60 * 1000).toISOString();
  }

  const departMs = Date.parse(departTimeIso);
  const ttlMs = DEFAULT_SHARE_TTL_AFTER_DEPART_HOURS * 60 * 60 * 1000;
  const baseMs = Number.isNaN(departMs) ? nowMs : Math.max(departMs, nowMs);
  return new Date(baseMs + ttlMs).toISOString();
}

function mapRowToPersistedJourney(
  row: SupabaseJourneyRow | LocalJourneyRecord,
  mode: StorageMode
): PersistedJourney {
  const fallbackExpiry = computeShareExpiresAt(row.depart_time);
  return {
    id: row.id,
    ...(row.user_id ? { user_id: row.user_id } : {}),
    mode: row.mode,
    number: row.number,
    from: row.origin,
    to: row.destination,
    depart_time: row.depart_time,
    status: row.status || "scheduled",
    delay_minutes: typeof row.delay_minutes === "number" ? row.delay_minutes : 0,
    last_checked: row.last_checked || row.created_at || new Date().toISOString(),
    share_token: row.share_token || "",
    share_expires_at: row.share_expires_at || fallbackExpiry,
    ...(row.created_at ? { created_at: row.created_at } : {}),
    storage_mode: mode,
  };
}

function mapCrowdReportRow(row: SupabaseCrowdReportRow | LocalCrowdReportRecord): CrowdReport {
  return {
    id: row.id,
    station: row.station,
    text: row.text,
    created_at: row.created_at,
    votes: typeof row.votes === "number" ? row.votes : 0,
  };
}

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /column .* does not exist/i.test(error.message ?? "")
  );
}

export async function upsertUser(user: {
  id?: string;
  name: string;
  language?: string;
  telegram_id?: string;
  family_contact?: string;
}): Promise<DbUser> {
  const record: LocalUserRecord = {
    id: user.id?.trim() || crypto.randomUUID(),
    name: user.name.trim(),
    language: user.language?.trim() || "en",
    telegram_id: user.telegram_id?.trim() || null,
    family_contact: user.family_contact?.trim() || null,
  };

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return withLocalDb((db) => {
      const idx = db.users.findIndex((u) => u.id === record.id);
      if (idx >= 0) {
        db.users[idx] = record;
      } else {
        db.users.push(record);
      }
      return {
        mutate: true,
        result: {
          id: record.id,
          name: record.name,
          language: record.language,
          ...(record.telegram_id ? { telegram_id: record.telegram_id } : {}),
          ...(record.family_contact ? { family_contact: record.family_contact } : {}),
        },
      };
    });
  }

  const { error } = await supabase.from("users").upsert(record, { onConflict: "id" });
  if (error) {
    throw new Error(`Failed to persist user: ${error.message}`);
  }

  return {
    id: record.id,
    name: record.name,
    language: record.language,
    ...(record.telegram_id ? { telegram_id: record.telegram_id } : {}),
    ...(record.family_contact ? { family_contact: record.family_contact } : {}),
  };
}

export async function createJourney(input: CreateJourneyInput): Promise<PersistedJourney> {
  const nowIso = new Date().toISOString();
  const id = crypto.randomUUID();
  const shareToken = generateShareToken();
  const shareExpiresAt = computeShareExpiresAt(input.depart_time, input.share_ttl_hours);

  let resolvedUserId = input.user_id?.trim() || undefined;
  if (input.user && (input.user.name || input.user.telegram_id || input.user.family_contact)) {
    const savedUser = await upsertUser({
      id: resolvedUserId,
      name: input.user.name?.trim() || "Traveller",
      language: input.user.language,
      telegram_id: input.user.telegram_id,
      family_contact: input.user.family_contact,
    });
    resolvedUserId = savedUser.id;
  }

  const record: LocalJourneyRecord = {
    id,
    user_id: resolvedUserId || null,
    mode: input.mode,
    number: input.number.trim(),
    origin: input.from.trim(),
    destination: input.to.trim(),
    depart_time: input.depart_time,
    status: "Monitoring initialized (simulated status pending live feed)",
    delay_minutes: 0,
    share_token: shareToken,
    share_expires_at: shareExpiresAt,
    last_checked: nowIso,
    created_at: nowIso,
  };

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return withLocalDb((db) => {
      db.journeys.unshift(record);
      return {
        mutate: true,
        result: mapRowToPersistedJourney(record, "local"),
      };
    });
  }

  const { data, error } = await supabase
    .from("journeys")
    .insert(record)
    .select("*")
    .single<SupabaseJourneyRow>();

  if (!error && data) {
    return mapRowToPersistedJourney(data, "supabase");
  }

  if (isMissingColumnError(error)) {
    // Fallback when remote Supabase table was provisioned with the minimal starter schema
    const baseRecord = {
      id: record.id,
      user_id: record.user_id,
      mode: record.mode,
      number: record.number,
      origin: record.origin,
      destination: record.destination,
      depart_time: record.depart_time,
      status: record.status,
      share_token: record.share_token,
      last_checked: record.last_checked,
    };

    const retry = await supabase
      .from("journeys")
      .insert(baseRecord)
      .select("*")
      .single<SupabaseJourneyRow>();

    if (!retry.error && retry.data) {
      return {
        ...mapRowToPersistedJourney(retry.data, "supabase"),
        share_expires_at: shareExpiresAt,
      };
    }
    throw new Error(`Failed to persist journey: ${retry.error?.message || "Unknown error"}`);
  }

  throw new Error(`Failed to persist journey: ${error?.message || "Unknown error"}`);
}

export async function getJourneyById(id: string): Promise<PersistedJourney | null> {
  const trimmed = id.trim();
  if (!trimmed) return null;

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return withLocalDb((db) => {
      const hit = db.journeys.find((j) => j.id === trimmed);
      return {
        mutate: false,
        result: hit ? mapRowToPersistedJourney(hit, "local") : null,
      };
    });
  }

  const { data, error } = await supabase
    .from("journeys")
    .select("*")
    .eq("id", trimmed)
    .maybeSingle<SupabaseJourneyRow>();

  if (error) {
    throw new Error(`Failed to query journey: ${error.message}`);
  }
  return data ? mapRowToPersistedJourney(data, "supabase") : null;
}

export async function listJourneys(limit = 20): Promise<PersistedJourney[]> {
  const boundedLimit = Math.min(Math.max(limit, 1), 100);
  const supabase = getSupabaseAdminClient();

  if (!supabase) {
    return withLocalDb((db) => ({
      mutate: false,
      result: db.journeys
        .slice(0, boundedLimit)
        .map((row) => mapRowToPersistedJourney(row, "local")),
    }));
  }

  const { data, error } = await supabase
    .from("journeys")
    .select("*")
    .order("last_checked", { ascending: false })
    .limit(boundedLimit);

  if (error) {
    throw new Error(`Failed to list journeys: ${error.message}`);
  }

  return ((data || []) as SupabaseJourneyRow[]).map((row) =>
    mapRowToPersistedJourney(row, "supabase")
  );
}

export async function getJourneyByShareToken(token: string): Promise<ShareLookupResult> {
  const trimmed = token.trim();
  if (!trimmed) {
    return { status: "not_found" };
  }

  const mode = getStorageMode();
  let journey: PersistedJourney | null = null;

  if (mode === "local") {
    journey = await withLocalDb((db) => {
      const hit = db.journeys.find((j) => j.share_token === trimmed);
      return {
        mutate: false,
        result: hit ? mapRowToPersistedJourney(hit, "local") : null,
      };
    });
  } else {
    const supabase = getSupabaseAdminClient()!;
    const { data, error } = await supabase
      .from("journeys")
      .select("*")
      .eq("share_token", trimmed)
      .maybeSingle<SupabaseJourneyRow>();

    if (error) {
      throw new Error(`Failed to look up share token: ${error.message}`);
    }
    if (data) {
      journey = mapRowToPersistedJourney(data, "supabase");
    }
  }

  if (!journey) {
    return { status: "not_found" };
  }

  const expiresMs = Date.parse(journey.share_expires_at);
  if (!Number.isNaN(expiresMs) && Date.now() > expiresMs) {
    return { status: "expired", expired_at: journey.share_expires_at };
  }

  return { status: "found", journey };
}

export async function createCrowdReport(input: {
  station: string;
  text: string;
}): Promise<CrowdReport> {
  const record: LocalCrowdReportRecord = {
    id: crypto.randomUUID(),
    station: input.station.trim(),
    text: input.text.trim(),
    created_at: new Date().toISOString(),
    votes: 0,
  };

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return withLocalDb((db) => {
      db.crowd_reports.unshift(record);
      return {
        mutate: true,
        result: mapCrowdReportRow(record),
      };
    });
  }

  const { data, error } = await supabase
    .from("crowd_reports")
    .insert(record)
    .select("*")
    .single<SupabaseCrowdReportRow>();

  if (error || !data) {
    throw new Error(`Failed to store crowd report: ${error?.message || "Unknown error"}`);
  }

  return mapCrowdReportRow(data);
}

/**
 * Retrieves recent station crowd reports, hiding old reports (older than
 * `maxAgeHours`) and heavily downvoted reports (`votes < minVotes`).
 */
export async function listVisibleCrowdReports(options?: {
  station?: string;
  limit?: number;
  maxAgeHours?: number;
  minVotes?: number;
}): Promise<CrowdReport[]> {
  const limit = Math.min(Math.max(options?.limit ?? 50, 1), 100);
  const maxAgeHours = options?.maxAgeHours ?? CROWD_REPORT_MAX_AGE_HOURS;
  const minVotes = options?.minVotes ?? CROWD_REPORT_MIN_VISIBLE_VOTES;
  const cutoffIso = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000).toISOString();
  const cutoffMs = Date.parse(cutoffIso);
  const stationNeedle = options?.station?.trim().toLowerCase() || "";

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return withLocalDb((db) => {
      const visible = db.crowd_reports
        .filter((row) => {
          const createdMs = Date.parse(row.created_at);
          if (Number.isNaN(createdMs) || createdMs < cutoffMs) return false;
          if (row.votes < minVotes) return false;
          if (stationNeedle && !row.station.toLowerCase().includes(stationNeedle)) return false;
          return true;
        })
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
        .slice(0, limit)
        .map(mapCrowdReportRow);

      return { mutate: false, result: visible };
    });
  }

  let query = supabase
    .from("crowd_reports")
    .select("id, station, text, created_at, votes")
    .gte("created_at", cutoffIso)
    .gte("votes", minVotes)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (stationNeedle) {
    query = query.ilike("station", `%${stationNeedle}%`);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to fetch crowd reports: ${error.message}`);
  }

  return ((data || []) as SupabaseCrowdReportRow[]).map(mapCrowdReportRow);
}

export async function voteCrowdReport(id: string, delta: 1 | -1): Promise<CrowdReport | null> {
  const trimmed = id.trim();
  if (!trimmed) return null;

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return withLocalDb((db) => {
      const hit = db.crowd_reports.find((r) => r.id === trimmed);
      if (!hit) {
        return { mutate: false, result: null };
      }
      hit.votes += delta;
      return { mutate: true, result: mapCrowdReportRow(hit) };
    });
  }

  const { data: existing, error: fetchError } = await supabase
    .from("crowd_reports")
    .select("id, station, text, created_at, votes")
    .eq("id", trimmed)
    .maybeSingle<SupabaseCrowdReportRow>();

  if (fetchError) {
    throw new Error(`Failed to find crowd report: ${fetchError.message}`);
  }
  if (!existing) {
    return null;
  }

  const nextVotes = (existing.votes ?? 0) + delta;
  const { data: updated, error: updateError } = await supabase
    .from("crowd_reports")
    .update({ votes: nextVotes })
    .eq("id", trimmed)
    .select("id, station, text, created_at, votes")
    .single<SupabaseCrowdReportRow>();

  if (updateError || !updated) {
    throw new Error(`Failed to update crowd report votes: ${updateError?.message || "Unknown error"}`);
  }

  return mapCrowdReportRow(updated);
}
