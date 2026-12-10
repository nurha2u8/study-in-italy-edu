import { describe, expect, it } from "vitest";
import { AWS_UNIVERSITY_LIST_URL, parseAwsUniversityCalls } from "./aws-sync";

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

describe("parseAwsUniversityCalls", () => {
  const calls = parseAwsUniversityCalls(HTML);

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
    expect(ca.source_url).toBe("Official Intake Registry");
    expect(ca.verified).toBe(true);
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
