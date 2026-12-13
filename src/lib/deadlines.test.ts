import { describe, it, expect } from "vitest";
import { callStatus, sortCalls, getLiveUniversityFee, type CallRow } from "./deadlines";

const now = new Date("2026-11-08T10:00:00Z");
const mk = (id: string, open: string | null, close: string | null): CallRow => ({
  id, university_slug: id, call_name: "First Call", level: "", open_date: open, close_date: close, fee: null, portal_url: null, notes: null,
});

describe("deadline status", () => {
  it("is open from the start date until the deadline", () => {
    expect(callStatus(mk("a", "2026-11-08", "2026-12-01"), now)).toBe("open");
  });
  it("is opening soon when start date is within 30 days", () => {
    expect(callStatus(mk("a", "2026-11-20", "2027-01-01"), now)).toBe("soon");
  });
  it("is closed after the deadline", () => {
    expect(callStatus(mk("a", "2026-10-01", "2026-11-07"), now)).toBe("closed");
  });
  it("never returns open if close_date has passed, even if status is set to open", () => {
    const stale = { ...mk("padua", "2026-09-15", "2026-11-07"), status: "Open" };
    expect(callStatus(stale, now)).toBe("closed");
  });
  it("returns tba when dates are missing", () => {
    expect(callStatus(mk("tba", null, null), now)).toBe("tba");
  });
  it("sorts open on top, soon in the middle, closed at the bottom", () => {
    const sorted = sortCalls([mk("closed", "2026-09-01", "2026-10-01"), mk("soon", "2026-11-25", null), mk("open", "2026-11-01", "2027-01-01")], now);
    expect(sorted.map((c) => c.id)).toEqual(["open", "soon", "closed"]);
  });
  it("treats calls with no open_date and a future close_date as open", () => {
    expect(callStatus(mk("no-open", null, "2026-12-15"), now)).toBe("open");
  });
});

describe("getLiveUniversityFee", () => {
  it("overrides stale static fees with live synced call fees (Padua €60, Macerata €20)", () => {
    const paduaCall: CallRow = {
      ...mk("padova-2", "2026-11-01", "2026-12-20"),
      university_slug: "padova",
      call_name: "2nd Call",
      fee: "€60",
    };
    const macerataCall: CallRow = {
      ...mk("macerata-2", "2026-11-01", "2026-12-20"),
      university_slug: "macerata",
      call_name: "2nd Call",
      fee: "€20",
    };

    expect(getLiveUniversityFee("padova", "€35", [paduaCall], now)).toMatchObject({
      isFree: false,
      numFee: 60,
      label: "€60",
      isLive: true,
    });
    expect(getLiveUniversityFee("macerata", "0", [macerataCall], now)).toMatchObject({
      isFree: false,
      numFee: 20,
      label: "€20",
      isLive: true,
    });
  });

  it("formats a range when multiple active calls have different fees and falls back when none exist", () => {
    const calls: CallRow[] = [
      { ...mk("b-1", "2026-11-01", "2026-12-20"), university_slug: "bologna", fee: "€20" },
      { ...mk("b-2", "2026-11-05", "2026-12-25"), university_slug: "bologna", fee: "€60" },
    ];
    expect(getLiveUniversityFee("bologna", "€50", calls, now).label).toBe("€20–€60");
    expect(getLiveUniversityFee("trieste", "0", calls, now)).toMatchObject({
      isFree: true,
      numFee: 0,
      label: "Free Application (€0)",
      isLive: false,
    });
  });
});
import { classifyDeadline, deadlineInstant, deadlineCountdown, parseFee, resolveCanonicalUniversitySlug, SOURCE_SLUG_ALIASES } from "./deadlines";
import universities from "@/data/universities.json";

