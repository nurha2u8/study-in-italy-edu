import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  universities,
  byCity,
  byRegion,
  formatCgpaDisplay,
  formatEnglishDisplay,
  type University,
} from "@/data/universities";
import { EDITORIAL_IMAGES } from "@/data/editorial-assets";
import { callsQuery } from "@/lib/calls";
import { getLiveUniversityFee } from "@/lib/deadlines";
import { getUniversityImage } from "@/data/university-images";
import {
  Search,
  MapPin,
  ArrowRight,
  GraduationCap,
  Filter,
  X,
} from "@/components/Icons";
import { BookmarkButton, LivePulseStrip } from "@/components/engagement";
import { useBookmarkedUniversities } from "@/hooks/useBookmarkedUniversities";

export const Route = createFileRoute("/universities/")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(callsQuery);
  },
  head: () => ({
    title: "Italian Public Universities List – Euro-Bangla",
    meta: [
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

type QuickPillId =
  | "all"
  | "north"
  | "central"
  | "south"
  | "engineering"
  | "business"
  | "medicine"
  | "english";

type SortOption = "default" | "name-asc" | "programmes-desc" | "fee-asc";

const NORTH_REGIONS = new Set([
  "Lombardy",
  "Piedmont",
  "Veneto",
  "Emilia-Romagna",
  "Liguria",
  "Friuli-Venezia Giulia",
  "Trentino-South Tyrol",
  "Aosta Valley",
]);
const CENTRAL_REGIONS = new Set(["Tuscany", "Lazio", "Marche", "Umbria"]);

function matchesQuickPill(u: University, pill: QuickPillId): boolean {
  if (pill === "all") return true;
  if (pill === "north") return NORTH_REGIONS.has(u.region);
  if (pill === "central") return CENTRAL_REGIONS.has(u.region);
  if (pill === "south") return !NORTH_REGIONS.has(u.region) && !CENTRAL_REGIONS.has(u.region);
  const progs = [...(u.bachelors ?? []), ...(u.masters ?? []), ...(u.phd ?? [])]
    .join(" ")
    .toLowerCase();
  if (pill === "engineering") {
    return /engineer|computer|informatics|data|ai|robot|cyber|civil|mechanical/.test(progs);
  }
  if (pill === "business") {
    return /business|econom|finance|management|marketing|accounting/.test(progs);
  }
  if (pill === "medicine") {
    return /medicine|surgery|biotech|pharm|health|nursing|medical/.test(progs);
  }
  if (pill === "english") return (u.bachelors?.length || 0) + (u.masters?.length || 0) > 0;
  return true;
}

const QUICK_PILLS = [
  { id: "all", label: "All" },
  { id: "north", label: "North" },
  { id: "central", label: "Central" },
  { id: "south", label: "South" },
  { id: "engineering", label: "Engineering" },
  { id: "business", label: "Business" },
  { id: "medicine", label: "Medicine" },
  { id: "english", label: "English-Taught" },
] as const;

export function Page() {
  const { data: calls = [] } = useSuspenseQuery(callsQuery);
  const { bookmarks, isBookmarked, toggleBookmark } = useBookmarkedUniversities();

  const [savedOnly, setSavedOnly] = useState(false);
  const [q, setQ] = useState("");
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [feeFilter, setFeeFilter] = useState<"all" | "free" | "low" | "high">("all");
  const [certFilter, setCertFilter] = useState<"all" | "moi" | "ielts">("all");
  const [quickPill, setQuickPill] = useState<QuickPillId>("all");
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const regionsList = useMemo(() => byRegion(), []);
  const citiesList = useMemo(() => byCity(), []);

  const pillCounts = useMemo(() => {
    const counts: Record<QuickPillId, number> = {
      all: universities.length,
      north: 0,
      central: 0,
      south: 0,
      engineering: 0,
      business: 0,
      medicine: 0,
      english: 0,
    };
    for (const u of universities) {
      for (const p of QUICK_PILLS) {
        if (p.id !== "all" && matchesQuickPill(u, p.id)) counts[p.id]++;
      }
    }
    return counts;
  }, []);

  const freeCount = useMemo(
    () => universities.filter((u) => getLiveUniversityFee(u.slug, u.fee, calls).isFree).length,
    [calls]
  );

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    const filtered = universities.filter((u) => {
      if (!matchesQuickPill(u, quickPill)) return false;
      if (region && u.region !== region) return false;
      if (city && u.city !== city) return false;

      if (query) {
        const searchable = [
          u.name,
          u.city,
          u.region,
          u.cgpa || "",
          u.english || "",
          ...(u.bachelors ?? []),
          ...(u.masters ?? []),
          ...(u.phd ?? []),
        ]
          .join(" ")
          .toLowerCase();
        if (!searchable.includes(query)) return false;
      }

      const { isFree, numFee } = getLiveUniversityFee(u.slug, u.fee, calls);
      if (feeFilter === "free" && !isFree) return false;
      if (feeFilter === "low" && (isFree || numFee <= 0 || numFee > 30)) return false;
      if (feeFilter === "high" && numFee < 35) return false;

      const cert = (u.english || "").toLowerCase();
      if (
        certFilter === "moi" &&
        !cert.includes("moi") &&
        !cert.includes("proficiency") &&
        !cert.includes("certificate")
      ) {
        return false;
      }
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
      if (sortBy === "fee-asc") {
        const feeA = getLiveUniversityFee(a.slug, a.fee, calls);
        const feeB = getLiveUniversityFee(b.slug, b.fee, calls);
        const valA = feeA.isFree ? 0 : feeA.numFee > 0 ? feeA.numFee : Number.MAX_SAFE_INTEGER;
        const valB = feeB.isFree ? 0 : feeB.numFee > 0 ? feeB.numFee : Number.MAX_SAFE_INTEGER;
        return valA - valB || a.name.localeCompare(b.name);
      }
      return 0;
    });
  }, [q, region, city, feeFilter, certFilter, quickPill, sortBy, calls, savedOnly, bookmarks]);

  const activeFilterCount =
    (q.trim() ? 1 : 0) +
    (region ? 1 : 0) +
    (city ? 1 : 0) +
    (feeFilter !== "all" ? 1 : 0) +
    (certFilter !== "all" ? 1 : 0) +
    (quickPill !== "all" ? 1 : 0) +
    (savedOnly ? 1 : 0);

  const hasFilters = activeFilterCount > 0;

  function resetAllFilters() {
    setQ("");
    setRegion("");
    setCity("");
    setFeeFilter("all");
    setCertFilter("all");
    setQuickPill("all");
    setSavedOnly(false);
    setSortBy("default");
  }

  return (
    <div className="bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12 pb-24">
        {/* A. EDITORIAL DIRECTORY INTRODUCTION */}
        <section className="grid overflow-hidden rounded-3xl border border-[#111827]/10 bg-[var(--surface)] shadow-sm lg:grid-cols-12">
          <div className="flex flex-col justify-center p-6 sm:p-9 lg:col-span-7">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#D96B27]/25 bg-[#D96B27]/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#D96B27]">
              <MapPin className="h-3.5 w-3.5" />
              <span>Italy Public Directory · {universities.length} Universities</span>
            </span>

            <h2 className="mt-3.5 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[#111827] leading-tight">
              Find Your University in Italy
            </h2>

            <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed max-w-2xl">
              Explore {universities.length} Italian state universities across {regionsList.length} regions—including{" "}
              {freeCount} campuses with €0 application fees. Compare English-taught Bachelor&apos;s, Master&apos;s, and PhD options, CGPA cutoffs, and language proof rules.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/guides/$slug"
                params={{ slug: "phd-in-italy" }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#111827]/15 bg-[var(--background)] px-4 py-2 text-xs font-bold text-[#111827] transition-colors hover:border-[#D96B27]/40 hover:text-[#D96B27]"
              >
                <GraduationCap className="h-4 w-4 text-[#D96B27]" />
                <span>PhD Stipend Guide (MUR 247/2022)</span>
              </Link>
              <Link
                to="/map"
                className="inline-flex min-h-[42px] items-center gap-1.5 text-xs font-bold text-[#D96B27] hover:underline px-2"
              >
                <span>Open Interactive Campus Map</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="relative min-h-[220px] lg:col-span-5 bg-[#F3F0EA]">
            <img
              src={EDITORIAL_IMAGES.universityCampus.src}
              srcSet={EDITORIAL_IMAGES.universityCampus.srcSet}
              sizes="(max-width: 1024px) 100vw, 480px"
              width={EDITORIAL_IMAGES.universityCampus.width}
              height={EDITORIAL_IMAGES.universityCampus.height}
              alt={EDITORIAL_IMAGES.universityCampus.alt}
              className="h-full w-full object-cover"
            />
          </div>
        </section>

        <LivePulseStrip calls={calls} className="mt-5" />

        {/* B & C. SEARCH, FILTERS & SORTING BAR */}
        <section
          aria-label="University search and filters"
          className="static lg:sticky lg:top-[4.5rem] z-30 mt-6"
        >
          <div className="rounded-2xl border border-[#111827]/10 bg-[var(--surface)]/95 backdrop-blur-md shadow-sm p-4 space-y-3.5">
            {/* Search row + mobile filter toggle */}
            <div className="flex items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <label htmlFor="uni-search" className="sr-only">
                  Search universities by name, city, region, or programme
                </label>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#D96B27]" />
                <input
                  id="uni-search"
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search by university, city, region, or programme…"
                  className="w-full min-h-[44px] rounded-xl border border-[#111827]/12 bg-[var(--background)] pl-10 pr-4 py-2 text-sm text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/40"
                />
              </div>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                aria-expanded={mobileFiltersOpen}
                aria-controls="directory-filter-panel"
                className="inline-flex lg:hidden min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#111827]/15 bg-[var(--background)] px-3.5 py-2 text-xs font-bold text-[#111827] hover:border-[#D96B27]"
              >
                <Filter className="h-3.5 w-3.5 text-[#D96B27]" />
                <span>{mobileFiltersOpen ? "Hide" : "Filters"}</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#D96B27] px-1.5 text-[10px] font-black text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Filter dropdowns + Sort */}
            <div
              id="directory-filter-panel"
              className={`${mobileFiltersOpen ? "grid" : "hidden"} lg:grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5`}
            >
              <div>
                <label htmlFor="uni-region" className="sr-only">Filter by region</label>
                <select
                  id="uni-region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#111827]/12 bg-[var(--background)] px-3 py-2 text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/40"
                >
                  <option value="">All Regions ({regionsList.length})</option>
                  {regionsList.map(([r, unis]) => (
                    <option key={r} value={r}>
                      {r} ({unis.length})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="uni-city" className="sr-only">Filter by city</label>
                <select
                  id="uni-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#111827]/12 bg-[var(--background)] px-3 py-2 text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/40"
                >
                  <option value="">All Cities ({citiesList.length})</option>
                  {citiesList.map(([c, unis]) => (
                    <option key={c} value={c}>
                      {c} ({unis.length})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="uni-fee" className="sr-only">Filter by application fee</label>
                <select
                  id="uni-fee"
                  value={feeFilter}
                  onChange={(e) => setFeeFilter(e.target.value as typeof feeFilter)}
                  className="w-full min-h-[42px] rounded-xl border border-[#111827]/12 bg-[var(--background)] px-3 py-2 text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/40"
                >
                  <option value="all">All Application Fees</option>
                  <option value="free">Free Application (€0) · {freeCount}</option>
                  <option value="low">Low Fee (€10 – €30)</option>
                  <option value="high">€35 and above</option>
                </select>
              </div>

              <div>
                <label htmlFor="uni-cert" className="sr-only">Filter by English language proof</label>
                <select
                  id="uni-cert"
                  value={certFilter}
                  onChange={(e) => setCertFilter(e.target.value as typeof certFilter)}
                  className="w-full min-h-[42px] rounded-xl border border-[#111827]/12 bg-[var(--background)] px-3 py-2 text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/40"
                >
                  <option value="all">All English Proofs</option>
                  <option value="moi">MOI / Proficiency Accepted</option>
                  <option value="ielts">IELTS Required</option>
                </select>
              </div>

              <div>
                <label htmlFor="uni-sort" className="sr-only">Sort universities</label>
                <select
                  id="uni-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="w-full min-h-[42px] rounded-xl border border-[#111827]/12 bg-[var(--background)] px-3 py-2 text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/40"
                >
                  <option value="default">Sort: Featured Order</option>
                  <option value="name-asc">Sort: Name (A–Z)</option>
                  <option value="programmes-desc">Sort: Most Programmes</option>
                  <option value="fee-asc">Sort: Lowest Fee</option>
                </select>
              </div>
            </div>

            {/* Quick-Filter Pills + Saved + Result Count */}
            <div className="flex flex-col gap-2.5 pt-2 border-t border-[#111827]/8 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-1.5 lg:flex-wrap pb-1 lg:pb-0">
                {QUICK_PILLS.map((pill) => {
                  const active = quickPill === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setQuickPill(pill.id)}
                      aria-pressed={active}
                      className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? "bg-[#111827] text-white"
                          : "border border-[#111827]/12 bg-[var(--background)] text-[#111827] hover:border-[#D96B27]/45 hover:text-[#D96B27]"
                      }`}
                    >
                      <span>{pill.label}</span>
                      <span className={`text-[10px] tabular-nums ${active ? "text-white/75" : "text-[#4B5563]"}`}>
                        {pillCounts[pill.id]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#4B5563]">
                <button
                  type="button"
                  onClick={() => setSavedOnly((v) => !v)}
                  aria-pressed={savedOnly}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
                    savedOnly
                      ? "border-[#D96B27] bg-[#D96B27] text-white"
                      : "border-[#111827]/15 bg-[var(--background)] text-[#111827] hover:border-[#D96B27]/50"
                  }`}
                >
                  <span>Saved ({bookmarks.length})</span>
                </button>

                <div className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">
                    Showing <strong className="text-[#111827]">{list.length}</strong> of{" "}
                    {universities.length}
                  </span>

                  {hasFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[#D96B27] hover:bg-[#D96B27]/10 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Clear all</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* D & E. EDITORIAL UNIVERSITY CARDS GRID OR EMPTY STATE */}
        <section aria-label="University results" className="mt-8">
          {list.length === 0 ? (
            <div className="rounded-3xl border border-[#111827]/10 bg-[var(--surface)] p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D96B27]/10 text-[#D96B27]">
                <Search className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-xl font-extrabold text-[#111827]">
                No matching universities found
              </h3>
              <p className="mt-2 mx-auto max-w-md text-sm text-[#4B5563]">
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
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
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
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#111827]/10 bg-[var(--surface)] transition-shadow hover:shadow-md"
                  >
                    {/* Bookmark button outside <Link> so saving never triggers navigation */}
                    <div className="absolute top-3 right-3 z-10">
                      <BookmarkButton
                        compact
                        active={isBookmarked(u.slug)}
                        onToggle={() => toggleBookmark(u.slug)}
                        universityName={u.name}
                        className="min-h-[34px] px-2.5 py-1 shadow-sm"
                      />
                    </div>

                    <Link
                      to="/universities/$slug"
                      params={{ slug: u.slug }}
                      className="flex flex-1 flex-col justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D96B27]"
                    >
                      <div>
                        {/* 16:10 Campus Photo */}
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F3F0EA]">
                          <img
                            src={img.campusImage}
                            alt={img.alt}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/media/hero-poster.jpg";
                            }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#111827]/75 via-[#111827]/15 to-transparent pointer-events-none" />
                          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
                            <p className="inline-flex items-center gap-1 text-xs font-bold tracking-wide text-white/95">
                              <MapPin className="h-3.5 w-3.5 text-[#D96B27] shrink-0" />
                              <span>
                                {u.city}, {u.region}
                              </span>
                            </p>
                          </div>
                        </div>

                        {/* Card Content */}
                        <div className="p-5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                isFree
                                  ? "bg-[#10B981]/12 text-[#065F46] border border-[#10B981]/25"
                                  : "bg-[#F3F0EA] text-[#111827] border border-[#111827]/10"
                              }`}
                            >
                              {feeLabel}
                            </span>
                            <span className="text-[11px] font-semibold text-[#4B5563]">
                              {totalProgs} English {totalProgs === 1 ? "degree" : "degrees"}
                              {phdCount > 0 ? ` · ${phdCount} PhD` : ""}
                            </span>
                          </div>

                          <h3 className="mt-3 font-display text-lg font-extrabold tracking-tight text-[#111827] group-hover:text-[#D96B27] transition-colors leading-snug">
                            {u.name}
                          </h3>

                          <dl className="mt-4 space-y-2 border-t border-[#111827]/8 pt-3.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <dt className="text-[#4B5563]">Master&apos;s Cutoff</dt>
                              <dd className="font-semibold text-[#111827] text-right">
                                {formatCgpaDisplay(u.cgpa)}
                              </dd>
                            </div>
                            <div className="flex items-start justify-between gap-3">
                              <dt className="text-[#4B5563] shrink-0">Language Proof</dt>
                              <dd
                                className="font-semibold text-[#111827] text-right leading-snug break-words"
                                title={u.english}
                              >
                                {formatEnglishDisplay(u.english)}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-[#111827]/8 px-5 py-3.5 text-xs">
                        <span className="font-semibold text-[#4B5563]">
                          {[
                            bscCount > 0 ? `${bscCount} BSc` : null,
                            mscCount > 0 ? `${mscCount} MSc` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "See university profile"}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-[#D96B27]">
                          <span>View Guide</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
