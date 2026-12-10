import { describe, expect, it } from "vitest";
import {
  OFFICIAL_SESSIONS,
  filterOpenSessions,
  isTrulyBookableCasaSession,
  parseCisiaAtHomeSessions,
  parseShahriarBoardTables,
  type SessionItem,
} from "./cents";

/** Faithful slice of the live table at testcisia.it/calendario.php?tolc=cents. */
const CISIA_HTML = `<table id="calendario" class="tablesorter"><thead><tr class="head">
<th>MODALITÀ</th><th>UNIVERSITÀ</th><th>REGIONE</th><th>CITTÀ</th>
<th>FINE ISCRIZIONI</th><th>POSTI</th><th>STATO</th><th>DATA TEST</th>
</tr></thead><tbody>
<tr><td>CENT@UNI</td><td>Universita' degli studi di Trieste</td><td>FRIULI-VENEZIA GIULIA</td><td>TRIESTE</td><td><del>20/11/2026</del></td><td>71</td><td>ISCRIZIONI CONCLUSE</td><td>26/11/2026</td></tr>
<tr><td>CENT@UNI</td><td>Universita' degli studi di Messina</td><td>SICILIA</td><td>MESSINA</td><td><del>20/11/2026</del></td><td>60</td><td>ISCRIZIONI CONCLUSE</td><td>26/11/2026</td></tr>
<tr><td>CENT@CASA</td><td>Sapienza Università di Roma</td><td>LAZIO</td><td>ROMA</td><td><del>20/11/2026</del></td><td>0</td><td>ISCRIZIONI CONCLUSE</td><td>26/11/2026</td></tr>
<tr><td>CENT@CASA</td><td>Politecnico di Milano</td><td>LOMBARDIA</td><td>MILANO</td><td><del>20/11/2026</del></td><td>0</td><td>ISCRIZIONI CONCLUSE</td><td>26/11/2026</td></tr>
<tr><td>CENT@CASA</td><td>Università degli studi di Padova</td><td>VENETO</td><td>PADOVA</td><td><del>20/11/2026</del></td><td>0</td><td>ISCRIZIONI CONCLUSE</td><td>26/11/2026</td></tr>
<tr><td>CENT@CASA</td><td>Università degli studi di Teramo</td><td>ABRUZZO</td><td>TERAMO</td><td><del>20/11/2026</del></td><td>0</td><td>ISCRIZIONI CONCLUSE</td><td>26/11/2026</td></tr>
<tr><td>CENT@CASA</td><td>Università Ca' Foscari Venezia</td><td>VENETO</td><td>VENEZIA</td><td><del>20/11/2026</del></td><td>0</td><td>ISCRIZIONI CONCLUSE</td><td>26/11/2026</td></tr>
<tr><td>CENT@UNI</td><td>Universita' degli studi di Messina</td><td>SICILIA</td><td>MESSINA</td><td>11/12/2026</td><td>29</td><td>POSTI DISPONIBILI</td><td>17/12/2026</td></tr>
<tr><td>CENT@CASA</td><td>Sapienza Università di Roma</td><td>LAZIO</td><td>ROMA</td><td>11/12/2026</td><td>---</td><td>POSTI ESAURITI</td><td>17/12/2026</td></tr>
<tr><td>CENT@CASA</td><td>Politecnico di Milano</td><td>LOMBARDIA</td><td>MILANO</td><td>11/12/2026</td><td>---</td><td>POSTI ESAURITI</td><td>17/12/2026</td></tr>
<tr><td>CENT@UNI</td><td>Politecnico di Torino</td><td>PIEMONTE</td><td>TORINO</td><td>06/01/2027</td><td>---</td><td>POSTI ESAURITI</td><td>12/01/2027</td></tr>
</tbody></table>`;

describe("parseCisiaAtHomeSessions", () => {
  const sessions = parseCisiaAtHomeSessions(CISIA_HTML);

  it("keeps only CENT@CASA rows", () => {
    expect(sessions).toHaveLength(7);
    expect(sessions.every((s) => s.mode === "at-home")).toBe(true);
    expect(sessions.map((s) => s.university)).not.toContain("Universita' degli studi di Trieste");
  });

  it("maps the real CISIA status vocabulary", () => {
    expect(sessions.filter((s) => s.status === "closed")).toHaveLength(5);
    expect(sessions.filter((s) => s.status === "full")).toHaveLength(2);
    expect(sessions.every((s) => s.status !== "available")).toBe(true);
  });

  it("parses dates, deadline, region and seats from the raw cells", () => {
    const sapienza = sessions.find((s) => s.university.includes("Sapienza"))!;
    expect(sapienza.testDate).toBe("26 Nov 2026");
    expect(sapienza.month).toBe("Nov 2026");
    expect(sapienza.regCloseDate).toBe("20 Nov 2026 (2:00 PM CET)");
    expect(sapienza.region).toBe("LAZIO");
    expect(sapienza.seats).toBe(0);

    const december = sessions.find((s) => s.testDate === "17 Dec 2026")!;
    expect(december.seats).toBeNull();
  });

  it("publishes newly listed universities automatically", () => {
    const withNewUniversity = CISIA_HTML.replace(
      "<td>CENT@CASA</td><td>Sapienza Università di Roma</td>",
      "<td>CENT@CASA</td><td>Universit&agrave; degli studi di Bari Aldo Moro</td>"
    );
    const parsed = parseCisiaAtHomeSessions(withNewUniversity);
    const newcomer = parsed.find((s) => s.university.includes("Bari")) as SessionItem;
    expect(newcomer.university).toBe("Università degli studi di Bari Aldo Moro");
    expect(newcomer.slug).toBe("bari");
    expect(parsed).toHaveLength(7);
  });

  it("recognises an opened at-home session", () => {
    const opened = CISIA_HTML.replace(
      "<td>---</td><td>POSTI ESAURITI</td><td>17/12/2026",
      "<td>42</td><td>POSTI DISPONIBILI</td><td>17/12/2026"
    );
    const parsed = parseCisiaAtHomeSessions(opened);
    const available = parsed.filter((s) => s.status === "available");
    expect(available).toHaveLength(1);
    expect(available[0]!.seats).toBe(42);
  });

  it("uses stable IDs across row reordering (so auto-discovery can diff)", () => {
    const reversed = CISIA_HTML.replace(/<tr>[\s\S]*?<\/tr>/g, (row) => row).replace(
      /(<tbody>)([\s\S]*?)(<\/tbody>)/,
      (_, open: string, body: string, close: string) =>
        open + body.split(/(?=<tr>)/).reverse().join("") + close
    );
    const before = new Set(sessions.map((s) => s.id));
    const after = new Set(parseCisiaAtHomeSessions(reversed).map((s) => s.id));
    expect(after).toEqual(before);
  });
});

