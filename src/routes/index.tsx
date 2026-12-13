import { useEffect, useState, type ReactNode } from "react";
import { ConsultationForm } from "@/components/Consultation";
import { createFileRoute, Link } from "@tanstack/react-router";
import { buildFaqPageJsonLd } from "@/data/faq";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ScrollHero } from "@/components/ScrollHero";
import { UniversityPhotoCard } from "@/components/ui/university-photo-card";
import { PageContainer, PageSection, StatusBadge } from "@/components/ui/primitives";
import { ScrollReveal, ScrollStaggerGroup, ScrollStaggerItem } from "@/components/motion";
import { EDITORIAL_IMAGES } from "@/data/editorial-assets";
import { allSubjects, universities } from "@/data/universities";
import scholarships from "@/data/scholarships.json";
import { UNIVERSITY_IMAGES } from "@/data/university-images";
import { guides } from "@/data/guides";
import { callsQuery } from "@/lib/calls";
import { cmsConfigQuery, DEFAULT_CMS_CONFIG } from "@/lib/cms-store";
import { classifyDeadline, sortCalls, getLiveUniversityFee } from "@/lib/deadlines";
import { CallCard } from "@/components/CallCard";
import { HomeFaq, StudyLevels } from "@/components/HomeExtras";
import { MapPin, ArrowRight, Zap, Search, Wallet, CheckCircle2, BookOpen } from "@/components/Icons";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Study in Italy – Admissions & Scholarships | Euro-Bangla" },
      {
        name: "description",
        content:
          "Official guide to study in Italy: compare 47 public universities, live admission deadlines, up to 100% DSU tuition waiver & annual stipend (based on regional ISEE eligibility), and visa requirements.",
      },
      { property: "og:title", content: "Study in Italy Admissions Guide | Euro-Bangla" },
      {
        property: "og:description",
        content:
          "Compare 47 Italian public universities, live admission deadlines, DSU scholarships, CEnT-S seat tracker and student visa guidance.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(buildFaqPageJsonLd()),
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(callsQuery),
  component: Index,
});

const JOURNEY_STEPS = [
  { step: "01", title: "Eligibility Check", desc: "Verify 12-yr schooling GPA / CGPA & credits", to: "/eligibility" },
  { step: "02", title: "CIMEA / DOV", desc: "Degree comparability & consular attestation", to: "/guides/declaration-of-value-dov" },
  { step: "03", title: "Universitaly", desc: "Official pre-enrollment & portal dossier", to: "/checklist" },
  { step: "04", title: "DSU Scholarship", desc: "100% tuition waiver & €7.5k–€8.5k grant", to: "/scholarships" },
  { step: "05", title: "CEnT-S & Visa", desc: "Exam seats, IELTS 6.0 & Dhaka VFS file", to: "/cents-seat-tracker" },
  { step: "06", title: "Arrival & Guides", desc: "Codice Fiscale, housing & residence permit", to: "/guides" },
] as const;

const FEATURED_SLUGS = ["padova", "bologna", "sapienza", "polimi"] as const;
const QUICK_CAMPUS_SLUGS = ["florence", "pisa", "turin", "milan"] as const;

const STUDENT_LIFE_STORIES = [
  {
    title: "Historic Public Campuses",
    desc: "Study in centuries-old state universities with English-taught curricula and income-based tuition.",
    image: EDITORIAL_IMAGES.campusLifeOutdoor,
    to: "/universities",
    cta: "Browse Campuses",
  },
  {
    title: "Student Accommodation",
    desc: "Compare regional DSU dormitories, shared apartments, and realistic monthly living budgets.",
    image: EDITORIAL_IMAGES.studentAccommodation,
    to: "/cost-calculator",
    cta: "Estimate Living Costs",
  },
  {
    title: "Life Across Italian Towns",
    desc: "Explore student-friendly cities from Bologna and Padua to Turin, Florence, Pisa, and Rome.",
    image: EDITORIAL_IMAGES.italianTownSunset,
    to: "/cities",
    cta: "Explore Italian Cities",
  },
  {
    title: "Transport, Food & Settlement",
    desc: "Navigate regional trains, student transit passes, university canteens, and Permesso setup.",
    image: EDITORIAL_IMAGES.studentTransport,
    to: "/guides",
    cta: "Read Arrival Guides",
  },
] as const;

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus-ring)]";

