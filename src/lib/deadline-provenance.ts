import bundledCalls from "@/data/calls.json";
import type { CallRow } from "./deadlines";

/**
 * Where the deadline rows on screen came from, and how fresh they are. Built on the server next
 * to the rows themselves (see calls.ts) and resolved again on the client, because the client can
 * fall back to the bundled snapshot on its own when the server function fails.
 *
 * The source is a third-party aggregator. Nothing here may describe it as official or verified.
 */

/** The page the sync and the live read both parse (`DEADLINE_SOURCE_URL` in deadlines-sync.ts). */
export const DEADLINE_SOURCE_PAGE = "https://abroadwithshariar.com/italian-university-list/";
export const DEADLINE_SOURCE_NAME = "AbroadWithShariar Italian university list";

// The scheduled sync runs every six hours: DEADLINES_SYNC_CRON_6H = "0 */6 * * *" in server.ts and scripts/prepare-deploy.mjs.
export const DEADLINE_SYNC_INTERVAL_HOURS = 6;
/**
 * A database copy counts as stale once two scheduled intervals pass without a successful sync:
 * by then at least one scheduled run has been missed, whereas a single interval can simply mean
 * the next run has not happened yet.
 */
export const DEADLINE_STALE_AFTER_MS = 2 * DEADLINE_SYNC_INTERVAL_HOURS * 60 * 60 * 1000;

export type DeadlineSourceMode = "database" | "live_source" | "bundled_fallback";

export interface DeadlineProvenance {
  mode: DeadlineSourceMode;
  /** Time of the last sync that wrote rows to the database, from deadline_sync_logs. */
  lastSuccessfulSyncAt: string | null;
  /** Time of the most recent sync attempt, successful or not. */
  lastAttemptAt: string | null;
  /** The most recent attempt failed after the last success. */
  lastAttemptFailed: boolean;
  /** Live mode only: when the source page was actually read. */
  retrievedAt: string | null;
  /** Bundled mode only: the check date recorded inside the saved snapshot. */
  snapshotCheckedOn: string | null;
}

interface SyncLogLike {
  synced_at: string;
  status: string;
}

const validTime = (value: string | null | undefined): string | null =>
  value && Number.isFinite(Date.parse(value)) ? value : null;

function attemptFields(lastSuccess: SyncLogLike | null, lastAttempt: SyncLogLike | null) {
  const success = validTime(lastSuccess?.synced_at);
  const attempt = validTime(lastAttempt?.synced_at);
  const failed =
    lastAttempt?.status === "error" && attempt !== null && (success === null || Date.parse(attempt) > Date.parse(success));
  return { lastSuccessfulSyncAt: success, lastAttemptAt: attempt, lastAttemptFailed: failed };
}

/** The latest check date written into the bundled snapshot rows, or null if none is recorded. */
export function bundledSnapshotCheckedOn(rows: readonly Pick<CallRow, "checked_on">[] = bundledCalls as CallRow[]): string | null {
  const dates = rows.map((r) => r.checked_on).filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d));
  return dates.length ? dates.sort().at(-1)! : null;
}

export function databaseProvenance(lastSuccess: SyncLogLike | null, lastAttempt: SyncLogLike | null): DeadlineProvenance {
  return { mode: "database", ...attemptFields(lastSuccess, lastAttempt), retrievedAt: null, snapshotCheckedOn: null };
}

export function liveSourceProvenance(
  retrievedAt: string | null,
  lastSuccess: SyncLogLike | null = null,
  lastAttempt: SyncLogLike | null = null
): DeadlineProvenance {
  return { mode: "live_source", ...attemptFields(lastSuccess, lastAttempt), retrievedAt: validTime(retrievedAt), snapshotCheckedOn: null };
}

export function bundledFallbackProvenance(lastSuccess: SyncLogLike | null = null, lastAttempt: SyncLogLike | null = null): DeadlineProvenance {
  return { mode: "bundled_fallback", ...attemptFields(lastSuccess, lastAttempt), retrievedAt: null, snapshotCheckedOn: bundledSnapshotCheckedOn() };
}

const BUNDLED_IDS = new Set((bundledCalls as CallRow[]).map((c) => c.id));

