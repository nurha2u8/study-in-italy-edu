/**
 * The one Cron expression that runs the deadline sync. Kept in its own dependency-free module so
 * the Nitro scheduled plugin can reject every other schedule without loading the sync code.
 */
export const DEADLINE_SYNC_CRON = "0 */6 * * *";

/** Exact match only: no other schedule is ever treated as a deadline-sync request. */
export function isDeadlineSyncCron(cron: unknown): cron is typeof DEADLINE_SYNC_CRON {
  return cron === DEADLINE_SYNC_CRON;
}
