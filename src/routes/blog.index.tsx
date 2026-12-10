import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { fullCmsQuery, resolvePageHeroConfig } from "@/lib/admin-cms";
import {
  universities,
  formatCgpaDisplay,
  formatEnglishDisplay,
} from "@/data/universities";
import { getUniversityImage } from "@/data/university-images";
import { guides, type Guide } from "@/data/guides";
import { callsQuery } from "@/lib/calls";
import { callStatus, getCallStatusDetail, getLiveUniversityFee } from "@/lib/deadlines";
import scholarships from "@/data/scholarships.json";
import { Tilt3DCard, Ambient3DBackdrop, ScrollReveal } from "@/components/motion";
import { BookmarkButton } from "@/components/engagement";
import { useBookmarkedUniversities } from "@/hooks/useBookmarkedUniversities";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      {
        title:
          "Academic Magazine & University Dossiers – Study in Italy 2026/27 | Euro Bangla",
      },
      {
        name: "description",
        content:
          "Explore 47 Italian public university dossiers, DSU scholarship playbooks, visa & CIMEA guides, and city living handbooks for Bangladeshi and international students.",
      },
      { property: "og:title", content: "Academic Magazine & University Dossiers – Study in Italy" },
      { property: "og:url", content: "https://it.alii.uk/blog" },
      { property: "og:image", content: "https://it.alii.uk/media/blog-hero-poster.jpg" },
      { name: "twitter:image", content: "https://it.alii.uk/media/blog-hero-poster.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "canonical", href: "https://it.alii.uk/blog" },
      { rel: "preload", as: "image", href: "/media/blog-hero-poster.jpg" },
    ],
  }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(callsQuery);
  },
  component: BlogIndexPage,
});

type FilterCategory =
  | "All"
  | "University Guides"
  | "DSU Scholarships"
  | "Visa & CIMEA"
  | "City Living"
  | "Admissions 2026/27";

const FILTER_PILLS: FilterCategory[] = [
  "All",
  "University Guides",
  "DSU Scholarships",
  "Visa & CIMEA",
  "City Living",
  "Admissions 2026/27",
];

function mapGuideToPill(g: Guide): FilterCategory {
  const hay = `${g.slug} ${g.title} ${g.summary}`.toLowerCase();
  if (hay.includes("dsu") || hay.includes("scholarship") || hay.includes("isee")) {
    return "DSU Scholarships";
  }
  if (g.category === "Visa & documents") return "Visa & CIMEA";
  if (g.category === "Arriving" || g.category === "Living in Italy") {
    return "City Living";
  }
  return "Admissions 2026/27";
}

function estimateGuideReadingTime(g: Guide): number {
  const words = g.sections.reduce((acc, s) => {
    const pWords = (s.p ?? []).join(" ").split(/\s+/).length;
    const listWords = (s.list ?? []).join(" ").split(/\s+/).length;
    const stepWords = (s.steps ?? []).join(" ").split(/\s+/).length;
    return acc + pWords + listWords + stepWords + 20;
  }, 40);
  return Math.max(3, Math.round(words / 180));
}

