import type { ReactNode } from "react";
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
import { callsQuery, deadlineProvenanceQuery } from "@/lib/calls";
import { cmsConfigQuery, DEFAULT_CMS_CONFIG } from "@/lib/cms-store";
import { classifyDeadline, sortCalls, getLiveUniversityFee } from "@/lib/deadlines";
import { CallCard } from "@/components/CallCard";
import { DeadlineSourceNote } from "@/components/DeadlineSourceNote";
import { HomeFaq, StudyLevels } from "@/components/HomeExtras";
import { MapPin, ArrowRight, Zap, Search, Wallet, BookOpen } from "@/components/Icons";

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
  // The provenance is returned from the loader so the first client render matches the server HTML.
  loader: async ({ context }) => {
    const [, provenance] = await Promise.all([
      context.queryClient.ensureQueryData(callsQuery),
      context.queryClient.ensureQueryData(deadlineProvenanceQuery),
    ]);
    return { provenance, renderedAt: Date.now() };
  },
  component: Index,
});

const JOURNEY_STEPS = [
  { step: "01", title: "Eligibility check", desc: "Verify 12-yr schooling GPA / CGPA & credits", to: "/eligibility" },
  { step: "02", title: "CIMEA / DOV", desc: "Degree comparability & consular attestation", to: "/guides/declaration-of-value-dov" },
  { step: "03", title: "Universitaly", desc: "Official pre-enrolment and portal dossier", to: "/checklist" },
  { step: "04", title: "DSU scholarship", desc: "100% tuition waiver & €7.5k–€8.5k grant", to: "/scholarships" },
  { step: "05", title: "CEnT-S & Visa", desc: "Exam seats, IELTS 6.0 & Dhaka VFS file", to: "/cents-seat-tracker" },
  { step: "06", title: "Arrival and guides", desc: "Codice Fiscale, housing & residence permit", to: "/guides" },
] as const;

const FEATURED_SLUGS = ["padova", "bologna", "sapienza", "polimi"] as const;
const QUICK_CAMPUS_SLUGS = ["florence", "pisa", "turin", "milan"] as const;

const STUDENT_LIFE_STORIES = [
  {
    title: "Historic public campuses",
    desc: "Study in centuries-old state universities with English-taught curricula and income-based tuition.",
    image: EDITORIAL_IMAGES.campusLifeOutdoor,
    to: "/universities",
    cta: "Browse campuses",
  },
  {
    title: "Student accommodation",
    desc: "Compare regional DSU dormitories, shared apartments, and realistic monthly living budgets.",
    image: EDITORIAL_IMAGES.studentAccommodation,
    to: "/cost-calculator",
    cta: "Estimate living costs",
  },
  {
    title: "Life across Italian towns",
    desc: "Explore student-friendly cities from Bologna and Padua to Turin, Florence, Pisa, and Rome.",
    image: EDITORIAL_IMAGES.italianTownSunset,
    to: "/cities",
    cta: "Explore Italian cities",
  },
  {
    title: "Transport, food and settling in",
    desc: "Navigate regional trains, student transit passes, university canteens, and Permesso setup.",
    image: EDITORIAL_IMAGES.studentTransport,
    to: "/guides",
    cta: "Read arrival guides",
  },
] as const;

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus-ring)]";

/** Phones: one swipeable row with the next card peeking; sm+: a regular grid. */
const swipeRow =
  "-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:thin] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4";
const swipeItem = "w-[82%] shrink-0 snap-start sm:w-auto";
/** Same swipe row for the three deadline cards; the third card waits for the three-column grid. */
const deadlineRow =
  "-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:thin] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3";
const deadlineItem = "w-[88%] shrink-0 snap-start sm:w-auto sm:max-lg:[&:nth-child(3)]:hidden";

/** Shared CTA shape: every filled or outlined button on the page is a pill of the same height. */
const ctaBase = `inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold ${focusRing}`;

const cardLift =
  "transition-[transform,border-color,box-shadow] duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--border-strong)] [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-soft";

/**
 * Section header: the heading carries the section on its own (no eyebrow or section number); the explanation and
 * the section's link sit beside it on wide screens and directly under it on phones.
 */
