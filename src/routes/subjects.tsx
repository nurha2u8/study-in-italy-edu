import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Map as MapIcon } from "lucide-react";
import { allSubjects, bySlug } from "@/data/universities";
import { SubjectDetailModal } from "@/components/SubjectDetailModal";
import {
  buildCourseCatalogue,
  compactSearch,
  countUniversities,
  filterCourses,
  groupProgrammeTitles,
  isSubjectArea,
  LEVELS,
  levelLabel,
  normaliseSearch,
  parseLevel,
  subjectAreaLabel,
  summariseSubjectAreas,
  type CourseLevel,
} from "@/lib/discovery";
import { ActiveFilters, ChoicePills, DiscoveryNav, SearchField, type ActiveFilter } from "@/components/discovery/DiscoveryShell";

const searchSchema = z.object({
  area: z.string().optional().catch(undefined),
  q: z.string().optional().catch(undefined),
  lvl: z.string().optional().catch(undefined),
  name: z.string().optional().catch(undefined),
  subject: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/subjects")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Subjects – English-Taught Programmes in Italy by Study Area" },
      {
        name: "description",
        content:
          "Browse the English-taught programmes listed by Italian public universities, grouped into study areas. See which universities list each programme and open matching courses.",
      },
      { property: "og:title", content: "English-taught programmes in Italy by study area" },
      { property: "og:description", content: "Study areas, programme titles and the Italian public universities that list them." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

const catalogue = buildCourseCatalogue();
const AREAS = summariseSubjectAreas(catalogue);
const PAGE_SIZE = 60;

function Page() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/subjects" });
  const area = isSubjectArea(search.area) ? search.area : "";
  const level = parseLevel(search.lvl);

  const [q, setQ] = useState(search.q ?? "");
  useEffect(() => setQ(search.q ?? ""), [search.q]);
  useEffect(() => {
    if ((search.q ?? "") === q) return;
    const t = setTimeout(() => update({ q }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const deferredQ = useDeferredValue(q);

  function update(patch: Partial<{ area: string; q: string; lvl: string }>) {
    void navigate({
      search: (prev) => compactSearch({ ...prev, name: undefined, subject: undefined, ...patch }) as z.infer<typeof searchSchema>,
      replace: true,
      resetScroll: false,
    });
  }
  function clearAll() {
    setQ("");
    void navigate({ search: {}, replace: true, resetScroll: false });
  }

  // Deep links (?subject= or ?name=) keep opening the overview for that programme.
  const [overview, setOverview] = useState<{ name: string; level: string; unis: string[] } | null>(null);
  useEffect(() => {
    const target = (search.subject || search.name || "").trim().toLowerCase();
    if (!target) return;
    const match = allSubjects().find((s) => s.name.toLowerCase() === target);
    if (match) setOverview(match);
  }, [search.subject, search.name]);

  const browsing = !area && !deferredQ.trim();
  const entries = useMemo(
    () => filterCourses(catalogue, { area, level }).filter((c) => !deferredQ.trim() || normaliseSearch(c.programme).includes(normaliseSearch(deferredQ))),
    [area, level, deferredQ],
  );
  const titles = useMemo(() => groupProgrammeTitles(entries), [entries]);
  const [visible, setVisible] = useState(PAGE_SIZE);
  useEffect(() => setVisible(PAGE_SIZE), [area, level, deferredQ]);

  const areaSummary = AREAS.find((a) => a.id === area);
  const levelCounts = useMemo(() => {
    const base = filterCourses(catalogue, { area }).filter((c) => !deferredQ.trim() || normaliseSearch(c.programme).includes(normaliseSearch(deferredQ)));
    const m = new Map<string, number>();
    for (const row of groupProgrammeTitles(base)) m.set(row.level, (m.get(row.level) ?? 0) + 1);
    return m;
  }, [area, deferredQ]);

  const active: ActiveFilter[] = [];
  if (area) active.push({ id: "area", label: subjectAreaLabel(area), onRemove: () => update({ area: "" }) });
  if (q.trim()) active.push({ id: "q", label: `“${q.trim()}”`, onRemove: () => { setQ(""); update({ q: "" }); } });
  if (level) active.push({ id: "lvl", label: levelLabel(level), onRemove: () => update({ lvl: "" }) });

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <DiscoveryNav current="subjects" />

      <section aria-labelledby="subjects-heading" className="mt-6">
        <h2 id="subjects-heading" className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)] sm:text-3xl">
          {areaSummary ? areaSummary.label : "Explore by study area"}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--muted-foreground)]">
          {areaSummary
            ? `${areaSummary.titles} programme titles listed by ${areaSummary.universities} universities. Pick a programme to see every university that lists it.`
            : `${AREAS.length} study areas grouping the ${new Set(catalogue.map((c) => `${c.level}|${c.programme}`)).size} distinct English-taught programme titles that ${countUniversities(catalogue)} public universities list.`}
        </p>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchField id="subject-search" label="Search programme titles" value={q} onChange={setQ} placeholder="Search programme titles — e.g. economics" />
          <ChoicePills<CourseLevel | "">
            label="Level"
            value={level}
            onChange={(v) => update({ lvl: v })}
            options={[{ id: "", label: "All levels" }, ...LEVELS.map((l) => ({ id: l.id, label: l.short, count: browsing ? undefined : levelCounts.get(l.id) ?? 0 }))]}
          />
        </div>
        {area && (
          <Link
            to="/subjects"
            search={compactSearch({ lvl: level || undefined })}
            className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[var(--primary-text)] underline-offset-4 hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All study areas
          </Link>
        )}
      </section>

      {browsing ? (
        <section aria-label="Study areas" className="mt-8">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="subject-areas">
            {AREAS.map((a) => (
              <li key={a.id}>
                <Link
                  to="/subjects"
                  search={compactSearch({ area: a.id, lvl: level || undefined })}
                  className="group flex h-full flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--primary)]/50"
                >
                  <div>
                    <h3 className="text-base font-bold leading-snug text-[var(--foreground)] group-hover:text-[var(--primary-text)]">{a.label}</h3>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)] tabular-nums">
                      {level
                        ? `${a.byLevel[level]} ${levelLabel(level)} listings`
                        : `${a.titles} programme titles · ${a.universities} universities`}
                    </p>
                  </div>
                  <div className="mt-4 flex items-end justify-between gap-3">
                    <LevelBar byLevel={a.byLevel} />
                    <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--primary)] transition-transform motion-safe:group-hover:translate-x-0.5" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-[var(--muted-foreground)]">
            Areas are assigned from each programme&apos;s title. “Other fields” holds titles that fit none of the named areas, such as
            humanities, law, psychology and social sciences.
          </p>
        </section>
      ) : (
        <section aria-labelledby="titles-heading" className="mt-8">
          <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-3">
              <h3 id="titles-heading" className="text-base font-bold text-[var(--foreground)]" aria-live="polite">
                {titles.length === 0 ? "No programme titles match" : `${titles.length} programme ${titles.length === 1 ? "title" : "titles"} · ${countUniversities(entries)} universities`}
              </h3>
              <ActiveFilters filters={active} onClearAll={clearAll} />
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              <Link
                to="/finder"
                search={compactSearch({ area: area || undefined, level: level || undefined, q: deferredQ.trim() || undefined })}
                className="inline-flex min-h-10 items-center gap-1 text-sm font-bold text-[var(--primary-text)] underline-offset-4 hover:underline"
              >
                Open in Course Finder <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              {area && (
                <Link
                  to="/map"
                  search={{ area }}
                  className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-[var(--foreground)] underline-offset-4 hover:underline"
                >
                  <MapIcon aria-hidden="true" className="h-4 w-4 text-[var(--primary)]" /> See these universities on the map
                </Link>
              )}
            </div>
          </div>

          {titles.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6" data-testid="subjects-empty">
              <p className="font-display text-lg font-extrabold text-[var(--foreground)]">No listed programme has that title</p>
              <p className="mt-2 max-w-lg text-sm text-[var(--muted-foreground)]">Try a shorter word, another level, or browse all study areas.</p>
              <button type="button" onClick={clearAll} className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[var(--primary)] px-5 text-sm font-bold text-white hover:bg-[var(--primary-hover)]">
                Show all study areas
              </button>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-[var(--border-subtle)]" data-testid="programme-titles">
                {titles.slice(0, visible).map((t) => (
                  <li key={`${t.level}|${t.programme}`} className="grid gap-2 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--muted-foreground)]">
                        {levelLabel(t.level)}
                        {!area && <> · {subjectAreaLabel(catalogue.find((c) => c.programme === t.programme)?.area ?? "")}</>}
                      </p>
                      <h4 className="mt-0.5 text-base font-bold leading-snug text-[var(--foreground)]">{t.programme}</h4>
                      <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                        <span className="tabular-nums">Listed by {t.slugs.length} {t.slugs.length === 1 ? "university" : "universities"}: </span>
                        {t.slugs.slice(0, 3).map((slug, i) => {
                          const u = bySlug(slug);
                          if (!u) return null;
                          return (
                            <span key={slug}>
                              {i > 0 && ", "}
                              <Link to="/universities/$slug" params={{ slug }} className="font-semibold text-[var(--foreground)] underline-offset-4 hover:underline">
                                {u.name}
                              </Link>
                            </span>
                          );
                        })}
                        {t.slugs.length > 3 && <> and {t.slugs.length - 3} more</>}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <Link
                        to="/finder"
                        search={{ q: t.programme, level: t.level }}
                        className="inline-flex min-h-10 items-center gap-1 text-sm font-bold text-[var(--primary-text)] underline-offset-4 hover:underline"
                      >
                        Find matching courses
                        <ArrowRight aria-hidden="true" className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setOverview({ name: t.programme, level: levelShortFor(t.level), unis: t.slugs })}
                        className="inline-flex min-h-10 items-center text-sm font-semibold text-[var(--muted-foreground)] underline-offset-4 hover:text-[var(--foreground)] hover:underline"
                      >
                        Field overview
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              {visible < titles.length && (
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisible((v) => v + PAGE_SIZE)}
                    className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--foreground)] hover:border-[var(--primary)]/60"
                  >
                    Show more titles ({titles.length - visible} left)
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {overview && (
        <SubjectDetailModal
          isOpen
          onClose={() => setOverview(null)}
          subjectName={overview.name}
          level={overview.level}
          universitySlugs={overview.unis}
        />
      )}
    </div>
  );
}

function levelShortFor(level: CourseLevel): string {
  return LEVELS.find((l) => l.id === level)?.short ?? "Master";
}

const LEVEL_TINT: Record<CourseLevel, string> = {
  bachelor: "bg-[var(--primary)]",
  master: "bg-[var(--primary)]/55",
  phd: "bg-[var(--primary)]/25",
};

function LevelBar({ byLevel }: { byLevel: Record<CourseLevel, number> }) {
  const total = byLevel.bachelor + byLevel.master + byLevel.phd;
  const parts = LEVELS.map((l) => ({ ...l, n: byLevel[l.id] })).filter((p) => p.n > 0);
  return (
    <p className="text-xs text-[var(--muted-foreground)] tabular-nums" aria-label={`Listings: ${parts.map((p) => `${p.n} ${p.label}`).join(", ")}`}>
      <span aria-hidden="true" className="mb-1.5 flex h-1.5 w-28 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
        {parts.map((p) => (
          <span key={p.id} style={{ width: `${(p.n / total) * 100}%` }} className={LEVEL_TINT[p.id]} />
        ))}
      </span>
      <span aria-hidden="true">Listings: {parts.map((p) => `${p.short} ${p.n}`).join(" · ")}</span>
    </p>
  );
}
