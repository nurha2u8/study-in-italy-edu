import { createServerFn } from "@tanstack/react-start";
import fallbackCalls from "@/data/calls.json";
import type { CallRow } from "./deadlines";
import {
  DEADLINE_SOURCE_URL,
  MIN_UNIVERSITIES_FOR_SYNC,
  parseDeadlineSource,
  recordToCallRow,
} from "./deadlines-sync";

/**
 * Legacy live-read path for the deadlines page. The D1 store is the primary
 * source (see deadlines-store.ts); this module serves the page only while D1
 * has no synced rows yet. Parsing lives in deadlines-sync.ts, so there is one
 * parser for both paths.
 */

export const AWS_UNIVERSITY_LIST_URL = DEADLINE_SOURCE_URL;
const CACHE_TTL_MS = 15 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8000;

export interface CallsSyncResult {
  calls: CallRow[];
  /** When the source page was fetched for these rows; null for the bundled snapshot (no fetch produced them). */
  fetchedAt: string | null;
  source: "live" | "snapshot" | "fallback";
  count: number;
}

/** Pure parser over the raw HTML from the source page; `fetchedAt` is when that HTML was fetched. */
export function parseAwsUniversityCalls(html: string, fetchedAt: string | null = null): CallRow[] {
  return parseDeadlineSource(html).records.map((record) => recordToCallRow(record, fetchedAt));
}

const snapshot = fallbackCalls as CallRow[];

async function fetchHtml(): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(AWS_UNIVERSITY_LIST_URL, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
    });
    return response.ok ? await response.text() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function loadCalls(): Promise<CallsSyncResult> {
  const html = await fetchHtml();
  if (html) {
    // Taken once, when the page has been fetched: every row of this read gets this time.
    const fetchedAt = new Date().toISOString();
    const parsed = parseDeadlineSource(html);
    // A structural change on the source must not silently blank the page.
    if (parsed.universityCount >= MIN_UNIVERSITIES_FOR_SYNC) {
      const calls = parsed.records.map((record) => recordToCallRow(record, fetchedAt));
      return { calls, fetchedAt, source: "live", count: calls.length };
    }
  }
  return {
    calls: snapshot,
    // No live fetch produced these rows, so there is no fetch time to report.
    fetchedAt: null,
    source: "snapshot",
    count: snapshot.length,
  };
}

type Cache = { data: CallsSyncResult; expiresAt: number };
const CACHE_KEY = Symbol.for("eurobangla.aws.callsCache");
const INFLIGHT_KEY = Symbol.for("eurobangla.aws.callsInflight");
type CacheScope = typeof globalThis & {
  [CACHE_KEY]?: Cache;
  [INFLIGHT_KEY]?: Promise<CallsSyncResult> | null;
};

async function getCachedCalls(force: boolean): Promise<CallsSyncResult> {
  const scope = globalThis as CacheScope;
  const cached = scope[CACHE_KEY];
  if (!force && cached && cached.expiresAt > Date.now()) return cached.data;
  if (!force && scope[INFLIGHT_KEY]) return scope[INFLIGHT_KEY]!;

  const request = loadCalls().then((data) => {
    scope[CACHE_KEY] = { data, expiresAt: Date.now() + CACHE_TTL_MS };
    return data;
  }).finally(() => {
    scope[INFLIGHT_KEY] = null;
  });

  scope[INFLIGHT_KEY] = request;
  return request;
}

/** Shared by the listCalls server function; returns live calls or the snapshot. */
export async function getLiveCallData(force = false): Promise<CallsSyncResult> {
  return getCachedCalls(force);
}

export const fetchLiveUniversityCalls = createServerFn({ method: "GET" }).handler(
  async (): Promise<CallsSyncResult> => getCachedCalls(false)
);

export const refreshUniversityCalls = createServerFn({ method: "POST" }).handler(
  async (): Promise<CallsSyncResult> => getCachedCalls(true)
);

export const getCallsSyncMeta = createServerFn({ method: "GET" }).handler(async () => {
  const data = await getCachedCalls(false);
  return { fetchedAt: data.fetchedAt, source: data.source, count: data.count };
});
