import { resolveCanonicalUniversitySlug, type CallRow } from "./deadlines";
import { anchorCandidates, anchorForRound, decodeSourceAnchor, encodeSourceAnchor, isSourceAnchorId } from "./deadline-source-anchor";

/**
 * Level used when no source round settles it. Synced and live rows say "All" unless the
 * programme name states a level (deadlines-sync.ts `degreeLevelFor`).
 */
export const DEFAULT_OVERRIDE_LEVEL = "All";

/**
 * Source rounds an unanchored override for this university and call would be matched against: the
 * same canonical university (SOURCE_SLUG_ALIASES, an explicit allow-list) and call name, as in
 * `resolveAdminOverride` (deadline-overrides-public.ts).
 */
export function roundsForUniversityCall(calls: readonly CallRow[], universitySlug: string, callName: string): CallRow[] {
  const university = resolveCanonicalUniversitySlug(universitySlug);
  const call = callName.trim().toLowerCase();
  return calls.filter((row) => resolveCanonicalUniversitySlug(row.university_slug) === university && row.call_name.trim().toLowerCase() === call);
}

/**
 * The level an unanchored admin override must carry to replace the round it targets. Public matching
 * needs the same canonical university, call name and level, and the admin form has no level field,
 * so the level is taken from the matching source round(s). If they disagree (several rounds; the
 * admin must then pick one with "Correct this round"), or there are none (a new round), the default is used.
 */
export function overrideLevelFor(calls: readonly CallRow[], universitySlug: string, callName: string): string {
  const levels = new Set(roundsForUniversityCall(calls, universitySlug, callName).map((call) => call.level).filter((level) => Boolean(level && level.trim())));
  return levels.size === 1 ? [...levels][0]! : DEFAULT_OVERRIDE_LEVEL;
}

/**
 * The body the admin form PUTs to /api/admin/deadline-overrides. An anchored correction (made with
 * "Correct this round") keeps the identity of its source round from the anchor, whatever dates, fee or
 * portal the admin changes. Otherwise: the form's fields, the level of the round being corrected (the
 * form has no level field) and an id for a new override.
 */
export function buildOverridePayload<T extends { id: string; university_slug: string; call_name: string; level: string }>(
  form: T,
  calls: readonly CallRow[],
  newId: () => string = () => `ov-${Date.now()}`
): T {
  if (isSourceAnchorId(form.id)) {
    const decoded = decodeSourceAnchor(form.id);
    if (!decoded.ok) throw new Error(`This correction's source anchor is unusable (${decoded.reason}); select the round again.`);
    const { sourceSlug, callName, level } = decoded.anchor;
    return { ...form, university_slug: sourceSlug, call_name: callName, level };
  }
  return { ...form, id: form.id || newId(), level: overrideLevelFor(calls, form.university_slug, form.call_name) };
}

/** Why an unanchored correction for this university and call cannot be saved, or null when it can. */
export function unanchoredSaveBlocker(calls: readonly CallRow[], universitySlug: string, callName: string): string | null {
  const rounds = roundsForUniversityCall(calls, universitySlug, callName);
  return rounds.length > 1
    ? `This university lists ${rounds.length} "${callName}" rounds. Use "Correct this round" on the intended round in the list below.`
    : null;
}

export type RoundSelection = { ok: true; id: string } | { ok: false; reason: string };

/**
 * The anchored override id for one source round chosen with "Correct this round". Refuses a round
 * that cannot be singled out even with its opening date, rather than anchoring it ambiguously.
 */
export function anchorIdForRound(sourceRows: readonly CallRow[], round: CallRow): RoundSelection {
  const anchor = anchorForRound(sourceRows, round);
  if (anchorCandidates(sourceRows, anchor).length !== 1) {
    return { ok: false, reason: "This round cannot be told apart from another round with the same name, call, level and opening date." };
  }
  try {
    return { ok: true, id: encodeSourceAnchor(anchor) };
  } catch {
    return { ok: false, reason: "This round lacks the name, call or level needed to anchor a correction." };
  }
}
