/** Shared deadline rules. Date-only calls use the university's Europe/Rome day. */
export type CallStatus = "open" | "soon" | "upcoming" | "tba" | "closed";
export type DeadlineCategory = "closing_soon" | "open" | "opening_soon" | "tba" | "closed";
export type DeadlineStatus = "open" | "closing_soon" | "upcoming" | "closed" | "rolling" | "tba";
export type UnifiedStatus = DeadlineCategory | "upcoming" | "rolling";
export interface StatusSummary { official: CallStatus; deadline: DeadlineStatus; unified: UnifiedStatus; }
export interface CallRow {
  id: string; num?: number; university_slug: string; university_name?: string;
  call_name: string; level: string; open_date: string | null; close_date: string | null;
  open_date_str?: string | null; deadline_str?: string | null; fee: string | null;
  portal_url: string | null; tutorial_url?: string | null; status?: string | null;
  days_left?: number | null; notes: string | null; verified?: boolean;
  source_url?: string | null; checked_on?: string | null; certificate?: string | null;
  hidden?: boolean;
}
export const CLOSING_SOON_DAYS = 15;
export const SOON_DAYS = 30;
const DAY_MS = 86_400_000;

/** Maps external source slugs (including degree-suffixed or alternate names) to canonical universities.json slugs. */
export const SOURCE_SLUG_ALIASES: Readonly<Record<string, string>> = {
  "venice-ca-foscari": "ca-foscari",
  "politecnico-di-milano-additional-call-eu-only": "polimi",
  "politecnico-di-milano-architecture-design": "polimi",
  "politecnico-di-milano-engineering": "polimi",
  "polytechnic-university-of-bari-direct-pre-enrollment-on-universitaly": "poliba",
  "university-of-basilicata-direct-pre-enrollment-on-universitaly": "basilicata",
  "university-of-bozen-bolzano": "bolzano",
  "university-of-campania-luigi-vanvitelli-direct-pre-enrollment-on-universitaly": "campania",
  "university-of-cassino": "cassino",
  "university-of-eastern-piedmont-send-email-to-program-coordinator": "upo",
  "university-of-foggia-send-email-to-program-coordinator": "foggia",
  "university-of-modena": "modena",
  "university-of-naples-federico-ii-direct-pre-enrollment-on-universitaly": "federico-ii",
  "university-of-naples-parthenope-direct-pre-enrollment-on-universitaly": "parthenope",
  "university-of-perugia-direct-pre-enrollment-on-universitaly": "perugia",
  "university-of-teramo-direct-pre-enrollment-on-universitaly": "teramo",
  "university-of-tor-vergata-msc-biotechnology": "tor-vergata",
  "university-of-turin-bachelor": "turin",
  "university-of-turin-masters": "turin",
};

