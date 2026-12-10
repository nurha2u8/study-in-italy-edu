import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { universities, byRegion, formatCgpaDisplay, formatEnglishDisplay, type University } from "@/data/universities";
import { callsQuery } from "@/lib/calls";
import { getLiveUniversityFee } from "@/lib/deadlines";
import { getUniversityImage } from "@/data/university-images";
import { Search, MapPin, ArrowRight, GraduationCap, Coins, Filter, X } from "@/components/Icons";
import { Tilt3DCard, DepthSection, Ambient3DBackdrop, ScrollReveal } from "@/components/motion";
import { BookmarkButton, LivePulseStrip } from "@/components/engagement";
import { useBookmarkedUniversities } from "@/hooks/useBookmarkedUniversities";
import { UniversityRailGallery } from "@/components/ui/university-rail-gallery";
import logo from "@/assets/euro-bangla-logo.png";

export const Route = createFileRoute("/universities/")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(callsQuery);
  },
  head: () => {
    return {
      title: "Italian Public Universities List – Euro-Bangla",
      meta: [
        { name: "description", content: "Compare Italian public universities offering English-taught degrees: application fees, CGPA cutoffs, IELTS/MOI requirements, and regional locations." },
        { property: "og:title", content: "Italian Public Universities List" },
        { property: "og:description", content: "Compare Italian universities by city, region, fees, CGPA and IELTS requirements." },
        { property: "og:type", content: "website" },
        { property: "og:image", content: "/euro-bangla-logo.png" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: Page,
});

type QuickPillId = "all" | "north" | "central" | "south" | "engineering" | "business" | "medicine" | "english";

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
  const progs = [...(u.bachelors ?? []), ...(u.masters ?? []), ...(u.phd ?? [])].join(" ").toLowerCase();
  if (pill === "engineering") return /engineer|computer|informatics|data|ai|robot|cyber|civil|mechanical/.test(progs);
  if (pill === "business") return /business|econom|finance|management|marketing|accounting/.test(progs);
  if (pill === "medicine") return /medicine|surgery|biotech|pharm|health|nursing|medical/.test(progs);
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
  const [feeFilter, setFeeFilter] = useState<"all" | "free" | "low" | "high">("all");
  const [certFilter, setCertFilter] = useState<"all" | "moi" | "ielts">("all");
  const [quickPill, setQuickPill] = useState<QuickPillId>("all");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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

  const list = useMemo(() => {
    return universities.filter((u) => {
      if (!matchesQuickPill(u, quickPill)) return false;
      if (region && u.region !== region) return false;
      const matchText = (u.name + " " + u.city + " " + u.region + " " + (u.cgpa || "")).toLowerCase().includes(q.toLowerCase());
      if (!matchText) return false;

      const { isFree, numFee } = getLiveUniversityFee(u.slug, u.fee, calls);
      if (feeFilter === "free" && !isFree) return false;
      if (feeFilter === "low" && (isFree || numFee > 30)) return false;
      if (feeFilter === "high" && numFee < 35) return false;

      const cert = (u.english || "").toLowerCase();
      if (certFilter === "moi" && !cert.includes("moi") && !cert.includes("proficiency") && !cert.includes("certificate")) return false;
      if (certFilter === "ielts" && !cert.includes("ielts")) return false;
      if (savedOnly && !bookmarks.includes(u.slug)) return false;

      return true;
    });
  }, [q, region, feeFilter, certFilter, quickPill, calls, savedOnly, bookmarks]);

  const freeCount = useMemo(
    () => universities.filter((u) => getLiveUniversityFee(u.slug, u.fee, calls).isFree).length,
    [calls]
  );
  const hasFilters = Boolean(q || region || feeFilter !== "all" || certFilter !== "all" || quickPill !== "all" || savedOnly);

  function getFeeBadge(isFree: boolean, feeLabel: string) {
    if (isFree) {
      return <span className="bg-emerald-950/85 text-emerald-200">{feeLabel}</span>;
    }
    return <span className="bg-white/92 text-[#111827]">{feeLabel}</span>;
  }

  const getQuickPillClassName = (active: boolean) => {
    return active ? "bg-[#111827] text-white shadow-xs" : "border border-black/8 bg-white/85 text-[#111827] hover:border-[#D96B27]/40 hover:text-[#D96B27]";
  };

  const getQuickPillCountClassName = (active: boolean) => {
    return active ? "text-white/75" : "text-[#4B5563]";
  };

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-10 sm:py-12 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      {/* Header */}
      <DepthSection className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D96B27]/10 border border-[#D96B27]/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#D96B27]">
          Study in Italy Directory · {universities.length} Public Campuses
        </span>
        <h1 className="mt-2.5 text-3xl sm:text-5xl font-black tracking-tight text-[#111827]">
          Italian Public Universities
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed">
          Explore {universities.length} state universities offering English-taught Bachelor's, Master's, and PhD degrees. Compare application fees, DSU ISEE tuition waivers, CGPA cutoffs, and IELTS/MOI rules.
        </p>
      </DepthSection>

      <LivePulseStrip calls={calls} className="mt-5" />

      {/* PhD & Research Spotlight Callout */}
      <div className="luxury-glass-card mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl p-4 text-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D96B27] text-white shadow-xs">
            <GraduationCap className="h-5 w-5" />
          </span>
          <div>
            <p className="font-bold text-[#111827]">
              Looking for a Fully Funded PhD in Italy (Dottorato di Ricerca)?
            </p>
            <p className="text-[#4B5563] mt-0.5">
              Tax-free statutory stipend of €1,200–€1,650/mo + 50% bonus for research abroad and zero tuition fees.
            </p>
          </div>
        </div>
        <Link
          to="/guides/$slug"
          params={{ slug: "phd-in-italy" }}
          className="luxury-primary-cta inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 font-bold shrink-0"
        >
          <span>Explore PhD Guide</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Frosted-Glass Search & Quick-Filter Bar */}
      <div className="static lg:sticky lg:top-[4.5rem] z-30 mt-6">
        <div className="rounded-3xl border border-black/10 bg-[#FAF9F6]/98 backdrop-blur-2xl shadow-lg p-4 space-y-3">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#D96B27]" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search university or city…"
                className="w-full min-h-[44px] rounded-full border border-black/10 bg-white/95 pl-10 pr-4 py-2.5 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/40"
              />
            </div>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              aria-expanded={mobileFiltersOpen}
              className="min-h-[44px] shrink-0 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-bold text-[#111827] hover:border-[#D96B27]"
            >
              {mobileFiltersOpen ? "Hide Filters" : "Filters"}
            </button>
          </div>

          <div className={`${mobileFiltersOpen ? "grid" : "hidden"} lg:grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4`}>
            <div className="relative hidden lg:block">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#D96B27]" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search university or city…"
                className="w-full rounded-full border border-black/10 bg-white/95 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/40"
              />
            </div>

            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="min-h-[44px] rounded-full border border-black/10 bg-white/95 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/40"
            >
              <option value="">All Regions ({byRegion().length})</option>
              {byRegion().map(([r, unis]) => (
                <option key={r} value={r}>
                  {r} ({unis.length})
                </option>
              ))}
            </select>

            <select
              value={feeFilter}
              onChange={(e) => setFeeFilter(e.target.value as any)}
              className="min-h-[44px] rounded-full border border-black/10 bg-white/95 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/40"
            >
              <option value="all">All Application Fees</option>
              <option value="free">Free Application (€0) · {freeCount} unis</option>
              <option value="low">Low Fee (€10 – €30)</option>
              <option value="high">€35 and above</option>
            </select>

            <select
              value={certFilter}
              onChange={(e) => setCertFilter(e.target.value as any)}
              className="min-h-[44px] rounded-full border border-black/10 bg-white/95 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/40"
            >
              <option value="all">All English Proofs</option>
              <option value="moi">MOI / English Proficiency Accepted</option>
              <option value="ielts">IELTS Required</option>
            </select>
          </div>

          {/* 1-Click Quick-Filter Pills with Live Counts */}
          <div className="flex flex-col gap-2 pt-1 border-t border-black/5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-1.5 lg:flex-wrap pb-1 lg:pb-0">
              {QUICK_PILLS.map((pill) => {
                const active = quickPill === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setQuickPill(pill.id)}
                    className={"inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer " + getQuickPillClassName(active)}
                  >
                    <span>{pill.label}</span>
                    <span className="text-[10px]">{active ? "text-white/75" : "text-[#4B5563]"}</span>
                    <span className="text-[10px]">{" "}{pillCounts[pill.id]}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-xs text-[#4B5563]">
              <button
                type="button"
                onClick={() => setSavedOnly((v) => !v)}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors"
                style={{
                  borderColor: savedOnly ? "#D96B27" : "#e2e8f0",
                  backgroundColor: savedOnly ? "#D96B27" : "white",
                  color: savedOnly ? "white" : "#111827"
                }}
              >
                Saved ({bookmarks.length})
              </button>
              <span className="font-semibold">
                Showing <strong className="text-[#111827]">{list.length}</strong> universities
              </span>
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setQ("");
                    setRegion("");
                    setFeeFilter("all");
                    setCertFilter("all");
                    setQuickPill("all");
                    setSavedOnly(false);
                  }}
                  className="text-[#D96B27] hover:underline font-bold cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* University Directory Grid */}
      <div className="mt-8 overflow-x-hidden">
        <ScrollReveal>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((u) => {
              const { isFree, label: feeLabel } = getLiveUniversityFee(u.slug, u.fee, calls);
              const totalProgs = (u.bachelors?.length || 0) + (u.masters?.length || 0);
              const img = getUniversityImage(u.slug);

              return (
                <Tilt3DCard key={u.slug} maxTilt={5} elevation="md" className="group overflow-hidden">
                  <Link
                    to="/universities/$slug"
                    params={{ slug: u.slug }}
                    className="flex h-full flex-col justify-between"
                  >
                    {/* 16:10 Campus Photo */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-3xl bg-[#111827]">
                      <img
                        src={img.campusImage}
                        alt={img.alt}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/media/hero-poster.jpg";
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent pointer-events-none" />

                      {/* Top-left region pill */}
                      <div className="absolute top-3 left-3 pointer-events-none">
                        <span className="rounded-full bg-white/92 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-extrabold text-[#111827] shadow-xs">
                          {u.region}
                        </span>
                      </div>

                      {/* Top-right DSU / Fee badge + Bookmark */}
                      <div className="absolute top-3 right-3 flex items-center gap-1.5">
                        <span className="rounded-full bg-[#10B981] px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs pointer-events-none">
                          DSU
                        </span>
                        <span>{getFeeBadge(isFree, feeLabel)}</span>
                        <BookmarkButton
                          compact
                          active={isBookmarked(u.slug)}
                          onToggle={() => toggleBookmark(u.slug)}
                          universityName={u.name}
                          className="min-h-[30px] px-2 py-1"
                        />
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <h2 className="text-lg font-extrabold tracking-tight text-[#111827] transition group-hover:text-[#D96B27] leading-snug">
                          {u.name}
                        </h2>

                        <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#065F46]">
                          <Coins className="h-3.5 w-3.5 text-[#10B981]" />
                          <span>Up to 100% DSU Tuition Waiver (ISEE)</span>
                        </p>

                        <div className="mt-3.5 space-y-1.5 text-xs text-[#4B5563] border-t border-black/5 pt-3">
                          <div className="flex items-center justify-between gap-2">
                            <span>Programmes:</span>
                            <span className="font-bold text-[#111827]">{totalProgs} English Degrees</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span>Master's Cutoff:</span>
                            <span className="font-semibold text-[#111827]">{formatCgpaDisplay(u.cgpa)}</span>
                          </div>
                          <div className="flex items-start justify-between gap-3">
                            <span className="shrink-0">Language Proof:</span>
                            <span className="font-semibold text-[#111827] text-right leading-snug break-words" title={u.english}>
                              {formatEnglishDisplay(u.english)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-black/5 pt-3 text-xs">
                        <div className="flex items-center gap-1.5">
                          {u.bachelors?.length > 0 && (
                            <span className="rounded-full bg-sky-50 text-sky-900 border border-sky-200 px-2 py-0.5 text-[10px] font-bold">
                              {u.bachelors.length} BSc
                            </span>
                          )}
                          {u.masters?.length > 0 && (
                            <span className="rounded-full bg-orange-50 text-[#D96B27] border border-orange-200 px-2 py-0.5 text-[10px] font-bold">
                              {u.masters.length} MSc
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 font-bold text-[#D96B27] transition group-hover:translate-x-0.5">
                          <span>View Guide</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </Tilt3DCard>
              );
            })}
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
}