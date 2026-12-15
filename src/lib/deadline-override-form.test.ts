import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import bundledCalls from "@/data/calls.json";
import type { CallRow } from "./deadlines";
import { parseDeadlineSource } from "./deadlines-sync";
import { rowToCallRow } from "./deadlines-store";
import { applyDeadlineOverrides, type PublicDeadlineOverride } from "./deadline-overrides-public";
import { DEFAULT_OVERRIDE_LEVEL, buildOverridePayload, overrideLevelFor } from "./deadline-override-form";

const NOW = new Date("2026-12-14T06:00:00Z");
const FIXTURE = fs.readFileSync(path.join(process.cwd(), "src", "lib", "fixtures", "shariar-uni-table.html"), "utf8");

/** Synced rows exactly as the public feed serves them from D1. */
const synced: CallRow[] = parseDeadlineSource(FIXTURE, NOW).records.map((r) =>
  rowToCallRow({ ...r, moi_accepted: r.moi_accepted ? 1 : 0, updated_at: NOW.toISOString() } as Parameters<typeof rowToCallRow>[0], NOW)
);
const bundled = bundledCalls as CallRow[];

/** The admin form's state, as admin.tsx initialises it, for one university and call. */
function form(university_slug: string, call_name: string, extra: Partial<Record<string, string | boolean>> = {}) {
  return {
    id: "",
    university_slug,
    call_name,
    level: DEFAULT_OVERRIDE_LEVEL,
    open_date: "",
    close_date: "",
    fee: "",
    portal_url: "",
    status: "Open",
    notes: "",
    hidden: false,
    ...extra,
  };
}

/** What the API stores for a payload (hidden as 0/1, as in D1). */
const stored = (payload: ReturnType<typeof form>): PublicDeadlineOverride => ({ ...payload, hidden: payload.hidden ? 1 : 0 });

describe("the level the admin form sends", () => {
  it("source rows really use more than one level", () => {
    const levels = new Set(synced.map((c) => c.level));
    expect(levels).toEqual(new Set(["All", "Master's", "Bachelor's"]));
    expect(new Set(bundled.map((c) => c.level))).toContain("Bachelor & Master");
  });

  it("takes the canonical level of the synced round it corrects", () => {
    expect(overrideLevelFor(synced, "padova", "1st Call")).toBe("All");
    const payload = buildOverridePayload(form("padova", "1st Call"), synced, () => "ov-test");
    expect(payload).toMatchObject({ id: "ov-test", level: "All", university_slug: "padova", call_name: "1st Call" });
    expect(payload.level).not.toBe("Bachelor & Master");
  });

  it("takes a programme-specific level when the matching round has one (matched by the round's own slug)", () => {
    const masters = synced.find((c) => c.level === "Master's" && /Tor Vergata/.test(c.university_name ?? ""))!;
    expect(overrideLevelFor(synced, masters.university_slug, masters.call_name)).toBe("Master's");
  });

  it("follows the rows on screen: the bundled copy says Bachelor & Master", () => {
    const row = bundled.find((c) => c.university_slug === "padova")!;
    expect(overrideLevelFor(bundled, "padova", row.call_name)).toBe("Bachelor & Master");
  });

  it("uses the default for a genuinely new round, and keeps an existing id", () => {
    expect(overrideLevelFor(synced, "padova", "Extraordinary Call")).toBe(DEFAULT_OVERRIDE_LEVEL);
    expect(buildOverridePayload(form("padova", "Extraordinary Call", { id: "ov-existing" }), synced).id).toBe("ov-existing");
  });
});

describe("a form-made correction on the public feed", () => {
  it("replaces the intended synced round: no extra card, untouched fields kept", () => {
    const original = synced.find((c) => c.university_slug === "padova" && c.call_name === "1st Call")!;
    const payload = buildOverridePayload(form("padova", "1st Call", { close_date: "2027-02-28", fee: "€45" }), synced, () => "ov-1");
    const out = applyDeadlineOverrides(synced, [stored(payload)]);

    expect(out).toHaveLength(synced.length);
    const padovaFirst = out.filter((c) => c.university_slug === "padova" && c.call_name === "1st Call");
    expect(padovaFirst).toHaveLength(1);
    expect(padovaFirst[0]).toMatchObject({
      close_date: "2027-02-28",
      fee: "€45",
      level: "All",
      open_date: original.open_date, // blank in the form: the source date stays
      portal_url: original.portal_url, // blank in the form: the source link stays
    });
  });

  it("an override saved with the old form level is not applied and adds no duplicate", () => {
    const original = synced.find((c) => c.university_slug === "padova" && c.call_name === "1st Call")!;
    const legacy = { ...buildOverridePayload(form("padova", "1st Call", { close_date: "2027-02-28" }), synced, () => "ov-legacy"), level: "Bachelor & Master" };
    const out = applyDeadlineOverrides(synced, [stored(legacy)]);
    expect(out).toHaveLength(synced.length);
    expect(out.filter((c) => c.university_slug === "padova" && c.call_name === "1st Call")).toEqual([original]);
  });

  it("a round whose source name differs from its directory entry is matched through the alias allow-list", () => {
    // "University of Tor Vergata (MSc Biotechnology)" has its own source slug; SOURCE_SLUG_ALIASES maps it to
    // "tor-vergata", the slug the admin dropdown sends, so the correction replaces that round and its level is kept.
    const masters = synced.find((c) => c.level === "Master's" && /Tor Vergata/.test(c.university_name ?? ""))!;
    expect(masters.university_slug).not.toBe("tor-vergata");
    expect(overrideLevelFor(synced, "tor-vergata", masters.call_name)).toBe("Master's");
    const payload = buildOverridePayload(form("tor-vergata", masters.call_name, { close_date: "2027-03-15" }), synced, () => "ov-2");
    const out = applyDeadlineOverrides(synced, [stored(payload)]);
    expect(out).toHaveLength(synced.length);
    expect(out.find((c) => c.id === masters.id)).toMatchObject({ close_date: "2027-03-15", level: "Master's", university_name: masters.university_name });
  });

  it("still accepts a level supplied directly through the API", () => {
    const masters = synced.find((c) => c.level === "Master's" && /Tor Vergata/.test(c.university_name ?? ""))!;
    const manual: PublicDeadlineOverride = { ...stored(form(masters.university_slug, masters.call_name, { close_date: "2027-04-01" })), id: "ov-manual", level: "Master's" };
    const out = applyDeadlineOverrides(synced, [manual]);
    expect(out).toHaveLength(synced.length);
    // A correction keeps the source round's id.
    expect(out.find((c) => c.id === masters.id)).toMatchObject({ close_date: "2027-04-01", level: "Master's" });
  });

  it("a new round from the form appears once", () => {
    const payload = buildOverridePayload(form("padova", "Extraordinary Call", { open_date: "2027-05-01", close_date: "2027-05-31" }), synced, () => "ov-new");
    const out = applyDeadlineOverrides(synced, [stored(payload), stored(payload)]);
    expect(out).toHaveLength(synced.length + 1);
    expect(out.filter((c) => c.id === "ov-new")).toHaveLength(1);
  });
});
