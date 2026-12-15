// No application runtime imports: sanitize before Vitest or its config is loaded.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { sanitizeTestEnvironment } from "./test-isolation.mjs";

const preload = new URL("./test-preload.mjs", import.meta.url).href;
const env = sanitizeTestEnvironment(process.env);
env.NODE_ENV = "test";
// Propagate the guard to Node subprocesses created by tests (including plain spawn).
env.NODE_OPTIONS = (env.NODE_OPTIONS || "") + " --import=" + JSON.stringify(preload);
const child = spawn(
  process.execPath,
  [
    fileURLToPath(new URL("../node_modules/vitest/vitest.mjs", import.meta.url)),
    ...process.argv.slice(2),
  ],
  { env, stdio: "inherit" },
);
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("error", () => {
  console.error("Unable to start isolated test process");
  process.exitCode = 1;
});
child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
