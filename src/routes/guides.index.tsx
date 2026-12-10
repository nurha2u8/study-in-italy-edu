import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { guides, guideCategories, type Guide } from "@/data/guides";
import { universities } from "@/data/universities";
import { callsQuery } from "@/lib/calls";
import { getCallStatusDetail } from "@/lib/deadlines";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search, BookOpen, ShieldCheck, ArrowRight, Sparkles, MapPin, Coins, GraduationCap, User, Globe2, BookOpen as BookOpenIcon, Plane, Home, Shield } from "@/components/Icons";
import { Tilt3DCard, Ambient3DBackdrop, DepthSection, ScrollReveal, ScrollStaggerGroup, ScrollStaggerItem } from "@/components/motion";

export const Route = createFileRoute("/guides/")({
  head: () => ({
    meta: [
      { title: "Official Study in Italy Guides & Step-by-Step Tutorials (AY 2026/27)" },
      {
        name: "description",
        content:
          "Complete collection of 22 verified step-by-step guides for studying in Italy: CIMEA Diplome, Declaration of Value (DOV), student visa checklist (IELTS 6.0), DSU regional scholarship, Permesso di Soggiorno, and fully funded PhDs.",
      },
      { property: "og:title", content: "Official Study in Italy Guides & Step-by-Step Tutorials" },
      { property: "og:description", content: "Step-by-step consular and university guides: DOV, CIMEA, student visa, scholarships, and post-arrival settlement." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "canonical", href: "https://it.alii.uk/blog" },
      { rel: "preload", as: "image", href: "/media/blog-hero-poster.jpg" },
    ],
  }),
  component: Page,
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

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "Before you apply": BookOpenIcon,
  "Applying": GraduationCap,
  "Visa & documents": Shield,
  "Arriving": Plane,
  "Living in Italy": Home,
};

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  "Before you apply": "Essential preparation before submitting your first application: contacting universities, building your Europass CV, and writing motivation letters.",
  "Applying": "Step-by-step application workflows: university portals, offer letters, CIMEA verification, and pre-enrollment on Universitaly.",
  "Visa & documents": "Complete visa checklists, CIMEA vs DOV comparison, IELTS 6.0 requirements, and embassy submission procedures.",
  "Arriving": "First-week essentials: airport transfers, Permesso di Soggiorno, Codice Fiscale, health insurance, and housing.",
  "Living in Italy": "Practical guides for daily life: accommodation, banking, transport, part-time work, healthcare, and culture.",
};

const CATEGORY_FEATURED_GUIDES: Record<string, string[]> = {
  "Before you apply": ["europass-cv", "cover-letter-offer-letter", "how-to-contact-universities"],
  "Applying": ["offer-letter", "apply-through-portal", "apply-cimea", "what-is-cimea"],
  "Visa & documents": ["student-visa", "declaration-of-value-dov", "apply-cimea", "cover-letter-visa"],
  "Arriving": ["post-arrival-health-permesso", "codice-fiscale", "permesso-di-soggiorno", "airport-to-city", "train-pass"],
  "Living in Italy": ["accommodation", "scholarship-dsu", "bank-sim-jobs", "culture", "health-insurance"],
};

