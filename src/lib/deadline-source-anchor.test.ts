import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { universities } from "@/data/universities";
import { resolveCanonicalUniversitySlug, type CallRow } from "./deadlines";
import { parseDeadlineSource } from "./deadlines-sync";
import { rowToCallRow } from "./deadlines-store";
import { mergeDeadlineOverrides } from "./deadlines-merge";
import { applyDeadlineOverrides, resolveAdminOverride, type PublicDeadlineOverride } from "./deadline-overrides-public";
import { anchorIdForRound, buildOverridePayload, unanchoredSaveBlocker } from "./deadline-override-form";
import { SOURCE_ANCHOR_PREFIX, anchorForRound, decodeSourceAnchor, encodeSourceAnchor } from "./deadline-source-anchor";
import { handleAdminCmsApiRequest } from "./admin-api";

const NOW = new Date("2026-12-14T06:00:00Z");
const FIXTURE = fs.readFileSync(path.join(process.cwd(), "src", "lib", "fixtures", "shariar-uni-table.html"), "utf8");
/** Synced rows exactly as the public feed serves them from D1 (84 rounds). */
const source: CallRow[] = parseDeadlineSource(FIXTURE, NOW).records.map((r) =>
  rowToCallRow({ ...r, moi_accepted: r.moi_accepted ? 1 : 0, updated_at: NOW.toISOString() } as Parameters<typeof rowToCallRow>[0], NOW)
);
const directory = new Set(universities.map((u) => u.slug));

function override(partial: Partial<PublicDeadlineOverride> & Pick<PublicDeadlineOverride, "id" | "university_slug" | "call_name">): PublicDeadlineOverride {
  return { level: "All", open_date: "", close_date: "", fee: "", portal_url: "", status: "Open", hidden: 0, ...partial };
}

/** The anchored override the admin page saves after "Correct this round" on `round`, with a new closing date. */
function anchoredCorrection(round: CallRow, rows: readonly CallRow[] = source, close = "2099-01-31"): PublicDeadlineOverride {
  const selection = anchorIdForRound(rows, round);
  if (!selection.ok) throw new Error(selection.reason);
  const payload = buildOverridePayload(
    { id: selection.id, university_slug: round.university_slug, call_name: round.call_name, level: round.level, open_date: round.open_date ?? "", close_date: close, fee: round.fee ?? "", portal_url: round.portal_url ?? "", status: "Open", notes: "staff-only note", hidden: false },
    rows
  );
  return { ...payload, hidden: 0 };
}

/** Rows that differ between two feeds, by id. */
function changed(before: readonly CallRow[], after: readonly CallRow[]): string[] {
  const old = new Map(before.map((c) => [c.id, JSON.stringify(c)]));
  return after.filter((c) => old.get(c.id) !== JSON.stringify(c)).map((c) => c.id);
}

const find = (name: RegExp, call: string) => source.filter((c) => name.test(c.university_name ?? "") && c.call_name === call);

describe("anchor format", () => {
  it("round-trips and is deterministic", () => {
    const a = { sourceSlug: "parma", callName: "1st Call", level: "All", openDate: "2025-12-10" };
    const id = encodeSourceAnchor(a);
    expect(id.startsWith(`${SOURCE_ANCHOR_PREFIX}v1:`)).toBe(true);
    expect(id).toMatch(/^source-fix:v1:[A-Za-z0-9_-]+$/);
    expect(encodeSourceAnchor(a)).toBe(id);
    expect(decodeSourceAnchor(id)).toEqual({ ok: true, anchor: a });
  });

  it("fails closed on malformed or unsupported anchors", () => {
    const valid = encodeSourceAnchor({ sourceSlug: "padova", callName: "1st Call", level: "All", openDate: null });
    const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
    const bad = [
      "source-fix:",
      "source-fix:v2:" + valid.slice("source-fix:v1:".length),
      "source-fix:v1:",
      "source-fix:v1:not base64!",
      "source-fix:v1:" + b64({ s: "padova" }),
      "source-fix:v1:" + b64(["padova", "1st Call"]),
      "source-fix:v1:" + b64(["padova", "1st Call", "", null]),
      "source-fix:v1:" + b64(["padova ", "1st Call", "All", null]),
      "source-fix:v1:" + b64(["padova", "1st Call", "All", "10 Dec 2025"]),
      valid + "=",
    ];
    for (const id of bad) {
      expect(decodeSourceAnchor(id).ok, id).toBe(false);
      const res = resolveAdminOverride(source, override({ id, university_slug: "padova", call_name: "1st Call" }));
      expect(res.kind, id).toBe("invalid");
      // Never applied, never a new card.
      expect(applyDeadlineOverrides(source, [override({ id, university_slug: "padova", call_name: "1st Call", close_date: "2099-01-01" })])).toEqual(source);
    }
  });
});