function BlogIndexPage() {
  const { data: calls = [] } = useSuspenseQuery(callsQuery);
  const { data: cmsSnapshot } = useQuery(fullCmsQuery);
  const { isBookmarked, toggleBookmark } = useBookmarkedUniversities();
  const heroCfg = resolvePageHeroConfig("/blog", cmsSnapshot?.pageConfigs);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<FilterCategory>("All");
  const [videoReady, setVideoReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || reducedMotion) return;
    if (v.readyState >= 2) {
      setVideoReady(true);
    }
  }, [reducedMotion]);

  const openCallsByUni = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of calls) {
      const st = getCallStatusDetail(c).official;
      if (st === "open" || st === "soon" || st === "upcoming") {
        map.set(c.university_slug, (map.get(c.university_slug) ?? 0) + 1);
      }
    }
    return map;
  }, [calls]);

  const agencyByUni = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of scholarships) {
      for (const slug of s.university_slugs) {
        if (!map.has(slug)) map.set(slug, s.agency);
      }
    }
    return map;
  }, []);

  const normalizedQuery = search.trim().toLowerCase();

  const filteredGuides = useMemo(() => {
    return guides.filter((g) => {
      const pill = mapGuideToPill(g);
      if (
        activeCategory !== "All" &&
        activeCategory !== pill &&
        !(
          activeCategory === "DSU Scholarships" &&
          (g.slug.includes("dsu") || g.title.toLowerCase().includes("scholarship"))
        )
      ) {
        if (activeCategory === "University Guides") return false;
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        g.title.toLowerCase().includes(normalizedQuery) ||
        g.summary.toLowerCase().includes(normalizedQuery) ||
        g.category.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [activeCategory, normalizedQuery]);

  const filteredUniversities = useMemo(() => {
    return universities.filter((u) => {
      if (
        activeCategory === "Visa & CIMEA" ||
        activeCategory === "City Living"
      ) {
        return false;
      }
      if (activeCategory === "Admissions 2026/27") {
        const hasOpen = (openCallsByUni.get(u.slug) ?? 0) > 0;
        if (!hasOpen) return false;
      }
      if (!normalizedQuery) return true;
      return (
        u.name.toLowerCase().includes(normalizedQuery) ||
        u.city.toLowerCase().includes(normalizedQuery) ||
        u.region.toLowerCase().includes(normalizedQuery) ||
        u.slug.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [activeCategory, normalizedQuery, openCallsByUni]);

  const categoryCounts = useMemo(() => {
    const counts: Record<FilterCategory, number> = {
      All: universities.length + guides.length,
      "University Guides": universities.length,
      "DSU Scholarships":
        guides.filter((g) => mapGuideToPill(g) === "DSU Scholarships").length +
        universities.length,
      "Visa & CIMEA": guides.filter((g) => mapGuideToPill(g) === "Visa & CIMEA")
        .length,
      "City Living": guides.filter((g) => mapGuideToPill(g) === "City Living")
        .length,
      "Admissions 2026/27":
        guides.filter((g) => mapGuideToPill(g) === "Admissions 2026/27").length +
        universities.filter((u) => (openCallsByUni.get(u.slug) ?? 0) > 0).length,
    };
    return counts;
  }, [openCallsByUni]);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111827] pb-28">
      {/* Single-Layer Animated Editorial Hero */}
      <section className="relative overflow-hidden bg-[#111827] text-[#FAF9F6]">
        <div className="relative mx-auto min-h-[420px] sm:min-h-[480px] flex items-end">
          {/* Frame-1 Poster Image */}
          <img
            src={heroCfg.posterUrl}
            alt="Historic Italian university library and academic courtyard"
            width={1280}
            height={714}
            fetchPriority="high"
            decoding="sync"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />

          {/* Progressive Loop Video (fades in cleanly once ready) */}
          {!reducedMotion && heroCfg.videoEnabled && (
            <video
              ref={videoRef}
              src={heroCfg.videoUrl}
              poster={heroCfg.posterUrl}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              onCanPlay={() => setVideoReady(true)}
              className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 pointer-events-none ${
                videoReady ? "opacity-100" : "opacity-0"
              }`}
            />
          )}

          {/* Single-layer editorial gradient scrim */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#111827]/95 via-[#111827]/55 to-[#111827]/25 pointer-events-none" />

          <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-12 sm:py-16">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-3.5 py-1 text-xs font-semibold tracking-wide text-[#FAF9F6]">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                {heroCfg.eyebrow}
              </div>
              <h1 className="mt-4 font-serif text-3xl font-bold tracking-tight text-white sm:text-5xl leading-[1.1]">
                {heroCfg.title}
              </h1>
              <p className="mt-4 max-w-2xl text-sm sm:text-base text-white/85 leading-relaxed">
                {heroCfg.subtitle}
              </p>

              {/* Hero Search Bar */}
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <svg
                    width={16}
                    height={16}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#4B5563]"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search university, city, region, visa, or DSU guide..."
                    aria-label="Search university dossiers and guides"
                    className="w-full rounded-full border border-white/25 bg-white/95 py-3 pl-11 pr-4 text-sm text-[#111827] placeholder-[#4B5563] shadow-lg backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-[#D96B27]"
                  />
                </div>
                <Link
                  to="/eligibility"
                  className="luxury-primary-cta inline-flex min-h-[44px] items-center justify-center rounded-full px-6 py-3 text-sm font-bold text-white shadow-lg whitespace-nowrap transition duration-200 hover:-translate-y-0.5 active:translate-y-0"
                >
                  Check Eligibility →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Category Filter Bar */}
      <div className="sticky top-[64px] z-20 border-b border-[#111827]/10 bg-[#FAF9F6]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-3 no-scrollbar">
          {FILTER_PILLS.map((pill) => {
            const active = activeCategory === pill;
            return (
              <button
                key={pill}
                type="button"
                onClick={() => setActiveCategory(pill)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-[#111827] text-white shadow-sm"
                    : "border border-[#111827]/12 bg-white text-[#4B5563] hover:border-[#D96B27]/50 hover:text-[#111827]"
                }`}
              >
                <span>{pill}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[#FAF9F6] text-[#4B5563]"
                  }`}
                >
                  {categoryCounts[pill]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-10 space-y-12">
        {/* Featured Spotlight Card */}
        {!normalizedQuery && activeCategory === "All" && (
          <section aria-label="Featured Dossier Spotlight">
            <div className="luxury-glass-card overflow-hidden rounded-3xl border border-[#111827]/10 bg-white shadow-sm">
              <div className="grid lg:grid-cols-12">
                <div className="relative aspect-[16/10] lg:aspect-auto lg:col-span-6 overflow-hidden bg-[#111827]">
                  <img
                    src="/media/blog-featured-guide.jpg"
                    alt="International students planning Italian university admissions and DSU scholarships"
                    width={1280}
                    height={714}
                    loading="lazy"
                    className="h-full w-full object-cover object-center transition duration-700 hover:scale-[1.03]"
                  />
                  <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-[#D96B27] px-3 py-1 text-xs font-bold text-white shadow">
                    Featured Editorial Playbook
                  </div>
                </div>
                <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#4B5563]">
                      <span className="rounded-full bg-[#10B981]/10 px-2.5 py-0.5 text-[#047857]">
                        2026/27 Intake
                      </span>
                      <span>•</span>
                      <span>8 min read</span>
                      <span>•</span>
                      <span>Updated for Non-EU Visa Rules</span>
                    </div>
                    <h2 className="mt-3 font-serif text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
                      The Complete 2026/27 Italy Public University &amp; DSU
                      Scholarship Roadmap
                    </h2>
                    <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed">
                      Understand how Italian public university calls work, why
                      IELTS 6.0 is mandatory at the Italian Embassy in Dhaka even
                      when Master&apos;s pre-evaluation accepts MOI, and how ISEE
                      Parificato determines eligibility for regional DSU tuition
                      waivers and living support.
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3 pt-4 border-t border-[#111827]/10">
                    <Link
                      to="/guides/$slug"
                      params={{ slug: "application-requirements-documents" }}
                      className="luxury-primary-cta inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white"
                    >
                      Read Admission Checklist →
                    </Link>
                    <Link
                      to="/scholarships"
                      className="inline-flex items-center gap-2 rounded-full border border-[#111827]/15 bg-[#FAF9F6] px-5 py-2.5 text-xs font-bold text-[#111827] hover:border-[#D96B27]"
                    >
                      Explore DSU Scholarships
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* University Dossiers Grid */}
        {filteredUniversities.length > 0 && (
          <section aria-label="University Dossiers">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-[#111827]/10 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#D96B27]">
                  University Dossiers
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold tracking-tight text-[#111827]">
                  {filteredUniversities.length} Italian Public University{" "}
                  {filteredUniversities.length === 1 ? "Guide" : "Guides"}
                </h2>
              </div>
              <Link
                to="/universities"
                className="text-xs font-bold text-[#D96B27] hover:underline"
              >
                Open Full Directory &amp; Filters →
              </Link>
            </div>

            <ScrollReveal>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredUniversities.map((u) => {
                const img = getUniversityImage(u.slug);
                const feeInfo = getLiveUniversityFee(u.slug, u.fee, calls);
                const openCount = openCallsByUni.get(u.slug) ?? 0;
                const dsuAgency = agencyByUni.get(u.slug) || "Regional DSU";
                const totalProgs =
                  u.bachelors.length + u.masters.length + (u.phd?.length ?? 0);

                return (
                  <Tilt3DCard
                    key={u.slug}
                    maxTilt={4.5}
                    elevation="md"
                    className="group overflow-hidden"
                  >
                    <Link
                      to="/universities/$slug"
                      params={{ slug: u.slug }}
                      className="flex h-full flex-col justify-between"
                    >
                      <div>
                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-3xl bg-[#111827]">
                          <img
                            src={img.campusImage || `/images/universities/${u.slug}.jpg`}
                            alt={img.alt || `${u.name} campus`}
                            width={1280}
                            height={800}
                            loading="lazy"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/media/hero-poster.jpg";
                            }}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                          <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-extrabold text-[#111827] backdrop-blur-md">
                            {u.region}
                          </span>
                          <div className="absolute top-3 right-3 flex items-center gap-1.5">
                            <span
                              className={`pointer-events-none rounded-full px-2.5 py-0.5 text-[10px] font-extrabold backdrop-blur-md ${
                                feeInfo.isFree
                                  ? "bg-emerald-950/85 text-emerald-200"
                                  : "bg-white/92 text-[#111827]"
                              }`}
                            >
                              {feeInfo.label}
                            </span>
                            <BookmarkButton
                              compact
                              active={isBookmarked(u.slug)}
                              onToggle={() => toggleBookmark(u.slug)}
                              universityName={u.name}
                              className="min-h-[30px] px-2 py-1"
                            />
                          </div>
                          <div className="pointer-events-none absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs text-white">
                            <span className="font-bold drop-shadow-sm">{u.city}, Italy</span>
                            <span className="rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-semibold">
                              {openCount > 0 ? `${openCount} Open Call${openCount > 1 ? "s" : ""}` : dsuAgency}
                            </span>
                          </div>
                        </div>

                        <div className="p-5">
                          <h3 className="font-serif text-lg font-bold leading-snug text-[#111827] group-hover:text-[#D96B27] transition-colors">
                            {u.name}
                          </h3>
                          <p className="mt-1.5 text-xs text-slate-600">
                            {totalProgs} English Degrees · CGPA {formatCgpaDisplay(u.cgpa)}
                          </p>
                          <p className="mt-2 inline-block rounded-xl bg-[#FAF9F6] border border-slate-200/80 px-2.5 py-1 text-[11px] font-semibold text-slate-700 leading-snug break-words">
                            {formatEnglishDisplay(u.english)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs font-bold text-[#D96B27]">
                        <span>Read Dossier</span>
                        <span className="transition-transform group-hover:translate-x-0.5">→</span>
                      </div>
                    </Link>
                  </Tilt3DCard>
                );
              })}
            </div>
            </ScrollReveal>
          </section>
        )}

        {/* Editorial Guides & Playbooks Grid */}
        {filteredGuides.length > 0 && (
          <section aria-label="Editorial Guides and Playbooks">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-[#111827]/10 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#10B981]">
                  Step-by-Step Playbooks
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold tracking-tight text-[#111827]">
                  Visa, DSU, Housing &amp; Arrival Guides
                </h2>
              </div>
              <Link
                to="/guides"
                className="text-xs font-bold text-[#D96B27] hover:underline"
              >
                Browse Guides Index →
              </Link>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredGuides.map((g) => {
                const pill = mapGuideToPill(g);
                const mins = estimateGuideReadingTime(g);
                return (
                  <Link
                    key={g.slug}
                    to="/guides/$slug"
                    params={{ slug: g.slug }}
                    className="luxury-glass-card group flex flex-col justify-between rounded-2xl border border-[#111827]/10 bg-white p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#D96B27]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#D96B27]">
                          {pill}
                        </span>
                        <span className="text-[11px] font-medium text-[#4B5563]">
                          {mins} min read
                        </span>
                      </div>
                      <h3 className="mt-3 font-serif text-lg font-bold leading-snug text-[#111827] group-hover:text-[#D96B27] transition-colors">
                        {g.title}
                      </h3>
                      <p className="mt-2 text-xs text-[#4B5563] leading-relaxed line-clamp-3">
                        {g.summary}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[#111827]/10 pt-3 text-xs font-bold text-[#111827]">
                      <span className="text-[#4B5563] font-medium">
                        {g.sections.length} sections
                      </span>
                      <span className="text-[#D96B27] group-hover:translate-x-0.5 transition-transform">
                        Read Guide →
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Empty State */}
        {filteredUniversities.length === 0 && filteredGuides.length === 0 && (
          <div className="luxury-glass-card rounded-3xl border border-[#111827]/10 bg-white p-12 text-center">
            <h3 className="font-serif text-xl font-bold text-[#111827]">
              No dossiers or guides matched &ldquo;{search}&rdquo;
            </h3>
            <p className="mt-2 text-sm text-[#4B5563]">
              Try searching a city like Bologna, Padua, Milan, or reset your
              category filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setActiveCategory("All");
              }}
              className="luxury-primary-cta mt-5 inline-flex items-center rounded-full px-5 py-2.5 text-xs font-bold text-white"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
