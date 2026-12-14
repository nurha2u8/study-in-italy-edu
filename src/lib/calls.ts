import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import fallbackCalls from "@/data/calls.json";
import type { CallRow } from "./deadlines";
import { getLiveCallData } from "./aws-sync";
import { getRuntimeDb } from "./d1-runtime";
import { readDeadlinesSnapshot, rowToCallRow, type DeadlinesSnapshot } from "./deadlines-store";
import {
  bundledFallbackProvenance,
  databaseProvenance,
  liveSourceProvenance,
  type DeadlineProvenance,
} from "./deadline-provenance";

export interface DeadlineFeed {
  calls: CallRow[];
  provenance: DeadlineProvenance;
}

/**
 * One read decides both the rows and their provenance, so the disclosure always describes the rows
 * on screen: synced D1 rows first; the live source read only until the first sync lands; the
 * bundled snapshot when neither is available.
 */
export async function loadDeadlineFeed(): Promise<DeadlineFeed> {
  const db = getRuntimeDb();
  const snapshot: DeadlinesSnapshot | null = db ? await readDeadlinesSnapshot(db) : null;
  if (snapshot && snapshot.rows.length > 0) {
    return {
      calls: snapshot.rows.map((row) => rowToCallRow(row)),
      provenance: databaseProvenance(snapshot.lastSuccess, snapshot.lastAttempt),
    };
  }
  const live = await getLiveCallData(false);
  if (live.source === "live" && live.calls.length > 0) {
    // fetchedAt is the real read time only for a live read (the snapshot path stamps "now").
    return { calls: live.calls, provenance: liveSourceProvenance(live.fetchedAt, snapshot?.lastSuccess ?? null, snapshot?.lastAttempt ?? null) };
  }
  return {
    calls: live.calls.length > 0 ? live.calls : (fallbackCalls as CallRow[]),
    provenance: bundledFallbackProvenance(snapshot?.lastSuccess ?? null, snapshot?.lastAttempt ?? null),
  };
}

export const listCalls = createServerFn({ method: "GET" }).handler(async (): Promise<CallRow[]> => {
  return (await loadDeadlineFeed()).calls;
});

/** Where the rows from listCalls came from and when they were last synced or read. */
export const getDeadlineProvenance = createServerFn({ method: "GET" }).handler(async (): Promise<DeadlineProvenance> => {
  return (await loadDeadlineFeed()).provenance;
});

const FIVE_MINUTES = 1000 * 60 * 5;

export const callsQuery = queryOptions({
  queryKey: ["calls"],
  queryFn: async () => {
    try {
      const res = await listCalls();
      return res && res.length > 0 ? res : (fallbackCalls as CallRow[]);
    } catch (err) {
      console.warn("callsQuery: deadline feed failed, using the bundled fallback snapshot:", err);
      return fallbackCalls as CallRow[];
    }
  },
  staleTime: FIVE_MINUTES,
  gcTime: 1000 * 60 * 60,
  // Keeps every mounted deadlines/blog/home view current without admin edits.
  refetchInterval: FIVE_MINUTES,
});

export const deadlineProvenanceQuery = queryOptions({
  queryKey: ["calls-provenance"],
  queryFn: async (): Promise<DeadlineProvenance | null> => {
    try {
      return await getDeadlineProvenance();
    } catch {
      // Unknown, not invented: the disclosure says the status could not be loaded.
      return null;
    }
  },
  staleTime: FIVE_MINUTES,
  refetchInterval: FIVE_MINUTES,
});
