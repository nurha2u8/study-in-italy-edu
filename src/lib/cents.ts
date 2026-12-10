import { createServerFn } from "@tanstack/react-start";

/**
 * LIVE CEnT-S (@CASA / at-home) data layer.
 *
 * Observed source behaviour (testcisia.it/calendario.php?tolc=cents&lingua=inglese):
 *  - There is NO public JSON API. CISIA server-renders a <table id="calendario">
 *    whose rows are MODALITÀ | UNIVERSITÀ | REGIONE | CITTÀ | FINE ISCRIZIONI |
 *    POSTI | STATO | DATA TEST.
 *  - MODALITÀ is either CENT@UNI (in-person in Italy) or CENT@CASA (remote/at-home).
 *    Only CENT@CASA rows are relevant to international students testing from home.
 *  - STATO values seen: "ISCRIZIONI CONCLUSE" (past), "POSTI DISPONIBILI"
 *    (bookable, linked to login_sso.php), "POSTI ESAURITI" (sold out).
 *  - New universities/dates simply appear as new rows, so parsing the live table
 *    on every sync auto-publishes new sessions with no admin intervention.
 *
 * Secondary source: abroadwithshariar.com/wp-json/cst/v1/board returns HTML
 * fragments in { top, tables }. Its main table is the at-home board; the
 * <details> block holds in-person sessions and is deliberately ignored here.
 */

export type AcademicGroup = "STEM & Computer Science" | "Economics & Management" | "Pharmacy & Health";

export interface SessionItem {
  id: string;
  slug: string;
  university: string;
  city: string;
  region?: string;
  testType: "CEnT-S";
  academicGroup: AcademicGroup;
  testDate: string;
  month: string;
  regCloseDate: string;
  mode: "at-home" | "on-site";
  seats: number | null;
  status: "available" | "full" | "closed" | "unknown";
  bookingUrl: string;
}

export type CentsSource = "cisia" | "shariar" | "baseline";

export interface CentsLiveResult {
  sessions: SessionItem[];
  source: CentsSource;
  fetchedAt: string;
  cached?: boolean;
}

export const OFFICIAL_CISIA_CALENDAR_URL = "https://testcisia.it/calendario.php?tolc=cents&lingua=inglese";
export const SHAHRIAR_CENTS_URL = "https://abroadwithshariar.com/cents-seat-tracker/";
export const SHAHRIAR_CENTS_API_URL = "https://abroadwithshariar.com/wp-json/cst/v1/board";
export const SEAT_ALERTS_API_URL = "/api/seat-alerts";

const MONTH_INDEX: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

function parseCalendarYmd(raw: string): { year: number; month: number; day: number } | null {
  const s = raw.trim();
  const slash = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slash) {
    let day = parseInt(slash[1]!, 10);
    let month = parseInt(slash[2]!, 10);
    const year = parseInt(slash[3]!, 10);
    if (month > 12 && day <= 12) {
      const tmp = day;
      day = month;
      month = tmp;
    }
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }
  const named = s.match(/(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})/);
  if (named) {
    const day = parseInt(named[1]!, 10);
    const month = MONTH_INDEX[named[2]!.slice(0, 3).toLowerCase()];
    const year = parseInt(named[3]!, 10);
    if (month && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }
  const iso = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const year = parseInt(iso[1]!, 10);
    const month = parseInt(iso[2]!, 10);
    const day = parseInt(iso[3]!, 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }
  return null;
}

function getRomeNowParts(now: Date): { ymdNum: number; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Rome",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) => parseInt(parts.find((p) => p.type === type)?.value ?? "0", 10);
  const year = get("year");
  const month = get("month");
  const day = get("day");
  const hour = get("hour") === 24 ? 0 : get("hour");
  const minute = get("minute");
  return { ymdNum: year * 10000 + month * 100 + day, hour, minute };
}

function toYmdNum(d: { year: number; month: number; day: number }): number {
  return d.year * 10000 + d.month * 100 + d.day;
}