/** Phones: one swipeable row with the next card peeking; sm+: a regular grid. */
const swipeRow =
  "-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:thin] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4";
const swipeItem = "w-[82%] shrink-0 snap-start sm:w-auto";

const cardLift =
  "transition-[transform,border-color,box-shadow] duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--border-strong)] [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-soft";

/** Numbered chapter header (Riva/Quietude pattern): kicker + title left, explanation and link right. */
function Chapter({
  id,
  index,
  kicker,
  title,
  description,
  action,
}: {
  id: string;
  index: string;
  kicker: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
      <div className="lg:col-span-7">
        <p className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--primary-text)]">
          <span className="tabular-nums">{index}</span>
          <span aria-hidden="true" className="h-px w-6 bg-[var(--primary)]" />
          <span>{kicker}</span>
        </p>
        <h2
          id={id}
          className="mt-3 font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.025em] text-[var(--foreground)] text-balance sm:text-4xl"
        >
          {title}
        </h2>
      </div>
      {(description || action) && (
        <div className="lg:col-span-5 lg:pb-1">
          {description && <p className="text-sm leading-relaxed text-[var(--muted-foreground)] sm:text-base">{description}</p>}
          {action && <div className="mt-3">{action}</div>}
        </div>
      )}
    </div>
  );
}

function ChapterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to as never}
      className={`inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--primary-text)] underline-offset-4 hover:underline ${focusRing}`}
    >
      <span>{children}</span>
      <ArrowRight aria-hidden="true" className="h-4 w-4" />
    </Link>
  );
}

const TOOLS = [
  {
    to: "/cents-seat-tracker",
    icon: Zap,
    title: "CEnT-S & TOLC seat tracker",
    desc: "Monitor @CASA and in-person exam seats, with optional WhatsApp alerts when seats open.",
    cta: "Track exam seats",
  },
  {
    to: "/finder",
    icon: Search,
    title: "Course finder",
    desc: "Filter English-taught programmes by GPA, IELTS and study stream.",
    cta: "Find programmes",
  },
  {
    to: "/cost-calculator",
    icon: Wallet,
    title: "Cost calculator",
    desc: "Simulate rent, food, tuition and DSU net cost across Italian cities.",
    cta: "Calculate budget",
  },
  {
    to: "/map",
    icon: MapPin,
    title: "Interactive Italy map",
    desc: "Explore public campuses by region and living-cost tier.",
    cta: "Open campus map",
  },
] as const;

