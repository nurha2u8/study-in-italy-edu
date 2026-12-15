// @vitest-environment node
import { HookableCore } from "hookable";
import { afterEach, describe, expect, it, vi } from "vitest";

const runner = vi.hoisted(() => ({ run: vi.fn(async () => ({ handled: true })) }));
vi.mock("../lib/scheduled-deadline-sync", () => ({ runScheduledDeadlineSync: runner.run }));

import plugin from "./scheduled-deadline-sync";

/** The real hookable runtime Nitro bundles, seen through the two calls the plugin and Nitro use. */
interface Hooks {
  hook(name: string, handler: (payload: never) => unknown): unknown;
  callHook(name: string, payload: unknown): Promise<void> | void;
}

function nitroAppWithHooks() {
  const hooks = new HookableCore() as unknown as Hooks;
  (plugin as unknown as (app: { hooks: Hooks }) => void)({ hooks });
  return hooks;
}

/** Nitro's cloudflare-module scheduled() export, as built: the hook promise goes to waitUntil. */
function cloudflareScheduled(hooks: Hooks, controller: unknown, env: unknown) {
  const pending: Promise<unknown>[] = [];
  const context = { waitUntil: (promise: Promise<unknown>) => pending.push(promise) };
  context.waitUntil(hooks.callHook("cloudflare:scheduled", { controller, env, context }) || Promise.resolve());
  return pending;
}

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("Nitro cloudflare:scheduled plugin", () => {
  it("registers exactly one cloudflare:scheduled listener", () => {
    const hooks = nitroAppWithHooks();
    const hook = vi.spyOn(hooks, "hook");
    (plugin as unknown as (app: { hooks: Hooks }) => void)({ hooks });
    expect(hook).toHaveBeenCalledTimes(1);
    expect(hook.mock.calls[0]![0]).toBe("cloudflare:scheduled");
  });

  it("hands the deadline Cron, with its controller and env, to the scheduled sync and awaits it", async () => {
    const hooks = nitroAppWithHooks();
    const env = { DB: { prepare() {}, batch() {} } };
    const controller = { cron: "0 */6 * * *", scheduledTime: 1_765_778_400_000 };
    let finish!: () => void;
    runner.run.mockImplementationOnce(() => new Promise((resolve) => { finish = () => resolve({ handled: true }); }));
    const pending = cloudflareScheduled(hooks, controller, env);
    expect(pending).toHaveLength(1);
    let settled = false;
    const done = pending[0]!.then(() => { settled = true; });
    await vi.waitFor(() => expect(runner.run).toHaveBeenCalledTimes(1));
    expect(runner.run).toHaveBeenCalledWith(controller, env);
    expect(settled).toBe(false);
    finish();
    await done;
    expect(settled).toBe(true);
  });

  it("propagates a failed sync into the waitUntil promise Cloudflare records as the Cron outcome", async () => {
    const hooks = nitroAppWithHooks();
    runner.run.mockRejectedValueOnce(new Error("Deadline sync failed: fetch_failed"));
    const [pending] = cloudflareScheduled(hooks, { cron: "0 */6 * * *" }, { DB: {} });
    await expect(pending).rejects.toThrow("fetch_failed");
  });

  it("ignores every other Cron expression without loading the sync module", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const hooks = nitroAppWithHooks();
    for (const cron of ["*/15 * * * *", "0 0 * * *", "0 */6 * * * ", undefined]) {
      const [pending] = cloudflareScheduled(hooks, { cron }, { DB: {} });
      await expect(pending).resolves.toBeUndefined();
    }
    expect(runner.run).not.toHaveBeenCalled();
  });
});
