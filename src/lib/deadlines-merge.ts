import type { CallRow } from "./deadlines";

const normalized = (value: string | null | undefined) =>
  (value ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Same university (by slug or by name) and same call name: the part of matching that ignores level and dates. */
export function sameUniversityAndCallName(
  left: Pick<CallRow, "university_slug" | "university_name" | "call_name">,
  right: Pick<CallRow, "university_slug" | "university_name" | "call_name">,
): boolean {
  const slug = normalized(left.university_slug);
  const name = normalized(left.university_name);
  const sameUniversity = Boolean(slug && slug === normalized(right.university_slug))
    || Boolean(name && name === normalized(right.university_name));
  return sameUniversity && normalized(left.call_name) === normalized(right.call_name);
}

function sameCall(left: CallRow, right: CallRow, strictDates = true): boolean {
  const slug = normalized(left.university_slug);
  const name = normalized(left.university_name);
  const sameUniversity = Boolean(slug && slug === normalized(right.university_slug))
    || Boolean(name && name === normalized(right.university_name));
  const sameCallName = normalized(left.call_name) === normalized(right.call_name);
  const sameLevel = normalized(left.level) === normalized(right.level);

  if (!strictDates) {
    // Relaxed matching for CMS overrides - only require university, call name, and level to match
    return sameUniversity && normalized(left.call_name) === normalized(right.call_name)
      && normalized(left.level) === normalized(right.level);
  }

  // Strict matching for source deduplication - require dates to match
  const leftOpen = left.open_date ?? null;
  const rightOpen = right.open_date ?? null;
  const leftClose = left.close_date ?? null;
  const rightClose = right.close_date ?? null;

  const datesMatch = Boolean(
    (!leftOpen && !rightOpen && !leftClose && !rightClose)
    || (leftOpen && rightOpen && leftOpen === rightOpen && leftClose && rightClose && leftClose === rightClose)
    || (leftOpen && rightOpen && leftOpen === rightOpen && !leftClose && !rightClose)
    || (!leftOpen && !rightOpen && leftClose && rightClose && leftClose === rightClose)
  );

  return sameUniversity && normalized(left.call_name) === normalized(right.call_name)
    && normalized(left.level) === normalized(right.level) && datesMatch;
}

/** CMS corrections win. Ambiguous admission rounds require an exact deadline match. */
export function mergeDeadlineOverrides(source: CallRow[], overrides: CallRow[]): CallRow[] {
  const merged = [...source];
  for (const override of overrides) {
    let index = merged.findIndex((call) => call.id === override.id);
    if (index < 0) {
      // Use relaxed matching for CMS overrides to allow date changes
      const candidates = merged.map((call, position) => ({ call, position })).filter(({ call }) => sameCall(call, override, false));
      const dated = override.close_date ? candidates.filter(({ call }) => call.close_date === override.close_date) : [];
      index = candidates.length === 1 ? (candidates[0]?.position ?? -1) : dated.length === 1 ? (dated[0]?.position ?? -1) : -1;
    }
    if (index < 0) merged.push(override);
    else {
      const original = merged[index];
      if (!original) {
        merged.push(override);
        continue;
      }
      const corrected: CallRow = {
        ...original, ...override,
        // The CMS deadline form does not edit these source fields.
        open_date: override.open_date ?? original.open_date,
        portal_url: override.portal_url ?? original.portal_url,
      };
      if (override.tutorial_url == null && original.tutorial_url !== undefined) {
        corrected.tutorial_url = original.tutorial_url;
      }
      merged[index] = corrected;
    }
  }
  return merged;
}
