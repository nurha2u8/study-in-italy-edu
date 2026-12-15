import { bySlug } from "@/data/universities";
import { resolveCanonicalUniversitySlug, type CallRow } from "./deadlines";
import { anchorCandidates, decodeSourceAnchor, isSourceAnchorId } from "./deadline-source-anchor";

/**
 * Admin deadline overrides (D1 `deadline_overrides`, written by PUT /api/admin/deadline-overrides)
 * applied to the public deadline rows:
 *
 * - Anchored corrections (id `source-fix:v1:…`, see deadline-source-anchor.ts) apply only to the one
 *   source round their anchor identifies. No such round, several, or a malformed anchor: the
 *   correction is not applied and is never turned into a new card (the admin page shows it as detached).
 * - Other overrides replace the round with the same id, or the single round with the same canonical
 *   university (SOURCE_SLUG_ALIASES, an explicit allow-list), call name and level; several such rounds
 *   need the same closing date to pick one. If rounds exist for that university and call but none can
 *   be picked, nothing is applied (no duplicate). With no such round at all, it is a new round, added once.
 * - Blank override fields keep the source values; a correction keeps the source round's id.
 * - CMS custom deadlines keep their own rule (`mergeDeadlineOverrides`, used by /deadlines); this
 *   module no longer uses it.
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

export type OverrideResolution =
  | { kind: "applied"; targetId: string; anchored: boolean }
  | { kind: "new" }
  | { kind: "detached"; reason: string }
  | { kind: "ambiguous"; reason: string }
  | { kind: "invalid"; reason: string };

const sameText = (a: string | null | undefined, b: string | null | undefined) => (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

/** Which source round (if any) one stored override applies to. Shared by the public feed and the admin page. */
export function resolveAdminOverride(source: readonly CallRow[], o: Pick<PublicDeadlineOverride, "id" | "university_slug" | "call_name" | "level" | "close_date">): OverrideResolution {
  const id = String(o.id);
  if (isSourceAnchorId(id)) {
    const decoded = decodeSourceAnchor(id);
    if (!decoded.ok) return { kind: "invalid", reason: `Unusable source anchor (${decoded.reason}).` };
    const matches = anchorCandidates(source, decoded.anchor);
    if (matches.length === 1) return { kind: "applied", targetId: matches[0]!.id, anchored: true };
    return {
      kind: "detached",
      reason:
        matches.length === 0
          ? "The source no longer lists the round this correction was made for."
          : `The source now lists ${matches.length} rounds with this correction's identity; select the intended one again.`,
    };
  }
  if (source.some((row) => row.id === id)) return { kind: "applied", targetId: id, anchored: false };

  const university = resolveCanonicalUniversitySlug(String(o.university_slug));
  const sameCall = source.filter((row) => resolveCanonicalUniversitySlug(row.university_slug) === university && sameText(row.call_name, o.call_name));
  if (sameCall.length === 0) return { kind: "new" };
  const sameLevel = sameCall.filter((row) => sameText(row.level, o.level));
  if (sameLevel.length === 1) return { kind: "applied", targetId: sameLevel[0]!.id, anchored: false };
  if (sameLevel.length > 1) {
    const close = isoDate(o.close_date);
    const dated = close ? sameLevel.filter((row) => row.close_date === close) : [];
    if (dated.length === 1) return { kind: "applied", targetId: dated[0]!.id, anchored: false };
    return { kind: "ambiguous", reason: `${sameLevel.length} rounds share this university, call and level; select the intended round.` };
  }
  return { kind: "ambiguous", reason: `This university lists ${sameCall.length} "${o.call_name}" round(s), none at level "${o.level}"; select the intended round.` };
}

/** The source round with an override's non-blank fields applied; the round keeps its own id and identity. */
function correctRound(original: CallRow, correction: CallRow): CallRow {
  return {
    ...original,
    open_date: correction.open_date ?? original.open_date,
    close_date: correction.close_date ?? original.close_date,
    deadline_str: correction.close_date ? null : correction.deadline_str ?? original.deadline_str ?? null,
    fee: correction.fee ?? original.fee,
    portal_url: correction.portal_url ?? original.portal_url,
    status: correction.status === "closed" ? "closed" : original.status ?? null,
  };
}

/** Source rows with the stored overrides applied; hidden rounds are removed; unresolved overrides change nothing. */
export function applyDeadlineOverrides(calls: CallRow[], overrides: readonly PublicDeadlineOverride[]): CallRow[] {
  if (overrides.length === 0) return calls;
  const corrected = new Map<string, CallRow>();
  const hidden = new Set<string>();
  const added = new Map<string, CallRow>();
  for (const override of overrides) {
    const resolution = resolveAdminOverride(calls, override);
    const row = overrideToCallRow(override);
    if (resolution.kind === "applied") {
      if (row.hidden) hidden.add(resolution.targetId);
      else corrected.set(resolution.targetId, correctRound(corrected.get(resolution.targetId) ?? calls.find((c) => c.id === resolution.targetId)!, row));
    } else if (resolution.kind === "new" && !row.hidden) {
      added.set(row.id, row);
    }
  }
  return [...calls.filter((call) => !hidden.has(call.id)).map((call) => corrected.get(call.id) ?? call), ...added.values()];
}