describe("parseShahriarBoardTables", () => {
  it("reads only the at-home table and ignores the on-site details block", () => {
    const html = `<h3>All sessions</h3><table class="cst-table"><thead><tr><th>University</th></tr></thead><tbody>
<tr><td>Universit&#039; degli studi di Padova</td><td>PADOVA</td><td>26 Nov 2026</td><td>20 Nov 2026</td><td>0</td><td><span class="cst-badge cst-closed">ISCRIZIONI CONCLUSE</span></td></tr>
</tbody></table><details><summary>On-site sessions</summary><table><tbody>
<tr><td>Universit&#039; degli studi di Messina</td><td>MESSINA</td><td>17 Dec 2026</td><td>11 Dec 2026</td><td>29</td><td><span class="cst-badge cst-ok">Seats available</span></td></tr>
</tbody></table></details>`;
    const parsed = parseShahriarBoardTables(html);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]!.university).toBe("Universit' degli studi di Padova");
    expect(parsed[0]!.mode).toBe("at-home");
    expect(parsed[0]!.status).toBe("closed");
  });
});

describe("OFFICIAL_SESSIONS baseline", () => {
  it("contains at-home sessions only", () => {
    expect(OFFICIAL_SESSIONS.length).toBeGreaterThan(0);
    expect(OFFICIAL_SESSIONS.every((s) => s.mode === "at-home")).toBe(true);
  });
});

describe("isTrulyBookableCasaSession & filterOpenSessions", () => {
  const dec4 = new Date("2026-12-04T12:00:00Z");

  it("rejects past/fake Sapienza 26/11/2026 (7 seats) on 04/12/2026", () => {
    const fakePast: SessionItem = {
      id: "cisia-fake-past",
      slug: "sapienza",
      university: "Sapienza Università di Roma",
      city: "Roma",
      testType: "CEnT-S",
      academicGroup: "STEM & Computer Science",
      testDate: "26 Nov 2026",
      month: "Nov 2026",
      regCloseDate: "20 Nov 2026 (2:00 PM CET)",
      mode: "at-home",
      seats: 7,
      status: "available",
      bookingUrl: "https://testcisia.it/calendario.php?tolc=cents&lingua=inglese",
    };
    expect(isTrulyBookableCasaSession(fakePast, dec4)).toBe(false);
    expect(filterOpenSessions([fakePast], dec4)).toHaveLength(0);
  });

  it("rejects on-site, 0 seats, closed/full status, and expired regCloseDate", () => {
    const base: SessionItem = {
      id: "s-1",
      slug: "padova",
      university: "Università degli studi di Padova",
      city: "Padova",
      testType: "CEnT-S",
      academicGroup: "STEM & Computer Science",
      testDate: "17 Dec 2026",
      month: "Dec 2026",
      regCloseDate: "11 Dec 2026 (2:00 PM CET)",
      mode: "at-home",
      seats: 12,
      status: "available",
      bookingUrl: "https://testcisia.it/calendario.php?tolc=cents&lingua=inglese",
    };

    expect(isTrulyBookableCasaSession({ ...base, mode: "on-site" }, dec4)).toBe(false);
    expect(isTrulyBookableCasaSession({ ...base, seats: 0 }, dec4)).toBe(false);
    expect(isTrulyBookableCasaSession({ ...base, seats: null }, dec4)).toBe(false);
    expect(isTrulyBookableCasaSession({ ...base, status: "full" }, dec4)).toBe(false);
    expect(isTrulyBookableCasaSession({ ...base, status: "closed" }, dec4)).toBe(false);
    expect(isTrulyBookableCasaSession({ ...base, regCloseDate: "03 Dec 2026 (2:00 PM CET)" }, dec4)).toBe(false);
  });

  it("accepts genuine future bookable @CASA session", () => {
    const valid: SessionItem = {
      id: "s-valid",
      slug: "padova",
      university: "Università degli studi di Padova",
      city: "Padova",
      testType: "CEnT-S",
      academicGroup: "STEM & Computer Science",
      testDate: "17 Dec 2026",
      month: "Dec 2026",
      regCloseDate: "11 Dec 2026 (2:00 PM CET)",
      mode: "at-home",
      seats: 14,
      status: "available",
      bookingUrl: "https://testcisia.it/calendario.php?tolc=cents&lingua=inglese",
    };

    expect(isTrulyBookableCasaSession(valid, dec4)).toBe(true);
    expect(filterOpenSessions([valid], dec4)).toHaveLength(1);
  });
});
