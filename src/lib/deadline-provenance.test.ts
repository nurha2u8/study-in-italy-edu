import { describe, it, expect, vi, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import bundledCalls from "@/data/calls.json";
import type { CallRow } from "./deadlines";
import { DEADLINE_SOURCE_URL } from "./deadlines-sync";
import {
  DEADLINE_SOURCE_PAGE,
  DEADLINE_STALE_AFTER_MS,
  DEADLINE_SYNC_INTERVAL_HOURS,
  bundledFallbackProvenance,
  databaseProvenance,
  describeDeadlineProvenance,
  isBundledSnapshot,
  liveSourceProvenance,
  resolveDeadlineProvenance,
} from "./deadline-provenance";

const getLiveCallData = vi.fn();
const getRuntimeDb = vi.fn();
const readDeadlinesSnapshot = vi.fn();
vi.mock("./aws-sync", () => ({ getLiveCallData: (...a: unknown[]) => getLiveCallData(...a) }));
vi.mock("./d1-runtime", () => ({ getRuntimeDb: () => getRuntimeDb() }));
vi.mock("./deadlines-store", async (orig) => ({
  ...(await orig<typeof import("./deadlines-store")>()),
  readDeadlinesSnapshot: (...a: unknown[]) => readDeadlinesSnapshot(...a),
}));

const NOW = new Date("2026-12-15T06:00:00Z");
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000).toISOString();
const ok = (at: string) => ({ synced_at: at, status: "ok" });
const err = (at: string) => ({ synced_at: at, status: "error" });
const bundled = bundledCalls as CallRow[];
const liveRows = [{ id: "padova__1st-call__x" }, { id: "bologna__1st-call__y" }];

function allText(s: ReturnType<typeof describeDeadlineProvenance>) {
  return `${s.modeLabel} ${s.status}`;
}

describe("source constants", () => {
  it("points at the same page the sync parses", () => {
    expect(DEADLINE_SOURCE_PAGE).toBe(DEADLINE_SOURCE_URL);
  });
  it("uses the six-hour interval configured for the scheduled sync", () => {
    const server = fs.readFileSync(path.join(process.cwd(), "src", "server.ts"), "utf8");
    expect(server).toContain(`DEADLINES_SYNC_CRON_6H = "0 */${DEADLINE_SYNC_INTERVAL_HOURS} * * *"`);
    expect(DEADLINE_STALE_AFTER_MS).toBe(12 * 3_600_000);
  });
});

describe("describing each data state", () => {
  it("database data: shows the real last successful sync time, quietly", () => {
    const s = describeDeadlineProvenance(databaseProvenance(ok(hoursAgo(2)), ok(hoursAgo(2))), NOW);
    expect(s.tone).toBe("neutral");
    expect(s.stale).toBe(false);
    expect(s.status).toBe("Last successful database sync: 15 Dec 2026, 10:00 (Dhaka time).");
  });

  it("stale database data: warns once two scheduled intervals pass without a successful sync", () => {
    expect(describeDeadlineProvenance(databaseProvenance(ok(hoursAgo(11)), ok(hoursAgo(11))), NOW).stale).toBe(false);
    const s = describeDeadlineProvenance(databaseProvenance(ok(hoursAgo(13)), ok(hoursAgo(13))), NOW);
    expect(s).toMatchObject({ tone: "warning", stale: true });
    expect(s.status).toContain("may be out of date");
    expect(s.status).toContain("every 6 hours");
  });

  it("missing sync timestamp: says so instead of inventing one", () => {
    const s = describeDeadlineProvenance(databaseProvenance(null, null), NOW);
    expect(s).toMatchObject({ tone: "neutral", stale: false, status: "Last successful sync information is unavailable." });
  });

  it("failed latest attempt: warns and keeps the last successful time", () => {
    const p = databaseProvenance(ok(hoursAgo(3)), err(hoursAgo(1)));
    expect(p.lastAttemptFailed).toBe(true);
    const s = describeDeadlineProvenance(p, NOW);
    expect(s.tone).toBe("warning");
    expect(s.status).toContain("The latest sync attempt failed");
    expect(s.status).toContain("15 Dec 2026, 09:00 (Dhaka time)");
    // An older failure followed by a success is not a current failure.
    expect(databaseProvenance(ok(hoursAgo(1)), err(hoursAgo(3))).lastAttemptFailed).toBe(false);
  });

  it("live source fallback: reports the real read time and that the database copy is unavailable", () => {
    const s = describeDeadlineProvenance(liveSourceProvenance(hoursAgo(0.25)), NOW);
    expect(s.tone).toBe("neutral");
    expect(s.modeLabel).toBe("Read from the source");
    expect(s.status).toContain("Read directly from the source on 15 Dec 2026, 11:45 (Dhaka time).");
    expect(s.status).toContain("The synced database copy is not available.");
    expect(describeDeadlineProvenance(liveSourceProvenance("not-a-date"), NOW).status).toContain("the read time is not recorded");
  });

  it("bundled fallback and source failure: warns and gives the saved copy's recorded date", () => {
    const p = bundledFallbackProvenance();
    expect(p.snapshotCheckedOn).toBe("2026-11-23");
    const s = describeDeadlineProvenance(p, NOW);
    expect(s.tone).toBe("warning");
    expect(s.modeLabel).toBe("Saved fallback copy");
    expect(s.status).toBe("Showing saved fallback data because the live source is unavailable. This copy was last checked on 23 Nov 2026.");
  });

  it("metadata unavailable: says the status could not be loaded", () => {
    const s = describeDeadlineProvenance(null, NOW);
    expect(s).toMatchObject({ tone: "neutral", modeLabel: "Source status unknown" });
    expect(s.status).toContain("could not be loaded");
  });

  it("never calls the aggregator official or verified", () => {
    const states = [
      databaseProvenance(ok(hoursAgo(2)), ok(hoursAgo(2))),
      databaseProvenance(ok(hoursAgo(30)), err(hoursAgo(1))),
      databaseProvenance(null, null),
      liveSourceProvenance(hoursAgo(1)),
      bundledFallbackProvenance(),
      null,
    ];
    for (const p of states) expect(allText(describeDeadlineProvenance(p, NOW))).not.toMatch(/official|verified/i);
  });
});

