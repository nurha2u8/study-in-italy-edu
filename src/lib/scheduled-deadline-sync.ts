import { isDeadlineSyncCron } from "./deadline-sync-cron";
import { syncDeadlinesFromSource, type SyncFailureReason, type SyncOutcome } from "./deadlines-sync";
import { appendSyncLog, type DeadlinesD1 } from "./deadlines-store";

/**
 * Scheduled-event entry for the six-hour deadline sync. It only reads the Cron expression and the
 * Worker's own `DB` binding, then awaits the shared sync service, the same one the admin
 * "Sync Deadlines Now" action calls. It never loads the SSR application, admin auth or CMS setup.
 *
 * The returned promise settles only when the sync has finished. It rejects unless the sync
 * reported success, so the Cron invocation is recorded as failed instead of a silent success.
 */

export interface ScheduledControllerLike {
  cron?: unknown;
  scheduledTime?: unknown;
}

export type ScheduledDeadlineSyncResult =
  | { handled: false }
  | { handled: true; outcome: Extract<SyncOutcome, { ok: true }> };

export type ScheduledDeadlineSyncFailure = SyncFailureReason | "d1_binding_missing" | "sync_crashed";

export class ScheduledDeadlineSyncError extends Error {
  readonly reason: ScheduledDeadlineSyncFailure;

  constructor(reason: ScheduledDeadlineSyncFailure, message: string) {
    super(message);
    this.name = "ScheduledDeadlineSyncError";
    this.reason = reason;
  }
}

export interface ScheduledDeadlineSyncDeps {
  sync?: (db: DeadlinesD1) => Promise<SyncOutcome>;
  log?: (line: string) => void;
  logError?: (line: string) => void;
  now?: () => number;
}

const MAX_LOGGED_TEXT = 300;

function isD1(value: unknown): value is DeadlinesD1 {
  return Boolean(value)
    && typeof (value as DeadlinesD1).prepare === "function"
    && typeof (value as DeadlinesD1).batch === "function";
}

function scheduledTimeIso(value: unknown): string | null {
  return typeof value === "number" && Number.isFinite(value) ? new Date(value).toISOString() : null;
}

function clip(text: string): string {
  return text.length > MAX_LOGGED_TEXT ? text.slice(0, MAX_LOGGED_TEXT) + "…" : text;
}

function errorSummary(error: unknown): string {
  return error instanceof Error ? clip(`${error.name}: ${error.message}`) : "unknown error";
}

export async function runScheduledDeadlineSync(
  controller: ScheduledControllerLike | null | undefined,
  env: unknown,
  deps: ScheduledDeadlineSyncDeps = {},
): Promise<ScheduledDeadlineSyncResult> {
  const log = deps.log ?? ((line: string) => console.log(line));
  const logError = deps.logError ?? ((line: string) => console.error(line));
  const now = deps.now ?? Date.now;
  const cron = controller?.cron;
  const scheduledTime = scheduledTimeIso(controller?.scheduledTime);

  if (!isDeadlineSyncCron(cron)) {
    log(JSON.stringify({
      event: "deadline_sync.cron_ignored",
      cron: typeof cron === "string" ? clip(cron) : null,
      scheduledTime,
    }));
    return { handled: false };
  }

  const db = env && typeof env === "object" ? (env as { DB?: unknown }).DB : undefined;
  if (!isD1(db)) {
    logError(JSON.stringify({ event: "deadline_sync.failed", reason: "d1_binding_missing", cron, scheduledTime }));
    throw new ScheduledDeadlineSyncError("d1_binding_missing", "Deadline sync skipped: the Worker has no D1 binding named DB");
  }

  const startedAt = now();
  let outcome: SyncOutcome;
  try {
    outcome = await (deps.sync ?? syncDeadlinesFromSource)(db);
  } catch (error) {
    const summary = errorSummary(error);
    logError(JSON.stringify({ event: "deadline_sync.failed", reason: "sync_crashed", cron, scheduledTime, error: summary }));
    // Best effort: the crash may itself be D1 being unavailable, so this write can fail too.
    try {
      await appendSyncLog(db, {
        syncedAt: new Date(startedAt).toISOString(),
        universities: 0,
        calls: 0,
        status: "error",
        error: "scheduled sync crashed: " + summary + "; kept last good dataset",
      });
    } catch {
      // Nothing more to record; the rejection below still marks the Cron run as failed.
    }
    throw new ScheduledDeadlineSyncError("sync_crashed", "Deadline sync crashed: " + summary);
  }

  const durationMs = now() - startedAt;
  if (!outcome.ok) {
    // The sync service has already written this failure to deadline_sync_logs.
    logError(JSON.stringify({
      event: "deadline_sync.failed",
      reason: outcome.reason,
      cron,
      scheduledTime,
      syncedAt: outcome.syncedAt,
      universities: outcome.universities,
      calls: outcome.calls,
      durationMs,
      error: clip(outcome.error),
    }));
    throw new ScheduledDeadlineSyncError(outcome.reason, "Deadline sync failed: " + outcome.reason);
  }

  log(JSON.stringify({
    event: "deadline_sync.ok",
    cron,
    scheduledTime,
    syncedAt: outcome.syncedAt,
    universities: outcome.universities,
    calls: outcome.calls,
    matchedUniversities: outcome.matchedUniversities ?? null,
    unmatchedUniversities: outcome.unmatchedUniversities ?? null,
    durationMs,
  }));
  return { handled: true, outcome };
}
