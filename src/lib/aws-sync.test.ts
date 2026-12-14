import { afterEach, describe, expect, it, vi } from "vitest";
import { AWS_UNIVERSITY_LIST_URL, getLiveCallData, parseAwsUniversityCalls } from "./aws-sync";
import { DEADLINE_SOURCE_URL } from "./deadlines-sync";

/** Slice of the real raw HTML served by the source page (before DataTables runs). */
const HTML = `<table class="display nowrap uni-dir-table dataTable no-footer"><thead><tr>
<th>#</th><th>Universities</th><th>Apply Link</th><th>Tutorial</th><th>Fees(EUR)</th>
<th>Certificate</th><th>Open Date</th><th>Deadline</th><th>Application Call</th><th>Status</th>
</tr></thead><tbody>
<tr><td>1</td><td>Ca&#8217; Foscari University of Venice</td><td><a href="https://apply.unive.it/">Open</a></td><td>&mdash;</td><td>30</td><td>IELTS B2</td><td>17-Dec-2025</td><td>14-Jan-2026</td><td>1st Call</td><td>Open</td></tr>
<tr><td>2</td><td>University of Padua</td><td><a href="https://apply.unipd.it/">Open</a></td><td><a href="https://www.unipd.it/en/how-apply">Open</a></td><td>60</td><td>MOI / IELTS B2</td><td>01-Apr-2027</td><td>01-Jun-2027</td><td>3rd Call</td><td>Upcoming</td></tr>
<tr><td>3</td><td>University of Udine</td><td><a href="https://www.uniud.it/en/">Open</a></td><td>&mdash;</td><td>00</td><td>MOI / IELTS B2</td><td>14-May-2026</td><td>&mdash;</td><td>1st Call</td><td>Upcoming</td></tr>
<tr><td>4</td><td>University of a Brand New Town</td><td><a href="https://example.edu/apply">Open</a></td><td>&mdash;</td><td>25</td><td>IELTS B2</td><td>02-Feb-2027</td><td>19-Mar-2027</td><td>2nd Call</td><td>Upcoming</td></tr>
</tbody></table>`;

/** One source read: the time the page was fetched (late evening UTC, already 15 Dec in Dhaka). */
const FETCHED_AT = "2026-12-14T19:36:00.000Z";

describe("parseAwsUniversityCalls", () => {
  const calls = parseAwsUniversityCalls(HTML, FETCHED_AT);

  it("maps the source table columns into the site's CallRow contract", () => {
    expect(calls).toHaveLength(4);
    const ca = calls[0]!;
    expect(ca.university_name).toBe("Ca' Foscari University of Venice");
    expect(ca.university_slug).toBe("venice-ca-foscari");
    expect(ca.open_date).toBe("2025-12-17");
    expect(ca.close_date).toBe("2026-01-14");
    expect(ca.open_date_str).toBe("17-Dec-2025");
    expect(ca.deadline_str).toBe("14-Jan-2026");
    expect(ca.fee).toBe("€30");
    expect(ca.certificate).toBe("IELTS B2");
    expect(ca.portal_url).toBe("https://apply.unive.it/");
    expect(ca.tutorial_url).toBeNull();
    expect(ca.source_url).toBe(DEADLINE_SOURCE_URL);
    expect(ca.verified).toBe(true);
  });

  it("attributes every row to the third-party aggregator page, never an official registry", () => {
    expect(DEADLINE_SOURCE_URL).toBe("https://abroadwithshariar.com/italian-university-list/");
    for (const c of calls) {
      expect(c.source_url).toBe(DEADLINE_SOURCE_URL);
      expect(JSON.stringify(c)).not.toMatch(/official|intake registry/i);
    }
  });

  it("dates every row of one read with that read's fetch time (UTC date, as before)", () => {
    expect(new Set(calls.map((c) => c.checked_on))).toEqual(new Set(["2026-12-14"]));
  });

  it("leaves checked_on empty when the fetch time is unknown instead of using today", () => {
    expect(parseAwsUniversityCalls(HTML).every((c) => c.checked_on === null)).toBe(true);
    expect(parseAwsUniversityCalls(HTML, "not-a-time").every((c) => c.checked_on === null)).toBe(true);
  });

  it("never stores the source's stale status — dates drive central callStatus()", () => {
    expect(calls.every((c) => c.status === null)).toBe(true);
  });

  it("handles missing deadlines, free fees and tutorial links", () => {
    const udine = calls.find((c) => c.university_name?.includes("Udine"))!;
    expect(udine.close_date).toBeNull();
    expect(udine.deadline_str).toBeNull();
    expect(udine.fee).toBe("Free");
    expect(udine.tutorial_url).toBeNull();

    const padua = calls.find((c) => c.university_name?.includes("Padua"))!;
    expect(padua.tutorial_url).toBe("https://www.unipd.it/en/how-apply");
  });

  it("auto-discovers new universities with a generated slug", () => {
    const newcomer = calls.find((c) => c.university_name?.includes("Brand New"))!;
    expect(newcomer.university_slug).toBe("university-of-a-brand-new-town");
    expect(newcomer.call_name).toBe("2nd Call");
  });

  it("returns nothing when the source table structure changes", () => {
    expect(parseAwsUniversityCalls("<html><body>no table</body></html>")).toEqual([]);
  });
});

describe("live read timestamps", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("stamps one fetch time on the result and on every row, taken when the page arrives", async () => {
    // Enough distinct universities to pass the parse guard (20).
    const rows = Array.from({ length: 22 }, (_, i) =>
      `<tr><td>${i + 1}</td><td>Test University ${i + 1}</td><td><a href="https://example.edu/${i}">Open</a></td><td>&mdash;</td><td>30</td><td>IELTS B2</td><td>01-Dec-2026</td><td>20-Jan-2027</td><td>1st Call</td><td>Open</td></tr>`
    ).join("");
    const page = `<table class="uni-dir-table"><tbody>${rows}</tbody></table>`;
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-10T08:00:00.000Z"));
    vi.stubGlobal("fetch", vi.fn(async () => {
      // The page arrives later than the request started; that arrival is the fetch time.
      vi.setSystemTime(new Date(FETCHED_AT));
      return new Response(page, { status: 200 });
    }));
    const result = await getLiveCallData(true);
    expect(result.source).toBe("live");
    expect(result.fetchedAt).toBe(FETCHED_AT);
    expect(result.calls).toHaveLength(22);
    expect(new Set(result.calls.map((c) => c.checked_on))).toEqual(new Set(["2026-12-14"]));
    expect(result.calls.every((c) => c.source_url === DEADLINE_SOURCE_URL)).toBe(true);
  });
});

describe("bundled snapshot result", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("reports no fetch time when the source cannot be read", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-15T09:00:00.000Z"));
    vi.stubGlobal("fetch", vi.fn(async () => new Response("down", { status: 503 })));
    const result = await getLiveCallData(true);
    expect(result.source).toBe("snapshot");
    expect(result.fetchedAt).toBeNull();
    expect(result.calls.length).toBeGreaterThan(0);
  });
});
