import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { HeroCard, HeroPanel } from "@/components/HeroCard";
import { routeHeroMedia } from "@/lib/hero-media";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  universities,
  byCity,
  byRegion,
  formatCgpaDisplay,
  formatEnglishDisplay,
  type University,
} from "@/data/universities";
import { callsQuery } from "@/lib/calls";
import { getLiveUniversityFee } from "@/lib/deadlines";
import { getUniversityImage } from "@/data/university-images";
import { Search, MapPin, ArrowRight, Filter, X } from "@/components/Icons";
import {
  compactSearch,
  filterUniversities,
  isItalyPart,
  isSubjectArea,
  ITALY_PARTS,
  italyPartOf,
  SUBJECT_AREAS,
  subjectAreaLabel,
  universityAreas,
  type ItalyPart,
} from "@/lib/discovery";
import {
  ActiveFilters,
  ChoicePills,
  DiscoveryNav,
  SearchField,
  SelectField,
  type ActiveFilter,
} from "@/components/discovery/DiscoveryShell";
import { BookmarkButton, LivePulseStrip } from "@/components/engagement";
import { useBookmarkedUniversities } from "@/hooks/useBookmarkedUniversities";

const FEES = ["free", "low", "high"] as const;
const CERTS = ["moi", "ielts"] as const;
const SORTS = ["name-asc", "programmes-desc", "fee-asc"] as const;

const searchSchema = z.object({
  q: z.string().optional().catch(undefined),
  part: z.string().optional().catch(undefined),
  region: z.string().optional().catch(undefined),
  city: z.string().optional().catch(undefined),
  area: z.string().optional().catch(undefined),
  fee: z.string().optional().catch(undefined),
  english: z.string().optional().catch(undefined),
  sort: z.string().optional().catch(undefined),
});
type DirectorySearch = z.infer<typeof searchSchema>;

