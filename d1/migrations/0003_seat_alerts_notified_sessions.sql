-- Migration 0003: Per-subscriber notified CEnT-S sessions & preferred alert language
CREATE TABLE IF NOT EXISTS seat_alert_subscribers (
  phone TEXT PRIMARY KEY,
  full_name TEXT,
  email TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

ALTER TABLE seat_alert_subscribers ADD COLUMN notified_sessions TEXT NOT NULL DEFAULT '[]';
ALTER TABLE seat_alert_subscribers ADD COLUMN preferred_lang TEXT NOT NULL DEFAULT 'bn';