describe("deadline calendar boundaries", () => {
  it.each([
    ["2026-11-24", "open"],
    ["2026-11-23", "closing_soon"],
    ["2026-11-22", "closing_soon"],
    ["2026-11-21", "closing_soon"],
    ["2026-11-20", "closing_soon"],
    ["2026-11-19", "closing_soon"],
    ["2026-11-15", "closing_soon"],
    ["2026-11-14", "closing_soon"],
    ["2026-11-13", "closing_soon"],
    ["2026-11-08", "closing_soon"],
    ["2026-11-07", "closed"],
  ])("classifies deadline %s", (date, expected) => {
    expect(classifyDeadline(mk(date, "2026-10-01", date), now)).toBe(expected);
  });
  it("gives future opening priority over a near deadline", () => {
    expect(classifyDeadline(mk("future", "2026-11-09", "2026-11-20"), now)).toBe("opening_soon");
  });
  it("requires a published deadline or explicit open status", () => {
    expect(classifyDeadline(mk("unknown", "2026-11-01", null), now)).toBe("tba");
    expect(classifyDeadline({ ...mk("explicit", null, null), status: "open" }, now)).toBe("open");
  });
  it("keeps impossible, reversed, and unverified records in TBA", () => {
    expect(classifyDeadline(mk("bad", null, "2026-02-30"), now)).toBe("tba");
    expect(classifyDeadline(mk("reverse", "2026-12-20", "2026-12-01"), now)).toBe("tba");
    expect(classifyDeadline({ ...mk("unverified", null, "2026-11-10"), verified: false }, now)).toBe("tba");
  });
  it("uses Rome end of day across daylight saving transitions", () => {
    expect(new Date(deadlineInstant("2026-03-29")!).toISOString()).toBe("2026-03-29T21:59:59.999Z");
    expect(new Date(deadlineInstant("2026-10-25")!).toISOString()).toBe("2026-10-25T22:59:59.999Z");
  });
  it("preserves explicit ISO offsets and refuses timezone ambiguity", () => {
    expect(deadlineInstant("2026-11-08T23:00:00+01:00")).toBe(Date.parse("2026-11-08T22:00:00Z"));
    expect(deadlineInstant("2026-11-08T23:00:00")).toBeNull();
  });
  it("clamps expired countdowns and distinguishes unpublished dates", () => {
    const ended = deadlineCountdown("2026-11-07", now);
    expect(ended.expired).toBe(true);
    expect([ended.days, ended.hours, ended.minutes, ended.seconds]).toEqual([0, 0, 0, 0]);
    expect(deadlineCountdown(null, now).available).toBe(false);
  });
  it("distinguishes unknown fees from explicit free applications", () => {
    expect(Number.isNaN(parseFee(null).numFee)).toBe(true);
    expect(Number.isNaN(parseFee("Not published").numFee)).toBe(true);
    expect(parseFee("Free").numFee).toBe(0);
  });
  it("retains multiple rounds at the same university", () => {
    const calls = [mk("round-2", "2026-12-01", "2027-01-01"), mk("round-1", "2026-10-01", "2026-11-20")];
    calls.forEach((call) => { call.university_slug = "padua"; });
    expect(sortCalls(calls, now).map((call) => call.id)).toEqual(["round-1", "round-2"]);
  });
});

describe("canonical university slug resolution", () => {
  it("maps all configured source slug aliases to valid canonical universities.json slugs", () => {
    const canonicalSet = new Set((universities as Array<{ slug: string }>).map((u) => u.slug));
    for (const [alias, target] of Object.entries(SOURCE_SLUG_ALIASES)) {
      expect(canonicalSet.has(target)).toBe(true);
      expect(resolveCanonicalUniversitySlug(alias)).toBe(target);
    }
  });

  it("preserves unmatched university slugs without inventing a mapping", () => {
    expect(resolveCanonicalUniversitySlug("university-of-cagliari")).toBe("university-of-cagliari");
    expect(resolveCanonicalUniversitySlug("university-of-udine")).toBe("university-of-udine");
  });

  it("resolves live fees across aliased source slugs", () => {
    const aliasedCall: CallRow = {
      ...mk("caf-1", "2026-11-01", "2026-12-20"),
      university_slug: "venice-ca-foscari",
      fee: "€30",
    };
    expect(getLiveUniversityFee("ca-foscari", "Free", [aliasedCall], now)).toMatchObject({
      isFree: false,
      numFee: 30,
      label: "€30",
      isLive: true,
    });
  });
});

describe("day labels (one figure per deadline)", () => {
  // Messina 1st Call: closes 2026-12-20, Rome time.
  const messina = mk("messina", "2026-12-01", "2026-12-20");

  it("reuses the canonical daysLeft count, including after midnight in Dhaka", async () => {
    const { daysLeft, daysLeftLabel, classifyDeadline } = await import("./deadlines");
    const afternoon = new Date("2026-12-13T12:00:00Z"); // 18:00 Dhaka, 13:00 Rome
    const lateNight = new Date("2026-12-13T19:00:00Z"); // 01:00 Dhaka on the 14th, 20:00 Rome on the 13th
    expect(daysLeftLabel(daysLeft(messina.close_date, afternoon))).toBe("7 days left");
    expect(daysLeftLabel(daysLeft(messina.close_date, lateNight))).toBe("6 days left");
    // The 15-day rule is unchanged: both instants are Closing Soon.
    expect(classifyDeadline(messina, afternoon)).toBe("closing_soon");
    expect(classifyDeadline(messina, lateNight)).toBe("closing_soon");
  });

  it("words today, tomorrow and unknown counts", async () => {
    const { daysLeftLabel, opensInLabel, isRomeEndOfDay } = await import("./deadlines");
    expect(daysLeftLabel(0)).toBe("Closes today");
    expect(daysLeftLabel(1)).toBe("1 day left");
    expect(daysLeftLabel(null)).toBeNull();
    expect(daysLeftLabel(-2)).toBeNull();
    expect(opensInLabel("2026-11-09", now)).toBe("Opens tomorrow");
    expect(opensInLabel("2026-11-20", now)).toBe("Opens in 12 days");
    expect(opensInLabel(null, now)).toBeNull();
    expect(isRomeEndOfDay("2026-12-20")).toBe(true);
    expect(isRomeEndOfDay("2026-12-20T12:00:00Z")).toBe(false);
    expect(isRomeEndOfDay("2026-02-30")).toBe(false);
  });
});
