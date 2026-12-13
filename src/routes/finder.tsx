import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { ArrowRight, ExternalLink, SlidersHorizontal, Sparkles } from "lucide-react";
import { matchProgrammes, type Level, type Match } from "@/lib/match.functions";
import { byCity, byRegion } from "@/data/universities";
import {
  buildCourseCatalogue,
  compactSearch,
  countUniversities,
  facetCounts,
  filterCourses,
  isSubjectArea,
  LEVELS,
  levelLabel,
  parseLevel,
  SUBJECT_AREAS,
  subjectAreaLabel,
  type CourseEntry,
  type CourseLevel,
} from "@/lib/discovery";
import {
  ActiveFilters,
  ChoicePills,
  DiscoveryNav,
  SearchField,
  SelectField,
  type ActiveFilter,
} from "@/components/discovery/DiscoveryShell";
import { StatusBadge } from "@/components/ui/primitives";

const searchSchema = z.object({
  q: z.string().optional().catch(undefined),
  level: z.string().optional().catch(undefined),
  area: z.string().optional().catch(undefined),
  region: z.string().optional().catch(undefined),
  city: z.string().optional().catch(undefined),
  verified: z.union([z.literal("1"), z.literal(1)]).optional().catch(undefined),
});

export const Route = createFileRoute("/finder")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Course Finder – English-Taught Programmes at Italian Public Universities" },
      {
        name: "description",
        content:
          "Search English-taught Bachelor's, Master's and PhD programmes listed by Italian public universities. Filter by level, subject area, region and city, then open the university's official programme list.",
      },
      { property: "og:title", content: "Course Finder – English-taught programmes in Italy" },
      { property: "og:description", content: "Filter English-taught programmes at Italian public universities by level, subject area and location." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Finder,
});

const PAGE_SIZE = 30;
const catalogue = buildCourseCatalogue();
const REGIONS = byRegion().map(([r]) => r).sort((a, b) => a.localeCompare(b));
const CITIES = byCity();

