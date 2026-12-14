import { bySlug } from "@/data/universities";
import type { CallRow } from "./deadlines";
import { mergeDeadlineOverrides } from "./deadlines-merge";

/**
 * Admin deadline overrides (D1 `deadline_overrides`, written by PUT /api/admin/deadline-overrides)
 * applied to the public deadline rows, with the same semantics the admin system already uses:
 *
 * - An override replaces the source round it matches (same id, or the same university, call name
 *   and level; an ambiguous match needs the same closing date), else it is added as a new round.
 *   This is `mergeDeadlineOverrides`, the rule /deadlines already applies to CMS custom deadlines.
 * - `hidden = 1` removes the matched round from public results (an exclusion).
 * - `status = "Closed"` marks the round closed; any other status leaves the dates in charge.
 * - Deleting an override restores the source round, because overrides are applied at read time.
 *
 * Only the public columns are read: the admin's free-text `notes` and `updated_at` never leave D1.
 */
export interface PublicDeadlineOverride {
  id: string;
  university_slug: string;
  call_name: string;
  level: string;
  open_date: string;
  close_date: string;
  fee: string;
  portal_url: string;
  status: string;
  hidden: number | boolean;
}

interface OverridesD1 {
  prepare(query: string): { all<T>(): Promise<{ results?: T[] }> };
}

export const PUBLIC_OVERRIDE_COLUMNS = "id, university_slug, call_name, level, open_date, close_date, fee, portal_url, status, hidden";

/** Read stored overrides. Throws if the table is missing or unreadable; callers decide the fallback. */
export async function readPublicDeadlineOverrides(db: OverridesD1): Promise<PublicDeadlineOverride[]> {
  const rows = await db.prepare(`SELECT ${PUBLIC_OVERRIDE_COLUMNS} FROM deadline_overrides ORDER BY updated_at ASC, id ASC`).all<PublicDeadlineOverride>();
  return rows.results ?? [];
}

const isoDate = (value: string | null | undefined) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) ? value.trim() : null);
const text = (value: string | null | undefined) => (value && value.trim() ? value.trim() : null);

/** One stored override as a public CallRow. No admin notes, timestamps or source claims. */
export function overrideToCallRow(o: PublicDeadlineOverride): CallRow {
  return {
    id: String(o.id),
    university_slug: String(o.university_slug),
    university_name: bySlug(String(o.university_slug))?.name ?? String(o.university_slug),
    call_name: String(o.call_name),
    level: String(o.level ?? ""),
    open_date: isoDate(o.open_date),
    close_date: isoDate(o.close_date),
    open_date_str: null,
    deadline_str: text(o.close_date) && !isoDate(o.close_date) ? text(o.close_date) : null,
    fee: text(o.fee),
    portal_url: text(o.portal_url),
    status: String(o.status ?? "").trim().toLowerCase() === "closed" ? "closed" : null,
    notes: null,
    source_url: null,
    checked_on: null,
    hidden: Boolean(Number(o.hidden)),
  };
}

/** Source rows with the stored overrides applied; hidden rounds are removed. */
export function applyDeadlineOverrides(calls: CallRow[], overrides: readonly PublicDeadlineOverride[]): CallRow[] {
  if (overrides.length === 0) return calls;
  return mergeDeadlineOverrides(calls, overrides.map(overrideToCallRow)).filter((call) => !call.hidden);
}
