import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { HeroCard, HeroPanel } from "@/components/HeroCard";
import { campusHeroMedia } from "@/lib/hero-media";
import {
  bySlug,
  universities,
  formatCgpaDisplay,
  formatEnglishDisplay,
} from "@/data/universities";
import { getUniversityImage, UNIVERSITY_IMAGES } from "@/data/university-images";
import { CampusVignette3D } from "@/components/CampusVignette3D";
import { callsQuery } from "@/lib/calls";
import { sortCalls, getLiveUniversityFee, resolveCanonicalUniversitySlug } from "@/lib/deadlines";
import { CallCard } from "@/components/CallCard";
import { Requirements } from "@/components/Requirements";
import {
  uniFacts,
  cityLife,
  FACTS_CHECKED_ON,
  type RentRangeObj,
  type PartTimeJobsObj,
} from "@/data/student-life";
import scholarships from "@/data/scholarships.json";
import { BookmarkButton } from "@/components/engagement";
import { useBookmarkedUniversities } from "@/hooks/useBookmarkedUniversities";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Coins,
  ExternalLink,
  GraduationCap,
  MapPin,
  ShieldCheck,
} from "@/components/Icons";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "programmes", label: "Programmes" },
  { id: "admission", label: "Admission" },
  { id: "fees", label: "Fees" },
  { id: "deadlines", label: "Deadlines" },
  { id: "scholarships", label: "Scholarships" },
  { id: "student-life", label: "Student Life" },
] as const;

