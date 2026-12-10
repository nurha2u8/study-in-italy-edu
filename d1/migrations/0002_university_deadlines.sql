-- University admission calls synced from the intake registry. Idempotent: safe to re-run.
-- One row per (university, call). Dates are ISO YYYY-MM-DD when the source gives a parseable date.
CREATE TABLE IF NOT EXISTS university_deadlines (
  id TEXT PRIMARY KEY,
  university_slug TEXT NOT NULL,
  university_name TEXT NOT NULL,
  call_label TEXT NOT NULL,
  degree_level TEXT,
  open_date TEXT,
  close_date TEXT,
  raw_date_text TEXT NOT NULL,
  application_fee TEXT,
  english_requirement TEXT,
  moi_accepted INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  source_url TEXT NOT NULL,
  portal_url TEXT,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_university_deadlines_status ON university_deadlines (status);
CREATE INDEX IF NOT EXISTS idx_university_deadlines_updated ON university_deadlines (updated_at);
CREATE TABLE IF NOT EXISTS deadline_sync_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  synced_at TEXT NOT NULL,
  universities_count INTEGER NOT NULL,
  calls_count INTEGER NOT NULL,
  status TEXT NOT NULL,
  error_message TEXT
);