export function resolveCanonicalUniversitySlug(slug: string | null | undefined): string {
  const clean = (slug || "").trim();
  return SOURCE_SLUG_ALIASES[clean] ?? clean;
}
export const DEADLINE_CATEGORIES: readonly DeadlineCategory[] = ["closing_soon", "open", "opening_soon", "tba", "closed"];
export const DEADLINE_CATEGORY_LABEL: Record<DeadlineCategory, string> = {
  closing_soon: "Closing Soon", open: "Opened", opening_soon: "Opening Soon", tba: "TBA", closed: "Ended",
};
export const STATUS_LABEL: Record<CallStatus, string> = {
  open: "Open", soon: "Opening soon", upcoming: "Upcoming", tba: "Dates TBA", closed: "Closed",
};
export function decodeHtmlEntities(str: string | null | undefined): string {
  return (str || "").replace(/&#038;/g, "&").replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
function validDay(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
/**
 * Intl.DateTimeFormat construction is expensive (about 0.25 ms each). The status and sort helpers
 * run it for every row and every sort comparison, so each formatter is built once and reused;
 * formatters are stateless, so the results are identical.
 */
const formatters = new Map<string, Intl.DateTimeFormat>();
function cachedFormatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = locale + JSON.stringify(options);
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    formatters.set(key, formatter);
  }
  return formatter;
}
/**
 * formatToParts is the remaining cost (tens of microseconds per call): a 143 KB source sync computes
 * statuses for ~83 rounds, which made ICU time-zone conversion most of its CPU time. Both helpers
 * below are pure functions of their inputs, so their results are memoised for the life of the
 * isolate; the maps are bounded so a long-lived isolate cannot grow them without limit.
 */
const MEMO_LIMIT = 4096;
function remember<V>(memo: Map<string, V>, key: string, value: V): V {
  if (memo.size >= MEMO_LIMIT) memo.clear();
  memo.set(key, value);
  return value;
}
const calendarDays = new Map<string, string>();
const dayFormatters = new Map<string, Intl.DateTimeFormat>();
let romeFormatter: Intl.DateTimeFormat | null = null;
function calendarDay(date: Date, timeZone: string): string {
  const key = `${timeZone}|${date.getTime()}`;
  const known = calendarDays.get(key);
  if (known !== undefined) return known;
  let formatter = dayFormatters.get(timeZone);
  if (!formatter) dayFormatters.set(timeZone, (formatter = cachedFormatter("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })));
  const parts = formatter.formatToParts(date);
  const part = (type: string) => parts.find(p => p.type === type)?.value || "";
  return remember(calendarDays, key, `${part("year")}-${part("month")}-${part("day")}`);
}
const romeDayInstants = new Map<string, number>();
/** Return an actual instant; never create a shifted Date to represent local time. */
export function dhakaNow(ms: number = Date.now()): Date { return new Date(ms); }
/** Date-only opening is Rome midnight; closing includes the entire Rome day, including DST. */
export function deadlineInstant(value: string | null | undefined, edge: "open" | "close" = "close"): number | null {
  if (!value) return null;
  // Only valid days are memoised, so a hit needs no revalidation.
  const memoKey = `${edge}|${value}`;
  const known = romeDayInstants.get(memoKey);
  if (known !== undefined) return known;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    if (!validDay(value)) return null;
    const nextDay = new Date(`${value}T00:00:00Z`).getTime() + (edge === "close" ? DAY_MS : 0);
    let guess = nextDay;
    const formatter = (romeFormatter ??= cachedFormatter("en-GB", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }));
    for (let i = 0; i < 3; i++) {
      const p = formatter.formatToParts(new Date(guess));
      const n = (type: string) => Number(p.find(part => part.type === type)?.value);
      const wall = Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second"));
      // Converged: a further pass would add zero, so stopping here gives the same result.
      if (wall === nextDay) break;
      guess += nextDay - wall;
    }
    return remember(romeDayInstants, memoKey, guess - (edge === "close" ? 1 : 0));
  }
  // A timestamp must declare its offset. Reject impossible days and browser-dependent formats.
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !validDay(value.slice(0, 10))) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}
export function daysLeft(close: string | null, now: Date = dhakaNow()): number | null {
  const instant = deadlineInstant(close);
  if (instant === null || !close || !Number.isFinite(now.getTime())) return null;
  const targetDay = close.length === 10 ? close : calendarDay(new Date(instant), "Asia/Dhaka");
  const result = Math.round((Date.parse(`${targetDay}T00:00:00Z`) - Date.parse(`${calendarDay(now, "Asia/Dhaka")}T00:00:00Z`)) / DAY_MS);
  // A Rome date may still be active after midnight in Dhaka.
  return instant >= now.getTime() ? Math.max(0, result) : result;
}
export function classifyDeadline(c: Partial<CallRow>, now: Date = dhakaNow()): DeadlineCategory {
  if (!Number.isFinite(now.getTime()) || c.verified === false) return "tba";
  const open = deadlineInstant(c.open_date, "open"), close = deadlineInstant(c.close_date, "close");
  if ((c.open_date && open === null) || (c.close_date && close === null) || (open !== null && close !== null && open > close)) return "tba";
  const status = String(c.status || "").trim().toLowerCase().replace(/[ _-]+/g, " ");
  if (status === "closed" || status === "ended") return "closed";
  if (close !== null && close < now.getTime()) return "closed";
  if (open !== null && open > now.getTime()) return "opening_soon";
  if (close !== null) {
    const days = daysLeft(c.close_date || null, now);
    return days !== null && days <= CLOSING_SOON_DAYS ? "closing_soon" : "open";
  }
  // An opening date alone does not prove applications remain open indefinitely.
  if (["open", "opened", "active", "rolling"].includes(status)) return "open";
  return "tba";
}
export function callStatus(c: Partial<CallRow>, now: Date = dhakaNow()): CallStatus {
  const status = classifyDeadline(c, now);
  if (status === "closing_soon" || status === "open") return "open";
  if (status === "opening_soon") {
    const open = deadlineInstant(c.open_date, "open");
    return open !== null && open - now.getTime() <= SOON_DAYS * DAY_MS ? "soon" : "upcoming";
  }
  return status === "closed" ? "closed" : "tba";
}
export function deadlineStatus(openDate: string | null | undefined, closeDate: string | null | undefined, now: Date = dhakaNow()): DeadlineStatus {
  const status = classifyDeadline({ open_date: openDate || null, close_date: closeDate || null }, now);
  return status === "opening_soon" ? "upcoming" : status;
}
export interface CallStatusDetail extends StatusSummary {
  unified: DeadlineCategory; daysToDeadline: number | null; isClosingSoon: boolean;
}
export function getCallStatusDetail(c: Partial<CallRow>, now: Date = dhakaNow()): CallStatusDetail {
  const unified = classifyDeadline(c, now);
  return { official: callStatus(c, now), deadline: unified === "opening_soon" ? "upcoming" : unified,
    unified, daysToDeadline: daysLeft(c.close_date || null, now), isClosingSoon: unified === "closing_soon" };
}
export function isClosingSoon(c: Partial<CallRow>, days: number = CLOSING_SOON_DAYS, now: Date = dhakaNow()): boolean {
  const status = classifyDeadline(c, now), left = daysLeft(c.close_date || null, now);
  return (status === "open" || status === "closing_soon") && left !== null && left >= 0 && left <= days;
}
export function sortCalls<T extends CallRow>(calls: T[], now: Date = dhakaNow()): T[] {
  // Each row's category and key date are computed once, not on every comparison; same order as before.
  const keyed = calls.map((call) => {
    const category = classifyDeadline(call, now);
    const opening = category === "opening_soon";
    return { call, category, rank: DEADLINE_CATEGORIES.indexOf(category), date: deadlineInstant(opening ? call.open_date : call.close_date, opening ? "open" : "close") };
  });
  keyed.sort((x, y) => {
    const rank = x.rank - y.rank;
    if (rank) return rank;
    const a = x.call, b = y.call, dateA = x.date, dateB = y.date;
    if (dateA !== dateB) return x.category === "closed" ? (dateB ?? 0) - (dateA ?? 0) : (dateA ?? Infinity) - (dateB ?? Infinity);
    if (a.num != null && b.num != null && a.num !== b.num) return a.num - b.num;
    return a.call_name.localeCompare(b.call_name) || a.id.localeCompare(b.id);
  });
  return keyed.map((entry) => entry.call);
}
export function parseFee(fee: unknown): { isFree: boolean; numFee: number; label: string } {
  const value = String(fee ?? "").trim(), lower = value.toLowerCase();
  const isFree = /^(?:no fee|free|0|€\s*0(?:[.,]00)?|0(?:[.,]00)?\s*€)$/.test(lower);
  if (isFree) return { isFree: true, numFee: 0, label: "Free Application (€0)" };
  const match = value.replace(/,/g, ".").match(/\d+(?:\.\d+)?/);
  const numFee = match ? Number(match[0]) : Number.NaN;
  return { isFree: false, numFee, label: match ? `€${numFee}` : value || "Fee not published" };
}
export function getLiveUniversityFee(uniSlug: string, fallbackFee: unknown, calls: CallRow[], now: Date = dhakaNow()): { isFree: boolean; numFee: number; label: string; isLive: boolean } {
  const canonicalTarget = resolveCanonicalUniversitySlug(uniSlug);
  const rows = calls.filter(c => resolveCanonicalUniversitySlug(c.university_slug) === canonicalTarget && c.fee != null && String(c.fee).trim() !== "");
  if (!rows.length) return { ...parseFee(fallbackFee), isLive: false };
  const sorted = sortCalls(rows, now), active = sorted.filter(c => ["open", "soon", "upcoming"].includes(callStatus(c, now)));
  const pool = active.length ? active : [sorted[0]!], parsed = pool.map(c => parseFee(c.fee));
  const numbers = [...new Set(parsed.map(p => p.numFee).filter(Number.isFinite))].sort((a, b) => a - b);
  if (numbers.length > 1) return { isFree: false, numFee: numbers[0]!, label: `€${numbers[0]}–€${numbers[numbers.length - 1]}`, isLive: true };
  return { ...parsed[0]!, isLive: true };
}
export function formatDeadlineDate(value: string | null | undefined): string {
  const instant = deadlineInstant(value);
  if (instant === null || !value) return "Date not published";
  return cachedFormatter("en-GB", { timeZone: value.length === 10 ? "Europe/Rome" : "Asia/Dhaka", day: "numeric", month: "short", year: "numeric" }).format(new Date(instant));
}
/**
 * One wording for the canonical `daysLeft()` count, so every surface shows the same day figure
 * for the same deadline. Presentation only: it never changes how days are counted.
 */
export function daysLeftLabel(days: number | null): string | null {
  if (days === null || days < 0) return null;
  if (days === 0) return "Closes today";
  return days === 1 ? "1 day left" : `${days} days left`;
}
/** Same day arithmetic as `daysLeft()`, applied to an opening date. */
export function opensInLabel(openDate: string | null | undefined, now: Date = dhakaNow()): string | null {
  const days = daysLeft(openDate || null, now);
  if (days === null || days < 0) return null;
  if (days === 0) return "Opens today";
  return days === 1 ? "Opens tomorrow" : `Opens in ${days} days`;
}
/** Date-only calls close at the end of the Rome day (see `deadlineInstant`). */
export function isRomeEndOfDay(value: string | null | undefined): boolean {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && deadlineInstant(value) !== null;
}
export function callAnchorId(id: string): string {
  return `call-${id.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
}

export function deadlineCountdown(value: string | null | undefined, now: Date = dhakaNow(), edge: "open" | "close" = "close") {
  const instant = deadlineInstant(value, edge);
  const remaining = instant === null ? 0 : Math.max(0, instant - now.getTime());
  return { days: Math.floor(remaining / DAY_MS), hours: Math.floor(remaining % DAY_MS / 3_600_000), minutes: Math.floor(remaining % 3_600_000 / 60_000), seconds: Math.floor(remaining % 60_000 / 1000), expired: instant !== null && instant <= now.getTime(), available: instant !== null };
}
