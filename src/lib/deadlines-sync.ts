import fallbackCalls from "@/data/calls.json";
import universitiesRaw from "@/data/universities.json";
import { dhakaNow, deadlineStatus, resolveCanonicalUniversitySlug, type CallRow } from "./deadlines";
import {
  appendSyncLog,
  datasetCoverage,
  ensureDeadlinesSchema,
  readStoredCoverage,
  replaceDeadlines,
  type DatasetCoverage,
  type DeadlineRecord,
  type DeadlinesD1,
} from "./deadlines-store";

/**
 * Parser and safe-sync engine for the AbroadWithShariar Italian University List.
 *
 * Source structure (verified against the live page): one
 * `<table class="uni-dir-table">`, one row per admission call, with cells:
 *   # | Universities | Apply Link | Tutorial | Fees(EUR) | Certificate |
 *   Open Date | Deadline | Application Call | Status
 * Dates are `dd-Mon-yyyy`, or `—` when TBA. The Status column is stale HTML
 * (the page recalculates it in the browser), so it is never stored.
 */

export const DEADLINE_SOURCE_URL = "https://abroadwithshariar.com/italian-university-list/";
/** How the source is named wherever a label is needed: a third-party aggregator, never "official". */
export const DEADLINE_SOURCE_LABEL = "AbroadWithShariar Italian university list (third-party aggregator)";
export const MIN_UNIVERSITIES_FOR_SYNC = 20;
/**
 * Once a dataset is stored, a new parse must keep at least this share of its rounds AND of its
 * universities before it may replace it; a sharper drop looks like a broken or partial source.
 */
export const MIN_RETAINED_PERCENT = 90;

/** Smallest count that still keeps MIN_RETAINED_PERCENT of `previous`, rounded up (integer maths). */
export function minimumRetained(previous: number): number {
  return Math.floor((previous * MIN_RETAINED_PERCENT + 99) / 100);
}

export interface ReductionCheck {
  ok: boolean;
  required: DatasetCoverage;
}

/** Compare a new parse with the stored dataset. Nothing stored yet: no relative limit applies. */
export function checkDatasetReduction(previous: DatasetCoverage, incoming: DatasetCoverage): ReductionCheck {
  const required = { rounds: minimumRetained(previous.rounds), universities: minimumRetained(previous.universities) };
  if (previous.rounds === 0) return { ok: true, required: { rounds: 0, universities: 0 } };
  return { ok: incoming.rounds >= required.rounds && incoming.universities >= required.universities, required };
}
const FETCH_TIMEOUT_MS = 15_000;

export interface ParsedDeadlines {
  records: DeadlineRecord[];
  universityCount: number;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ",
  mdash: "—", ndash: "–", hellip: "…", rsquo: "’", lsquo: "‘",
  ldquo: "“", rdquo: "”", euro: "€",
};

function decodeEntities(value: string): string {
  // Most cells have no entity at all; the three replace passes are only needed when one occurs.
  if (!value.includes("&")) return value;
  return value
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&([a-z]+);/gi, (match, name: string) => NAMED_ENTITIES[name] ?? match);
}

function cleanText(fragment: string): string {
  return decodeEntities(fragment.replace(/<[^>]*>/g, " "))
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}


/**
 * Parse one source date into ISO YYYY-MM-DD. Accepts `17-Dec-2025`,
 * `17 Dec 2025` and ISO input. Returns null for TBA and anything unrecognised.
 */
