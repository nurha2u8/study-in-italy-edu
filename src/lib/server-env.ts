/**
 * Server-only runtime environment binding helper.
 * Bridges Cloudflare Pages / Workers execution env with Node / Vite process.env.
 */
const runtimeEnv: Record<string, string> = {};

export function setRuntimeEnv(env: unknown) {
  if (env && typeof env === "object") {
    for (const [key, value] of Object.entries(env as Record<string, unknown>)) {
      if (typeof value === "string") {
        runtimeEnv[key] = value;
        try {
          if (typeof process !== "undefined" && process.env) {
            process.env[key] = value;
          }
        } catch {
          // Ignore immutable process.env in strict runtimes
        }
      }
    }
  }
}

export function getServerEnv(key: string): string | undefined {
  if (runtimeEnv[key]) return runtimeEnv[key];
  if (typeof process !== "undefined" && process.env && process.env[key]) {
    return process.env[key];
  }
  return undefined;
}
