import deadlinesSchemaSql from "../../d1/migrations/0002_university_deadlines.sql?raw";
import { splitSqlStatements } from "./d1-sql";
import { deadlineStatus, daysLeft, dhakaNow, type CallRow, type DeadlineStatus } from "./deadlines";

export interface DeadlinesD1Statement {
  bind(...values: unknown[]): DeadlinesD1Statement;
  run(): Promise<{ meta?: { changes?: number } }>;
  all<T>(): Promise<{ results?: T[] }>;
  first<T>(): Promise<T | null>;
}

export interface DeadlinesD1 {
  prepare(query: string): DeadlinesD1Statement;
  batch(statements: DeadlinesD1Statement[]): Promise<unknown>;
}

/** One admission call, normalised for storage. Dates are ISO or null. */
export interface DeadlineRecord {
  id: string;
  university_slug: string;
  university_name: string;
  call_label: string;
  degree_level: string | null;
  open_date: string | null;
  close_date: string | null;
  raw_date_text: string;
  application_fee: string | null;
  english_requirement: string | null;
  moi_accepted: boolean;
  status: DeadlineStatus;
  source_url: string;
  portal_url: string | null;
  /** Non-stored extras used by the legacy CallRow contract. */
  open_date_str?: string | null;
  deadline_str?: string | null;
  tutorial_url?: string | null;
}

export interface DeadlineRow {
  id: string;
  university_slug: string;
  university_name: string;
  call_label: string;
  degree_level: string | null;
  open_date: string | null;
  close_date: string | null;
  raw_date_text: string;
  application_fee: string | null;
  english_requirement: string | null;
  moi_accepted: number;
  status: string;
  source_url: string;
  portal_url: string | null;
  updated_at: string;
}

export interface SyncLogRow {
  synced_at: string;
  universities_count: number;
  calls_count: number;
  status: string;
  error_message: string | null;
}

export interface DeadlinesSnapshot {
  rows: DeadlineRow[];
  lastSuccess: SyncLogRow | null;
  lastAttempt: SyncLogRow | null;
}

const UPSERT_SQL = `INSERT INTO university_deadlines (
    id, university_slug, university_name, call_label, degree_level, open_date, close_date,
    raw_date_text, application_fee, english_requirement, moi_accepted, status, source_url,
    portal_url, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    university_slug = excluded.university_slug,
    university_name = excluded.university_name,
    call_label = excluded.call_label,
    degree_level = excluded.degree_level,
    open_date = excluded.open_date,
    close_date = excluded.close_date,
    raw_date_text = excluded.raw_date_text,
    application_fee = excluded.application_fee,
    english_requirement = excluded.english_requirement,
    moi_accepted = excluded.moi_accepted,
    status = excluded.status,
    source_url = excluded.source_url,
    portal_url = excluded.portal_url,
    updated_at = excluded.updated_at`;

let schemaReady = new WeakMap<DeadlinesD1, Promise<void>>();

export function resetDeadlinesStoreForTest(): void {
  schemaReady = new WeakMap();
}

export async function ensureDeadlinesSchema(db: DeadlinesD1): Promise<void> {
  let ready = schemaReady.get(db);
  if (!ready) {
    ready = db.batch(splitSqlStatements(deadlinesSchemaSql).map((sql) => db.prepare(sql)))
      .then(() => undefined)
      .catch((error) => { schemaReady.delete(db); throw error; });
    schemaReady.set(db, ready);
  }
  await ready;
}

export async function appendSyncLog(
  db: DeadlinesD1,
  entry: { syncedAt: string; universities: number; calls: number; status: "ok" | "error"; error?: string | null },
): Promise<void> {
  await db
    .prepare(
      "INSERT INTO deadline_sync_logs (synced_at, universities_count, calls_count, status, error_message) VALUES (?, ?, ?, ?, ?)",
    )
    .bind(entry.syncedAt, entry.universities, entry.calls, entry.status, entry.error ?? null)
    .run();
}

/** Size of a deadline dataset, counted the same way for stored rows and for a new parse. */
export interface DatasetCoverage {
  /** Distinct rounds, by record id (the parser's normalised identity, unique per round). */
  rounds: number;
  /** Distinct universities, by name with case and spacing normalised. */
  universities: number;
}

const normaliseUniversityName = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

export function datasetCoverage(rows: readonly { id: string; university_name: string }[]): DatasetCoverage {
  return {
    rounds: new Set(rows.map((row) => row.id)).size,
    universities: new Set(rows.map((row) => normaliseUniversityName(row.university_name))).size,
  };
}

/**
 * The stored rows a sync from `sourceUrl` could delete: replaceDeadlines removes exactly the rows
 * of that source that a new parse lacks. These rows are the last known-good dataset.
 */
export async function readStoredCoverage(db: DeadlinesD1, sourceUrl: string): Promise<DatasetCoverage> {
  const rows = await db
    .prepare("SELECT id, university_name FROM university_deadlines WHERE source_url = ?")
    .bind(sourceUrl)
    .all<{ id: string; university_name: string }>();
  return datasetCoverage(rows.results ?? []);
}

/**
 * Write a successfully parsed dataset after validating the snapshot.
 * Validates source completeness before upserting and deleting stale rows.
 * Callers must only reach this after the parse guard passed.
 */