export function parseSourceDate(raw: string): string | null {
  const text = raw.trim();
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const named = text.match(/^(\d{1,2})[\s-]+([A-Za-z]+)[\s-]+(\d{4})$/);
  let year: number, month: number, day: number;
  if (iso) {
    year = Number(iso[1]); month = Number(iso[2]) - 1; day = Number(iso[3]);
  } else if (named) {
    const names = ['january','february','march','april','may','june','july','august','september','october','november','december'];
    const label = named[2]!.toLowerCase();
    month = names.findIndex((name) => name === label || name.slice(0, 3) === label);
    year = Number(named[3]); day = Number(named[1]);
  } else return null;
  if (year < 1 || month < 0 || month > 11 || day < 1) return null;
  const date = new Date(0);
  date.setUTCFullYear(year, month, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return null;
  return String(year).padStart(4, '0') + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}

/**
 * Normalise the source fee. Zero (`00`, `0`) becomes `Free`, numbers become
 * `€N`, and `—` or blank becomes null. Anything else is kept as written.
 */
export function normalizeFee(raw: string): string | null {
  const text = raw.trim();
  if (!text || text === "—" || text === "-") return null;
  if (/^\d+$/.test(text)) return Number(text) === 0 ? "Free" : `€${Number(text)}`;
  if (/^free$/i.test(text)) return "Free";
  return text;
}

/** `1st Call` -> `1st call`. Unknown wording is lowercased and kept. */
export function normalizeCallLabel(raw: string): string {
  const text = raw.trim().replace(/\s+/g, " ");
  if (!text) return "1st call";
  return text.toLowerCase();
}

/** Degree level from the programme wording in the university name, else `All`. */
export function degreeLevelFor(name: string): string {
  if (/\bbachelor/i.test(name)) return "Bachelor's";
  if (/\bmaster|\bmsc\b/i.test(name)) return "Master's";
  if (/\bphd\b|\bdottorato\b/i.test(name)) return "PhD";
  return "All";
}

const NAME_SLUGS = new Map<string, string>();
for (const uni of universitiesRaw as Array<{ name: string; slug: string }>) {
  NAME_SLUGS.set(uni.name.toLowerCase(), uni.slug);
}
// The call snapshot already maps source names to the site's call slugs.
for (const call of fallbackCalls as CallRow[]) {
  if (call.university_name) NAME_SLUGS.set(call.university_name.toLowerCase(), call.university_slug);
}

export function slugForUniversity(name: string): string {
  const known = NAME_SLUGS.get(name.toLowerCase());
  if (known) return known;
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "unknown-university";
}

function stripTbaDash(text: string): string {
  return text === "—" || text === "-" ? "" : text;
}

/** Pure parser over the raw HTML of the source page. */
export function parseDeadlineSource(html: string, now: Date = dhakaNow()): ParsedDeadlines {
  const tables = [...html.matchAll(/<table\b([^>]*)>([\s\S]*?)<\/table>/gi)]
    .filter((table) => /\bclass=["']([^"']*)["']/i.exec(table[1] ?? '')?.[1]?.split(/\s+/).includes('uni-dir-table'));
  const records: DeadlineRecord[] = [];
  const seenIds = new Set<string>();
  const universities = new Set<string>();
  const sourceDate = (raw: string): string | null => {
    if (/^(?:|[-–—]|tba|tbd|to be announced|not announced)$/i.test(raw)) return null;
    const parsed = parseSourceDate(raw);
    if (!parsed) throw new Error('Invalid source date: ' + raw);
    return parsed;
  };
  for (const table of tables) {
    const rows = table[2]?.match(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi) ?? [];
    for (const row of rows) {
      const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((match) => match[1] ?? '');
      if (cells.length < 10) continue;
      const hrefOf = (cell: string | undefined) => cell?.match(/href=["']([^"']+)["']/i)?.[1] ?? null;
      const name = cleanText(cells[1] ?? '');
      if (!name) continue;
      const openRaw = stripTbaDash(cleanText(cells[6] ?? ''));
      const deadlineRaw = stripTbaDash(cleanText(cells[7] ?? ''));
      const callLabel = normalizeCallLabel(cleanText(cells[8] ?? ''));
      const certificate = stripTbaDash(cleanText(cells[5] ?? '')) || null;
      const openDate = sourceDate(openRaw), closeDate = sourceDate(deadlineRaw);
      const slug = slugForUniversity(name);
      const fee = normalizeFee(cleanText(cells[4] ?? ''));
      const portal = hrefOf(cells[2]), tutorial = hrefOf(cells[3]);
      const identity = JSON.stringify([name.toLowerCase(), callLabel, degreeLevelFor(name), openDate, closeDate, portal, fee, certificate, tutorial]);
      const id = slug + '__' + callLabel.replace(/\s+/g, '-') + '__' + encodeURIComponent(identity);
      if (seenIds.has(id)) continue;
      seenIds.add(id); universities.add(name);
      records.push({ id, university_slug: slug, university_name: name, call_label: callLabel,
        degree_level: degreeLevelFor(name), open_date: openDate, close_date: closeDate,
        raw_date_text: (openRaw || 'TBA') + ' → ' + (deadlineRaw || 'TBA'), application_fee: fee,
        english_requirement: certificate, moi_accepted: certificate ? /\bMOI\b/i.test(certificate) : false,
        status: deadlineStatus(openDate, closeDate, now), source_url: DEADLINE_SOURCE_URL,
        portal_url: portal, open_date_str: openRaw || null, deadline_str: deadlineRaw || null, tutorial_url: tutorial });
    }
  }
  return { records, universityCount: universities.size };
}

/**
 * `checked_on` for rows from one source read: the UTC calendar date (YYYY-MM-DD, as before) of the
 * time the page was actually fetched. No fetch time, no date: it is never filled with "today".
 */
export function checkedOnFromFetch(fetchedAt: string | null | undefined): string | null {
  if (!fetchedAt) return null;
  const time = Date.parse(fetchedAt);
  return Number.isFinite(time) ? new Date(time).toISOString().slice(0, 10) : null;
}

/**
 * Legacy CallRow view of one parsed record, for the existing aws-sync contract. `fetchedAt` is the
 * one time the source page was fetched for this whole parse, so every row of a read shares it.
 */
export function recordToCallRow(record: DeadlineRecord, fetchedAt: string | null): CallRow {
  return {
    id: record.id,
    university_slug: record.university_slug,
    university_name: record.university_name,
    call_name: record.call_label.replace(/\bcall$/i, "Call"),
    level: record.degree_level ?? "All",
    open_date: record.open_date,
    close_date: record.close_date,
    open_date_str: record.open_date_str ?? null,
    deadline_str: record.deadline_str ?? null,
    fee: record.application_fee,
    portal_url: record.portal_url,
    tutorial_url: record.tutorial_url ?? null,
    // Deliberately no stored status: the central status rule derives it from dates.
    status: null,
    days_left: null,
    notes: null,
    verified: true,
    // The record already carries the real source page; it is a third-party aggregator.
    source_url: record.source_url,
    checked_on: checkedOnFromFetch(fetchedAt),
    certificate: record.english_requirement,
  };
}

export type SyncOutcome =
  | { ok: true; universities: number; calls: number; syncedAt: string; matchedUniversities?: number; unmatchedUniversities?: number }
  | { ok: false; reason: SyncFailureReason; universities: number; calls: number; syncedAt: string; error: string };

export type SyncFailureReason = "fetch_failed" | "parse_guard_failed" | "reduction_guard_failed" | "storage_failed";

const CANONICAL_UNI_SLUGS = new Set((universitiesRaw as Array<{ slug: string }>).map((u) => u.slug));

const FETCH_RETRY_DELAY_MS = 500;
const MAX_FETCH_RETRY_DELAY_MS = 5_000;

function sourceRetryDelay(retryAfter: string | null): number {
  if (!retryAfter?.trim()) return FETCH_RETRY_DELAY_MS;
  const value = retryAfter.trim();
  const delay = /^\d+$/.test(value) ? Number(value) * 1_000 : Date.parse(value) - Date.now();
  return Number.isFinite(delay)
    ? Math.min(MAX_FETCH_RETRY_DELAY_MS, Math.max(0, delay))
    : FETCH_RETRY_DELAY_MS;
}

async function fetchSourceHtml(fetchImpl: typeof fetch): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    let retryable = true;
    let retryDelay = FETCH_RETRY_DELAY_MS;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetchImpl(DEADLINE_SOURCE_URL, {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
      });
      if (!response.ok) {
        retryable = response.status === 429 || (response.status >= 500 && response.status <= 599);
        retryDelay = sourceRetryDelay(response.headers.get("Retry-After"));
        throw new Error(`source responded HTTP ${response.status}`);
      }
      return await response.text();
    } catch (error) {
      lastError = error;
      if (!retryable) break;
    } finally {
      clearTimeout(timer);
    }
    if (attempt < 1) await new Promise(resolve => setTimeout(resolve, retryDelay));
  }
  throw lastError;
}

