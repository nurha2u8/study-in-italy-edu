/** A provider acknowledgement records acceptance, not delivery to the handset. */
export type SeatAlertAttempt = {
  status: "pending" | "accepted" | "failed" | "unknown";
  attempts: number;
  updatedAt: number;
};
export const MAX_SEAT_ALERT_ATTEMPTS = 3;
export const SEAT_ALERT_RETRY_DELAY_MS = 60_000;
export function canRetrySeatAlert(attempt: SeatAlertAttempt | undefined, now: number): boolean {
  if (!attempt) return true;
  return attempt.status === "failed" && attempt.attempts < MAX_SEAT_ALERT_ATTEMPTS
    && now - attempt.updatedAt >= SEAT_ALERT_RETRY_DELAY_MS;
}
export function seatAlertAttemptKey(phone: string, sessionId: string): string {
  return JSON.stringify([phone, sessionId]);
}
interface AttemptStatement {
  bind(...values: unknown[]): AttemptStatement;
  run(): Promise<{ meta?: { changes?: number } }>;
}
export interface SeatAlertAttemptStore { prepare(sql: string): AttemptStatement; }
export async function ensureSeatAlertAttempts(store: SeatAlertAttemptStore): Promise<void> {
  await store.prepare(`CREATE TABLE IF NOT EXISTS seat_alert_attempts (
    phone TEXT NOT NULL, session_id TEXT NOT NULL, status TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 1, updated_at INTEGER NOT NULL,
    PRIMARY KEY (phone, session_id)
  )`).run();
}
/** Claim before contacting a provider. Unknown/pending outcomes never auto-resend. */
export async function claimSeatAlertAttempt(store: SeatAlertAttemptStore, phone: string, sessionId: string, now: number): Promise<boolean> {
  const result = await store.prepare(`INSERT INTO seat_alert_attempts
    (phone, session_id, status, attempts, updated_at) VALUES (?1, ?2, 'pending', 1, ?3)
    ON CONFLICT (phone, session_id) DO UPDATE SET status = 'pending',
      attempts = seat_alert_attempts.attempts + 1, updated_at = excluded.updated_at
    WHERE seat_alert_attempts.status = 'failed' AND seat_alert_attempts.attempts < ?4
      AND seat_alert_attempts.updated_at <= ?5`)
    .bind(phone, sessionId, now, MAX_SEAT_ALERT_ATTEMPTS, now - SEAT_ALERT_RETRY_DELAY_MS).run();
  return result.meta?.changes === 1;
}
export async function settleSeatAlertAttempts(store: SeatAlertAttemptStore, phone: string, sessionIds: string[], status: "accepted" | "failed" | "unknown", now: number): Promise<void> {
  for (const sessionId of sessionIds) {
    await store.prepare("UPDATE seat_alert_attempts SET status = ?1, updated_at = ?2 WHERE phone = ?3 AND session_id = ?4 AND status = 'pending'")
      .bind(status, now, phone, sessionId).run();
  }
}
/** Used by provider adapters; all values supplied by the caller are already verified live. */
export async function dispatchSeatAlertAttempts(options: {
  store: SeatAlertAttemptStore; phone: string; sessionIds: string[]; now: number;
  send: (sessionIds: string[]) => Promise<{ accepted: boolean }>;
}): Promise<{ attempted: number; accepted: boolean }> {
  const claimed: string[] = [];
  for (const sessionId of new Set(options.sessionIds)) {
    if (await claimSeatAlertAttempt(options.store, options.phone, sessionId, options.now)) claimed.push(sessionId);
  }
  if (!claimed.length) return { attempted: 0, accepted: false };
  try {
    const result = await options.send(claimed);
    await settleSeatAlertAttempts(options.store, options.phone, claimed, result.accepted ? "accepted" : "failed", options.now);
    return { attempted: claimed.length, accepted: result.accepted };
  } catch {
    await settleSeatAlertAttempts(options.store, options.phone, claimed, "unknown", options.now);
    return { attempted: claimed.length, accepted: false };
  }
}
