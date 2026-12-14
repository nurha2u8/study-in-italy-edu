import { bySlug } from "@/data/universities";
import type { CallRow } from "./deadlines";
import { sameUniversityAndCallName } from "./deadlines-merge";

/**
 * Level used when no source round settles it. Synced and live rows say "All" unless the
 * programme name states a level (deadlines-sync.ts `degreeLevelFor`).
 */
export const DEFAULT_OVERRIDE_LEVEL = "All";

/**
 * The level an admin override must carry to replace the round it targets. Public matching
 * (`mergeDeadlineOverrides`) needs the same university, call name and level, and the admin form has
 * no level field, so the level is taken from the source round(s) the override would match — the same
 * university (by slug or directory name) and call name. If those rounds disagree, or there are none
 * (a genuinely new round), the default is used.
 */
export function overrideLevelFor(calls: readonly CallRow[], universitySlug: string, callName: string): string {
  const target = {
    university_slug: universitySlug,
    university_name: bySlug(universitySlug)?.name ?? universitySlug,
    call_name: callName,
  };
  const levels = new Set(
    calls.filter((call) => sameUniversityAndCallName(call, target)).map((call) => call.level).filter((level) => Boolean(level && level.trim()))
  );
  return levels.size === 1 ? [...levels][0]! : DEFAULT_OVERRIDE_LEVEL;
}

/**
 * The body the admin form PUTs to /api/admin/deadline-overrides: the form's fields as before, with
 * the level of the round being corrected (the form has no level field) and an id for a new override.
 */
export function buildOverridePayload<T extends { id: string; university_slug: string; call_name: string; level: string }>(
  form: T,
  calls: readonly CallRow[],
  newId: () => string = () => `ov-${Date.now()}`
): T {
  return { ...form, id: form.id || newId(), level: overrideLevelFor(calls, form.university_slug, form.call_name) };
}