export function isDateStrictlyAfterRomeToday(dateStr: string, now: Date = new Date()): boolean {
  const parsed = parseCalendarYmd(dateStr);
  if (!parsed) return false;
  const rome = getRomeNowParts(now);
  return toYmdNum(parsed) > rome.ymdNum;
}

export function isRegDeadlineOpenInRome(regCloseStr: string, now: Date = new Date()): boolean {
  const trimmed = regCloseStr.trim();
  if (!trimmed) return true;
  const parsed = parseCalendarYmd(trimmed);
  if (!parsed) return false;
  const rome = getRomeNowParts(now);
  const regNum = toYmdNum(parsed);
  if (regNum < rome.ymdNum) return false;
  if (regNum > rome.ymdNum) return true;
  // Same day in Europe/Rome: CISIA closes at 14:00 (2:00 PM) CET/CEST
  const hasTwoPm = /2:00\s*PM|14:00/i.test(trimmed);
  if (hasTwoPm) {
    return rome.hour < 14;
  }
  return true;
}

/**
 * Strict shared validator: a session is ONLY bookable if it is @CASA (at-home),
 * explicitly available with seats > 0, has an exam date strictly after today in
 * Europe/Rome, and its registration deadline (if present) has not passed.
 */
export function isTrulyBookableCasaSession(session: SessionItem, now: Date = new Date()): boolean {
  if (session.mode !== "at-home") return false;
  if (session.status !== "available") return false;
  if (typeof session.seats !== "number" || session.seats <= 0) return false;
  if (!isDateStrictlyAfterRomeToday(session.testDate, now)) return false;
  if (session.regCloseDate && !isRegDeadlineOpenInRome(session.regCloseDate, now)) return false;
  return true;
}

/**
 * Filter session list so only genuinely bookable future @CASA sessions remain.
 */
export function filterOpenSessions(sessions: SessionItem[], now: Date = new Date()): SessionItem[] {
  return sessions.filter((s) => isTrulyBookableCasaSession(s, now));
}

const LIVE_TTL_MS = 2 * 60 * 1000;

/** Stable across row reordering, so auto-discovery can diff new vs known sessions. */
function stableId(prefix: string, parts: string[]): string {
  const raw = parts.join("|");
  let hash = 5381;
  for (let i = 0; i < raw.length; i += 1) {
    hash = ((hash << 5) + hash + raw.charCodeAt(i)) >>> 0;
  }
  return `${prefix}-${hash.toString(36)}`;
}