function Index() {
  const { data } = useSuspenseQuery(callsQuery);
  const { data: cmsData } = useQuery(cmsConfigQuery);
  const cms = cmsData ?? DEFAULT_CMS_CONFIG;

  const sorted = sortCalls(data);

  // Canonical deadline status counts derived solely from src/lib/deadlines.ts
  const openCount = data.filter((c) => {
    const cat = classifyDeadline(c);
    return cat === "open" || cat === "closing_soon";
  }).length;
  const closingSoonCount = data.filter((c) => classifyDeadline(c) === "closing_soon").length;

  // Every figure below is counted from project data at render time.
  const programmeCount = allSubjects().length;
  const dsuRegions = new Set((scholarships as { region: string }[]).map((s) => s.region)).size;
  const facts = [
    { to: "/universities", value: universities.length, label: "Public universities", note: "with their own dossier pages" },
    { to: "/subjects", value: programmeCount, label: "English-taught programmes", note: "Bachelor's, Master's and PhD" },
    {
      to: "/deadlines",
      value: openCount,
      label: "Rounds open now",
      note: `of ${data.length} tracked${closingSoonCount > 0 ? ` · ${closingSoonCount} closing soon` : ""}`,
    },
    { to: "/scholarships", value: scholarships.length, label: "Regional DSU agencies", note: `across ${dsuRegions} regions` },
  ];

  const featuredUniversities = FEATURED_SLUGS.map((slug) => universities.find((u) => u.slug === slug)).filter(
    (u): u is NonNullable<typeof u> => Boolean(u)
  );

  const quickCampuses = QUICK_CAMPUS_SLUGS.map((slug) => universities.find((u) => u.slug === slug)).filter(
    (u): u is NonNullable<typeof u> => Boolean(u)
  );

  return (
    <div className="bg-[var(--background)] text-[var(--foreground)]">
      {/* HERO + COMPACT UPCOMING-DEADLINE HIGHLIGHT (unchanged) */}
      <ScrollHero
        calls={data}
        openCount={openCount}
        closingSoonCount={closingSoonCount}
        badgeText={cms.homepageHero.badgeText}
        headline={cms.homepageHero.headline}
        subheadline={cms.homepageHero.subheadline}
        primaryCtaText="Explore Universities"
      />

      {/* FACTS BAND — real counts, each one a way in */}
      <section aria-label="Study in Italy at a glance" className="border-y border-[var(--border-subtle)] bg-[var(--surface)]">
        <PageContainer>
          <dl className="grid grid-cols-2 lg:grid-cols-4">
            {facts.map((f, i) => (
              <div
                key={f.label}
                className={`border-[var(--border-subtle)] ${i % 2 === 1 ? "border-l" : ""} ${i >= 2 ? "border-t lg:border-t-0" : ""} ${
                  i === 2 ? "lg:border-l" : ""
                }`}
              >
                <Link
                  to={f.to as never}
                  className={`group flex h-full flex-col-reverse justify-end px-4 py-5 transition-colors hover:bg-[var(--surface-subtle)] sm:px-6 sm:py-6 ${focusRing}`}
                >
                  <dt className="mt-1.5 text-sm font-bold text-[var(--foreground)]">
                    {f.label}
                    <span className="mt-0.5 block text-xs font-medium leading-snug text-[var(--muted-foreground)]">{f.note}</span>
                  </dt>
                  <dd className="flex items-baseline gap-2 font-display text-3xl font-extrabold tabular-nums tracking-[-0.02em] text-[var(--foreground)] sm:text-[2.5rem]">
                    {f.value}
                    <ArrowRight
                      aria-hidden="true"
                      className="h-4 w-4 text-[var(--primary-text)] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                    />
                  </dd>
                </Link>
              </div>
            ))}
          </dl>
        </PageContainer>
      </section>

      {/* 01 UNIVERSITIES */}
      <PageSection surface="canvas" aria-labelledby="home-universities">
        <PageContainer>
          <Chapter
            id="home-universities"
            index="01"
            kicker="Universities"
            title="Start with a public university"
            description="DSU-eligible state universities teaching Bachelor's and Master's degrees in English. Each page lists published fees, requirements and calls."
            action={<ChapterLink to="/universities">View all {universities.length} universities</ChapterLink>}
          />

          <ScrollStaggerGroup className={`mt-8 ${swipeRow}`}>
            {featuredUniversities.map((u) => {
              const imgMeta = UNIVERSITY_IMAGES[u.slug];
              const feeInfo = getLiveUniversityFee(u.slug, u.fee, data);
              return (
                <ScrollStaggerItem key={u.slug} className={swipeItem}>
                  <UniversityPhotoCard
                    slug={u.slug}
                    name={u.name}
                    city={u.city}
                    region={u.region}
                    {...(imgMeta?.campusImage ? { imageSrc: imgMeta.campusImage } : {})}
                    feeLabel={feeInfo.label}
                  />
                </ScrollStaggerItem>
              );
            })}
          </ScrollStaggerGroup>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <span className="text-sm font-semibold text-[var(--muted-foreground)]">Also popular:</span>
            <ul className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {quickCampuses.map((u) => (
                <li key={u.slug}>
                  <Link
                    to="/universities/$slug"
                    params={{ slug: u.slug }}
                    className={`inline-flex min-h-11 w-full items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-bold text-[var(--foreground)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary-text)] ${focusRing}`}
                  >
                    <span className="truncate">{u.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </PageContainer>
      </PageSection>

      {/* 02 DEADLINES — the three most urgent rounds; the full tool lives on /deadlines */}
      <PageSection surface="white" bordered aria-labelledby="home-deadlines">
        <PageContainer>
          <Chapter
            id="home-deadlines"
            index="02"
            kicker="Application rounds"
            title="Apply before the round closes"
            description={`${openCount} of ${data.length} tracked rounds are open now${
              closingSoonCount > 0 ? `, ${closingSoonCount} closing within 15 days` : ""
            }. Sorted by urgency, with fees and official portals.`}
            action={<ChapterLink to="/deadlines">See all {data.length} rounds</ChapterLink>}
          />

          <ScrollStaggerGroup className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.slice(0, 3).map((c) => (
              <ScrollStaggerItem key={c.id}>
                <CallCard call={c} />
              </ScrollStaggerItem>
            ))}
          </ScrollStaggerGroup>
        </PageContainer>
      </PageSection>

      {/* 03 STUDY LEVELS */}
      <PageSection surface="canvas" bordered aria-labelledby="home-levels">
        <PageContainer>
          <Chapter
            id="home-levels"
            index="03"
            kicker="Study levels"
            title="Know the entry rules for your level"
            description="Entry qualifications, language requirements and funding differ for Bachelor's, Master's and PhD applicants."
          />
          <div className="mt-8">
            <StudyLevels />
          </div>
        </PageContainer>
      </PageSection>

      {/* 04 SIX STEPS */}
      <PageSection surface="white" bordered>
        <PageContainer>
          <p className="mb-5 flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--primary-text)]">
            <span className="tabular-nums">04</span>
            <span aria-hidden="true" className="h-px w-6 bg-[var(--primary)]" />
            <span>Your route</span>
          </p>
          <ScrollReveal>
            <JourneyShowcaseSection />
          </ScrollReveal>
        </PageContainer>
      </PageSection>

      {/* 05 FUNDING & COSTS */}
      <PageSection surface="canvas" bordered aria-labelledby="home-funding">
        <PageContainer>
          <Chapter id="home-funding" index="05" kicker="Funding & costs" title="Plan how you will pay for it" />
          <ScrollReveal>
            <div className="mt-8 grid overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] lg:grid-cols-12">
              <div className="relative min-h-[220px] lg:col-span-6 lg:min-h-[360px]">
                <img
                  src={EDITORIAL_IMAGES.scholarshipFinancialPlanning.src}
                  srcSet={EDITORIAL_IMAGES.scholarshipFinancialPlanning.srcSet}
                  sizes="(max-width: 1024px) 100vw, 600px"
                  width={EDITORIAL_IMAGES.scholarshipFinancialPlanning.width}
                  height={EDITORIAL_IMAGES.scholarshipFinancialPlanning.height}
                  alt={EDITORIAL_IMAGES.scholarshipFinancialPlanning.alt}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-6">
                <StatusBadge tone="open" className="w-fit">
                  DSU regional welfare grants · ISEE Parificato
                </StatusBadge>
                <h3 className="mt-4 font-display text-2xl font-extrabold leading-tight tracking-[-0.02em] text-[var(--foreground)] sm:text-3xl">
                  Regional DSU scholarships &amp; tuition waivers
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted-foreground)] sm:text-base">
                  Italian regional welfare agencies (ESU Veneto, ER.GO, DSU Toscana, EDISU Piemonte, LazioDiSCo) offer need-based grants based on ISEE Parificato family income evaluation—covering tuition waivers, canteen access, and accommodation or stipend support subject to regional eligibility.
                </p>
                <p className="mt-3 text-sm font-semibold text-[var(--foreground)]">
                  {scholarships.length} regional agencies listed, across {dsuRegions} regions.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to="/scholarships"
                    className={`luxury-primary-cta inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white ${focusRing}`}
                  >
                    <span>Explore Regional DSU Portals</span>
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/cost-calculator"
                    className={`luxury-secondary-cta inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold ${focusRing}`}
                  >
                    <span>Simulate DSU Budget</span>
                  </Link>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </PageContainer>
      </PageSection>

      {/* 06 STUDENT LIFE */}
      <PageSection surface="white" bordered aria-labelledby="home-life">
        <PageContainer>
          <Chapter
            id="home-life"
            index="06"
            kicker="Student life"
            title="Picture your days in Italy"
            description="From university dorms and regional trains to Italian cities and arrival paperwork."
            action={<ChapterLink to="/cities">Explore city guides</ChapterLink>}
          />

          <div className={`mt-8 ${swipeRow}`}>
            {STUDENT_LIFE_STORIES.map((story) => (
              <Link
                key={story.title}
                to={story.to as never}
                className={`group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--background)] ${swipeItem} ${cardLift} ${focusRing}`}
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--surface-subtle)]">
                  <img
                    src={story.image.src}
                    srcSet={story.image.srcSet}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 290px"
                    width={story.image.width}
                    height={story.image.height}
                    alt={story.image.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3 className="font-display text-base font-bold text-[var(--foreground)] transition-colors group-hover:text-[var(--primary-text)]">
                      {story.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted-foreground)]">{story.desc}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[var(--primary-text)]">
                    <span>{story.cta}</span>
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </PageContainer>
      </PageSection>

      {/* 07 TOOLS & GUIDES */}
      <PageSection surface="canvas" bordered aria-labelledby="home-tools">
        <PageContainer>
          <Chapter
            id="home-tools"
            index="07"
            kicker="Tools & guides"
            title="Do the groundwork yourself"
            description="Free tools built on the same university and deadline data, plus step-by-step guides for each stage."
          />

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.to}
                  to={tool.to as never}
                  className={`group flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 ${cardLift} ${focusRing}`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-text)]">
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-[var(--foreground)] transition-colors group-hover:text-[var(--primary-text)]">
                    {tool.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted-foreground)]">{tool.desc}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-bold text-[var(--primary-text)]">
                    <span>{tool.cta}</span>
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="mt-12 flex flex-wrap items-end justify-between gap-3">
            <h3 className="font-display text-xl font-extrabold text-[var(--foreground)]">Step-by-step guides</h3>
            <ChapterLink to="/guides">View all {guides.length} guides</ChapterLink>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {guides.slice(0, 3).map((g) => (
              <Link
                key={g.slug}
                to="/guides/$slug"
                params={{ slug: g.slug }}
                className={`group flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 ${cardLift} ${focusRing}`}
              >
                <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--primary-text)]">
                    <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>{g.category}</span>
                  </span>
                  <span className="tabular-nums">{g.sections.length} sections</span>
                </div>
                <h4 className="mt-2.5 font-display text-base font-bold leading-snug text-[var(--foreground)] transition-colors group-hover:text-[var(--primary-text)]">
                  {g.title}
                </h4>
                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--muted-foreground)]">{g.summary}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-bold text-[var(--primary-text)]">
                  <span>Read guide</span>
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </PageContainer>
      </PageSection>

      {/* 08 STUDENTS & ANSWERS — proof and objections right before the ask */}
      <PageSection surface="white" bordered aria-labelledby="home-answers">
        <PageContainer>
          <Chapter
            id="home-answers"
            index="08"
            kicker="Students & answers"
            title="Questions students ask before applying"
          />
          <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-start">
            <div className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--background)] lg:col-span-5 lg:sticky lg:top-28">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--surface-subtle)]">
                <img
                  src={EDITORIAL_IMAGES.graduationSuccess.src}
                  srcSet={EDITORIAL_IMAGES.graduationSuccess.srcSet}
                  sizes="(max-width: 1024px) 100vw, 480px"
                  width={EDITORIAL_IMAGES.graduationSuccess.width}
                  height={EDITORIAL_IMAGES.graduationSuccess.height}
                  alt={EDITORIAL_IMAGES.graduationSuccess.alt}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-6 sm:p-7">
                <h3 className="font-display text-xl font-extrabold text-[var(--foreground)]">Student reviews</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">
                  Students&apos; own words about getting help from Euro-Bangla, published as they wrote them. See how we publish
                  reviews, or share yours.
                </p>
                <Link
                  to="/reviews"
                  className={`luxury-primary-cta mt-5 inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold ${focusRing}`}
                >
                  <span>Go to student reviews</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <div className="lg:col-span-7">
              <HomeFaq />
            </div>
          </div>
        </PageContainer>
      </PageSection>

      {/* 09 CONSULTATION — the single closing ask */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--background)] pb-16 sm:pb-20">
        <div className="mx-auto max-w-6xl px-4">
          <p className="flex items-center gap-2.5 pt-14 text-xs font-bold uppercase tracking-[0.14em] text-[var(--primary-text)]">
            <span className="tabular-nums">09</span>
            <span aria-hidden="true" className="h-px w-6 bg-[var(--primary)]" />
            <span>Talk to an adviser</span>
          </p>
        </div>
        <div className="[&>section]:pt-6">
          <ConsultationForm />
        </div>
      </div>
    </div>
  );
}