describe("matching the disclosure to the rows on screen", () => {
  it("recognises the bundled snapshot by its rows", () => {
    expect(isBundledSnapshot(bundled)).toBe(true);
    expect(isBundledSnapshot(bundled.slice(1))).toBe(false);
    expect(isBundledSnapshot(liveRows)).toBe(false);
    expect(isBundledSnapshot([])).toBe(false);
  });

  it("client-side fallback with no metadata is still identified as bundled fallback", () => {
    expect(resolveDeadlineProvenance(null, bundled)?.mode).toBe("bundled_fallback");
  });

  it("rows win when metadata disagrees", () => {
    expect(resolveDeadlineProvenance(databaseProvenance(ok(hoursAgo(1)), ok(hoursAgo(1))), bundled)?.mode).toBe("bundled_fallback");
    expect(resolveDeadlineProvenance(bundledFallbackProvenance(), liveRows)).toBeNull();
    expect(resolveDeadlineProvenance(liveSourceProvenance(hoursAgo(1)), liveRows)?.mode).toBe("live_source");
  });
});

describe("loadDeadlineFeed decides rows and provenance together", () => {
  beforeEach(() => {
    getLiveCallData.mockReset();
    getRuntimeDb.mockReset();
    readDeadlinesSnapshot.mockReset();
  });

  const d1Row = {
    id: "padova__1st-call__x", university_slug: "padova", university_name: "University of Padua", call_label: "1st call",
    degree_level: "All", open_date: "2026-12-01", close_date: "2027-01-10", raw_date_text: "", application_fee: "€30",
    english_requirement: null, moi_accepted: 0, status: "open", source_url: DEADLINE_SOURCE_URL, portal_url: null, updated_at: hoursAgo(2),
  };

  it("database data when D1 has rows, with the logged sync times", async () => {
    getRuntimeDb.mockReturnValue({});
    readDeadlinesSnapshot.mockResolvedValue({ rows: [d1Row], lastSuccess: ok(hoursAgo(2)), lastAttempt: ok(hoursAgo(2)) });
    const { loadDeadlineFeed } = await import("./calls");
    const feed = await loadDeadlineFeed();
    expect(feed.calls.map((c) => c.id)).toEqual(["padova__1st-call__x"]);
    expect(feed.provenance).toMatchObject({ mode: "database", lastSuccessfulSyncAt: hoursAgo(2), lastAttemptFailed: false });
    expect(getLiveCallData).not.toHaveBeenCalled();
  });

  it("live source when D1 is empty and the source read succeeds", async () => {
    getRuntimeDb.mockReturnValue({});
    readDeadlinesSnapshot.mockResolvedValue({ rows: [], lastSuccess: null, lastAttempt: err(hoursAgo(1)) });
    getLiveCallData.mockResolvedValue({ calls: liveRows, fetchedAt: hoursAgo(0.1), source: "live", count: 2 });
    const { loadDeadlineFeed } = await import("./calls");
    const feed = await loadDeadlineFeed();
    expect(feed.provenance).toMatchObject({ mode: "live_source", retrievedAt: hoursAgo(0.1), lastSuccessfulSyncAt: null, lastAttemptFailed: true });
  });

  it("bundled fallback when the source read fails, without the snapshot path's invented fetch time", async () => {
    getRuntimeDb.mockReturnValue(null);
    getLiveCallData.mockResolvedValue({ calls: bundled, fetchedAt: NOW.toISOString(), source: "snapshot", count: bundled.length });
    const { loadDeadlineFeed } = await import("./calls");
    const feed = await loadDeadlineFeed();
    expect(feed.calls).toHaveLength(bundled.length);
    expect(feed.provenance).toMatchObject({ mode: "bundled_fallback", retrievedAt: null, lastSuccessfulSyncAt: null, snapshotCheckedOn: "2026-11-23" });
  });
});