/**
 * Fetch, parse and store the source. Failure never touches stored rows:
 * a fetch error or fewer than MIN_UNIVERSITIES_FOR_SYNC universities is
 * logged to deadline_sync_logs and the last good dataset stays in place.
 */
export async function syncDeadlinesFromSource(
  db: DeadlinesD1,
  options: { fetchImpl?: typeof fetch; now?: Date } = {},
): Promise<SyncOutcome> {
  const now = options.now ?? new Date();
  const syncedAt = now.toISOString();
  await ensureDeadlinesSchema(db);
  const failure = async (reason: SyncFailureReason, error: string, universities = 0, calls = 0): Promise<SyncOutcome> => {
    await appendSyncLog(db, { syncedAt, universities, calls, status: "error", error });
    return { ok: false, reason, universities, calls, syncedAt, error };
  };
  let html: string;
  try {
    html = await fetchSourceHtml(options.fetchImpl ?? fetch);
  } catch (error) {
    return failure("fetch_failed", "fetch failed: " + (error instanceof Error ? error.message : "unknown error"));
  }
  let parsed: ReturnType<typeof parseDeadlineSource>;
  try {
    parsed = parseDeadlineSource(html, dhakaNow(now.getTime()));
  } catch (error) {
    return failure("parse_guard_failed", "source validation failed: " + (error instanceof Error ? error.message : "unknown error"));
  }
  if (parsed.records.length === 0 || parsed.universityCount < MIN_UNIVERSITIES_FOR_SYNC) {
    return failure("parse_guard_failed", "parsed " + parsed.universityCount + " universities (minimum " + MIN_UNIVERSITIES_FOR_SYNC + "); kept last good dataset", parsed.universityCount, parsed.records.length);
  }
  // Mass-deletion guard, before anything destructive. The stored rows of this source are what a
  // replacement would delete; if they cannot be read, the sync stops rather than skipping the check.
  let stored: DatasetCoverage;
  try {
    stored = await readStoredCoverage(db, DEADLINE_SOURCE_URL);
  } catch (error) {
    return failure("storage_failed", "could not read the stored dataset to check for mass deletion: " + (error instanceof Error ? error.message : "unknown error") + "; kept last good dataset", parsed.universityCount, parsed.records.length);
  }
  const incoming = datasetCoverage(parsed.records);
  const reduction = checkDatasetReduction(stored, incoming);
  if (!reduction.ok) {
    return failure(
      "reduction_guard_failed",
      `source returned ${incoming.rounds} rounds across ${incoming.universities} universities; replacing the stored ${stored.rounds} rounds across ${stored.universities} universities needs at least ${reduction.required.rounds} rounds and ${reduction.required.universities} universities (${MIN_RETAINED_PERCENT}%). Kept last good dataset; a large legitimate source reduction needs a reviewed reconciliation.`,
      parsed.universityCount,
      parsed.records.length,
    );
  }
  try {
    await replaceDeadlines(db, parsed.records, syncedAt, { universities: parsed.universityCount, calls: parsed.records.length });
  } catch (error) {
    return failure("storage_failed", "storage failed: " + (error instanceof Error ? error.message : "unknown error"), parsed.universityCount, parsed.records.length);
  }
  const matchedSlugs = new Set<string>();
  const unmatchedNames = new Set<string>();
  for (const r of parsed.records) {
    const canonical = resolveCanonicalUniversitySlug(r.university_slug);
    if (CANONICAL_UNI_SLUGS.has(canonical)) matchedSlugs.add(canonical);
    else unmatchedNames.add(r.university_name);
  }
  return {
    ok: true,
    universities: parsed.universityCount,
    calls: parsed.records.length,
    syncedAt,
    matchedUniversities: matchedSlugs.size,
    unmatchedUniversities: unmatchedNames.size,
  };
}

