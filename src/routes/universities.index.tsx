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
          u.slug,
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

  const activeChips: Array<{ id: string; label: string; onRemove: () => void }> = [];
  if (quickPill !== "all") {
    const pillLabel = QUICK_PILLS.find((p) => p.id === quickPill)?.label ?? quickPill;
    activeChips.push({ id: "pill", label: `Focus: ${pillLabel}`, onRemove: () => setQuickPill("all") });
  }
  if (region) activeChips.push({ id: "region", label: `Region: ${region}`, onRemove: () => setRegion("") });
  if (city) activeChips.push({ id: "city", label: `City: ${city}`, onRemove: () => setCity("") });
  if (feeFilter !== "all") {
    const feeNames = { free: "Free (€0)", low: "Low Fee (€10–€30)", high: "€35+" };
    activeChips.push({ id: "fee", label: `Fee: ${feeNames[feeFilter]}`, onRemove: () => setFeeFilter("all") });
  }
  if (certFilter !== "all") {
    const certNames = { moi: "MOI / Proficiency", ielts: "IELTS Required" };
    activeChips.push({ id: "cert", label: `English: ${certNames[certFilter]}`, onRemove: () => setCertFilter("all") });
  }
  if (savedOnly) activeChips.push({ id: "saved", label: "Saved shortlist", onRemove: () => setSavedOnly(false) });

  return (
    <div className="bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 pb-20 sm:pt-8 lg:pt-10">
        {/* A. COMPACT DAYLIGHT EDITORIAL DISCOVERY HEADER (Single H1, Search in First Viewport) */}
        <header className="pb-6 border-b border-[var(--border-subtle)]">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted-foreground)]">
            <Link to="/" className="font-medium hover:text-[var(--primary-hover)] transition-colors">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[var(--foreground)]">Universities</span>
          </nav>

          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.025em] text-[var(--foreground)] leading-[1.08] text-balance">
                Italian Public Universities
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-[var(--muted-foreground)] leading-relaxed">
                Compare {universities.length} state-recognized universities across {regionsList.length} Italian regions — including{" "}
                <span className="font-semibold text-[var(--foreground)] tabular-nums">{freeCount}</span> with €0 application fees, English-taught degrees, CGPA cutoffs, and language proof rules.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                to="/map"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--foreground)] shadow-xs transition-colors hover:border-[var(--primary)]/45 hover:text-[var(--primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <MapPin className="h-4 w-4 text-[var(--primary)]" />
                <span>Interactive Campus Map</span>
              </Link>
              <Link
                to="/guides/$slug"
                params={{ slug: "phd-in-italy" }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2 text-xs font-bold text-[var(--foreground)] transition-colors hover:border-[var(--primary)]/45 hover:text-[var(--primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <GraduationCap className="h-4 w-4 text-[var(--primary)]" />
                <span>PhD Stipend Guide</span>
              </Link>
            </div>
          </div>

          <LivePulseStrip calls={calls} className="mt-4 hidden sm:flex" />
        </header>

        {/* B & C. SEARCH, FILTERS & SORTING BAR */}
        <section
          aria-label="University search and filters"
          className="static lg:sticky lg:top-[4.25rem] z-30 mt-5"
        >
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)]/96 backdrop-blur-md shadow-soft p-4 space-y-3.5">
            {/* Search row + mobile filter toggle */}
            <div className="flex items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <label htmlFor="uni-search" className="sr-only">
                  Search universities by name, city, region, or programme
                </label>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--primary)]" />
                <input
                  id="uni-search"
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search by university, city, region, or programme (e.g. Padova, Computer Science, polimi)…"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--background)] pl-10 pr-10 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--subtle-foreground)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)]"
                />
                {q && (
                  <button
                    type="button"
                    onClick={() => setQ("")}
                    aria-label="Clear search query"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--muted-foreground)] hover:bg-black/5 hover:text-[var(--foreground)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                aria-expanded={mobileFiltersOpen}
                aria-controls="directory-filter-panel"
                className="inline-flex lg:hidden min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3.5 py-2 text-xs font-bold text-[var(--foreground)] hover:border-[var(--primary)] cursor-pointer"
              >
                <Filter className="h-3.5 w-3.5 text-[var(--primary)]" />
                <span>{mobileFiltersOpen ? "Hide" : "Filters"}</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--primary)] px-1.5 text-[10px] font-bold text-white tabular-nums">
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
                  className="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs sm:text-sm font-medium text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)]"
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
                  className="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs sm:text-sm font-medium text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)]"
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
                  className="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs sm:text-sm font-medium text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)]"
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
                  className="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs sm:text-sm font-medium text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)]"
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
                  className="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs sm:text-sm font-medium text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)]"
                >
                  <option value="default">Sort: Featured Order</option>
                  <option value="name-asc">Sort: Name (A–Z)</option>
                  <option value="programmes-desc">Sort: Most Programmes</option>
                  <option value="fee-asc">Sort: Lowest Fee</option>
                </select>
              </div>
            </div>

            {/* Quick-Filter Pills + Saved + Result Count */}
            <div className="flex flex-col gap-2.5 pt-2.5 border-t border-[var(--border-subtle)] lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-nowrap overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden items-center gap-1.5 lg:flex-wrap">
                {QUICK_PILLS.map((pill) => {
                  const active = quickPill === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setQuickPill(pill.id)}
                      aria-pressed={active}
                      className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)] ${
                        active
                          ? "bg-[var(--foreground)] text-white"
                          : "border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:border-[var(--primary)]/45 hover:text-[var(--primary-hover)]"
                      }`}
                    >
                      <span>{pill.label}</span>
                      <span className={`text-[10px] tabular-nums ${active ? "text-white/75" : "text-[var(--muted-foreground)]"}`}>
                        {pillCounts[pill.id]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--muted-foreground)]">
                <button
                  type="button"
                  onClick={() => setSavedOnly((v) => !v)}
                  aria-pressed={savedOnly}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)] ${
                    savedOnly
                      ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                      : "border-[var(--border-strong)] bg-[var(--background)] text-[var(--foreground)] hover:border-[var(--primary)]/50"
                  }`}
                >
                  <span className="tabular-nums">Saved ({bookmarks.length})</span>
                </button>

                <div className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">
                    Showing <strong className="text-[var(--foreground)]">{list.length}</strong> of{" "}
                    {universities.length}
                  </span>

                  {hasFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[var(--primary-hover)] hover:bg-[var(--primary-soft)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Clear all</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Active removable filter chips */}
            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
                <span className="text-[11px] font-semibold text-[var(--muted-foreground)] mr-1">Active:</span>
                {activeChips.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={chip.onRemove}
                    className="inline-flex min-h-[30px] items-center gap-1.5 rounded-full border border-[var(--primary)]/30 bg-[var(--primary-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary-hover)] hover:bg-[var(--primary)]/15 cursor-pointer"
                  >
                    <span>{chip.label}</span>
                    <X className="h-3 w-3" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* D & E. EDITORIAL UNIVERSITY CARDS GRID OR EMPTY STATE */}
        <section aria-label="University results" className="mt-7">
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
