-- Setu Database Schema (Implementation Guide Section 13)
-- Compatible with PostgreSQL / Supabase (enable pgvector for chunks.embedding)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  language TEXT DEFAULT 'en',
  telegram_id TEXT,
  family_contact TEXT
);

CREATE TABLE IF NOT EXISTS journeys (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  mode TEXT NOT NULL,
  number TEXT NOT NULL,
  origin TEXT NOT NULL,
  destination TEXT NOT NULL,
  depart_time TIMESTAMPTZ NOT NULL,
  status TEXT DEFAULT 'scheduled',
  delay_minutes INTEGER DEFAULT 0,
  share_token TEXT UNIQUE,
  share_expires_at TIMESTAMPTZ,
  last_checked TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe idempotent migrations for databases created with the initial starter schema
ALTER TABLE journeys ADD COLUMN IF NOT EXISTS delay_minutes INTEGER DEFAULT 0;
ALTER TABLE journeys ADD COLUMN IF NOT EXISTS share_expires_at TIMESTAMPTZ;
ALTER TABLE journeys ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_journeys_share_token ON journeys(share_token);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  source_name TEXT NOT NULL,
  url TEXT NOT NULL,
  hash TEXT NOT NULL,
  last_verified TIMESTAMPTZ NOT NULL,
  version INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS chunks (
  id TEXT PRIMARY KEY,
  document_id TEXT REFERENCES documents(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  -- embedding VECTOR(768),
  mode TEXT NOT NULL,
  section TEXT
);

CREATE TABLE IF NOT EXISTS changelog (
  id TEXT PRIMARY KEY,
  document_id TEXT REFERENCES documents(id) ON DELETE CASCADE,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  summary TEXT NOT NULL,
  reviewed BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS crowd_reports (
  id TEXT PRIMARY KEY,
  station TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  votes INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_crowd_reports_created_votes
  ON crowd_reports(created_at DESC, votes);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  journey_id TEXT REFERENCES journeys(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  channel TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_alerts_journey_id ON alerts(journey_id);
