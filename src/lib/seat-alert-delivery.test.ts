import { describe, expect, it, vi } from "vitest";
import { canRetrySeatAlert, dispatchSeatAlertAttempts, seatAlertAttemptKey, SEAT_ALERT_RETRY_DELAY_MS, type SeatAlertAttempt, type SeatAlertAttemptStore } from "./seat-alert-delivery";
function memoryStore() {
  const rows = new Map<string, SeatAlertAttempt>();
  const store: SeatAlertAttemptStore = { prepare(sql) {
    let values: unknown[] = [];
    const statement = {
      bind(...next: unknown[]) { values = next; return statement; },
      async run() {
        if (sql.startsWith("INSERT INTO seat_alert_attempts")) {
          const [phone, sessionId, now] = values as [string, string, number];
          const key = seatAlertAttemptKey(phone, sessionId);
          const prior = rows.get(key);
          if (!canRetrySeatAlert(prior, now)) return { meta: { changes: 0 } };
          rows.set(key, {status: "pending", attempts: (prior?.attempts ?? 0) + 1, updatedAt: now});
          return { meta: { changes: 1 } };
        }
        if (sql.startsWith("UPDATE seat_alert_attempts")) {
          const [status, now, phone, sessionId] = values as [SeatAlertAttempt["status"], number, string, string];
          const row = rows.get(seatAlertAttemptKey(phone, sessionId));
          if (row?.status === "pending") { row.status = status; row.updatedAt = now; return { meta: { changes: 1 } }; }
        }
        return { meta: { changes: 0 } };
      }
    };
    return statement;
  }};
  return {store, rows};
}
describe("seat alert provider dispatch with a mocked store and provider", () => {
  it("records one accepted attempt for a synthetic opening; repeated cron and no change send nothing", async () => {
    const {store, rows} = memoryStore();
    const send = vi.fn(async () => ({accepted: true}));
    const options = {store, phone: "+8801712345678", sessionIds: ["opening-1"], now: 0, send};
    expect(await dispatchSeatAlertAttempts(options)).toEqual({attempted: 1, accepted: true});
    expect(await dispatchSeatAlertAttempts({...options, now: 120000})).toEqual({attempted: 0, accepted: false});
    expect(await dispatchSeatAlertAttempts({...options, sessionIds: []})).toEqual({attempted: 0, accepted: false});
    expect(send).toHaveBeenCalledTimes(1);
    expect(rows.get(seatAlertAttemptKey(options.phone, "opening-1"))).toMatchObject({status: "accepted", attempts: 1});
  });
  it("retries explicit failures after a delay, with a maximum of three attempts", async () => {
    const {store, rows} = memoryStore(); const send = vi.fn(async () => ({accepted: false}));
    const options = {store, phone: "+8801712345678", sessionIds: ["opening-2"], now: 0, send};
    await dispatchSeatAlertAttempts(options);
    await dispatchSeatAlertAttempts({...options, now: SEAT_ALERT_RETRY_DELAY_MS - 1});
    expect(send).toHaveBeenCalledTimes(1);
    await dispatchSeatAlertAttempts({...options, now: 60000});
    await dispatchSeatAlertAttempts({...options, now: 120000});
    await dispatchSeatAlertAttempts({...options, now: 180000});
    expect(send).toHaveBeenCalledTimes(3);
    expect(rows.get(seatAlertAttemptKey(options.phone, "opening-2"))?.attempts).toBe(3);
  });
  it("does not automatically retry an uncertain provider outcome", async () => {
    const {store, rows} = memoryStore(); const send = vi.fn(async (): Promise<{accepted: boolean}> => { throw new Error("socket closed after submit"); });
    const options = {store, phone: "+8801712345678", sessionIds: ["opening-3"], now: 0, send};
    await dispatchSeatAlertAttempts(options); await dispatchSeatAlertAttempts({...options, now: 120000});
    expect(send).toHaveBeenCalledTimes(1);
    expect(rows.get(seatAlertAttemptKey(options.phone, "opening-3"))?.status).toBe("unknown");
  });
  it("claims once across concurrent runs and keeps separate subscribers independent", async () => {
    const {store} = memoryStore(); const send = vi.fn(async () => ({accepted: true}));
    const options = {store, phone: "+8801712345678", sessionIds: ["opening-4", "opening-4"], now: 0, send};
    await Promise.all([dispatchSeatAlertAttempts(options), dispatchSeatAlertAttempts(options)]);
    expect(send).toHaveBeenCalledTimes(1);
    await dispatchSeatAlertAttempts({...options, phone: "+8801712345679"});
    expect(send).toHaveBeenCalledTimes(2);
  });
});
