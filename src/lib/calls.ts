import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import fallbackCalls from "@/data/calls.json";
import type { CallRow } from "./deadlines";
import { getLiveCallData } from "./aws-sync";
import { getRuntimeDb } from "./d1-runtime";
import { readDeadlinesSnapshot, rowToCallRow, type DeadlinesD1, type DeadlinesSnapshot } from "./deadlines-store";
import { applyDeadlineOverrides, readPublicDeadlineOverrides } from "./deadline-overrides-public";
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
 * bundled snapshot when neither is available. Stored admin deadline overrides are applied to
 * whichever rows were chosen, so every public page sees the same effective dataset.
 */
export async function loadDeadlineFeed(): Promise<DeadlineFeed> {
  const db = getRuntimeDb();
  const feed = await loadSourceFeed(db);
  return { ...feed, calls: await withAdminOverrides(db, feed.calls) };
}

/** Overrides live in D1; without D1, or if they cannot be read, the source rows are served as they are. */
async function withAdminOverrides(db: DeadlinesD1 | null, calls: CallRow[]): Promise<CallRow[]> {
  if (!db) return calls;
  try {
    return applyDeadlineOverrides(calls, await readPublicDeadlineOverrides(db));
  } catch (error) {
    console.warn("Deadline overrides unavailable; serving source rows:", error instanceof Error ? error.message : "unknown error");
    return calls;
  }
}

async function loadSourceFeed(db: DeadlinesD1 | null): Promise<DeadlineFeed> {
  const snapshot: DeadlinesSnapshot | null = db ? await readDeadlinesSnapshot(db) : null;
  if (snapshot && snapshot.rows.length > 0) {
    return {
      calls: snapshot.rows.map((row) => rowToCallRow(row)),
      provenance: databaseProvenance(snapshot.lastSuccess, snapshot.lastAttempt),
    };
  }
  const live = await getLiveCallData(false);
  if (live.source === "live" && live.calls.length > 0) {
    // fetchedAt is the real read time of a live read; the snapshot path reports none.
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

/**
 * The source rows before admin overrides (database, live read or bundled, as listCalls picks them).
 * The admin page anchors corrections to these and shows whether each stored override still applies.
 * Public data only: the same rows the feed serves, without corrections.
 */
export const listSourceCalls = createServerFn({ method: "GET" }).handler(async (): Promise<CallRow[]> => {
  return (await loadSourceFeed(getRuntimeDb())).calls;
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

export const sourceCallsQuery = queryOptions({
  queryKey: ["calls-source"],
  queryFn: async (): Promise<CallRow[]> => {
    try {
      const rows = await listSourceCalls();
      return rows && rows.length > 0 ? rows : (fallbackCalls as CallRow[]);
    } catch {
      return fallbackCalls as CallRow[];
    }
  },
  staleTime: FIVE_MINUTES,
});
