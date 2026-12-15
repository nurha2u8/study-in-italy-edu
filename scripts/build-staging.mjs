import { spawnSync } from "node:child_process";
import path from "node:path";
import { sanitizeTestEnvironment } from "./test-isolation.mjs";
import { STAGING_SUPABASE } from "../staging/policy.mjs";

// Build with explicit public staging values; never inherit provider/service keys.
const env = sanitizeTestEnvironment(process.env);
for (const name of Object.keys(env)) {
  if (/SECRET|TOKEN|PASSWORD|(?:^|_)KEY$/.test(name)) delete env[name];
}
delete env.NODE_OPTIONS;
env.VITE_STAGING_ISOLATION = "true";
env.VITE_SUPABASE_URL = STAGING_SUPABASE;
// A staging publishable key must be provisioned and verified independently.
// Until then the browser client stays unconfigured, without production fallback.
env.VITE_SUPABASE_PUBLISHABLE_KEY = "";
const command = process.platform === "win32" ? process.execPath : "npm";
const args = process.platform === "win32"
  ? [path.join(path.dirname(process.execPath), "node_modules/npm/bin/npm-cli.js"), "run", "build"]
  : ["run", "build"];
const result = spawnSync(command, args, {
  env,
  stdio: "inherit",
});
process.exitCode = result.status ?? 1;
