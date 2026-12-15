import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { STAGING_ACCOUNT, STAGING_D1, STAGING_NAME, STAGING_SUPABASE } from "../staging/policy.mjs";

const root = process.cwd();
const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const generated = JSON.parse(await fs.readFile(path.join(root, ".output/server/wrangler.json"), "utf8"));
if (!/^[a-f0-9]{40}$/.test(head) || generated.main !== "index.mjs") {
  throw new Error("Unexpected source or generated Worker entry");
}
// Build a fresh allowlist. Never inherit production routes, secrets, services or Cron.
const config = {
  name: STAGING_NAME,
  account_id: STAGING_ACCOUNT,
  main: "../../staging/worker.mjs",
  compatibility_date: generated.compatibility_date,
  compatibility_flags: ["nodejs_compat"],
  workers_dev: true,
  preview_urls: false,
  routes: [],
  assets: { binding: "ASSETS", directory: "../../.output/public", run_worker_first: true },
  d1_databases: [{ binding: "DB", database_name: STAGING_NAME, database_id: STAGING_D1 }],
  vars: {
    ENVIRONMENT: "staging",
    SUPABASE_URL: STAGING_SUPABASE,
    STAGING_D1_ID: STAGING_D1,
    STAGING_SOURCE_COMMIT: head,
    ENABLE_DEMO_PORTAL_SEED: "false",
    ENABLE_DOCUMENT_NOTIFICATIONS: "false",
  },
  observability: { enabled: false },
  upload_source_maps: false,
};
const destination = path.join(root, ".wrangler/staging/wrangler.json");
await fs.mkdir(path.dirname(destination), { recursive: true });
await fs.writeFile(destination, JSON.stringify(config, null, 2) + "\n");
console.log("Prepared isolated staging configuration; production configuration unchanged.");