function decodeHtmlEntities(input: string): string {
  const named: Record<string, string> = {
    amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ",
    rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", hellip: "…",
    agrave: "à", eacute: "é", iacute: "í", ograve: "ò", ugrave: "ù",
    Agrave: "À", Eacute: "É", Iacute: "Í", Ograve: "Ò", Ugrave: "Ù",
  };
  return input
    .replace(/&#(\d+);/g, (_, d: string) => {
      const code = parseInt(d, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => {
      const code = parseInt(h, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    })
    .replace(/&([a-z]+);/gi, (match, name: string) => named[name] ?? match);
}

function cleanText(fragment: string): string {
  return decodeHtmlEntities(fragment.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

function parseCisiaDate(str: string): { formatted: string; monthCluster: string } {
  const parts = str.trim().split("/");
  if (parts.length === 3) {
    let day = parseInt(parts[0] ?? "", 10);
    let month = parseInt(parts[1] ?? "", 10);
    const year = parts[2] ?? "";
    if (month > 12 && day <= 12) {
      const temp = day;
      day = month;
      month = temp;
    }
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthName = monthNames[month - 1] ?? "Nov";
    return { formatted: `${day} ${monthName} ${year}`, monthCluster: `${monthName} ${year}` };
  }
  return { formatted: str.trim(), monthCluster: parseMonthFromDateStr(str) };
}

function parseMonthFromDateStr(dateStr: string): string {
  const parts = dateStr.trim().split(/\s+/);
  if (parts.length >= 3) return `${parts[1] ?? ""} ${parts[2] ?? ""}`;
  return "Nov 2026";
}

function parseSeats(raw: string): number | null {
  const value = parseInt(raw.replace(/[^\d-]/g, ""), 10);
  return Number.isFinite(value) ? value : null;
}

function normaliseUniversity(rawName: string): { name: string; slug: string } {
  const name = rawName.replace(/\s+/g, " ").trim();
  const lower = name.toLowerCase();

  let slug = "generic-uni";
  if (lower.includes("sapienza") || lower.includes("università di roma")) slug = "sapienza";
  else if (lower.includes("politecnico di milano")) slug = "polimi";
  else if (lower.includes("padova") || lower.includes("padua")) slug = "padova";
  else if (lower.includes("ca' foscari") || lower.includes("venezia")) slug = "ca-foscari";
  else if (lower.includes("teramo")) slug = "teramo";
  else if (lower.includes("trieste")) slug = "trieste";
  else if (lower.includes("messina")) slug = "messina";
  else if (lower.includes("politecnico di torino")) slug = "polito";
  else if (lower.includes("bologna")) slug = "bologna";
  else if (lower.includes("pavia")) slug = "pavia";
  else if (lower.includes("pisa")) slug = "pisa";
  else if (lower.includes("milano-bicocca")) slug = "milano-bicocca";
  else if (lower.includes("bari")) slug = "bari";
  else slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "generic-uni";

  return { name, slug };
}

function cityTitleCase(raw: string): string {
  const city = raw.trim();
  return city ? city.charAt(0).toUpperCase() + city.slice(1).toLowerCase() : "Italy";
}

function buildSession(params: {
  prefix: string;
  university: string;
  city: string;
  region?: string;
  testDateRaw: string;
  regCloseRaw: string;
  seatsRaw: string;
  stateRaw: string;
  mode: "at-home" | "on-site";
}): SessionItem {
  const { name, slug } = normaliseUniversity(params.university);
  const state = params.stateRaw.toUpperCase();
  const status: SessionItem["status"] = /CONCLUSE|CHIUS|SCADUT|CLOSED|ENDED/.test(state)
    ? "closed"
    : /NON\s+DISPONIBILI|NOT\s+AVAILABLE|UNAVAILABLE|NOT\s+OPEN|ESAURIT|FULL|SOLD\s+OUT/.test(state)
      ? "full"
      : /\b(?:DISPONIBILI|AVAILABLE|OPEN)\b/.test(state)
        ? "available"
        : "full";

  const testDate = parseCisiaDate(params.testDateRaw);
  const regClose = parseCisiaDate(params.regCloseRaw);
  const city = cityTitleCase(params.city);

  return {
    id: stableId("cents", [name, city, testDate.formatted, params.testDateRaw.match(/\b\d{1,2}:\d{2}\b/)?.[0] ?? "", regClose.formatted, params.mode]),
    slug,
    university: name,
    city,
    ...(params.region ? { region: params.region } : {}),
    testType: "CEnT-S",
    academicGroup: "STEM & Computer Science",
    testDate: testDate.formatted,
    month: testDate.monthCluster,
    regCloseDate: `${regClose.formatted} (2:00 PM CET)`,
    mode: params.mode,
    seats: parseSeats(params.seatsRaw),
    status,
    bookingUrl: OFFICIAL_CISIA_CALENDAR_URL,
  };
}

/** Parse the official CISIA calendar, keeping ONLY CENT@CASA (remote) rows. */
export function parseCisiaAtHomeSessions(html: string): SessionItem[] {
  const tableMatch = html.match(/<table[^>]*\bid=["']calendario["'][^>]*>([\s\S]*?)<\/table>/i);
  if (!tableMatch) return [];

  const rows = (tableMatch[1] ?? "").match(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi) ?? [];
  const parsed: SessionItem[] = [];
  const seen = new Set<string>();

  for (const row of rows) {
    const cells = [...row.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => cleanText(m[1] ?? ""));
    if (cells.length < 8) continue;

    const [modality = "", university = "", region = "", city = "", regEnd = "", places = "", state = "", testDate = ""] =
      cells;
    if (!/CASA/i.test(modality)) continue; // CENT@UNI rows are in-person only
    if (!university || !testDate) continue;

    const session = buildSession({
      prefix: "cisia",
      university,
      city,
      region,
      testDateRaw: testDate,
      regCloseRaw: regEnd,
      seatsRaw: places,
      stateRaw: state,
      mode: "at-home",
    });
    if (!seen.has(session.id)) {
      seen.add(session.id);
      parsed.push(session);
    }
  }

  return parsed;
}

/** Parse the Shariar mirror board. Only its at-home table is used. */
export function parseShahriarBoardTables(tablesHtml: string): SessionItem[] {
  const atHomeSection = tablesHtml.split(/<details\b[^>]*>/i)[0] ?? "";
  const rows = atHomeSection.match(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi) ?? [];
  const parsed: SessionItem[] = [];
  const seen = new Set<string>();

  for (const row of rows) {
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => cleanText(m[1] ?? ""));
    if (cells.length < 6) continue;
    if (/university/i.test(cells[0] ?? "")) continue; // header row

    const [university = "", city = "", testDate = "", regClose = "", seats = "", state = ""] = cells;
    const session = buildSession({
      prefix: "shariar",
      university,
      city,
      testDateRaw: testDate,
      regCloseRaw: regClose,
      seatsRaw: seats,
      stateRaw: state,
      mode: "at-home",
    });
    if (!seen.has(session.id)) {
      seen.add(session.id);
      parsed.push(session);
    }
  }

  return parsed;
}

/** Authoritative at-home baseline used only if every live source fails. */
export const OFFICIAL_SESSIONS: SessionItem[] = [
  ["Sapienza Università di Roma", "Roma", "26 Nov 2026", "20 Nov 2026 (2:00 PM CET)"],
  ["Politecnico di Milano", "Milano", "26 Nov 2026", "20 Nov 2026 (2:00 PM CET)"],
  ["Università degli studi di Padova", "Padova", "26 Nov 2026", "20 Nov 2026 (2:00 PM CET)"],
  ["Università degli studi di Teramo", "Teramo", "26 Nov 2026", "20 Nov 2026 (2:00 PM CET)"],
  ["Università Ca' Foscari Venezia", "Venezia", "26 Nov 2026", "20 Nov 2026 (2:00 PM CET)"],
  ["Sapienza Università di Roma", "Roma", "17 Dec 2026", "11 Dec 2026 (2:00 PM CET)"],
  ["Politecnico di Milano", "Milano", "17 Dec 2026", "11 Dec 2026 (2:00 PM CET)"],
].map(([university, city, testDate, regClose]) =>
  buildSession({
    prefix: "cisia",
    university: university!,
    city: city!,
    testDateRaw: testDate!,
    regCloseRaw: regClose!,
    seatsRaw: "0",
    stateRaw: "ISCRIZIONI CONCLUSE",
    mode: "at-home",
  })
);

async function fetchWithTimeout(url: string, userAgent: string, timeoutMs = 7000): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal, headers: { "User-Agent": userAgent } });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function loadLiveData(): Promise<CentsLiveResult> {
  // 1. Official CISIA calendar (server-rendered HTML, no CORS involved).
  const cisiaRes = await fetchWithTimeout(
    OFFICIAL_CISIA_CALENDAR_URL,
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
  );
  if (cisiaRes?.ok) {
    try {
      const fromCisia = parseCisiaAtHomeSessions(await cisiaRes.text());
      if (fromCisia.length > 0) {
        return { sessions: fromCisia, source: "cisia", fetchedAt: new Date().toISOString() };
      }
    } catch {
      // Fall through to mirror.
    }
  }

  // 2. Mirror API (HTML fragments inside JSON).
  const mirrorRes = await fetchWithTimeout(SHAHRIAR_CENTS_API_URL, "Mozilla/5.0 EuroBangla/2.0");
  if (mirrorRes?.ok) {
    try {
      const data = (await mirrorRes.json()) as { tables?: string };
      const fromMirror = parseShahriarBoardTables(typeof data?.tables === "string" ? data.tables : "");
      if (fromMirror.length > 0) {
        return { sessions: fromMirror, source: "shariar", fetchedAt: new Date().toISOString() };
      }
    } catch {
      // Fall through to baseline.
    }
  }

  // 3. Last-known-good baseline.
  return { sessions: OFFICIAL_SESSIONS, source: "baseline", fetchedAt: "" };
}

type LiveCache = { data: CentsLiveResult; expiresAt: number };
const CACHE_KEY = Symbol.for("eurobangla.cents.liveCache");
const INFLIGHT_KEY = Symbol.for("eurobangla.cents.inflight");
type CacheScope = typeof globalThis & {
  [CACHE_KEY]?: LiveCache;
  [INFLIGHT_KEY]?: Promise<CentsLiveResult> | null;
};

async function getLiveData(force: boolean): Promise<CentsLiveResult> {
  const scope = globalThis as CacheScope;
  const cached = scope[CACHE_KEY];
  if (!force && cached && cached.expiresAt > Date.now()) return cached.data;

  if (!force && scope[INFLIGHT_KEY]) return scope[INFLIGHT_KEY]!;

  const request = loadLiveData()
    .then((data) => {
      if (data.source === "baseline" && cached && cached.data.source !== "baseline") {
        return { ...cached.data, cached: true };
      }
      scope[CACHE_KEY] = { data, expiresAt: Date.now() + LIVE_TTL_MS };
      return data;
    })
    .finally(() => {
      scope[INFLIGHT_KEY] = null;
    });

  scope[INFLIGHT_KEY] = request;
  return request;
}

/** Cached read (shared across all visitors; refetches at most every 2 minutes). */
export const fetchLiveCentsData = createServerFn({ method: "GET" }).handler(async (): Promise<CentsLiveResult> => {
  return getLiveData(false);
});

/** Explicit refresh — bypasses the cache (manual Refresh button). */
export const refreshLiveCentsData = createServerFn({ method: "POST" }).handler(async (): Promise<CentsLiveResult> => {
  return getLiveData(true);
});

/**
 * Fetch live @CASA sessions directly from CISIA (with Shariar mirror fallback)
 * without ever falling back to static/baseline rows for WhatsApp alerting.
 */
export async function fetchVerifiedLiveCentsSessions(now: Date = new Date()): Promise<{
  sessions: SessionItem[];
  openSessions: SessionItem[];
  source: "cisia-live" | "shariar-live" | "unavailable";
  fetchedAt: string;
}> {
  const cisiaRes = await fetchWithTimeout(
    OFFICIAL_CISIA_CALENDAR_URL,
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
  );
  if (cisiaRes?.ok) {
    try {
      const fromCisia = parseCisiaAtHomeSessions(await cisiaRes.text());
      if (fromCisia.length > 0) {
        return {
          sessions: fromCisia,
          openSessions: fromCisia.filter((s) => isTrulyBookableCasaSession(s, now)),
          source: "cisia-live",
          fetchedAt: now.toISOString(),
        };
      }
    } catch {
      // fall through to mirror
    }
  }

  const mirrorRes = await fetchWithTimeout(SHAHRIAR_CENTS_API_URL, "Mozilla/5.0 EuroBangla/2.0");
  if (mirrorRes?.ok) {
    try {
      const data = (await mirrorRes.json()) as { tables?: string };
      const fromMirror = parseShahriarBoardTables(typeof data?.tables === "string" ? data.tables : "");
      if (fromMirror.length > 0) {
        return {
          sessions: fromMirror,
          openSessions: fromMirror.filter((s) => isTrulyBookableCasaSession(s, now)),
          source: "shariar-live",
          fetchedAt: now.toISOString(),
        };
      }
    } catch {
      // fall through to unavailable
    }
  }

  return {
    sessions: [],
    openSessions: [],
    source: "unavailable",
    fetchedAt: "",
  };
}

/** Backwards-compatible helper for callers that only need the session list. */
export async function parseLiveCisiaSessions(): Promise<SessionItem[]> {
  return (await getLiveData(false)).sessions;
}