/** True when the rows are the bundled snapshot itself (the client's own last-resort fallback). */
export function isBundledSnapshot(calls: readonly Pick<CallRow, "id">[] | null | undefined): boolean {
  return Boolean(calls && calls.length > 0 && calls.length === BUNDLED_IDS.size && calls.every((c) => BUNDLED_IDS.has(c.id)));
}

/**
 * True when the rows were built from the bundled snapshot, possibly with admin overrides applied
 * (bundled ids never occur in synced or live rows).
 */
function derivesFromBundledSnapshot(calls: readonly Pick<CallRow, "id">[] | null | undefined): boolean {
  return Boolean(calls?.some((c) => BUNDLED_IDS.has(c.id)));
}

/**
 * The provenance that matches the rows actually displayed. The rows win: if they are the bundled
 * snapshot, the page is showing fallback data whatever the metadata request returned.
 */
export function resolveDeadlineProvenance(
  provenance: DeadlineProvenance | null | undefined,
  calls: readonly Pick<CallRow, "id">[] | null | undefined
): DeadlineProvenance | null {
  if (isBundledSnapshot(calls)) {
    return provenance?.mode === "bundled_fallback" ? provenance : bundledFallbackProvenance();
  }
  if (provenance?.mode === "bundled_fallback") {
    // Bundled rows with admin overrides applied are still the fallback; rows from elsewhere are not.
    return derivesFromBundledSnapshot(calls) ? provenance : null;
  }
  return provenance ?? null;
}

export function formatDeadlineSyncTime(value: string | null | undefined): string | null {
  const time = validTime(value);
  if (!time) return null;
  return (
    new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" }).format(new Date(time)) +
    " (Dhaka time)"
  );
}

function formatSnapshotDate(value: string | null): string | null {
  if (!value) return null;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${value}T00:00:00Z`)
  );
}

export interface DeadlineProvenanceSummary {
  /** "warning" only when the source is unavailable or the copy is stale; otherwise "neutral". */
  tone: "neutral" | "warning";
  /** Short name of the data path for the label, e.g. "Synced copy". */
  modeLabel: string;
  /** One or two plain sentences about freshness. */
  status: string;
  stale: boolean;
}

/** Turn provenance into the sentences students see. Never claims a time that was not recorded. */
export function describeDeadlineProvenance(provenance: DeadlineProvenance | null, now: Date = new Date()): DeadlineProvenanceSummary {
  if (!provenance) {
    return { tone: "neutral", modeLabel: "Source status unknown", status: "Information about when these dates were last updated could not be loaded.", stale: false };
  }
  const lastSync = formatDeadlineSyncTime(provenance.lastSuccessfulSyncAt);

  if (provenance.mode === "bundled_fallback") {
    const saved = formatSnapshotDate(provenance.snapshotCheckedOn);
    return {
      tone: "warning",
      modeLabel: "Saved fallback copy",
      status: `Showing saved fallback data because the live source is unavailable. ${
        saved ? `This copy was last checked on ${saved}.` : "The date of this copy is not recorded."
      }`,
      stale: false,
    };
  }

  if (provenance.mode === "live_source") {
    const read = formatDeadlineSyncTime(provenance.retrievedAt);
    return {
      tone: "neutral",
      modeLabel: "Read from the source",
      status: `${read ? `Read directly from the source on ${read}.` : "Read directly from the source; the read time is not recorded."} ${
        lastSync ? `Last successful database sync: ${lastSync}.` : "The synced database copy is not available."
      }`,
      stale: false,
    };
  }

  if (!lastSync) {
    return { tone: "neutral", modeLabel: "Synced copy", status: "Last successful sync information is unavailable.", stale: false };
  }
  const age = now.getTime() - Date.parse(provenance.lastSuccessfulSyncAt!);
  const stale = Number.isFinite(age) && age > DEADLINE_STALE_AFTER_MS;
  if (provenance.lastAttemptFailed) {
    return {
      tone: "warning",
      modeLabel: "Synced copy",
      status: `The latest sync attempt failed. Showing the last successful sync from ${lastSync}.`,
      stale,
    };
  }
  if (stale) {
    return {
      tone: "warning",
      modeLabel: "Synced copy",
      status: `These dates may be out of date: the last successful sync was ${lastSync}, and syncs are scheduled every ${DEADLINE_SYNC_INTERVAL_HOURS} hours.`,
      stale: true,
    };
  }
  return { tone: "neutral", modeLabel: "Synced copy", status: `Last successful database sync: ${lastSync}.`, stale: false };
}