function JourneyShowcaseSection() {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-journey-step]"));
    if (nodes.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-journey-step"));
            if (Number.isFinite(idx)) setActiveIdx(idx);
          }
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.1 }
    );

    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  const current = JOURNEY_STEPS[activeIdx] ?? JOURNEY_STEPS[0]!;

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
      <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
        <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.025em] text-[var(--foreground)] leading-tight">
          Your 6-Step Pathway to Italy
        </h2>
        <p className="text-sm sm:text-base text-[var(--muted-foreground)] leading-relaxed">
          From checking eligibility and CEnT-S seat availability to Universitaly pre-enrolment, DSU funding, and visa approval.
        </p>

        <div className="hidden lg:block rounded-2xl border border-[var(--border-subtle)] bg-[var(--background)] p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[var(--primary-hover)] tabular-nums">
            <span>Stage {current.step} of 06</span>
            <span className="text-[#047857]">Admissions Workflow</span>
          </div>
          <h3 className="mt-2 font-display text-lg font-bold text-[var(--foreground)]">{current.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted-foreground)]">{current.desc}</p>
          <div className="mt-4 h-1.5 w-full rounded-full bg-[var(--border)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
              style={{ width: `${Math.round(((activeIdx + 1) / JOURNEY_STEPS.length) * 100)}%` }}
            />
          </div>
        </div>

        <Link
          to="/checklist"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[var(--primary-hover)] underline-offset-4 hover:underline"
        >
          <span>Open full 14-step checklist</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {JOURNEY_STEPS.map((s, idx) => {
          const isActive = idx === activeIdx;
          return (
            <Link
              key={s.step}
              to={s.to as any}
              data-journey-step={idx}
              onMouseEnter={() => setActiveIdx(idx)}
              className={`group flex flex-col justify-between rounded-2xl border bg-[var(--background)] p-5 transition-[transform,border-color,box-shadow] duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-soft ${
                isActive ? "lg:border-[var(--primary)]/45" : "border-[var(--border-subtle)]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-xs font-extrabold tabular-nums transition-colors ${
                      isActive
                        ? "bg-[var(--primary)] text-white"
                        : "bg-[var(--primary-soft)] text-[var(--primary-hover)] group-hover:bg-[var(--primary)] group-hover:text-white"
                    }`}
                  >
                    {s.step}
                  </span>
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]/80 group-hover:text-[#047857] transition-colors" />
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-[var(--foreground)] group-hover:text-[var(--primary-hover)] transition-colors">
                  {s.title}
                </h3>
                <p className="mt-1 text-xs text-[var(--muted-foreground)] leading-relaxed">{s.desc}</p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[var(--primary-hover)]">
                <span>Explore</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
