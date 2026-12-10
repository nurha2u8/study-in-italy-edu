-- Privacy-first site analytics. Cookie-free: visitor_hash is a salted SHA-256 that rotates daily.
-- All date_bdt values are calendar days in Asia/Dhaka (UTC+6). Idempotent: safe to re-run.
CREATE TABLE IF NOT EXISTS site_daily_stats (
  date_bdt TEXT PRIMARY KEY,
  unique_visitors INTEGER NOT NULL DEFAULT 0,
  page_views INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS site_daily_visitors (
  date_bdt TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  first_path TEXT,
  last_path TEXT,
  hits INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  PRIMARY KEY (date_bdt, visitor_hash)
);
CREATE TABLE IF NOT EXISTS site_page_daily_stats (
  date_bdt TEXT NOT NULL,
  path TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (date_bdt, path)
);