function Finder() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/finder" });

  const level = parseLevel(search.level);
  const area = isSubjectArea(search.area) ? search.area : "";
  const region = REGIONS.includes(search.region ?? "") ? (search.region as string) : "";
  const city = CITIES.some(([c]) => c === search.city) ? (search.city as string) : "";
  const verifiedOnly = search.verified !== undefined;

  // The text box updates instantly; the URL follows once typing pauses.
  const [q, setQ] = useState(search.q ?? "");
  useEffect(() => setQ(search.q ?? ""), [search.q]);
  useEffect(() => {
    if ((search.q ?? "") === q) return;
    const t = setTimeout(() => update({ q }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const deferredQ = useDeferredValue(q);

  function update(patch: Partial<{ q: string; level: string; area: string; region: string; city: string; verified: "1" | undefined }>) {
    void navigate({
      search: (prev) => compactSearch({ ...prev, ...patch }) as z.infer<typeof searchSchema>,
      replace: true,
      resetScroll: false,
    });
  }

  function clearAll() {
    setQ("");
    void navigate({ search: {}, replace: true, resetScroll: false });
  }

  const filters = { q: deferredQ, level, area, region, city, verifiedOnly };
  const results = useMemo(
    () =>
      filterCourses(catalogue, filters).sort(
        (a, b) => a.programme.localeCompare(b.programme) || a.university.localeCompare(b.university),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deferredQ, level, area, region, city, verifiedOnly],
  );
  const uniCount = countUniversities(results);

  const counts = useMemo(
    () => ({
      level: facetCounts(catalogue, filters, "level", (c) => c.level),
      area: facetCounts(catalogue, filters, "area", (c) => c.area),
      region: facetCounts(catalogue, filters, "region", (c) => c.region),
      city: facetCounts(catalogue, filters, "city", (c) => c.city),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deferredQ, level, area, region, city, verifiedOnly],
  );

  const [visible, setVisible] = useState(PAGE_SIZE);
  useEffect(() => setVisible(PAGE_SIZE), [deferredQ, level, area, region, city, verifiedOnly]);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const active: ActiveFilter[] = [];
  if (q.trim()) active.push({ id: "q", label: `“${q.trim()}”`, onRemove: () => { setQ(""); update({ q: "" }); } });
  if (level) active.push({ id: "level", label: levelLabel(level), onRemove: () => update({ level: "" }) });
  if (area) active.push({ id: "area", label: subjectAreaLabel(area), onRemove: () => update({ area: "" }) });
  if (region) active.push({ id: "region", label: region, onRemove: () => update({ region: "", city: "" }) });
  if (city) active.push({ id: "city", label: city, onRemove: () => update({ city: "" }) });
  if (verifiedOnly) active.push({ id: "verified", label: "Checked lists only", onRemove: () => update({ verified: undefined }) });
  const nonSearchCount = active.filter((a) => a.id !== "q").length;

  const cityOptions = CITIES.filter(([, unis]) => !region || unis.some((u) => u.region === region)).map(([c]) => c).sort((a, b) => a.localeCompare(b));

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <DiscoveryNav current="finder" />

      <section aria-labelledby="finder-search-heading" className="mt-6">
        <h2 id="finder-search-heading" className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)] sm:text-3xl">
          Search {catalogue.length.toLocaleString("en-GB")} programme listings
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--muted-foreground)]">
          Every course below comes from the English-taught programme lists of {countUniversities(catalogue)} Italian public
          universities. Check the university&apos;s official page before you apply.
        </p>
        <div className="mt-4 flex items-stretch gap-2">
          <SearchField
            id="course-search"
            label="Search courses by programme name, university or city"
            value={q}
            onChange={setQ}
            placeholder="Programme, university or city — e.g. data science"
          />
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            aria-controls="course-filters"
            className="inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-sm font-semibold text-[var(--foreground)] lg:hidden"
          >
            <SlidersHorizontal aria-hidden="true" className="h-4 w-4 text-[var(--primary)]" />
            <span>Filters</span>
            {nonSearchCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--primary)] px-1.5 text-[11px] font-bold text-white tabular-nums">
                {nonSearchCount}
              </span>
            )}
          </button>
        </div>
      </section>

      <div className="mt-6 grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside
          id="course-filters"
          aria-label="Course filters"
          className={`${filtersOpen ? "block" : "hidden"} rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 lg:sticky lg:top-24 lg:block lg:self-start lg:border-0 lg:bg-transparent lg:p-0`}
        >
          <div className="space-y-5">
            <div>
              <p className="mb-2 text-xs font-semibold text-[var(--muted-foreground)]">Level</p>
              <ChoicePills<CourseLevel | "">
                label="Level"
                value={level}
                onChange={(v) => update({ level: v })}
                options={[
                  { id: "", label: "All" },
                  ...LEVELS.map((l) => ({ id: l.id, label: l.short, count: counts.level.get(l.id) ?? 0 })),
                ]}
              />
            </div>
            <SelectField id="course-area" label="Subject area" value={area} onChange={(e) => update({ area: e.target.value })}>
              <option value="">All subject areas</option>
              {SUBJECT_AREAS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label} ({counts.area.get(a.id) ?? 0})
                </option>
              ))}
            </SelectField>
            <SelectField id="course-region" label="Region" value={region} onChange={(e) => update({ region: e.target.value, city: "" })}>
              <option value="">All regions</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r} ({counts.region.get(r) ?? 0})
                </option>
              ))}
            </SelectField>
            <SelectField id="course-city" label="City" value={city} onChange={(e) => update({ city: e.target.value })}>
              <option value="">{region ? `All cities in ${region}` : "All cities"}</option>
              {cityOptions.map((c) => (
                <option key={c} value={c}>
                  {c} ({counts.city.get(c) ?? 0})
                </option>
              ))}
            </SelectField>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--background)] p-3 text-sm text-[var(--foreground)]">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => update({ verified: e.target.checked ? "1" : undefined })}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--primary)]"
              />
              <span>
                <span className="font-semibold">Checked lists only</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-[var(--muted-foreground)]">
                  Universities whose programme list was checked on their official portal.
                </span>
              </span>
            </label>
            {filtersOpen && (
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--foreground)] px-4 text-sm font-bold text-white lg:hidden"
              >
                Show {results.length.toLocaleString("en-GB")} {results.length === 1 ? "course" : "courses"}
              </button>
            )}
          </div>
        </aside>

        <section aria-labelledby="course-results-heading" className="min-w-0">
          <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4">
            <h2 id="course-results-heading" className="text-base font-bold text-[var(--foreground)]" aria-live="polite">
              {results.length === 0 ? (
                "No courses match"
              ) : (
                <>
                  <span className="tabular-nums">{results.length.toLocaleString("en-GB")}</span>{" "}
                  {results.length === 1 ? "course" : "courses"} at <span className="tabular-nums">{uniCount}</span>{" "}
                  {uniCount === 1 ? "university" : "universities"}
                </>
              )}
            </h2>
            <ActiveFilters filters={active} onClearAll={clearAll} />
          </div>

          {results.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 sm:p-8" data-testid="courses-empty">
              <p className="font-display text-lg font-extrabold text-[var(--foreground)]">Nothing matches all of these filters</p>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-[var(--muted-foreground)]">
                Remove one of the filters above, try a shorter word (for example “engineering” instead of a full programme name),
                or describe what you want to study below.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[var(--primary)] px-5 text-sm font-bold text-white hover:bg-[var(--primary-hover)]"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <>
              <ol className="divide-y divide-[var(--border-subtle)]" data-testid="course-results">
                {results.slice(0, visible).map((c) => (
                  <CourseRow key={c.id} course={c} />
                ))}
              </ol>
              {visible < results.length && (
                <div className="mt-6 flex flex-col items-center gap-2">
                  <p className="text-xs text-[var(--muted-foreground)] tabular-nums">
                    Showing {visible} of {results.length.toLocaleString("en-GB")}
                  </p>
                  <button
                    type="button"
                    onClick={() => setVisible((v) => v + PAGE_SIZE)}
                    className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--foreground)] hover:border-[var(--primary)]/60"
                  >
                    Show {Math.min(PAGE_SIZE, results.length - visible)} more
                  </button>
                </div>
              )}
            </>
          )}

          <SmartMatch />
        </section>
      </div>
    </div>
  );
}

