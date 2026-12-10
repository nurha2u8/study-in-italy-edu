import type { DeadlinesD1 } from "./deadlines-store";

/**
 * The D1 binding for server functions, which do not receive the Worker env.
 * server.ts sets it on every fetch and scheduled invocation before any work runs.
 */
let runtimeDb: DeadlinesD1 | null = null;

function isD1(value: unknown): value is DeadlinesD1 {
  return Boolean(value) && typeof (value as DeadlinesD1).prepare === "function" && typeof (value as DeadlinesD1).batch === "function";
}

export function setRuntimeDb(env: unknown): void {
  const db = env && typeof env === "object" ? (env as { DB?: unknown }).DB : undefined;
  if (isD1(db)) runtimeDb = db;
}

export function getRuntimeDb(): DeadlinesD1 | null {
  return runtimeDb;
}
