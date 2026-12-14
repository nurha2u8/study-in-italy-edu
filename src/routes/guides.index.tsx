import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { guides, guideCategories, type Guide } from "@/data/guides";
import { EDITORIAL_IMAGES } from "@/data/editorial-assets";
import { PRODUCTION_ORIGIN } from "@/lib/seo";
import {
  ArrowRight,
  BookOpen,
  Compass,
  GraduationCap,
  Home,
  Plane,
  Search,
  Shield,
  ShieldCheck,
} from "@/components/Icons";

export const Route = createFileRoute("/guides/")({
  head: () => ({
    meta: [
      { title: `Study in Italy Guides & Step-by-Step Tutorials (${guides.length} Guides)` },
      {
        name: "description",
        content: `Collection of ${guides.length} step-by-step guides for studying in Italy: university portals, CIMEA DiploMe, Declaration of Value (DOV), Bangladesh student visa dossier, DSU scholarships, and arrival settlement.`,
      },
      { property: "og:title", content: "Study in Italy Step-by-Step Guides" },
      { property: "og:url", content: `${PRODUCTION_ORIGIN}/guides` },
      {
        property: "og:description",
        content:
          "Step-by-step admissions, CIMEA/DOV, student visa, DSU scholarship, and arrival guides.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GuidesIndexPage,
});

type FilterCategory = "All" | (typeof guideCategories)[number];

const CATEGORY_ICONS: Record<string, typeof BookOpen> = {
  "Before you apply": BookOpen,
  Applying: GraduationCap,
  "Visa & documents": Shield,
  Arriving: Plane,
  "Living in Italy": Home,
};

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  "Before you apply":
    "Preparation before submitting your first application: contacting universities, building a Europass CV, and drafting motivation letters.",
  Applying:
    "Application workflows: university portals, offer letters, CIMEA verification, DSU regional scholarships, and PhD applications.",
  "Visa & documents":
    "Visa checklists, CIMEA vs DOV recognition, IELTS requirements, and VFS Global Dhaka submission steps.",
  Arriving:
    "First-week essentials in Italy: airport transfers, Permesso di Soggiorno, Codice Fiscale, and health registration.",
  "Living in Italy":
    "Daily student life: accommodation contracts, banking, SIM cards, regional transport, and part-time work rules.",
};

const ESSENTIAL_SLUGS = new Set([
  "application-requirements-documents",
  "student-visa",
  "declaration-of-value-dov",
  "scholarship-dsu",
  "offer-letter",
  "phd-in-italy",
]);

function getCardImage(g: Guide) {
  if (g.slug === "student-visa" || g.category === "Visa & documents") {
    return EDITORIAL_IMAGES.studentVisaDocuments;
  }
  if (g.slug === "scholarship-dsu") {
    return EDITORIAL_IMAGES.scholarshipFinancialPlanning;
  }
  if (g.slug === "phd-in-italy") {
    return EDITORIAL_IMAGES.universityResearch;
  }
  if (g.category === "Arriving") {
    return EDITORIAL_IMAGES.studentArrivalItaly;
  }
  if (g.category === "Living in Italy") {
    return EDITORIAL_IMAGES.studentLifeItaly;
  }
  return EDITORIAL_IMAGES.applicationWorkspace;
}

function GuidesIndexPage() {
  const [q, setQ] = useState("");
  const [activeCategory, setActiveCategory] = useState<FilterCategory>("All");

  const normalizedQuery = q.trim().toLowerCase();

  const filtered = useMemo(() => {
    return guides.filter((g) => {
      if (activeCategory !== "All" && g.category !== activeCategory) {
        return false;
      }
      if (normalizedQuery) {
        const text = `${g.title} ${g.summary} ${g.category} ${g.sections.map((s) => s.h).join(" ")}`.toLowerCase();
        return text.includes(normalizedQuery);
      }
      return true;
    });
  }, [activeCategory, normalizedQuery]);

  const essentialGuides = useMemo(
    () => guides.filter((g) => ESSENTIAL_SLUGS.has(g.slug)),
    []
  );

  const heroImg = EDITORIAL_IMAGES.admissionsConsultation;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111827]">
      {/* Editorial Hero */}
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D96B27]/25 bg-[#D96B27]/8 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#D96B27]">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Editorial Guide Library · {guides.length} Guides</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-[#111827] leading-[1.08]">
                Study in Italy Step-by-Step Guides
              </h1>
              <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
                Practical walkthroughs for Bangladeshi and international applicants: university admissions, CIMEA vs DOV recognition, MAECI &amp; VFS Dhaka visa rules, DSU scholarships, and settling in Italy.
              </p>

              {/* Key Consular Reminders */}
              <div className="grid gap-3 pt-2 sm:grid-cols-3 text-xs leading-relaxed">
                <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-3.5">
                  <strong className="block font-semibold text-[#111827]">
                    Bachelor&apos;s (12-Yr HSC)
                  </strong>
                  <p className="mt-1 text-slate-600">
                    Evaluated on High School GPA. The programme&apos;s call sets the language proof for admission.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-3.5">
                  <strong className="block font-semibold text-[#111827]">
                    Master&apos;s &amp; Dhaka Visa
                  </strong>
                  <p className="mt-1 text-slate-600">
                    Some universities accept MOI for admission, but the Embassy in Dhaka needs IELTS 6.0 (max. two years old) unless the university records language verification on Universitaly.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-3.5">
                  <strong className="block font-semibold text-[#111827]">
                    DOV or CIMEA
                  </strong>
                  <p className="mt-1 text-slate-600">
                    Both Declaration of Value (DOV) and CIMEA DiploMe statements are used for qualification recognition—check your university&apos;s rule.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 aspect-[16/10]">
                <img
                  src={heroImg.src}
                  srcSet={heroImg.srcSet}
                  sizes="(max-width: 1024px) 100vw, 480px"
                  width={heroImg.width}
                  height={heroImg.height}
                  alt={heroImg.alt}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Search & Category Filter Controls */}
        <section aria-label="Search and filter guides" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="relative w-full max-w-md">
              <label htmlFor="guides-search" className="sr-only">
                Search study in Italy guides
              </label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="guides-search"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search guides (visa, CIMEA, DOV, DSU, PhD...)"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm text-[#111827] placeholder:text-slate-400 focus:border-[#D96B27] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/20"
              />
            </div>

            <p className="text-xs text-slate-500">
              Showing <strong className="text-[#111827]">{filtered.length}</strong> of {guides.length} guides
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Guide categories">
            {(["All", ...guideCategories] as const).map((cat) => {
              const count =
                cat === "All"
                  ? guides.length
                  : guides.filter((g) => g.category === cat).length;
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  aria-pressed={active}
                  className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[#D96B27] text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-[#D96B27]/50 hover:text-[#111827]"
                  }`}
                >
                  {cat}{" "}
                  <span className={active ? "text-white/80" : "text-slate-400"}>
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Essential Guides Strip (shown when unfiltered) */}
        {activeCategory === "All" && !normalizedQuery && (
          <section aria-labelledby="essential-guides-heading" className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#D96B27]">
                  Starting Points
                </p>
                <h2
                  id="essential-guides-heading"
                  className="font-serif text-2xl sm:text-3xl font-semibold text-[#111827]"
                >
                  Essential Guides for Applicants
                </h2>
              </div>
              <Link
                to="/universities"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D96B27] hover:underline"
              >
                <Compass className="h-3.5 w-3.5" />
                Browse University Directory
              </Link>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {essentialGuides.map((g) => {
                const img = getCardImage(g);
                return (
                  <Link
                    key={g.slug}
                    to="/guides/$slug"
                    params={{ slug: g.slug }}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white flex flex-col justify-between hover:border-[#D96B27]/50 transition-colors"
                  >
                    <div>
                      <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100">
                        <img
                          src={img.smSrc}
                          alt={img.alt}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transform-none"
                        />
                      </div>
                      <div className="p-5 space-y-2">
                        <span className="inline-block rounded-md bg-[#FAF9F6] border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                          {g.category}
                        </span>
                        <h3 className="font-serif text-lg font-semibold text-[#111827] group-hover:text-[#D96B27] transition-colors leading-snug">
                          {g.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                          {g.summary}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs">
                      <span className="text-slate-500">
                        {g.sections.length} sections
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#D96B27]">
                        Read guide
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Filtered Guides Grouped by Category */}
        {filtered.length > 0 ? (
          <div className="space-y-12">
            {guideCategories.map((category) => {
              const categoryGuides = filtered.filter((g) => g.category === category);
              if (categoryGuides.length === 0) return null;
              const Icon = CATEGORY_ICONS[category] || BookOpen;
              const description = CATEGORY_DESCRIPTIONS[category] || "";

              return (
                <section
                  key={category}
                  aria-labelledby={`cat-${category.replace(/\s+/g, "-").toLowerCase()}`}
                  className="space-y-5"
                >
                  <div className="border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-5 w-5 text-[#D96B27]" />
                      <h2
                        id={`cat-${category.replace(/\s+/g, "-").toLowerCase()}`}
                        className="font-serif text-2xl font-semibold text-[#111827]"
                      >
                        {category}
                      </h2>
                      <span className="text-xs font-medium text-slate-500">
                        ({categoryGuides.length})
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                      {description}
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {categoryGuides.map((g) => (
                      <Link
                        key={g.slug}
                        to="/guides/$slug"
                        params={{ slug: g.slug }}
                        className="group rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between hover:border-[#D96B27]/50 transition-colors"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500">
                            <span>{g.category}</span>
                            <span>{g.sections.length} sections</span>
                          </div>
                          <h3 className="mt-2 font-serif text-lg font-semibold text-[#111827] group-hover:text-[#D96B27] transition-colors leading-snug">
                            {g.title}
                          </h3>
                          <p className="mt-2 text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                            {g.summary}
                          </p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#D96B27]">
                          <span>Open guide</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
            <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="font-serif text-xl font-semibold text-[#111827]">
              No matching guides found
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              No guides matched &ldquo;{q}&rdquo; in {activeCategory}. Try terms like &ldquo;visa&rdquo;, &ldquo;CIMEA&rdquo;, &ldquo;DOV&rdquo;, &ldquo;DSU&rdquo;, or &ldquo;PhD&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setQ("");
                setActiveCategory("All");
              }}
              className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D96B27] px-4 py-2 text-xs font-semibold text-white hover:bg-[#c05c1e]"
            >
              Reset filters
            </button>
          </div>
        )}

        {/* Consultation Footer Callout */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
              <ShieldCheck className="h-4 w-4" />
              <span>Application &amp; Visa Review</span>
            </div>
            <h2 className="font-serif text-xl font-semibold text-[#111827]">
              Need help checking your documents before applying?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Talk to an adviser about university shortlisting, CIMEA/DOV steps, or preparing your VFS Dhaka file.
            </p>
          </div>
          <Link
            to="/consultation"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#D96B27] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#c05c1e] transition-colors"
          >
            Talk to an adviser
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </div>
    </div>
  );
}
