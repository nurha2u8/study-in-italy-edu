// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
const jobs = vi.hoisted(() => ({
  purge: vi.fn(async () => true),
  dispatch: vi.fn(async () => ({})),
  seats: vi.fn(async () => {}),
  deadlines: vi.fn(async () => ({ ok: true })),
}));
vi.mock("./lib/wacrm-notifications", () => ({
  purgeNotificationHistory: jobs.purge,
  dispatchNotificationOutbox: jobs.dispatch,
  handleNotificationOutboxAdminRequest: vi.fn(),
}));
vi.mock("./lib/seat-alerts-api", () => ({
  syncCisiaSeatsAndNotify: jobs.seats,
  handleSeatAlertsApiRequest: vi.fn(),
}));
vi.mock("./lib/deadlines-sync", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./lib/deadlines-sync")>()),
  syncDeadlinesFromSource: jobs.deadlines,
}));
import worker from "./server";
afterEach(() => {
  vi.clearAllMocks();
  jobs.seats.mockResolvedValue(undefined);
  jobs.purge.mockResolvedValue(true);
  vi.restoreAllMocks();
});
describe("actual Worker scheduled-handler wiring", () => {
  it("waitUntil retains cleanup with missing delivery config and rejected seat job", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    jobs.seats.mockRejectedValue(new Error("synthetic"));
    const pending: Promise<unknown>[] = [];
    await worker.scheduled(
      { cron: "*/15 * * * *" },
      { OUTBOX_DISPATCH_ENABLED: "false" },
      { waitUntil: (p: Promise<unknown>) => pending.push(p) },
    );
    expect(pending).toHaveLength(1);
    await Promise.all(pending);
    expect(jobs.purge).toHaveBeenCalledOnce();
    expect(jobs.dispatch).not.toHaveBeenCalled();
  });
  it("preserves the six-hour task and does not run jobs on unknown cron", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const env = { DB: { prepare: vi.fn(), batch: vi.fn() } };
    await worker.scheduled({ cron: "0 */6 * * *" }, env, {});
    expect(jobs.deadlines).toHaveBeenCalledOnce();
    expect(jobs.purge).not.toHaveBeenCalled();
    await worker.scheduled({ cron: "unsupported" }, env, {});
    expect(jobs.seats).not.toHaveBeenCalled();
    expect(jobs.dispatch).not.toHaveBeenCalled();
  });
});
