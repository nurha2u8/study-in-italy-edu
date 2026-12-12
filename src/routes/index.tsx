import { useEffect, useState } from "react";
import { ConsultationForm } from "@/components/Consultation";
import { createFileRoute, Link } from "@tanstack/react-router";
import { buildFaqPageJsonLd } from "@/data/faq";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ScrollHero } from "@/components/ScrollHero";
import { UniversityPhotoCard } from "@/components/ui/university-photo-card";
import {
  PageContainer,
  PageSection,
  SectionHeading,
  EditorialCard,
  StatusBadge,
} from "@/components/ui/primitives";
import { ScrollReveal, ScrollStaggerGroup, ScrollStaggerItem } from "@/components/motion";
import { EDITORIAL_IMAGES } from "@/data/editorial-assets";
import { LivePulseStrip } from "@/components/engagement";
import { universities } from "@/data/universities";
import { UNIVERSITY_IMAGES } from "@/data/university-images";
import { guides } from "@/data/guides";
import { callsQuery } from "@/lib/calls";
import { cmsConfigQuery, DEFAULT_CMS_CONFIG, buildWhatsappUrl } from "@/lib/cms-store";
import { classifyDeadline, sortCalls, getLiveUniversityFee } from "@/lib/deadlines";
import { CallCard } from "@/components/CallCard";
import { HomeExtras } from "@/components/HomeExtras";
import { BRAND } from "@/data/brand";
import {
  MapPin,
  Coins,
  GraduationCap,
  ArrowRight,
  Calendar,
  Zap,
  Search,
  Wallet,
  CheckCircle2,
  WhatsAppIcon,
  BookOpen,
} from "@/components/Icons";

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

  const waHref = buildWhatsappUrl(
    cms.branding.whatsappNumber || BRAND.whatsapp,
    "Hello! I am planning to study in Italy. Could you please evaluate my profile and guide me on admission and scholarships?"
  );

  // Verified dataset & service metrics only (never fabricated counts)
  const trustMetrics = [
    {
      value: `${universities.length}`,
      label: "Public Universities",
      desc: "State-recognized Italian campuses",
    },
    {
      value: `${data.length}`,
      label: "Tracked Intake Calls",
      desc:
        closingSoonCount > 0
          ? `${openCount} open now · ${closingSoonCount} closing soon`
          : `${openCount} active rounds open now`,
    },
    {
      value: "Up to 100%",
      label: "DSU Tuition Waiver",
      desc: "Regional ISEE Parificato welfare grants",
    },
    {
      value: "IELTS 6.0",
      label: "Dhaka Visa Track",
      desc: "CIMEA, DOV & Embassy compliant",
    },
  ];

  const featuredUniversities = FEATURED_SLUGS.map((slug) => universities.find((u) => u.slug === slug)).filter(
    (u): u is NonNullable<typeof u> => Boolean(u)
  );

  const quickCampuses = QUICK_CAMPUS_SLUGS.map((slug) => universities.find((u) => u.slug === slug)).filter(
    (u): u is NonNullable<typeof u> => Boolean(u)
  );

  return (
    <div className="bg-[var(--background)] text-[var(--foreground)]">
      {/* 1. HERO + COMPACT UPCOMING-DEADLINE HIGHLIGHT */}
      <ScrollHero
        calls={data}
        openCount={openCount}
        closingSoonCount={closingSoonCount}
        badgeText={cms.homepageHero.badgeText}
        headline={cms.homepageHero.headline}
        subheadline={cms.homepageHero.subheadline}
        primaryCtaText="Explore Universities"
      />

      {/* Quick live status strip aligned to container edges */}
      <PageContainer className="pb-8 pt-1">
        <LivePulseStrip calls={data} />
      </PageContainer>

      {/* 2. VERIFIED STUDENT BENEFITS & DATASET SUMMARY */}
      <PageSection surface="white" bordered spacing="compact">
        <PageContainer>
          <div className="grid grid-cols-2 divide-x divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--background)] md:grid-cols-4 md:divide-y-0">
            {trustMetrics.map((m) => (
              <div key={m.label} className="px-4 py-5 sm:px-6 sm:py-6">
                <p className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums tracking-[-0.02em] text-[var(--foreground)]">
                  {m.value}
                </p>
                <p className="mt-1 text-xs sm:text-sm font-bold text-[var(--foreground)]">{m.label}</p>
                <p className="mt-0.5 text-xs leading-snug text-[var(--muted-foreground)]">{m.desc}</p>
              </div>
            ))}
          </div>
        </PageContainer>
      </PageSection>

      {/* 3. UNIVERSITY DISCOVERY ENTRY POINT */}
      <PageSection surface="canvas" bordered>
        <PageContainer>
          <ScrollReveal>
            <SectionHeading
              title="Featured Italian Public Universities"
              description="Explore DSU-eligible state universities offering English-taught Bachelor's and Master's degrees."
              action={
                <Link
                  to="/universities"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[var(--primary-hover)] underline-offset-4 hover:underline whitespace-nowrap"
                >
                  <span>View all {universities.length} universities</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />

            <ScrollStaggerGroup className="mt-7 grid gap-5 sm:grid-cols-2">
              {featuredUniversities.map((u) => {
                const imgMeta = UNIVERSITY_IMAGES[u.slug];
                const feeInfo = getLiveUniversityFee(u.slug, u.fee, data);
                return (
                  <ScrollStaggerItem key={u.slug}>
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

            {/* Regional Quick-Access Strip */}
            <EditorialCard padding="sm" className="mt-6">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <span className="shrink-0 text-xs font-bold text-[var(--muted-foreground)]">
                  More popular public campuses
                </span>
                <div className="grid grid-cols-2 gap-2.5 lg:flex lg:flex-wrap lg:items-center">
                  {quickCampuses.map((u) => (
                    <Link
                      key={u.slug}
                      to="/universities/$slug"
                      params={{ slug: u.slug }}
                      className="inline-flex min-h-[44px] min-w-0 items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--background)] px-3 py-2 text-xs font-bold text-[var(--foreground)] transition-colors hover:border-[var(--primary)]/40 hover:text-[var(--primary-hover)]"
                    >
                      <span className="truncate">{u.name}</span>
                      <span className="shrink-0 text-[11px] font-medium text-[var(--muted-foreground)]">{u.city}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </EditorialCard>
          </ScrollReveal>

          {/* Compact Active Deadlines Preview (full countdown belongs exclusively on /deadlines) */}
          <div className="mt-14 pt-12 border-t border-[var(--border-subtle)]">
            <SectionHeading
              title="Active University Deadlines & Calls"
              description="Verified intake rounds sorted by closing urgency, open status, and upcoming openings."
              action={
                <Link
                  to="/deadlines"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[var(--primary-hover)] underline-offset-4 hover:underline whitespace-nowrap"
                >
                  <span>Explore all deadlines ({data.length})</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />

            <ScrollStaggerGroup className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sorted.slice(0, 6).map((c) => (
                <ScrollStaggerItem key={c.id}>
                  <CallCard call={c} />
                </ScrollStaggerItem>
              ))}
            </ScrollStaggerGroup>
          </div>
        </PageContainer>
      </PageSection>

      {/* 4. APPLICATION JOURNEY & CHECKLIST GUIDANCE */}
      <PageSection surface="white" bordered>
        <PageContainer>
          <ScrollReveal>
            <JourneyShowcaseSection />
          </ScrollReveal>
        </PageContainer>
      </PageSection>

      {/* 5. SCHOLARSHIP & DSU OPPORTUNITY INTRODUCTION */}
      <PageSection surface="canvas" bordered>
        <PageContainer className="space-y-6">
          <ScrollReveal>
            <div className="grid overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] lg:grid-cols-12">
              <div className="relative min-h-[240px] lg:col-span-6 lg:min-h-[380px]">
                <img
                  src={EDITORIAL_IMAGES.scholarshipFinancialPlanning.src}
                  srcSet={EDITORIAL_IMAGES.scholarshipFinancialPlanning.srcSet}
                  sizes="(max-width: 1024px) 100vw, 600px"
                  width={EDITORIAL_IMAGES.scholarshipFinancialPlanning.width}
                  height={EDITORIAL_IMAGES.scholarshipFinancialPlanning.height}
                  alt={EDITORIAL_IMAGES.scholarshipFinancialPlanning.alt}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-6">
                <StatusBadge tone="open" className="w-fit">
                  DSU Regional Welfare Grants · ISEE Parificato
                </StatusBadge>
                <h2 className="mt-4 font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] text-[var(--foreground)] leading-tight">
                  Regional DSU Scholarships &amp; Tuition Waivers
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[var(--muted-foreground)] leading-relaxed">
                  Italian regional welfare agencies (ESU Veneto, ER.GO, DSU Toscana, EDISU Piemonte, LazioDiSCo) offer need-based grants based on ISEE Parificato family income evaluation—covering tuition waivers, canteen access, and accommodation or stipend support subject to regional eligibility.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to="/scholarships"
                    className="luxury-primary-cta inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white"
                  >
                    <span>Explore Regional DSU Portals</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/cost-calculator"
                    className="luxury-secondary-cta inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
                  >
                    <span>Simulate DSU Budget</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* PhD Research Pathway */}
            <EditorialCard padding="lg" className="mt-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <StatusBadge tone="accent" showDot={false}>
                    Statutory Research Fellowship · MUR Decree 247/2022
                  </StatusBadge>
                  <h3 className="mt-3 font-display text-xl sm:text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)]">
                    PhD in Italy (Dottorato di Ricerca)
                  </h3>
                  <p className="mt-1.5 max-w-2xl text-sm text-[var(--muted-foreground)] leading-relaxed">
                    Public universities offer 3-year doctoral fellowships with statutory monthly stipends, tuition waivers, and annual research budgets.
                  </p>
                </div>
                <Link
                  to="/guides/$slug"
                  params={{ slug: "phd-in-italy" }}
                  className="luxury-secondary-cta inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold shrink-0"
                >
                  <span>Read Step-by-Step PhD Guide</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 border-t border-[var(--border-subtle)] pt-6">
                <div>
                  <p className="text-xs font-bold text-[var(--primary-hover)]">Monthly Stipend</p>
                  <p className="mt-1 text-lg font-extrabold tabular-nums text-[var(--foreground)]">€1,200 – €1,650/mo</p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">Tax-free statutory fellowship under MUR Decree 247/2022.</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-[#047857]">Research Abroad</p>
                  <p className="mt-1 text-lg font-extrabold tabular-nums text-[var(--foreground)]">+50% Supplement</p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">Stipend increase during approved research abroad periods.</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-[#926B18]">Research Budget</p>
                  <p className="mt-1 text-lg font-extrabold tabular-nums text-[var(--foreground)]">€1,624/yr Allowance</p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">Dedicated annual allowance for conferences and fieldwork.</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-[var(--foreground)]">Tuition &amp; Health</p>
                  <p className="mt-1 text-lg font-extrabold text-[var(--foreground)]">Tuition Exempt</p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">Scholarship holders are exempt from standard tuition fees.</p>
                </div>
              </div>
            </EditorialCard>
          </ScrollReveal>
        </PageContainer>
      </PageSection>

      {/* 6. ITALY CITIES & STUDENT-LIFE EDITORIAL EXPERIENCE */}
      <PageSection surface="white" bordered>
        <PageContainer>
          <ScrollReveal>
            <SectionHeading
              title="Campus, Cities & Student Living"
              description="Prepare for daily life in Italy—from university dorms and regional trains to Italian cities and arrival paperwork."
              action={
                <Link
                  to="/cities"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[var(--primary-hover)] underline-offset-4 hover:underline whitespace-nowrap"
                >
                  <span>Explore city guides</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />

            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STUDENT_LIFE_STORIES.map((story) => (
                <Link
                  key={story.title}
                  to={story.to as any}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--background)] transition-[transform,border-color,box-shadow] duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--primary)]/30 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-soft"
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
                      <h3 className="font-display text-base font-bold text-[var(--foreground)] group-hover:text-[var(--primary-hover)] transition-colors">
                        {story.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">{story.desc}</p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--primary-hover)]">
                      <span>{story.cta}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </ScrollReveal>
        </PageContainer>
      </PageSection>

      {/* 7. PLANNING TOOLS & VERIFIED STUDENT GUIDES */}
      <PageSection surface="canvas" bordered>
        <PageContainer className="space-y-14">
          <ScrollReveal>
            <SectionHeading
              title="Admissions & Budget Tools"
              description="Interactive calculators, trackers, and directories built on verified Italian admissions data."
            />

            <div className="mt-7 grid gap-4 md:grid-cols-6">
              <Link
                to="/deadlines"
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 transition-[transform,border-color,box-shadow] duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--primary)]/30 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-soft md:col-span-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                      <Calendar className="h-5 w-5" />
                    </span>
                    <StatusBadge tone="open">{openCount} Open Now</StatusBadge>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-[var(--foreground)] group-hover:text-[var(--primary-hover)] transition-colors">
                    Live Admission Deadlines
                  </h3>
                  <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">
                    Track 1st, 2nd &amp; 3rd intake rounds with application fees and 15-day closing countdowns.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--primary-hover)]">
                  <span>Open Deadlines</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>

              <Link
                to="/cents-seat-tracker"
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 transition-[transform,border-color,box-shadow] duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--primary)]/30 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-soft md:col-span-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
                      <Zap className="h-5 w-5" />
                    </span>
                    <StatusBadge tone="closing_soon" showDot={false}>
                      WhatsApp Alerts
                    </StatusBadge>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-[var(--foreground)] group-hover:text-[var(--primary-hover)] transition-colors">
                    CEnT-S &amp; TOLC Seat Tracker
                  </h3>
                  <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">
                    Monitor @CASA and in-person exam seats with optional WhatsApp alerts when seats open.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--primary-hover)]">
                  <span>Track Exam Seats</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>

              <Link
                to="/finder"
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 transition-[transform,border-color,box-shadow] duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--primary)]/30 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-soft md:col-span-2"
              >
                <div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
                    <Search className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-[var(--foreground)] group-hover:text-[var(--primary-hover)] transition-colors">
                    Course Finder
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
                    Filter English-taught programmes by GPA, IELTS &amp; study stream.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--primary-hover)]">
                  <span>Find Programmes</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>

              <Link
                to="/cost-calculator"
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 transition-[transform,border-color,box-shadow] duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--primary)]/30 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-soft md:col-span-2"
              >
                <div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFFBEB] text-[#926B18]">
                    <Wallet className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-[var(--foreground)] group-hover:text-[var(--primary-hover)] transition-colors">
                    Cost Calculator
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
                    Simulate rent, food, tuition &amp; DSU net cost across Italian cities.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--primary-hover)]">
                  <span>Calculate Budget</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>

              <Link
                to="/map"
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 transition-[transform,border-color,box-shadow] duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--primary)]/30 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-soft md:col-span-2"
              >
                <div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-[var(--foreground)] group-hover:text-[var(--primary-hover)] transition-colors">
                    Interactive Italy Map
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
                    Explore all {universities.length} public campuses by region and living cost tier.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--primary-hover)]">
                  <span>Open Campus Map</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </div>
          </ScrollReveal>

          {/* Verified Admissions & Visa Guides */}
          <div>
            <SectionHeading
              title="Step-by-Step Italy Student Guides"
              description="Practical walkthroughs covering Universitaly, CIMEA/DOV, DSU grants, and arrival."
              action={
                <Link
                  to="/guides"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[var(--primary-hover)] underline-offset-4 hover:underline whitespace-nowrap"
                >
                  <span>View all {guides.length} guides</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />

            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {guides.slice(0, 6).map((g) => (
                <Link
                  key={g.slug}
                  to="/guides/$slug"
                  params={{ slug: g.slug }}
                  className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 transition-[transform,border-color,box-shadow] duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--primary)]/30 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-soft"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--primary-hover)]">
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>{g.category}</span>
                      </span>
                      <span className="tabular-nums">{g.sections.length} sections</span>
                    </div>
                    <h3 className="mt-2.5 font-display text-base font-bold text-[var(--foreground)] group-hover:text-[var(--primary-hover)] transition-colors leading-snug">
                      {g.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[var(--muted-foreground)] line-clamp-2 leading-relaxed">
                      {g.summary}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--primary-hover)]">
                    <span>Read Guide</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </PageContainer>
      </PageSection>

      {/* Academic Pathways, Reviews Banner & FAQ */}
      <HomeExtras />

      {/* 8. FINAL CONSULTATION CTA & FORM */}
      <PageSection surface="canvas" bordered>
        <PageContainer className="space-y-10">
          <div className="grid overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--foreground)] text-white lg:grid-cols-12">
            <div className="relative min-h-[240px] lg:col-span-5">
              <img
                src={EDITORIAL_IMAGES.admissionsConsultation.src}
                srcSet={EDITORIAL_IMAGES.admissionsConsultation.srcSet}
                sizes="(max-width: 1024px) 100vw, 520px"
                width={EDITORIAL_IMAGES.admissionsConsultation.width}
                height={EDITORIAL_IMAGES.admissionsConsultation.height}
                alt={EDITORIAL_IMAGES.admissionsConsultation.alt}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7 space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] leading-tight">
                Get Your GPA, CIMEA &amp; DSU Eligibility Reviewed
              </h2>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-xl">
                Connect with Euro-Bangla admissions advisors for honest university shortlisting, document legalisation guidance, and Dhaka Embassy visa timeline planning.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to="/consultation"
                  className="luxury-primary-cta inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white"
                >
                  <GraduationCap className="h-4 w-4" />
                  <span>Book Free Consultation</span>
                </Link>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#10B981] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#059669]"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          <ConsultationForm />
        </PageContainer>
      </PageSection>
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