export const Route = createFileRoute("/universities/$slug")({
  loader: async ({ params, context }) => {
    const u = bySlug(params.slug);
    if (!u) throw notFound();
    await context.queryClient.ensureQueryData(callsQuery);
    return { u };
  },
  head: ({ loaderData }) => {
    const u = loaderData?.u;
    if (!u) {
      return {
        meta: [{ title: "University Not Found – Euro-Bangla" }],
      };
    }
    const imgMeta = getUniversityImage(u.slug);
    const totalProgs = (u.bachelors?.length || 0) + (u.masters?.length || 0);
    const canonical = `https://it.alii.uk/universities/${u.slug}`;
    const desc = `${u.name} (${u.city}, ${u.region}): ${totalProgs} English-taught programmes, ${formatCgpaDisplay(u.cgpa)} Master's cutoff, ${formatEnglishDisplay(u.english)}, and DSU scholarship information.`;

    return {
      meta: [
        { title: `${u.name} – Admissions, Programmes & Fees | Euro-Bangla` },
        { name: "description", content: desc },
        { property: "og:title", content: `${u.name} – Study in Italy` },
        { property: "og:description", content: desc },
        { property: "og:url", content: canonical },
        { property: "og:type", content: "website" },
        ...(imgMeta?.campusImage
          ? [{ property: "og:image", content: imgMeta.campusImage }]
          : []),
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: UniversityDossierPage,
  notFoundComponent: UniversityNotFound,
});

function UniversityNotFound() {
  return (
    <div className="bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#D96B27]/25 bg-[#D96B27]/10 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#D96B27]">
          404 · University Not Found
        </span>
        <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827]">
          We could not find that Italian university
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed">
          The university URL may be mistyped or no longer listed. Browse all verified Italian public universities in our directory.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/universities"
            className="luxury-primary-cta inline-flex min-h-[44px] items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white"
          >
            <span>Browse All Universities</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#111827]/15 bg-[var(--surface)] px-5 py-3 text-sm font-bold text-[#111827] hover:border-[#D96B27]"
          >
            <span>Return Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

function UniversityDossierPage() {
  const { u } = Route.useLoaderData();
  const { data: calls = [] } = useSuspenseQuery(callsQuery);
  const { isBookmarked, toggleBookmark } = useBookmarkedUniversities();
  const [activeSection, setActiveSection] = useState<string>("overview");

  const img = getUniversityImage(u.slug);
  const facts = uniFacts(u.slug);
  const cityData = cityLife(u.city);
  const feeInfo = getLiveUniversityFee(u.slug, u.fee, calls);

  const bscCount = u.bachelors?.length || 0;
  const mscCount = u.masters?.length || 0;
  const phdCount = u.phd?.length || 0;

  const uniCalls = useMemo(() => {
    const matched = calls.filter(
      (c) =>
        resolveCanonicalUniversitySlug(c.university_slug) === u.slug ||
        (c.university_name ?? "").toLowerCase() === u.name.toLowerCase()
    );
    return sortCalls(matched);
  }, [calls, u.slug, u.name]);

  const regionalScholarships = useMemo(() => {
    return scholarships.filter(
      (s) =>
        s.university_slugs.includes(u.slug) ||
        s.region.toLowerCase() === u.region.toLowerCase()
    );
  }, [u.slug, u.region]);

  const relatedUniversities = useMemo(() => {
    const sameRegion = universities.filter(
      (other) => other.slug !== u.slug && other.region === u.region
    );
    const others = universities.filter(
      (other) => other.slug !== u.slug && other.region !== u.region
    );
    return [...sameRegion, ...others].slice(0, 3);
  }, [u.slug, u.region]);

  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (els.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: 0.05 }
    );

    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [u.slug]);

  function scrollToSection(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
  }

  const studyLevels = [
    bscCount > 0 ? `Bachelor's (${bscCount})` : null,
    mscCount > 0 ? `Master's (${mscCount})` : null,
    phdCount > 0 ? `PhD (${phdCount})` : null,
  ].filter(Boolean);

  return (
    <div className="bg-[var(--background)] text-[var(--foreground)] pb-24">
      {/* A. EDITORIAL HERO */}
      <HeroCard
        wide
        tone="paper"
        media={campusHeroMedia(img.campusImage, img.alt)}
        labelledBy="uni-hero-title"
        onImageError={(e) => {
          (e.target as HTMLImageElement).src = "/media/hero-poster.jpg";
        }}
      >
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-white/80">
            <Link to="/" className="hover:text-white font-medium transition-colors">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/universities" className="hover:text-white font-medium transition-colors">
              Universities
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-white truncate">{u.name}</span>
          </nav>

          <div className="mt-5">
            <div className="max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>
                    {u.city}, {u.region}
                  </span>
                </span>
                {facts?.founded != null && (
                  <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold text-white tabular-nums backdrop-blur-sm">
                    Founded {facts.founded}
                  </span>
                )}
              </div>

              <h1 id="uni-hero-title" className="font-display text-3xl sm:text-4xl lg:text-[3rem] font-extrabold tracking-[-0.025em] text-white leading-[1.06] text-balance break-words">
                {u.name}
              </h1>

              <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-[62ch]">
                {facts?.about
                  ? facts.about
                  : `Italian public state university in ${u.city}, ${u.region}, listing ${bscCount + mscCount} English-taught Bachelor's and Master's programmes${phdCount > 0 ? ` alongside ${phdCount} doctoral tracks` : ""}.`}
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <Link
                  to="/consultation"
                  className="luxury-primary-cta inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-bold text-white"
                >
                  <span>Request Admission Guidance</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <button
                  type="button"
                  onClick={() => scrollToSection("programmes")}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/40 bg-white px-5 py-2.5 text-xs sm:text-sm font-bold text-[var(--foreground)] [text-shadow:none] hover:text-[var(--primary-hover)] transition-colors cursor-pointer"
                >
                  <span className="tabular-nums">View Programmes ({bscCount + mscCount})</span>
                </button>

                <BookmarkButton
                  active={isBookmarked(u.slug)}
                  onToggle={() => toggleBookmark(u.slug)}
                  universityName={u.name}
                />
              </div>
            </div>

          </div>

          {/* Riva-inspired 4-column hairline KPI strip (verified dataset values only) */}
          <HeroPanel className="mt-7 !p-0"><dl className="grid grid-cols-2 divide-x divide-y divide-[var(--border-subtle)] md:grid-cols-4 md:divide-y-0">
            <div className="px-4 py-4 sm:px-5">
              <dt className="text-xs font-medium text-[var(--muted-foreground)]">Application Fee</dt>
              <dd className="mt-1 font-display text-base sm:text-lg font-extrabold text-[var(--foreground)] tabular-nums">
                {feeInfo.label}
              </dd>
            </div>
            <div className="px-4 py-4 sm:px-5">
              <dt className="text-xs font-medium text-[var(--muted-foreground)]">English Degrees</dt>
              <dd className="mt-1 font-display text-base sm:text-lg font-extrabold text-[var(--foreground)] tabular-nums">
                {bscCount + mscCount}
                {phdCount > 0 ? ` (+${phdCount} PhD)` : ""}
              </dd>
            </div>
            <div className="px-4 py-4 sm:px-5">
              <dt className="text-xs font-medium text-[var(--muted-foreground)]">Master&apos;s Cutoff</dt>
              <dd className="mt-1 font-display text-base sm:text-lg font-extrabold text-[var(--foreground)] tabular-nums">
                {formatCgpaDisplay(u.cgpa)}
              </dd>
            </div>
            <div className="px-4 py-4 sm:px-5">
              <dt className="text-xs font-medium text-[var(--muted-foreground)]">Tracked Calls</dt>
              <dd className="mt-1 font-display text-base sm:text-lg font-extrabold text-[var(--foreground)] tabular-nums">
                {uniCalls.length > 0 ? `${uniCalls.length} Published` : "Check Portal"}
              </dd>
            </div>
          </dl></HeroPanel>
      </HeroCard>

      {/* IN-PAGE SECTION NAVIGATION */}
      <nav
        aria-label="University dossier sections"
        className="sticky top-16 z-20 border-b border-[var(--border-subtle)] bg-[var(--background)]/95 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto no-scrollbar px-4 sm:px-6 lg:px-8 py-2.5">
          {SECTIONS.map((s) => {
            const active = activeSection === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => scrollToSection(s.id)}
                aria-current={active ? "true" : undefined}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)] ${
                  active
                    ? "bg-[var(--foreground)] text-white"
                    : "text-[var(--muted-foreground)] hover:bg-black/5 hover:text-[var(--foreground)]"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 space-y-10 sm:space-y-12">
        {/* B & C. OVERVIEW & QUICK FACTS */}
        <section id="overview" className="scroll-mt-28 grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-6 sm:p-8 lg:col-span-8">
            <div className="xl:grid xl:grid-cols-12 xl:items-center xl:gap-8">
              <div className="xl:col-span-7">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#D96B27]">
                Institution Overview
              </span>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-[#111827]">
                Academic Profile &amp; Verified Facts
              </h2>

              <dl className="mt-6 grid gap-4 sm:grid-cols-2 border-t border-[#111827]/8 pt-5 text-sm">
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#4B5563]">Institution Type</dt>
                  <dd className="mt-1 font-semibold text-[#111827]">Italian Public State University</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#4B5563]">Location</dt>
                  <dd className="mt-1 font-semibold text-[#111827]">
                    {u.city}, {u.region}, Italy
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#4B5563]">Study Levels Listed</dt>
                  <dd className="mt-1 font-semibold text-[#111827]">
                    {studyLevels.length > 0 ? studyLevels.join(" · ") : "Check official portal"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#4B5563]">Application Fee</dt>
                  <dd className="mt-1 font-semibold text-[#111827]">{feeInfo.label}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#4B5563]">Master&apos;s CGPA Cutoff</dt>
                  <dd className="mt-1 font-semibold text-[#111827]">{formatCgpaDisplay(u.cgpa)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#4B5563]">Language Proof</dt>
                  <dd className="mt-1 font-semibold text-[#111827]">{formatEnglishDisplay(u.english)}</dd>
                </div>
              </dl>
              </div>
              {/* T19: shared editorial vignette (an illustration, captioned as such; no university-specific architecture) */}
              <CampusVignette3D
                universityName={u.name}
                photoCaption={UNIVERSITY_IMAGES[u.slug]?.caption}
                className="mx-auto mt-6 w-full max-w-[22rem] xl:col-span-5 xl:mt-0 xl:max-w-none"
              />
            </div>
          </div>

          {/* Official Links Card */}
          <div className="rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-6 sm:p-7 lg:col-span-4 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#D96B27]">
                <Building2 className="h-3.5 w-3.5" />
                <span>Official Portals</span>
              </span>
              <h3 className="mt-1.5 font-display text-lg font-extrabold text-[#111827]">
                Verified University Links
              </h3>
              <div className="mt-4 space-y-2.5 text-xs">
                {u.website && (
                  <a
                    href={u.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-[#111827]/10 bg-[var(--background)] px-3.5 py-2.5 font-bold text-[#111827] hover:border-[#D96B27] hover:text-[#D96B27] transition-colors"
                  >
                    <span>Official University Website</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {facts?.intl_office_url && (
                  <a
                    href={facts.intl_office_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-[#111827]/10 bg-[var(--background)] px-3.5 py-2.5 font-bold text-[#111827] hover:border-[#D96B27] hover:text-[#D96B27] transition-colors"
                  >
                    <span>International Admissions Office</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {facts?.housing_url && (
                  <a
                    href={facts.housing_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-[#111827]/10 bg-[var(--background)] px-3.5 py-2.5 font-bold text-[#111827] hover:border-[#D96B27] hover:text-[#D96B27] transition-colors"
                  >
                    <span>Student Housing Portal</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            <p className="mt-5 text-[11px] text-[#4B5563]">
              Research checked against official sources ({FACTS_CHECKED_ON}).
            </p>
          </div>
        </section>

        {/* D. PROGRAMMES AND COURSES */}
        <section id="programmes" className="scroll-mt-28 rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-6 sm:p-8">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#D96B27]">
            Academic Offerings
          </span>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-[#111827]">
            English-Taught Programmes at {u.name}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563]">
            Programmes listed below reflect the verified university dataset. Confirm exact module syllabi on the university portal.
          </p>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <ProgrammeGroup title="Bachelor's (Laurea Triennale)" items={u.bachelors ?? []} emptyLabel="No Bachelor's programmes currently listed in dataset." />
            <ProgrammeGroup title="Master's (Laurea Magistrale)" items={u.masters ?? []} emptyLabel="No Master's programmes currently listed in dataset." />
            <ProgrammeGroup title="PhD (Dottorato di Ricerca)" items={u.phd ?? []} emptyLabel="No PhD tracks listed in dataset; check the university doctoral call portal." />
          </div>
        </section>

        {/* E. ADMISSION REQUIREMENTS */}
        <div id="admission" className="scroll-mt-28">
          <Requirements slug={u.slug} cgpa={u.cgpa} english={u.english} />
        </div>

        {/* F. APPLICATION FEES & TUITION */}
        <section id="fees" className="scroll-mt-28 rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-6 sm:p-8">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#D96B27]">
            Cost Transparency
          </span>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-[#111827]">
            Application Fees, Tuition &amp; DSU Distinction
          </h2>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[#111827]/10 bg-[var(--background)] p-5">
              <p className="text-xs font-extrabold uppercase tracking-wide text-[#D96B27]">
                1. Application Fee
              </p>
              <p className="mt-2 text-lg font-extrabold text-[#111827]">{feeInfo.label}</p>
              <p className="mt-1.5 text-xs text-[#4B5563] leading-relaxed">
                This covers submitting your admission application. A €0 application fee does not mean annual university tuition is automatically free.
              </p>
            </div>

            <div className="rounded-xl border border-[#111827]/10 bg-[var(--background)] p-5">
              <p className="text-xs font-extrabold uppercase tracking-wide text-[#111827]">
                2. Annual Tuition &amp; Regional Tax
              </p>
              <p className="mt-2 text-lg font-extrabold text-[#111827]">ISEE-Based Public Brackets</p>
              <p className="mt-1.5 text-xs text-[#4B5563] leading-relaxed">
                Italian public universities calculate tuition from verified family income (ISEE Parificato) plus a mandatory regional student tax (typically ~€140–€176/year).
              </p>
            </div>

            <div className="rounded-xl border border-[#111827]/10 bg-[var(--background)] p-5">
              <p className="text-xs font-extrabold uppercase tracking-wide text-[#065F46]">
                3. Regional DSU Tuition Waiver
              </p>
              <p className="mt-2 text-lg font-extrabold text-[#111827]">Need-Based Assessment</p>
              <p className="mt-1.5 text-xs text-[#4B5563] leading-relaxed">
                Tuition waivers and living stipends require a separate regional DSU application and verified ISEE Parificato documentation; awards are never automatic.
              </p>
            </div>
          </div>
        </section>

        {/* G. APPLICATION DEADLINES */}
        <section id="deadlines" className="scroll-mt-28">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#D96B27]">
                <Calendar className="h-3.5 w-3.5" />
                <span>Tracked Intake Calls</span>
              </span>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-[#111827]">
                Admission Deadlines for {u.name}
              </h2>
            </div>
            <Link
              to="/deadlines"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs sm:text-sm font-bold text-[#D96B27] hover:underline"
            >
              <span>Explore All Deadlines</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {uniCalls.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-6 text-sm text-[#4B5563]">
              No active intake call records are currently published for {u.name} in the synchronized call feed. Check the{" "}
              <Link to="/deadlines" className="font-bold text-[#D96B27] hover:underline">
                Deadlines Tracker
              </Link>{" "}
              or the university&apos;s official admissions portal for updates.
            </div>
          ) : (
            <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {uniCalls.map((c) => (
                <CallCard key={c.id} call={c} />
              ))}
            </div>
          )}
        </section>

        {/* H. SCHOLARSHIPS & DSU */}
        <section id="scholarships" className="scroll-mt-28 rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-6 sm:p-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#065F46]">
                <Coins className="h-3.5 w-3.5" />
                <span>Regional DSU Body ({u.region})</span>
              </span>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-[#111827]">
                Regional Scholarship &amp; Welfare Support
              </h2>
            </div>
            <Link
              to="/scholarships"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs sm:text-sm font-bold text-[#D96B27] hover:underline"
            >
              <span>All Regional DSU Portals</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {regionalScholarships.length === 0 ? (
            <p className="mt-4 text-sm text-[#4B5563]">
              No specific regional DSU record is matched in the dataset for {u.name}. Visit{" "}
              <Link to="/scholarships" className="font-bold text-[#D96B27] hover:underline">
                Regional DSU Scholarships
              </Link>{" "}
              for national guidance.
            </p>
          ) : (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {regionalScholarships.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-[#111827]/10 bg-[var(--background)] p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-extrabold text-[#111827]">
                      {s.agency} ({s.region})
                    </h3>
                    <a
                      href={s.portal_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#D96B27] hover:underline"
                    >
                      <span>Portal</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <p className="text-xs font-semibold text-[#4B5563]">
                    Typical window: {s.open_date} to {s.close_date}
                  </p>
                  <p className="text-xs text-[#4B5563] leading-relaxed">{s.notes}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* I. CITY & STUDENT LIFE */}
        <section id="student-life" className="scroll-mt-28 rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-6 sm:p-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#D96B27]">
                Living in {u.city}
              </span>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-[#111827]">
                City &amp; Student Life
              </h2>
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-bold text-[#D96B27]">
              <Link to="/cities" className="hover:underline">
                City Guides
              </Link>
              <Link to="/cost-calculator" className="hover:underline">
                Cost Calculator
              </Link>
              <Link to="/guides" className="hover:underline">
                Student Guides
              </Link>
            </div>
          </div>

          {!cityData ? (
            <p className="mt-4 text-sm text-[#4B5563]">
              Detailed city living metrics for {u.city} are not yet published in our local dataset. Use the{" "}
              <Link to="/cost-calculator" className="font-bold text-[#D96B27] hover:underline">
                Cost Calculator
              </Link>{" "}
              or{" "}
              <Link to="/cities" className="font-bold text-[#D96B27] hover:underline">
                Italian Cities directory
              </Link>{" "}
              for regional estimates.
            </p>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {cityData.transit && (
                <div className="rounded-xl border border-[#111827]/10 bg-[var(--background)] p-5 space-y-1.5">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#D96B27]">
                    Local Transit
                  </p>
                  <p className="text-sm font-bold text-[#111827]">
                    {cityData.transit.operator || "City Public Transit"}
                  </p>
                  {cityData.transit.student_pass && (
                    <p className="text-xs text-[#4B5563]">{cityData.transit.student_pass}</p>
                  )}
                </div>
              )}

              {cityData.rent_range && (
                <div className="rounded-xl border border-[#111827]/10 bg-[var(--background)] p-5 space-y-1.5">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#D96B27]">
                    Student Rent Range
                  </p>
                  {typeof cityData.rent_range === "string" ? (
                    <p className="text-xs text-[#4B5563]">{cityData.rent_range}</p>
                  ) : (
                    <ul className="space-y-1 text-xs text-[#4B5563]">
                      {(cityData.rent_range as RentRangeObj).shared_room && (
                        <li>Shared: {(cityData.rent_range as RentRangeObj).shared_room}</li>
                      )}
                      {(cityData.rent_range as RentRangeObj).single_room && (
                        <li>Single: {(cityData.rent_range as RentRangeObj).single_room}</li>
                      )}
                      {(cityData.rent_range as RentRangeObj).studio_apartment && (
                        <li>Studio: {(cityData.rent_range as RentRangeObj).studio_apartment}</li>
                      )}
                    </ul>
                  )}
                </div>
              )}

              {cityData.part_time_jobs && (
                <div className="rounded-xl border border-[#111827]/10 bg-[var(--background)] p-5 space-y-1.5">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#D96B27]">
                    Part-Time Work Rules
                  </p>
                  {typeof cityData.part_time_jobs === "string" ? (
                    <p className="text-xs text-[#4B5563]">{cityData.part_time_jobs}</p>
                  ) : (
                    <div className="space-y-1 text-xs text-[#4B5563]">
                      {(cityData.part_time_jobs as PartTimeJobsObj).legal_hours && (
                        <p className="font-semibold text-[#111827]">
                          {(cityData.part_time_jobs as PartTimeJobsObj).legal_hours}
                        </p>
                      )}
                      {(cityData.part_time_jobs as PartTimeJobsObj).hourly_wage && (
                        <p>{(cityData.part_time_jobs as PartTimeJobsObj).hourly_wage}</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* RELATED UNIVERSITIES NAVIGATION */}
        {relatedUniversities.length > 0 && (
          <section aria-label="Related Italian universities" className="pt-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)]">
                  Explore More Italian Public Universities
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[var(--muted-foreground)]">
                  Compare other state campuses in {u.region} and across Italy.
                </p>
              </div>
              <Link
                to="/universities"
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs sm:text-sm font-bold text-[var(--primary-hover)] hover:underline"
              >
                <span>Browse all {universities.length} universities</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-3">
              {relatedUniversities.map((rel) => {
                const relImg = getUniversityImage(rel.slug);
                const relFee = getLiveUniversityFee(rel.slug, rel.fee, calls);
                const relCount = (rel.bachelors?.length || 0) + (rel.masters?.length || 0);
                return (
                  <Link
                    key={rel.slug}
                    to="/universities/$slug"
                    params={{ slug: rel.slug }}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] transition-[box-shadow,border-color] duration-200 hover:border-[var(--border-strong)] hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-[var(--surface-subtle)]">
                      <img
                        src={relImg.campusImage}
                        alt={relImg.alt}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/media/hero-poster.jpg";
                        }}
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <p className="text-xs font-medium text-[var(--muted-foreground)]">
                          {rel.city}, {rel.region}
                        </p>
                        <h3 className="mt-1 font-display text-base font-extrabold text-[var(--foreground)] group-hover:text-[var(--primary-hover)] transition-colors">
                          {rel.name}
                        </h3>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                        <span className="font-semibold text-[var(--muted-foreground)] tabular-nums">
                          {relFee.label} · {relCount} degrees
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 font-bold text-[var(--primary-hover)]">
                          <span>View</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* J. HOW TO APPLY / FINAL CTA */}
        <section className="rounded-3xl border border-[#111827]/10 bg-[#111827] p-7 sm:p-10 text-white">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#D96B27]">
                <ShieldCheck className="h-4 w-4" />
                <span>Next Steps</span>
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                Ready to plan your application to {u.name}?
              </h2>
              <ul className="space-y-2 pt-2 text-xs sm:text-sm text-white/80">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                  <span>Check your academic eligibility and 12-year schooling status</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                  <span>Confirm open intake rounds and DSU scholarship timelines</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                  <span>Talk to an adviser about CIMEA, Universitaly &amp; your Dhaka VFS file</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-5 flex flex-wrap gap-3 lg:justify-end">
              <Link
                to="/eligibility"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-xs sm:text-sm font-bold text-white hover:bg-white/20 transition-colors"
              >
                <span>Check Eligibility</span>
              </Link>
              <Link
                to="/consultation"
                className="luxury-primary-cta inline-flex min-h-[44px] items-center gap-2 rounded-xl px-6 py-3 text-xs sm:text-sm font-bold text-white"
              >
                <GraduationCap className="h-4 w-4" />
                <span>Request Consultation</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function ProgrammeGroup({
  title,
  items,
  emptyLabel,
}: {
  title: string;
  items: string[];
  emptyLabel: string;
}) {
  return (
    <div className="rounded-xl border border-[#111827]/10 bg-[var(--background)] p-5">
      <div className="flex items-center justify-between gap-2 border-b border-[#111827]/8 pb-3">
        <h3 className="font-display text-sm font-extrabold text-[#111827]">{title}</h3>
        <span className="rounded-full bg-[#111827]/8 px-2.5 py-0.5 text-[11px] font-bold text-[#111827] tabular-nums">
          {items.length}
        </span>
      </div>
      {items.length === 0 ? (
        <p className="mt-3 text-xs text-[#4B5563] leading-relaxed">{emptyLabel}</p>
      ) : (
        <ul className="mt-3 space-y-1.5 text-xs text-[#111827]">
          {items.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#D96B27] shrink-0" />
              <span className="leading-snug">{item}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