export function Page() {
  const { data: calls = [] } = useSuspenseQuery(callsQuery);
  const [q, setQ] = useState("");
  const [activeCategory, setActiveCategory] = useState<FilterCategory>("All");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const normalizedQuery = q.trim().toLowerCase();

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

  const guidePillMap: Record<string, FilterCategory> = {
    "Before you apply": "Admissions 2026/27",
    "Applying": "Admissions 2026/27",
    "Visa & documents": "Visa & CIMEA",
    "Arriving": "City Living",
    "Living in Italy": "City Living",
  };

  const filtered = useMemo(() => {
    return guides.filter((g) => {
      if (activeCategory !== "All" && guidePillMap[g.category] !== activeCategory) {
        return false;
      }
      if (normalizedQuery) {
        const text = `${g.title} ${g.summary} ${g.category} ${g.sections.map((s) => s.h).join(" ")}`.toLowerCase();
        return text.includes(normalizedQuery);
      }
      return true;
    });
  }, [normalizedQuery, activeCategory]);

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
    <div className="relative mx-auto max-w-6xl px-4 py-14 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      {/* Header */}
      <DepthSection className="max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-3.5 py-1 text-xs font-black uppercase tracking-wider text-primary shadow-2xs">
          <BookOpen className="h-3.5 w-3.5" />
          <span>Official Knowledge Base &amp; Tutorials</span>
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
          Study in Italy Step-by-Step Guides
        </h1>
        <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
          Comprehensive, consular-aligned instructions for international students: university applications, DOV vs CIMEA recognition, mandatory IELTS rules, DSU scholarships, and post-arrival settlement.
        </p>
      </DepthSection>

      {/* Mandatory Requirements Alert Banner */}
      <div className="mt-8 overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-r from-muted/80 via-card to-muted/80 p-5 shadow-xs">
        <div className="flex flex-col gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-primary">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Essential Consular &amp; Academic Standards</span>
          </div>
          <div className="grid gap-3 text-xs leading-relaxed sm:grid-cols-3">
            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5 text-sky-950 dark:bg-sky-950/20 dark:text-sky-200">
              <strong className="block text-sky-900 dark:text-sky-300 font-bold">🎓 Bachelor's (12-Yr HSC)</strong>
              <p className="mt-1">
                Evaluated on <strong>High School GPA</strong> (not CGPA). <strong>IELTS Academic is strictly mandatory</strong> (min. 5.5–6.0). MOI is NEVER accepted for Bachelor's.
              </p>
            </div>
            <div className="rounded-2xl border border-purple-200 bg-purple-50/70 p-3.5 text-purple-950 dark:bg-purple-950/20 dark:text-purple-200">
              <strong className="block text-purple-900 dark:text-purple-300 font-bold">🏛️ Master's &amp; Visa Rule</strong>
              <p className="mt-1">
                Evaluated on <strong>Degree CGPA</strong>. Universities accept English MOI for offer letters, but <strong>IELTS 6.0 is strictly mandatory for the Italian Embassy in Dhaka study visa</strong>.
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-emerald-950 dark:bg-emerald-950/20 dark:text-emerald-200">
              <strong className="block text-emerald-900 dark:text-emerald-300 font-bold">📜 DOV vs CIMEA</strong>
              <p className="mt-1">
                Both the <strong>Declaration of Value (DOV)</strong> and <strong>CIMEA Diplome</strong> are officially accepted by the Embassy in Dhaka and all 47 Italian public universities.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Category Filter Controls */}
      <div className="mt-8 flex flex-col gap-4">
        {/* Search Input */}
        <div className="relative max-w-lg">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search guides (e.g. visa, cimea, dov, dsu, phd, ielts, gpa)..."
            className="w-full rounded-2xl border border-border bg-card pl-11 pr-4 py-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-2xs"
          />
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(["All", ...guideCategories] as const).map((cat) => {
            const count = cat === "All" ? guides.length : guides.filter((g) => g.category === cat).length;
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat as FilterCategory)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all btn-interactive ${
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "border border-border/80 bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <span>{cat}</span>
                <span className="ml-1.5 opacity-70 font-semibold">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Featured Guides Section */}
      {activeCategory === "All" && (
        <ScrollReveal>
          <section className="mt-12">
            <div className="flex items-center justify-between mb-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                  Essential Guides
                </span>
                <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                  Must-Read Guides for Every Applicant
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  These guides cover the most critical requirements every student must understand before applying.
                </p>
              </div>
              <Link
                to="/guides"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-primary hover:underline whitespace-nowrap"
              >
                <span>View All {guides.length} Guides</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <ScrollStaggerGroup className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {guides
                .filter((g) => ["phd-in-italy", "declaration-of-value-dov", "student-visa", "scholarship-dsu", "application-requirements-documents", "offer-letter"].includes(g.slug))
                .map((g) => {
                  const isFeatured = ["phd-in-italy", "declaration-of-value-dov", "student-visa", "scholarship-dsu", "application-requirements-documents", "offer-letter"].includes(g.slug);
                  return (
                    <ScrollStaggerItem key={g.slug}>
                      <Tilt3DCard
                        maxTilt={4.5}
                        elevation="md"
                        className={isFeatured ? "border-primary/35" : ""}
                      >
                        <Link
                          to="/guides/$slug"
                          params={{ slug: g.slug }}
                          className="group flex h-full flex-col justify-between p-5"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-olive border border-border/60">
                                {g.category}
                              </span>
                              <span className="rounded-full bg-primary/10 border border-primary/20 px-2 py-0.5 text-[9px] font-black uppercase text-primary">
                                {["phd-in-italy", "declaration-of-value-dov", "student-visa", "scholarship-dsu", "application-requirements-documents", "offer-letter"].includes(g.slug) ? "Essential" : "Guide"}
                              </span>
                            </div>
                            <h2 className="mt-3 text-base sm:text-lg font-bold tracking-tight text-foreground group-hover:text-primary transition-colors leading-snug">
                              {g.title}
                            </h2>
                            <p className="mt-2 text-xs sm:text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                              {g.summary}
                            </p>
                          </div>

                          <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-3 text-xs">
                            <span className="text-[11px] font-semibold text-muted-foreground">
                              {g.sections.length} detailed sections
                            </span>
                            <span className="inline-flex items-center gap-1 font-bold text-primary group-hover:translate-x-1 transition-transform">
                              <span>Read tutorial</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </Link>
                      </Tilt3DCard>
                    </ScrollStaggerItem>
                  );
                })}
            </ScrollStaggerGroup>
          </section>
        </ScrollReveal>
      )}

      {/* All Guides by Category */}
      <div className="mt-16 space-y-16">
        {guideCategories.map((category) => {
          const categoryGuides = guides.filter((g) => g.category === category);
          if (categoryGuides.length === 0) return null;
          const Icon = CATEGORY_ICONS[category] || BookOpenIcon;
          const description = CATEGORY_DESCRIPTIONS[category] || "";

          return (
            <ScrollReveal key={category}>
              <section className="scroll-mt-24 space-y-8">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="font-display text-3xl font-bold text-foreground">{category}</h2>
                    <span className="text-slate-300 font-display text-2xl font-light">/</span>
                    <span className="text-sm font-bold text-muted-foreground tabular-nums">{categoryGuides.length}</span>
                  </div>
                  <p className="text-sm font-medium text-muted-foreground max-w-2xl">{description}</p>
                </div>

                <ScrollStaggerGroup className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {categoryGuides.map((g, idx) => (
                    <ScrollStaggerItem key={g.slug}>
                      <Tilt3DCard
                        maxTilt={4.5}
                        elevation="md"
                        className="group"
                      >
                        <Link
                          to="/guides/$slug"
                          params={{ slug: g.slug }}
                          className="group flex h-full flex-col justify-between p-5"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-olive border border-border/60">
                                {g.category}
                              </span>
                            </div>
                            <h2 className="mt-3 text-base sm:text-lg font-bold tracking-tight text-foreground group-hover:text-primary transition-colors leading-snug">
                              {g.title}
                            </h2>
                            <p className="mt-2 text-xs sm:text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                              {g.summary}
                            </p>
                          </div>

                          <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-3 text-xs">
                            <span className="text-[11px] font-semibold text-muted-foreground">
                              {g.sections.length} detailed sections
                            </span>
                            <span className="inline-flex items-center gap-1 font-bold text-primary group-hover:translate-x-1 transition-transform">
                              <span>Read tutorial</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </Link>
                      </Tilt3DCard>
                    </ScrollStaggerItem>
                  ))}
                </ScrollStaggerGroup>
              </section>
            </ScrollReveal>
          );
        })}
      </div>

      {/* Empty State */}
      {filtered.length === 0 && activeCategory !== "All" && (
        <div className="mt-8 rounded-3xl border border-dashed border-border bg-card p-12 text-center shadow-xs">
          <BookOpen className="mx-auto h-12 w-12 text-muted-foreground opacity-50" />
          <h3 className="mt-3 text-base font-bold text-foreground">No matching guides found</h3>
          <p className="mt-1 text-xs text-muted-foreground max-w-md mx-auto">
            We couldn't find any guides matching "{q}". Try searching for broader terms like "visa", "cimea", "dov", "scholarship", or "phd".
          </p>
          <button
            onClick={() => {
              setQ("");
              setActiveCategory("All");
            }}
            className="luxury-primary-cta mt-5 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold text-primary hover:bg-primary/20 transition btn-interactive"
          >
            Reset search
          </button>
        </div>
      )}

      {/* Helpline Contact Footer Banner */}
      <div className="mt-14 rounded-3xl border border-border/80 bg-muted/40 p-6 shadow-2xs card-hover-lift">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-foreground">Need personalized guidance on your application?</h3>
            <p className="text-xs text-muted-foreground">
              Our team assists students with university choice, CIMEA/DOV document checking, and Italian Embassy visa appointments.
            </p>
          </div>
          <Link
            to="/consultation"
            className="inline-flex items-center justify-center gap-1.5 rounded-full wa-brand-btn px-6 py-2.5 text-xs font-bold text-white shadow-xs whitespace-nowrap btn-interactive"
          >
            <span>Get Free Student Consultation</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}