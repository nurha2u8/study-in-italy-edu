/** Existing fifteen-minute schedule: retain seat-sync-before-dispatch ordering.
 * Both jobs are registered before execution, including when a dependency throws synchronously.
 */
export async function runOutboxScheduledJobs(jobs: {
  retention: () => Promise<boolean>;
  seatSync: () => Promise<unknown>;
  dispatch: () => Promise<unknown>;
  dispatchEnabled: boolean;
}): Promise<void> {
  const retention = Promise.resolve()
    .then(jobs.retention)
    .then((ok) => {
      if (!ok) console.error("[outbox-retention] Cleanup unavailable");
    });
  const delivery = Promise.resolve()
    .then(jobs.seatSync)
    .then(async () => {
      if (jobs.dispatchEnabled) await jobs.dispatch();
    });
  const results = await Promise.allSettled([retention, delivery]);
  if (results[0].status === "rejected") console.error("[outbox-retention] Cleanup unavailable");
  if (results[1].status === "rejected") console.error("[outbox-schedule] Delivery job unavailable");
}
