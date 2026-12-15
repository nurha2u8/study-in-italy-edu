import { definePlugin } from "nitro";
import { isDeadlineSyncCron } from "../lib/deadline-sync-cron";

/**
 * Nitro runtime plugin for Cloudflare Cron Triggers.
 *
 * Nitro's cloudflare-module `scheduled()` export only calls this hook, and it passes the hook's
 * promise to `ctx.waitUntil`, so a rejection here is recorded as the Cron run's failure. HTTP
 * requests never pass through this file: they still go to Nitro's fetch handler and the lazily
 * loaded SSR application unchanged.
 *
 * The sync code is imported only when the deadline Cron fires, and it never imports the
 * React/TanStack SSR bundle, admin authentication or CMS initialisation. Every other Cron
 * expression is ignored without loading anything.
 */

interface ScheduledHookPayload {
  controller: { cron?: unknown; scheduledTime?: unknown };
  env: unknown;
}

type ScheduledHooks = {
  hook(name: "cloudflare:scheduled", handler: (payload: ScheduledHookPayload) => Promise<void>): unknown;
};

export default definePlugin((nitroApp) => {
  const hooks = nitroApp.hooks as unknown as ScheduledHooks | undefined;
  hooks?.hook("cloudflare:scheduled", async ({ controller, env }) => {
    if (!isDeadlineSyncCron(controller?.cron)) {
      console.log(JSON.stringify({
        event: "deadline_sync.cron_ignored",
        cron: typeof controller?.cron === "string" ? controller.cron.slice(0, 300) : null,
      }));
      return;
    }
    const { runScheduledDeadlineSync } = await import("../lib/scheduled-deadline-sync");
    await runScheduledDeadlineSync(controller, env);
  });
});