describe("canonical identity: the 14 pure identity mismatches", () => {
  const cases: [RegExp, string][] = [
    [/Politecnico di Milano \(Additional Call/, "3rd Call"],
    [/Politecnico di Milano \(Engineering\)/, "2nd Call"],
    [/Polytechnic University of Bari/, "1st Call"],
    [/University of Basilicata/, "1st Call"],
    [/University of Bozen-Bolzano/, "1st Call"],
    [/Campania Luigi Vanvitelli/, "1st Call"],
    [/University of Cassino/, "1st Call"],
    [/Eastern Piedmont/, "1st Call"],
    [/University of Foggia/, "1st Call"],
    [/Naples Federico II/, "1st Call"],
    [/Naples Parthenope/, "1st Call"],
    [/University of Perugia/, "1st Call"],
    [/University of Teramo/, "1st Call"],
    [/Tor Vergata \(MSc/, "1st Call"],
  ];

  it.each(cases)("a form correction for %s replaces exactly that round", (name, call) => {
    const [round] = find(name, call);
    expect(round, String(name)).toBeDefined();
    const dirSlug = resolveCanonicalUniversitySlug(round!.university_slug);
    expect(dirSlug).not.toBe(round!.university_slug);
    expect(directory.has(dirSlug)).toBe(true);
    const payload = buildOverridePayload({ id: "", university_slug: dirSlug, call_name: call, level: "All", close_date: "2099-02-01" }, source, () => "ov-x");
    const out = applyDeadlineOverrides(source, [override(payload)]);
    expect(out).toHaveLength(source.length);
    expect(changed(source, out)).toEqual([round!.id]);
    expect(out.find((c) => c.id === round!.id)).toMatchObject({ close_date: "2099-02-01", university_name: round!.university_name, level: round!.level });
  });

  it("never matches a different university that only looks similar", () => {
    const parthenope = find(/Naples Parthenope/, "1st Call")[0]!;
    const out = applyDeadlineOverrides(source, [override({ id: "ov-fed", university_slug: "federico-ii", call_name: "1st Call", close_date: "2099-02-01" })]);
    expect(out.find((c) => c.id === parthenope.id)).toEqual(parthenope);
    // A slug outside the allow-list matches nothing and is a genuinely new round.
    expect(resolveAdminOverride(source, override({ id: "ov-n", university_slug: "naples", call_name: "1st Call" })).kind).toBe("new");
  });
});

describe("ambiguous groups need an explicit round", () => {
  const groups: [string, RegExp, number][] = [
    ["polimi", /^Politecnico di Milano( \(Architecture & Design\))?$/, 2],
    ["modena", /^University of Modena( and Reggio Emilia)?$/, 2],
    ["turin", /^University of Turin \((Bachelor|Masters)\)$/, 2],
    ["parma", /^University of Parma$/, 2],
    ["siena", /^University of Siena$/, 2],
  ];

  it.each(groups)("%s 1st Call: unanchored is refused, anchored changes only the chosen round", (dirSlug, name, count) => {
    const rounds = find(name, "1st Call");
    expect(rounds).toHaveLength(count);
    expect(unanchoredSaveBlocker(source, dirSlug, "1st Call")).toMatch(/Correct this round/);
    // What the form would send if it did not refuse: the derived level ("All" when the rounds' levels differ).
    const unanchored = override(buildOverridePayload({ id: "", university_slug: dirSlug, call_name: "1st Call", level: "All", close_date: "2099-03-01" }, source, () => "ov-amb"));
    expect(resolveAdminOverride(source, unanchored).kind).toBe("ambiguous");
    expect(applyDeadlineOverrides(source, [unanchored])).toEqual(source);

    for (const round of rounds) {
      const out = applyDeadlineOverrides(source, [anchoredCorrection(round)]);
      expect(out).toHaveLength(source.length);
      expect(changed(source, out)).toEqual([round.id]);
      expect(out.find((c) => c.id === round.id)?.close_date).toBe("2099-01-31");
    }
  });

  it("Parma and Siena anchors carry the original opening date; the others do not", () => {
    for (const round of [...find(/^University of Parma$/, "1st Call"), ...find(/^University of Siena$/, "1st Call")]) {
      expect(anchorForRound(source, round).openDate).toBe(round.open_date);
    }
    for (const round of [...find(/^University of Turin/, "1st Call"), ...find(/Politecnico di Milano/, "1st Call")]) {
      expect(anchorForRound(source, round).openDate).toBeNull();
    }
  });
});

describe("anchored corrections stay attached, or detach safely", () => {
  const siena = find(/^University of Siena$/, "1st Call");

  it("changing the closing date does not detach a correction, even after the source changes it too", () => {
    const round = siena[1]!;
    const fix = anchoredCorrection(round, source, "2026-06-30");
    // The source later moves this round's closing date: its id changes, the anchor still finds it.
    const moved = source.map((c) => (c.id === round.id ? { ...c, id: c.id + "-moved", close_date: "2026-05-20" } : c));
    expect(resolveAdminOverride(moved, fix)).toEqual({ kind: "applied", targetId: round.id + "-moved", anchored: true });
    const out = applyDeadlineOverrides(moved, [fix]);
    expect(out.find((c) => c.id === round.id + "-moved")?.close_date).toBe("2026-06-30");
    expect(out.find((c) => c.id === siena[0]!.id)).toEqual(siena[0]);
  });

  it("detaches when its source round disappears, and adds no card", () => {
    const round = find(/University of Cassino/, "1st Call")[0]!;
    const fix = anchoredCorrection(round);
    const without = source.filter((c) => c.id !== round.id);
    expect(resolveAdminOverride(without, fix).kind).toBe("detached");
    expect(applyDeadlineOverrides(without, [fix])).toEqual(without);
  });

  it("is never applied elsewhere when its identifying fields change", () => {
    const [bachelor, masters] = find(/^University of Turin \((Bachelor|Masters)\)$/, "1st Call");
    const fix = anchoredCorrection(masters!);
    // The source relabels the Masters round's level: the anchor no longer identifies a round.
    const relabelled = source.map((c) => (c.id === masters!.id ? { ...c, level: "All" } : c));
    expect(resolveAdminOverride(relabelled, fix).kind).toBe("detached");
    const out = applyDeadlineOverrides(relabelled, [fix]);
    expect(out).toEqual(relabelled);
    expect(out.find((c) => c.id === bachelor!.id)).toEqual(bachelor);
  });

  it("detaches, rather than guessing, when the anchor now matches several rounds", () => {
    const round = find(/University of Cassino/, "1st Call")[0]!;
    const fix = anchoredCorrection(round);
    const doubled = [...source, { ...round, id: round.id + "-copy" }];
    expect(resolveAdminOverride(doubled, fix).kind).toBe("detached");
    expect(applyDeadlineOverrides(doubled, [fix])).toEqual(doubled);
  });

  it("a hidden anchored correction removes only its round", () => {
    const [first, second] = find(/^University of Parma$/, "1st Call");
    const out = applyDeadlineOverrides(source, [{ ...anchoredCorrection(first!), hidden: 1 }]);
    expect(out).toHaveLength(source.length - 1);
    expect(out.some((c) => c.id === first!.id)).toBe(false);
    expect(out.find((c) => c.id === second!.id)).toEqual(second);
  });

  it("keeps source values where the correction leaves fields blank", () => {
    const round = find(/University of Cassino/, "1st Call")[0]!;
    const fix = { ...anchoredCorrection(round), open_date: "", fee: "", portal_url: "", close_date: "2099-04-04" };
    const corrected = applyDeadlineOverrides(source, [fix]).find((c) => c.id === round.id)!;
    expect(corrected).toMatchObject({ open_date: round.open_date, fee: round.fee, portal_url: round.portal_url, close_date: "2099-04-04" });
  });
});

describe("the six rounds without a directory entry", () => {
  const nonSelectable = source.filter((c) => !directory.has(resolveCanonicalUniversitySlug(c.university_slug)));

  it("are exactly the six known rounds", () => {
    expect(nonSelectable.map((c) => `${c.university_name} | ${c.call_name}`).sort()).toEqual([
      "UNIVERSITY OF IULM | 1st Call",
      "UNIVERSITY OF IULM | 2nd Call",
      "University of Cagliari | 1st Call",
      "University of Salento // Direct Pre Enrollment on Universitaly | 1st Call",
      "University of Salerno // Direct Pre Enrollment on Universitaly | 1st Call",
      "University of Udine | 1st Call",
    ]);
  });

  it.each(nonSelectable.map((c) => [c.university_name, c.call_name, c] as const))("%s %s can be corrected through its source round, keeping the source name", (_n, _c, round) => {
    const out = applyDeadlineOverrides(source, [anchoredCorrection(round)]);
    expect(changed(source, out)).toEqual([round.id]);
    expect(out.find((c) => c.id === round.id)).toMatchObject({ university_name: round.university_name, university_slug: round.university_slug, close_date: "2099-01-31" });
  });
});

describe("regressions", () => {
  it("every selectable round can be corrected: 68 automatically, the 10 in ambiguous groups by explicit selection", () => {
    let automatic = 0;
    let explicit = 0;
    for (const round of source) {
      const dirSlug = resolveCanonicalUniversitySlug(round.university_slug);
      if (!directory.has(dirSlug)) continue;
      if (unanchoredSaveBlocker(source, dirSlug, round.call_name) === null) {
        const payload = buildOverridePayload({ id: "", university_slug: dirSlug, call_name: round.call_name, level: "All", close_date: "2099-05-05" }, source, () => "ov-r");
        const out = applyDeadlineOverrides(source, [override(payload)]);
        expect(changed(source, out), `${round.university_name} ${round.call_name}`).toEqual([round.id]);
        expect(out).toHaveLength(source.length);
        automatic++;
      } else {
        expect(changed(source, applyDeadlineOverrides(source, [anchoredCorrection(round)]))).toEqual([round.id]);
        explicit++;
      }
    }
    expect({ automatic, explicit }).toEqual({ automatic: 68, explicit: 10 });
  });

  it("a genuinely new unanchored round is added once, and an existing ov-* correction still applies", () => {
    const fresh = override({ id: "ov-new", university_slug: "padova", call_name: "Extraordinary Call", open_date: "2027-05-01", close_date: "2027-05-31" });
    const out = applyDeadlineOverrides(source, [fresh, fresh]);
    expect(out).toHaveLength(source.length + 1);
    expect(out.filter((c) => c.id === "ov-new")).toHaveLength(1);
    const padova = source.find((c) => c.university_slug === "padova" && c.call_name === "1st Call")!;
    const legacy = override({ id: "ov-1712345678901", university_slug: "padova", call_name: "1st Call", close_date: "2099-06-06" });
    expect(changed(source, applyDeadlineOverrides(source, [legacy]))).toEqual([padova.id]);
  });

  it("CMS custom deadlines keep their own merge rule (unchanged)", () => {
    const padova = source.find((c) => c.university_slug === "padova" && c.call_name === "1st Call")!;
    const cms: CallRow = { id: "cms-1", university_slug: "padova", university_name: padova.university_name ?? "University of Padua", call_name: "1st Call", level: "Master", open_date: null, close_date: "2099-01-01", fee: null, portal_url: null, notes: null };
    // mergeDeadlineOverrides still adds a level-mismatched CMS entry as its own card.
    expect(mergeDeadlineOverrides(source, [cms])).toHaveLength(source.length + 1);
  });

  it("no anchor ids or admin notes reach the public rows", () => {
    const rounds = [...find(/^University of Parma$/, "1st Call"), find(/University of Cassino/, "1st Call")[0]!];
    const out = applyDeadlineOverrides(source, rounds.map((r) => anchoredCorrection(r)));
    const json = JSON.stringify(out);
    expect(json).not.toContain(SOURCE_ANCHOR_PREFIX);
    expect(json).not.toContain("staff-only note");
  });
});

/** In-memory SQLite behind the D1 interface used by the admin API. */
function createSqliteD1() {
  const raw = new DatabaseSync(":memory:");
  const statement = (sql: string, values: unknown[] = []) => ({
    bind: (...next: unknown[]) => statement(sql, next),
    run: async () => {
      const result = raw.prepare(sql).run(...(values as SQLInputValue[]));
      return { meta: { changes: Number(result.changes) } };
    },
    all: async <T,>() => ({ results: raw.prepare(sql).all(...(values as SQLInputValue[])) as unknown as T[] }),
    first: async <T,>() => (raw.prepare(sql).get(...(values as SQLInputValue[])) as unknown as T | undefined) ?? null,
  });
  return {
    raw,
    prepare: (sql: string) => statement(sql),
    batch: async (statements: { run: () => Promise<unknown> }[]) => {
      for (const s of statements) await s.run();
      return [];
    },
    exec: async (sql: string) => raw.exec(sql),
  };
}

describe("admin API: anchors are validated on the server", () => {
  let db: ReturnType<typeof createSqliteD1>;
  const env = () => ({ DB: db, ADMIN_TOKEN: "test-admin-token-123" });
  const put = (body: unknown) =>
    handleAdminCmsApiRequest(
      new Request("https://example.test/api/admin/deadline-overrides", {
        method: "PUT",
        headers: { authorization: "Bearer test-admin-token-123", "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      env()
    );
  beforeEach(() => {
    db = createSqliteD1();
  });

  it("refuses a malformed or unknown-version anchor and stores nothing", async () => {
    for (const id of ["source-fix:v1:@@@", "source-fix:v9:abc"]) {
      const res = await put({ id, university_slug: "padova", call_name: "1st Call", close_date: "2099-01-01" });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { error: string }).error).toMatch(/Invalid source anchor/);
    }
    expect(db.raw.prepare("SELECT COUNT(*) AS n FROM deadline_overrides").get()).toEqual({ n: 0 });
  });

  it("stores a valid anchor with the identity taken from the anchor, not the request", async () => {
    const round = find(/University of Udine/, "1st Call")[0]!;
    const fix = anchoredCorrection(round);
    const res = await put({ ...fix, university_slug: "padova", call_name: "Tampered", level: "PhD" });
    expect(res.status).toBe(200);
    expect(db.raw.prepare("SELECT id, university_slug, call_name, level FROM deadline_overrides").get()).toEqual({
      id: fix.id,
      university_slug: round.university_slug,
      call_name: round.call_name,
      level: round.level,
    });
  });

  it("requires admin auth as before", async () => {
    const res = await handleAdminCmsApiRequest(
      new Request("https://example.test/api/admin/deadline-overrides", { method: "PUT", body: "{}", headers: { "content-type": "application/json" } }),
      env()
    );
    expect(res.status).toBe(401);
  });

  it("the public CMS snapshot no longer publishes deadline overrides", async () => {
    await put({ id: "ov-1", university_slug: "padova", call_name: "1st Call", notes: "staff-only note", close_date: "2099-01-01" });
    const res = await handleAdminCmsApiRequest(new Request("https://example.test/api/cms/full"), env());
    const body = await res.text();
    expect(JSON.parse(body).snapshot.deadlineOverrides).toEqual([]);
    expect(body).not.toContain("staff-only note");
  });
});
