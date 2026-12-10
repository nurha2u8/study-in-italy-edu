import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import fallbackCalls from "@/data/calls.json";
import type { CallRow } from "./deadlines";
import { getCallsSyncMeta as legacySyncMeta, getLiveCallData } from "./aws-sync";
import { getRuntimeDb } from "./d1-runtime";
import { readDeadlinesSnapshot, rowToCallRow } from "./deadlines-store";

/** Synced D1 rows first; the legacy live read only until the first sync lands. */
export const listCalls = createServerFn({ method: "GET" }).handler(async (): Promise<CallRow[]> => {
  const db = getRuntimeDb();
  if (db) {
    const snapshot = await readDeadlinesSnapshot(db);
    if (snapshot.rows.length > 0) return snapshot.rows.map((row) => rowToCallRow(row));
  }
  const live = await getLiveCallData(false);
  return live.calls.length > 0 ? live.calls : (fallbackCalls as CallRow[]);
});

export const getDeadlinesSyncMeta = createServerFn({ method: "GET" }).handler(async () => {
  const db = getRuntimeDb();
  if (db) {
    const snapshot = await readDeadlinesSnapshot(db);
    if (snapshot.lastSuccess) {
      return {
        fetchedAt: snapshot.lastSuccess.synced_at,
        source: "d1" as const,
        count: snapshot.lastSuccess.calls_count,
        universities: snapshot.lastSuccess.universities_count,
        lastAttemptStatus: snapshot.lastAttempt?.status ?? null,
        lastAttemptError: snapshot.lastAttempt?.status === "error" ? snapshot.lastAttempt.error_message : null,
      };
    }
  }
  const legacy = await legacySyncMeta();
  return { ...legacy, universities: null, lastAttemptStatus: null, lastAttemptError: null };
});

const FIVE_MINUTES = 1000 * 60 * 5;

export const callsQuery = queryOptions({
  queryKey: ["calls"],
  queryFn: async () => {
    try {
      const res = await listCalls();
      return res && res.length > 0 ? res : (fallbackCalls as CallRow[]);
    } catch (err) {
      console.warn("callsQuery: live sync failed, using verified local fallback:", err);
      return fallbackCalls as CallRow[];
    }
  },
  staleTime: FIVE_MINUTES,
  gcTime: 1000 * 60 * 60,
  // Keeps every mounted deadlines/blog/home view current without admin edits.
  refetchInterval: FIVE_MINUTES,
});

export const callsSyncMetaQuery = queryOptions({
  queryKey: ["calls-sync-meta"],
  queryFn: async () => {
    try {
      return await getDeadlinesSyncMeta();
    } catch {
      return null;
    }
  },
  staleTime: FIVE_MINUTES,
  refetchInterval: FIVE_MINUTES,
});