function CourseRow({ course: c }: { course: CourseEntry }) {
  return (
    <li className="py-4 sm:py-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--foreground)]">
          {levelLabel(c.level)}
        </span>
        <span className="text-xs text-[var(--muted-foreground)]">{subjectAreaLabel(c.area)}</span>
      </div>
      <h3 className="mt-1.5 text-base font-bold leading-snug text-[var(--foreground)] sm:text-lg">{c.programme}</h3>
      <p className="mt-1 text-sm text-[var(--muted-foreground)]">
        <Link to="/universities/$slug" params={{ slug: c.slug }} className="font-semibold text-[var(--foreground)] underline-offset-4 hover:text-[var(--primary-text)] hover:underline">
          {c.university}
        </Link>
        <span aria-hidden="true"> · </span>
        {c.city}, {c.region}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        {c.listVerified ? (
          <StatusBadge tone="open" title={c.verifiedNote ?? undefined}>List checked on official portal</StatusBadge>
        ) : (
          <StatusBadge tone="closing_soon">List not yet verified</StatusBadge>
        )}
        <Link
          to="/universities/$slug"
          params={{ slug: c.slug }}
          className="inline-flex min-h-10 items-center gap-1 text-sm font-bold text-[var(--primary-text)] underline-offset-4 hover:underline"
        >
          University details <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
        <a
          href={c.officialUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-[var(--foreground)] underline-offset-4 hover:underline"
        >
          Official programme list <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
    </li>
  );
}

const MATCH_LEVELS: { id: Level; label: string }[] = [
  { id: "any", label: "Any level" },
  { id: "bachelors", label: "Bachelor's" },
  { id: "masters", label: "Master's" },
  { id: "phd", label: "PhD" },
];

/** The existing server matcher, kept as a secondary tool for students who do not know a programme's name. */
function SmartMatch() {
  const run = useServerFn(matchProgrammes);
  const [interests, setInterests] = useState("");
  const [level, setLevel] = useState<Level>("any");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ matches: Match[]; note: string | null; error: string | null } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!interests.trim()) return;
    setBusy(true);
    setRes(null);
    try {
      setRes(await run({ data: { interests, level, location } }));
    } catch (err) {
      setRes({ matches: [], note: null, error: err instanceof Error ? err.message : "Something went wrong." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="smart-match-heading" className="mt-12 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <Sparkles aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-[var(--primary)]" />
        <div>
          <h2 id="smart-match-heading" className="font-display text-lg font-extrabold text-[var(--foreground)]">
            Not sure what the course is called?
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)]">
            Describe what you want to study. We suggest up to 12 programmes from the same university lists.
          </p>
        </div>
      </div>
      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="match-interests" className="text-xs font-semibold text-[var(--muted-foreground)]">
            Your interests
          </label>
          <input
            id="match-interests"
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
            maxLength={600}
            required
            placeholder="e.g. renewable energy and policy"
            className="min-h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3 text-base text-[var(--foreground)] sm:text-sm"
          />
        </div>
        <SelectField id="match-level" label="Level" value={level} onChange={(e) => setLevel(e.target.value as Level)}>
          {MATCH_LEVELS.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </SelectField>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="match-location" className="text-xs font-semibold text-[var(--muted-foreground)]">
            City or region (optional)
          </label>
          <input
            id="match-location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            maxLength={100}
            placeholder="Anywhere in Italy"
            className="min-h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3 text-base text-[var(--foreground)] sm:text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={busy || !interests.trim()}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--primary)] px-5 text-sm font-bold text-white hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Searching…" : "Suggest courses"}
        </button>
      </form>

      <div aria-live="polite">
        {res?.error && <p className="mt-4 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-sm text-[var(--status-danger-fg)]">{res.error}</p>}
        {res?.note && <p className="mt-4 text-sm text-[var(--muted-foreground)]">{res.note}</p>}
        {res && !res.error && res.matches.length === 0 && (
          <p className="mt-4 text-sm text-[var(--muted-foreground)]">No suggestions for that description. Try broader words, such as “engineering” or “economics”.</p>
        )}
        {res && res.matches.length > 0 && (
          <ol className="mt-4 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {res.matches.map((m) => (
              <li key={`${m.slug}-${m.level}-${m.programme}`} className="py-4">
                <p className="text-xs font-semibold text-[var(--muted-foreground)]">{levelLabel(parseLevel(m.level) || "master")}</p>
                <h3 className="mt-1 text-base font-bold text-[var(--foreground)]">{m.programme}</h3>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  <Link to="/universities/$slug" params={{ slug: m.slug }} className="font-semibold text-[var(--foreground)] hover:underline">
                    {m.university}
                  </Link>{" "}
                  · {m.city}, {m.region}
                </p>
                <p className="mt-2 text-sm text-[var(--foreground)]">{m.reason}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                  {m.verified ? (
                    <StatusBadge tone="open" title={m.verifiedNote ?? undefined}>List checked on official portal</StatusBadge>
                  ) : (
                    <StatusBadge tone="closing_soon">List not yet verified</StatusBadge>
                  )}
                  <a href={m.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-[var(--foreground)] hover:underline">
                    Official programme list <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