function Chapter({ id, title, description, action }: { id: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="grid gap-3 sm:gap-4 lg:grid-cols-12 lg:items-end lg:gap-8">
      <h2
        id={id}
        className="font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.025em] text-[var(--foreground)] text-balance sm:text-4xl lg:col-span-7"
      >
        {title}
      </h2>
      {(description || action) && (
        <div className="max-w-[62ch] lg:col-span-5">
          {description && <p className="text-sm leading-relaxed text-[var(--muted-foreground)] sm:text-base">{description}</p>}
          {action && <div className={description ? "mt-1 sm:mt-2" : ""}>{action}</div>}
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
  const loaded = Route.useLoaderData();
  const { data: provenance } = useQuery({
    ...deadlineProvenanceQuery,
    initialData: loaded.provenance,
    initialDataUpdatedAt: loaded.renderedAt,
  });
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
            title="Apply before the round closes"
            description={`${openCount} of ${data.length} tracked rounds are open now${
              closingSoonCount > 0 ? `, ${closingSoonCount} closing within 15 days` : ""
            }. Sorted by urgency, with fees and official portals.`}
            action={<ChapterLink to="/deadlines">See all {data.length} rounds</ChapterLink>}
          />

          <ScrollStaggerGroup className={`mt-8 ${deadlineRow}`}>
            {sorted.slice(0, 3).map((c) => (
              <ScrollStaggerItem key={c.id} className={deadlineItem}>
                <CallCard call={c} />
              </ScrollStaggerItem>
            ))}
          </ScrollStaggerGroup>
          <DeadlineSourceNote provenance={provenance} calls={data} now={new Date(loaded.renderedAt)} className="mt-6" />
        </PageContainer>
      </PageSection>

      {/* 03 STUDY LEVELS */}
      <PageSection surface="canvas" bordered aria-labelledby="home-levels">
        <PageContainer>
          <Chapter
            id="home-levels"
            title="Know the entry rules for your level"
            description="Entry qualifications, language requirements and funding differ for Bachelor's, Master's and PhD applicants."
          />
          <div className="mt-8">
            <StudyLevels />
          </div>
        </PageContainer>
      </PageSection>

      {/* SIX STEPS — the order matters, so the steps keep their numbers */}
      <PageSection surface="white" bordered aria-labelledby="home-route">
        <PageContainer>
          <Chapter
            id="home-route"
            title="Your six-step route to Italy"
            description="From checking eligibility and CEnT-S seats to Universitaly pre-enrolment, DSU funding and the visa."
            action={<ChapterLink to="/checklist">Open the full 14-step checklist</ChapterLink>}
          />
          <ScrollReveal>
            <JourneySteps />
          </ScrollReveal>
        </PageContainer>
      </PageSection>

      {/* 05 FUNDING & COSTS */}
      <PageSection surface="canvas" bordered aria-labelledby="home-funding">
        <PageContainer>
          <Chapter id="home-funding" title="Plan how you will pay for it" />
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
                    className={`luxury-primary-cta ${ctaBase} text-white`}
                  >
                    <span>Explore regional DSU portals</span>
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/cost-calculator"
                    className={`luxury-secondary-cta ${ctaBase}`}
                  >
                    <span>Simulate a DSU budget</span>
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
                  className={`group flex gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 sm:flex-col sm:gap-0 sm:p-5 ${cardLift} ${focusRing}`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-text)]">
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <h3 className="font-display text-base font-bold text-[var(--foreground)] transition-colors group-hover:text-[var(--primary-text)] sm:mt-4">
                      {tool.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)] sm:mt-1.5">{tool.desc}</p>
                    <span className="mt-auto inline-flex items-center gap-1 pt-2.5 text-sm font-bold text-[var(--primary-text)] sm:pt-4">
                      <span>{tool.cta}</span>
                      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="mt-12 flex flex-wrap items-end justify-between gap-x-3 gap-y-1 sm:mt-14">
            <h3 className="font-display text-xl font-extrabold text-[var(--foreground)] sm:text-2xl">Step-by-step guides</h3>
            <ChapterLink to="/guides">View all {guides.length} guides</ChapterLink>
          </div>
          <ul className="mt-3 grid border-t border-[var(--border-strong)] md:grid-cols-3 md:gap-8">
            {guides.slice(0, 3).map((g) => (
              <li key={g.slug} className="border-b border-[var(--border-subtle)] md:border-b-0">
              <Link
                to="/guides/$slug"
                params={{ slug: g.slug }}
                className={`group flex h-full flex-col py-5 ${focusRing}`}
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
                <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-bold text-[var(--primary-text)]">
                  <span>Read guide</span>
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform motion-safe:group-hover:translate-x-0.5" />
                </span>
              </Link>
              </li>
            ))}
          </ul>
        </PageContainer>
      </PageSection>

      {/* 08 STUDENTS & ANSWERS — proof and objections right before the ask */}
      <PageSection surface="white" bordered aria-labelledby="home-answers">
        <PageContainer>
          <Chapter
            id="home-answers"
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
                  className={`luxury-primary-cta mt-5 ${ctaBase}`}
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

      {/* CONSULTATION — the single closing ask; the shared form is aligned to the page grid here only */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--background)] py-12 sm:py-16 [&>section]:max-w-7xl [&>section]:pt-0 sm:[&>section]:px-6 lg:[&>section]:px-8">
        <ConsultationForm />
      </div>
    </div>
  );
}

/** The six steps as one hairline grid: numbered because the order is the information. */
function JourneySteps() {
  return (
    <ol className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--border-subtle)] sm:grid-cols-2 lg:grid-cols-3">
      {JOURNEY_STEPS.map((s) => (
        <li key={s.step} className="bg-[var(--background)]">
          <Link
            to={s.to as never}
            className="group flex h-full items-start gap-4 p-5 transition-colors hover:bg-[var(--surface)] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[color:var(--focus-ring)] sm:p-6"
          >
            <span aria-hidden="true" className="w-8 shrink-0 font-display text-xl font-extrabold leading-6 tabular-nums text-[var(--primary-text)]">
              {s.step}
            </span>
            <span className="min-w-0 flex-1">
              <span className="sr-only">Step {Number(s.step)}: </span>
              <span className="block font-display text-base font-bold leading-6 text-[var(--foreground)] transition-colors group-hover:text-[var(--primary-text)]">
                {s.title}
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-[var(--muted-foreground)]">{s.desc}</span>
            </span>
            <ArrowRight
              aria-hidden="true"
              className="mt-1 h-4 w-4 shrink-0 text-[var(--primary-text)] transition-transform motion-safe:group-hover:translate-x-0.5"
            />
          </Link>
        </li>
      ))}
    </ol>
  );
}