export async function replaceDeadlines(
  db: DeadlinesD1,
  records: DeadlineRecord[],
  syncedAt: string,
  success?: { universities: number; calls: number },
): Promise<void> {
  if (records.length === 0) throw new Error("Refusing to replace deadlines with an empty dataset");

  // Snapshot validation before accepting the import
  const validation = validateSnapshot(records);
  if (!validation.ok) {
    throw new Error("Snapshot validation failed: " + validation.reasons.join(", "));
  }

  const upserts = records.map((r) =>
    db.prepare(UPSERT_SQL).bind(
      r.id,
      r.university_slug,
      r.university_name,
      r.call_label,
      r.degree_level,
      r.open_date,
      r.close_date,
      r.raw_date_text,
      r.application_fee,
      r.english_requirement,
      r.moi_accepted ? 1 : 0,
      r.status,
      r.source_url,
      r.portal_url,
      syncedAt,
    ),
  );

  // Only delete stale rows that belong to this importer's source
  // We use the source_url to restrict deletion to records owned by this importer
  const sourceUrl = records[0]?.source_url || '';
  upserts.push(db.prepare("DELETE FROM university_deadlines WHERE source_url = ? AND id NOT IN (SELECT value FROM json_each(?))")
    .bind(sourceUrl, JSON.stringify(records.map((record) => record.id))));

  if (success) {
    upserts.push(db.prepare("INSERT INTO deadline_sync_logs (synced_at, universities_count, calls_count, status, error_message) VALUES (?, ?, ?, ?, ?)")
      .bind(syncedAt, success.universities, success.calls, "ok", null));
  }
  // D1 executes a batch transactionally: a failed write preserves the previous snapshot.
  await db.batch(upserts);
}

export interface SnapshotValidationResult {
  ok: boolean;
  reasons: string[];
}

function validateSnapshot(records: DeadlineRecord[]): SnapshotValidationResult {
  const reasons: string[] = [];

  // Check 1: Non-empty records
  if (records.length === 0) {
    reasons.push("Empty record set");
    return { ok: false, reasons };
  }

  // Check 2: Required fields present
  const missingRequired = records.filter(r => 
    !r.id || !r.university_slug || !r.university_name || !r.call_label
  ).length;
  if (missingRequired > 0) {
    reasons.push(`Missing required fields in ${missingRequired} records`);
  }

  // Check 3: Duplicate detection by id
  const ids = records.map(r => r.id);
  const uniqueIds = new Set(ids);
  if (ids.length !== uniqueIds.size) {
    reasons.push(`Duplicate ids found: ${ids.length - uniqueIds.size} duplicates`);
  }

  // Check 4: Plausible university count
  const universityCount = new Set(records.map(r => r.university_slug)).size;
  if (universityCount < 20) {
    reasons.push(`University count too low: ${universityCount} (minimum 20 expected)`);
  }

  // Check 5: Missing required fields rate
  const missingDateCount = records.filter(r => !r.open_date && !r.close_date).length;
  const missingDateRate = missingDateCount / records.length;
  if (missingDateRate > 0.5) {
    reasons.push(`High missing date rate: ${(missingDateRate * 100).toFixed(1)}%`);
  }

  return {
    ok: reasons.length === 0,
    reasons
  };
}

export async function readDeadlinesSnapshot(db: DeadlinesD1): Promise<DeadlinesSnapshot> {
  await ensureDeadlinesSchema(db);
  const [rows, success, attempt] = await Promise.all([
    db
      .prepare(
        "SELECT id, university_slug, university_name, call_label, degree_level, open_date, close_date, raw_date_text, application_fee, english_requirement, moi_accepted, status, source_url, portal_url, updated_at FROM university_deadlines ORDER BY university_name COLLATE NOCASE, call_label, id",
      )
      .all<DeadlineRow>(),
    db
      .prepare(
        "SELECT synced_at, universities_count, calls_count, status, error_message FROM deadline_sync_logs WHERE status = 'ok' ORDER BY id DESC LIMIT 1",
      )
      .first<SyncLogRow>(),
    db
      .prepare(
        "SELECT synced_at, universities_count, calls_count, status, error_message FROM deadline_sync_logs ORDER BY id DESC LIMIT 1",
      )
      .first<SyncLogRow>(),
  ]);
  return { rows: rows.results ?? [], lastSuccess: success, lastAttempt: attempt };
}

/** Status and countdown recomputed at read time so they never go stale between syncs. */
export function liveStatus(row: Pick<DeadlineRow, "open_date" | "close_date">, now: Date = dhakaNow()): DeadlineStatus {
  return deadlineStatus(row.open_date, row.close_date, now);
}

function callDisplayName(callLabel: string): string {
  return callLabel.replace(/\bcall$/i, "Call");
}

/** Legacy CallRow shape, so existing UI and wacrm consumers keep working. */
export function rowToCallRow(row: DeadlineRow, now: Date = dhakaNow()): CallRow & { status: DeadlineStatus } {
  const status = liveStatus(row, now);
  const rawParts = row.raw_date_text.split(" → ");
  return {
    id: row.id,
    university_slug: row.university_slug,
    university_name: row.university_name,
    call_name: callDisplayName(row.call_label),
    level: row.degree_level ?? "All",
    open_date: row.open_date,
    close_date: row.close_date,
    open_date_str: rawParts[0] ?? null,
    deadline_str: rawParts[1] ?? null,
    fee: row.application_fee,
    portal_url: row.portal_url,
    notes: null,
    verified: true,
    source_url: row.source_url,
    certificate: row.english_requirement,
    status,
    days_left: daysLeft(row.close_date, now),
  };
}
