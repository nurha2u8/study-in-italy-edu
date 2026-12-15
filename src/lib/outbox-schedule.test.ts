// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { runOutboxScheduledJobs } from "./outbox-schedule";
afterEach(() => vi.restoreAllMocks());
describe("independent bounded retention schedule", () => {
  it.each([false, true])("runs cleanup with delivery enabled=%s", async (dispatchEnabled) => {
    const retention = vi.fn(async () => true);
    const dispatch = vi.fn(async () => {});
    await runOutboxScheduledJobs({
      retention,
      seatSync: async () => {},
      dispatch,
      dispatchEnabled,
    });
    expect(retention).toHaveBeenCalledOnce();
    expect(dispatch).toHaveBeenCalledTimes(Number(dispatchEnabled));
  });
  it.each(["sync", "async"])("retains cleanup when seat sync fails %s", async (mode) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const retention = vi.fn(async () => true);
    const dispatch = vi.fn();
    await runOutboxScheduledJobs({
      retention,
      dispatch,
      dispatchEnabled: true,
      seatSync: () => {
        if (mode === "sync") throw new Error("synthetic");
        return Promise.reject(new Error("synthetic"));
      },
    });
    expect(retention).toHaveBeenCalledOnce();
    expect(dispatch).not.toHaveBeenCalled();
  });
  it("waits for cleanup even when dispatch rejects and logs no raw errors", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    let complete = false;
    await runOutboxScheduledJobs({
      retention: async () => {
        await Promise.resolve();
        complete = true;
        return true;
      },
      seatSync: async () => {},
      dispatch: async () => {
        throw new Error("private-provider-body");
      },
      dispatchEnabled: true,
    });
    expect(complete).toBe(true);
    expect(JSON.stringify(log.mock.calls)).not.toContain("private-provider-body");
  });
  it("does not let cleanup failure disable existing seat/dispatch job", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const dispatch = vi.fn(async () => {});
    await runOutboxScheduledJobs({
      retention: async () => {
        throw new Error();
      },
      seatSync: async () => {},
      dispatch,
      dispatchEnabled: true,
    });
    expect(dispatch).toHaveBeenCalledOnce();
  });
});