export const Route = createFileRoute("/universities/")({
  validateSearch: searchSchema,
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(callsQuery);
  },
  head: () => ({
    meta: [
      { title: "Italian Public Universities List – Euro-Bangla" },
      {
        name: "description",
        content:
          "Compare Italian public universities offering English-taught degrees: application fees, CGPA cutoffs, IELTS/MOI requirements, and regional locations.",
      },
      { property: "og:title", content: "Italian Public Universities List" },
      {
        property: "og:description",
        content:
          "Compare Italian universities by city, region, fees, CGPA and IELTS requirements.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/euro-bangla-logo.png" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

type SortOption = "default" | (typeof SORTS)[number];
type FeeFilter = "all" | (typeof FEES)[number];
type CertFilter = "all" | (typeof CERTS)[number];

const FEE_LABELS: Record<(typeof FEES)[number], string> = { free: "No application fee", low: "Fee €10–€30", high: "Fee €35 or more" };
const CERT_LABELS: Record<(typeof CERTS)[number], string> = { moi: "MOI / proficiency letter accepted", ielts: "IELTS required" };

function pick<T extends string>(value: unknown, allowed: readonly T[]): T | "" {
  return allowed.includes(value as T) ? (value as T) : "";
}

export function Page() {
  const { data: calls = [] } = useSuspenseQuery(callsQuery);
  const { bookmarks, isBookmarked, toggleBookmark } = useBookmarkedUniversities();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/universities/" });

  const regionsList = useMemo(() => byRegion(), []);
  const citiesList = useMemo(() => byCity(), []);

  const part: ItalyPart | "" = isItalyPart(search.part) ? search.part : "";
  const region = regionsList.some(([r]) => r === search.region) ? (search.region as string) : "";
  const city = citiesList.some(([c]) => c === search.city) ? (search.city as string) : "";
  const area = isSubjectArea(search.area) ? search.area : "";
  const feeFilter: FeeFilter = pick(search.fee, FEES) || "all";
  const certFilter: CertFilter = pick(search.english, CERTS) || "all";
  const sortBy: SortOption = pick(search.sort, SORTS) || "default";

  const [savedOnly, setSavedOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [q, setQ] = useState(search.q ?? "");
  useEffect(() => setQ(search.q ?? ""), [search.q]);
  useEffect(() => {
    if ((search.q ?? "") === q) return;
    const t = setTimeout(() => update({ q }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const deferredQ = useDeferredValue(q);

  function update(patch: Partial<Record<keyof DirectorySearch, string>>) {
    void navigate({
      search: (prev) => compactSearch({ ...prev, ...patch }) as DirectorySearch,
      replace: true,
      resetScroll: false,
    });
  }

  const freeCount = useMemo(
    () => universities.filter((u) => getLiveUniversityFee(u.slug, u.fee, calls).isFree).length,
    [calls]
  );

  const partCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const u of universities) {
      const p = italyPartOf(u.region);
      if (p) m.set(p, (m.get(p) ?? 0) + 1);
    }
    return m;
  }, []);

  const areaCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const u of universities) for (const a of universityAreas(u)) m.set(a, (m.get(a) ?? 0) + 1);
    return m;
  }, []);

  const list = useMemo(() => {
    const filtered = filterUniversities(universities, { q: deferredQ, part, region, city, area }).filter((u) => {
      const { isFree, numFee } = getLiveUniversityFee(u.slug, u.fee, calls);
      if (feeFilter === "free" && !isFree) return false;
      if (feeFilter === "low" && (isFree || numFee <= 0 || numFee > 30)) return false;
      if (feeFilter === "high" && numFee < 35) return false;

      const cert = (u.english || "").toLowerCase();
      if (certFilter === "moi" && !cert.includes("moi") && !cert.includes("proficiency") && !cert.includes("certificate")) return false;
      if (certFilter === "ielts" && !cert.includes("ielts")) return false;
      if (savedOnly && !bookmarks.includes(u.slug)) return false;
      return true;
    });

    if (sortBy === "default") return filtered;

    return [...filtered].sort((a, b) => {
      if (sortBy === "name-asc") return a.name.localeCompare(b.name);
      if (sortBy === "programmes-desc") {
        const countA = (a.bachelors?.length || 0) + (a.masters?.length || 0);
        const countB = (b.bachelors?.length || 0) + (b.masters?.length || 0);
        return countB - countA || a.name.localeCompare(b.name);
      }
      const feeA = getLiveUniversityFee(a.slug, a.fee, calls);
      const feeB = getLiveUniversityFee(b.slug, b.fee, calls);
      const valA = feeA.isFree ? 0 : feeA.numFee > 0 ? feeA.numFee : Number.MAX_SAFE_INTEGER;
      const valB = feeB.isFree ? 0 : feeB.numFee > 0 ? feeB.numFee : Number.MAX_SAFE_INTEGER;
      return valA - valB || a.name.localeCompare(b.name);
    });
  }, [deferredQ, part, region, city, area, feeFilter, certFilter, sortBy, calls, savedOnly, bookmarks]);

  function resetAllFilters() {
    setQ("");
    setSavedOnly(false);
    void navigate({ search: {}, replace: true, resetScroll: false });
  }

  const activeChips: ActiveFilter[] = [];
  if (q.trim()) activeChips.push({ id: "q", label: `“${q.trim()}”`, onRemove: () => { setQ(""); update({ q: "" }); } });
  if (part) activeChips.push({ id: "part", label: ITALY_PARTS.find((p) => p.id === part)?.label ?? part, onRemove: () => update({ part: "" }) });
  if (region) activeChips.push({ id: "region", label: region, onRemove: () => update({ region: "", city: "" }) });
  if (city) activeChips.push({ id: "city", label: city, onRemove: () => update({ city: "" }) });
  if (area) activeChips.push({ id: "area", label: subjectAreaLabel(area), onRemove: () => update({ area: "" }) });
  if (feeFilter !== "all") activeChips.push({ id: "fee", label: FEE_LABELS[feeFilter], onRemove: () => update({ fee: "" }) });
  if (certFilter !== "all") activeChips.push({ id: "cert", label: CERT_LABELS[certFilter], onRemove: () => update({ english: "" }) });
  if (savedOnly) activeChips.push({ id: "saved", label: "Saved only", onRemove: () => setSavedOnly(false) });
  const panelFilterCount = activeChips.filter((c) => c.id !== "q" && c.id !== "part").length;

  const regionOptions = regionsList.filter(([r]) => !part || italyPartOf(r) === part);
  const cityOptions = citiesList.filter(([, unis]) => unis.some((u) => (!region || u.region === region) && (!part || italyPartOf(u.region) === part)));

  return (
    <div className="bg-[var(--background)] text-[var(--foreground)]">
      <HeroCard as="header" wide compact media={routeHeroMedia("/universities")} labelledBy="universities-hero-title">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-white/80">
            <Link to="/" className="font-medium hover:text-white transition-colors">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="font-semibold text-white">Universities</span>
          </nav>

          <div className="mt-4 max-w-2xl">
            <h1 id="universities-hero-title" className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.025em] text-white leading-[1.08] text-balance">
              Italian Public Universities
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-white/90 leading-relaxed">
              {universities.length} public universities in {regionsList.length} regions. Compare where they are, what they list in
              English, application fees and language-proof rules —{" "}
              <span className="font-semibold text-white tabular-nums">{freeCount}</span> currently charge no application fee.
            </p>
          </div>

          <HeroPanel className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <DiscoveryNav current="universities" className="shrink-0" />
            <LivePulseStrip calls={calls} className="hidden sm:flex" />
          </HeroPanel>
      </HeroCard>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-2 pb-20">

        <section aria-label="University search and filters" className="mt-5 space-y-4">
          <div className="flex items-stretch gap-2">
            <SearchField
              id="uni-search"
              label="Search universities by name, city, region or programme"
              value={q}
              onChange={setQ}
              placeholder="University, city or programme — e.g. Padua"
            />
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              aria-expanded={mobileFiltersOpen}
              aria-controls="directory-filter-panel"
              className="inline-flex lg:hidden min-h-12 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-sm font-semibold text-[var(--foreground)]"
            >
              <Filter className="h-4 w-4 text-[var(--primary)]" />
              <span>Filters</span>
              {panelFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--primary)] px-1.5 text-[11px] font-bold text-white tabular-nums">
                  {panelFilterCount}
                </span>
              )}
            </button>
          </div>

          <div className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <ChoicePills<ItalyPart | "">
              label="Part of Italy"
              value={part}
              onChange={(v) => update({ part: v, region: "", city: "" })}
              options={[
                { id: "", label: "All of Italy", count: universities.length },
                ...ITALY_PARTS.map((p) => ({ id: p.id, label: p.label, count: partCounts.get(p.id) ?? 0 })),
              ]}
            />
          </div>

          <div
            id="directory-filter-panel"
            className={`${mobileFiltersOpen ? "grid" : "hidden"} lg:grid gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end`}
          >
            <SelectField id="uni-region" label="Region" value={region} onChange={(e) => update({ region: e.target.value, city: "" })}>
              <option value="">All regions</option>
              {regionOptions.map(([r, unis]) => (
                <option key={r} value={r}>
                  {r} ({unis.length})
                </option>
              ))}
            </SelectField>
            <SelectField id="uni-city" label="City" value={city} onChange={(e) => update({ city: e.target.value })}>
              <option value="">All cities</option>
              {cityOptions.map(([c, unis]) => (
                <option key={c} value={c}>
                  {c} ({unis.length})
                </option>
              ))}
            </SelectField>
            <SelectField id="uni-area" label="Lists programmes in" value={area} onChange={(e) => update({ area: e.target.value })}>
              <option value="">Any subject area</option>
              {SUBJECT_AREAS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label} ({areaCounts.get(a.id) ?? 0})
                </option>
              ))}
            </SelectField>
            <SelectField id="uni-fee" label="Application fee" value={feeFilter === "all" ? "" : feeFilter} onChange={(e) => update({ fee: e.target.value })}>
              <option value="">Any fee</option>
              <option value="free">No application fee ({freeCount})</option>
              <option value="low">€10–€30</option>
              <option value="high">€35 or more</option>
            </SelectField>
            <SelectField id="uni-cert" label="English proof" value={certFilter === "all" ? "" : certFilter} onChange={(e) => update({ english: e.target.value })}>
              <option value="">Any English proof</option>
              <option value="moi">MOI / proficiency letter accepted</option>
              <option value="ielts">IELTS required</option>
            </SelectField>
            <SelectField id="uni-sort" label="Sort by" value={sortBy === "default" ? "" : sortBy} onChange={(e) => update({ sort: e.target.value })}>
              <option value="">Default order</option>
              <option value="name-asc">Name (A–Z)</option>
              <option value="programmes-desc">Most programmes listed</option>
              <option value="fee-asc">Lowest application fee</option>
            </SelectField>
          </div>

          <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <h2 className="text-base font-bold text-[var(--foreground)]" aria-live="polite">
                {list.length === 0 ? "No universities match" : `${list.length} of ${universities.length} universities`}
              </h2>
              <ActiveFilters filters={activeChips} onClearAll={resetAllFilters} />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button
                type="button"
                onClick={() => setSavedOnly((v) => !v)}
                aria-pressed={savedOnly}
                className={`inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm font-semibold transition-colors ${
                  savedOnly
                    ? "border-[var(--foreground)] bg-[var(--foreground)] text-white"
                    : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--primary)]/60"
                }`}
              >
                <span className="tabular-nums">Saved ({bookmarks.length})</span>
              </button>
              {list.length > 0 && (
                <Link
                  to="/map"
                  search={compactSearch({
                    q: deferredQ.trim() || undefined,
                    part: part || undefined,
                    region: region || undefined,
                    city: city || undefined,
                    area: area || undefined,
                    // Fee, English-proof and saved filters have no map equivalent: hand over the exact list.
                    only: feeFilter !== "all" || certFilter !== "all" || savedOnly ? list.map((u) => u.slug).join(",") : undefined,
                  })}
                  className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-[var(--primary-text)] underline-offset-4 hover:underline"
                >
                  <MapPin className="h-4 w-4" /> See on the map
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* D & E. EDITORIAL UNIVERSITY CARDS GRID OR EMPTY STATE */}
        <section aria-label="University results" className="mt-6">
          {list.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)]">
                <Search className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-xl font-extrabold text-[var(--foreground)]">
                No matching universities found
              </h2>
              <p className="mt-2 mx-auto max-w-md text-sm text-[var(--muted-foreground)]">
                {savedOnly && bookmarks.length === 0
                  ? "You have not saved any universities yet. Click the bookmark button on any campus card to shortlist it."
                  : "Try adjusting your search keywords, region, city, fee range, or English-proof filters."}
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="luxury-primary-cta mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-bold text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
                <span>Reset All Filters</span>
              </button>
            </div>
          ) : (
            <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
              {list.map((u) => {
                const { isFree, label: feeLabel } = getLiveUniversityFee(u.slug, u.fee, calls);
                const bscCount = u.bachelors?.length || 0;
                const mscCount = u.masters?.length || 0;
                const phdCount = u.phd?.length || 0;
                const totalProgs = bscCount + mscCount;
                const img = getUniversityImage(u.slug);

                return (
                  <article
                    key={u.slug}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] transition-[box-shadow,border-color] duration-200 hover:border-[var(--border-strong)] hover:shadow-soft"
                  >
                    {/* Bookmark button outside <Link> so saving never triggers navigation */}
                    <div className="absolute top-3 right-3 z-10">
                      <BookmarkButton
                        compact
                        active={isBookmarked(u.slug)}
                        onToggle={() => toggleBookmark(u.slug)}
                        universityName={u.name}
                        className="min-h-[34px] px-2.5 py-1 shadow-xs"
                      />
                    </div>

                    <Link
                      to="/universities/$slug"
                      params={{ slug: u.slug }}
                      className="flex flex-1 flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--focus-ring)] rounded-2xl"
                    >
                      <div>
                        {/* 16:10 Campus Photo */}
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--surface-subtle)]">
                          <img
                            src={img.campusImage}
                            alt={img.alt}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/media/hero-poster.jpg";
                            }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent pointer-events-none" />
                          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
                            <p className="inline-flex items-center gap-1 text-xs font-semibold tracking-wide text-white/95">
                              <MapPin className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
                              <span className="truncate">
                                {u.city}, {u.region}
                              </span>
                            </p>
                          </div>
                        </div>

                        {/* Card Content */}
                        <div className="p-5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                                isFree
                                  ? "bg-[#ECFDF5] text-[#065F46] border border-emerald-200/80"
                                  : "bg-[var(--surface-subtle)] text-[var(--foreground)] border border-[var(--border)]"
                              }`}
                            >
                              {isFree || /application|fee|portal/i.test(feeLabel)
                                ? feeLabel
                                : `App fee: ${feeLabel}`}
                            </span>
                            <span className="text-[11px] font-semibold text-[var(--muted-foreground)] tabular-nums">
                              {totalProgs} English {totalProgs === 1 ? "degree" : "degrees"}
                              {phdCount > 0 ? ` · ${phdCount} PhD` : ""}
                            </span>
                          </div>

                          <h2 className="mt-3 font-display text-lg font-extrabold tracking-[-0.015em] text-[var(--foreground)] group-hover:text-[var(--primary-hover)] transition-colors leading-snug">
                            {u.name}
                          </h2>

                          <dl className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <dt className="text-[var(--muted-foreground)]">Master&apos;s Cutoff</dt>
                              <dd className="font-semibold text-[var(--foreground)] text-right tabular-nums">
                                {formatCgpaDisplay(u.cgpa)}
                              </dd>
                            </div>
                            <div className="flex items-start justify-between gap-3">
                              <dt className="text-[var(--muted-foreground)] shrink-0">Language Proof</dt>
                              <dd
                                className="font-semibold text-[var(--foreground)] text-right leading-snug break-words"
                                title={u.english}
                              >
                                {formatEnglishDisplay(u.english)}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-5 py-3.5 text-xs">
                        <span className="min-w-0 truncate font-semibold text-[var(--muted-foreground)] tabular-nums">
                          {[
                            bscCount > 0 ? `${bscCount} BSc` : null,
                            mscCount > 0 ? `${mscCount} MSc` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "See university profile"}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 font-bold text-[var(--primary-hover)] whitespace-nowrap">
                          <span>View University</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform motion-safe:group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* F. RELATED ADMISSIONS & SCHOLARSHIP NAVIGATION */}
        <section aria-label="Related admissions tools" className="mt-12 pt-8 border-t border-[var(--border-subtle)]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[var(--foreground)]">
                Continue planning your Italy application
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[var(--muted-foreground)]">
                Check live admission call windows, regional DSU welfare grants, and realistic monthly living costs.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/deadlines"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--foreground)] hover:border-[var(--primary)]/45 hover:text-[var(--primary-hover)] transition-colors"
              >
                <span>Live Deadlines</span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--primary)]" />
              </Link>
              <Link
                to="/scholarships"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--foreground)] hover:border-[var(--primary)]/45 hover:text-[var(--primary-hover)] transition-colors"
              >
                <span>DSU Scholarships</span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--primary)]" />
              </Link>
              <Link
                to="/cost-calculator"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--foreground)] hover:border-[var(--primary)]/45 hover:text-[var(--primary-hover)] transition-colors"
              >
                <span>Cost Calculator</span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--primary)]" />
              </Link>
              <Link
                to="/eligibility"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--foreground)] hover:border-[var(--primary)]/45 hover:text-[var(--primary-hover)] transition-colors"
              >
                <span>Eligibility Checker</span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--primary)]" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
