import { useEffect, useState } from "react";
import { ConsultationForm } from "@/components/Consultation";
import { createFileRoute, Link } from "@tanstack/react-router";
import { buildFaqPageJsonLd } from "@/data/faq";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ScrollHero } from "@/components/ScrollHero";
import { UniversityPhotoCard } from "@/components/ui/university-photo-card";
import { UniversalSearchBar } from "@/components/UniversalSearchBar";
import { ScrollReveal, ScrollStaggerGroup, ScrollStaggerItem, DepthSection, SectionDivider } from "@/components/motion";
import { EDITORIAL_IMAGES } from "@/data/editorial-assets";
import { DeadlineCountdownCard } from "@/components/DeadlineCountdownCard";
import { LivePulseStrip } from "@/components/engagement";
import { universities } from "@/data/universities";
import { UNIVERSITY_IMAGES } from "@/data/university-images";
import { guides } from "@/data/guides";
import { callsQuery } from "@/lib/calls";
import { cmsConfigQuery, DEFAULT_CMS_CONFIG, buildWhatsappUrl } from "@/lib/cms-store";
import { sortCalls, getCallStatusDetail, getLiveUniversityFee } from "@/lib/deadlines";
import { CallCard } from "@/components/CallCard";
import { HomeExtras } from "@/components/HomeExtras";
import { BRAND } from "@/data/brand";
import {
  Building2,
  MapPin,
  Coins,
  GraduationCap,
  ArrowRight,
  Calendar,
  Zap,
  Search,
  Wallet,
  CheckCircle2,
  ShieldCheck,
  WhatsAppIcon,
  Sparkles,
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
    eyebrow: "Campus & Academics",
    title: "Historic Public Campuses",
    desc: "Study in centuries-old state universities with English-taught curricula and low income-based tuition.",
    image: EDITORIAL_IMAGES.campusLifeOutdoor,
    to: "/universities",
    cta: "Browse Campuses",
  },
  {
    eyebrow: "Housing & Living",
    title: "Student Accommodation",
    desc: "Compare regional DSU dormitories, shared apartments, and realistic monthly living budgets.",
    image: EDITORIAL_IMAGES.studentAccommodation,
    to: "/cost-calculator",
    cta: "Estimate Living Costs",
  },
  {
    eyebrow: "Cities & Regions",
    title: "Life Across Italian Towns",
    desc: "Explore student-friendly cities from Bologna and Padua to Turin, Florence, Pisa, and Rome.",
    image: EDITORIAL_IMAGES.italianTownSunset,
    to: "/cities",
    cta: "Explore Italian Cities",
  },
  {
    eyebrow: "Arrival & Transit",
    title: "Transport, Food & Settlement",
    desc: "Navigate regional trains, discounted student transit passes, university canteens, and Permesso setup.",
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
  const openCount = data.filter((c) => getCallStatusDetail(c).official === "open").length;

  const waHref = buildWhatsappUrl(
    cms.branding.whatsappNumber || BRAND.whatsapp,
    "Hello! I am planning to study in Italy. Could you please evaluate my profile and guide me on admission and scholarships?"
  );

  // Verified dataset & service metrics only (never fabricated counts)
  const trustMetrics = [
    {
      icon: Building2,
      value: `${universities.length}`,
      label: "Public Universities",
      desc: "State-recognized Italian campuses",
      accent: "text-[#D96B27] bg-[#D96B27]/10",
    },
    {
      icon: Calendar,
      value: `${data.length}`,
      label: "Tracked Intake Calls",
      desc: `${openCount} active rounds open now`,
      accent: "text-[#10B981] bg-[#10B981]/10",
    },
    {
      icon: Coins,
      value: "Up to 100%",
      label: "DSU Tuition Waiver",
      desc: "Regional ISEE Parificato welfare grants",
      accent: "text-[#C89B3C] bg-[#C89B3C]/12",
    },
    {
      icon: ShieldCheck,
      value: "IELTS 6.0",
      label: "Dhaka Visa Track",
      desc: "CIMEA, DOV & Embassy compliant",
      accent: "text-[#111827] bg-black/5",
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
      {/* A. CINEMATIC EDITORIAL HERO */}
      <ScrollHero
        openCount={openCount}
        badgeText={cms.homepageHero.badgeText}
        headline={cms.homepageHero.headline}
        subheadline={cms.homepageHero.subheadline}
        primaryCtaText="Explore Universities"
        secondaryCtaText="Book Free Consultation"
        whatsappNumber={cms.branding.whatsappNumber || BRAND.whatsapp}
      />

      {/* B. UNIVERSAL SEARCH & LIVE PULSE */}
      <UniversalSearchBar calls={data} />

      <section className="mx-auto max-w-6xl px-4 pt-5">
        <LivePulseStrip calls={data} />
      </section>

      {/* VERIFIED TRUST & SERVICE STRIP */}
      <DepthSection className="mx-auto max-w-6xl px-4 pt-8">
        <div className="grid grid-cols-2 divide-x divide-y divide-[#111827]/10 rounded-2xl border border-[#111827]/10 bg-[var(--surface)]/80 md:grid-cols-4 md:divide-y-0">
          {trustMetrics.map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.label} className="px-4 py-6 text-center sm:px-6">
                <div className={`mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-2xl ${m.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-black tabular-nums text-[#111827]">{m.value}</p>
                <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#111827]">{m.label}</p>
                <p className="mt-0.5 text-[11px] text-[#4B5563]">{m.desc}</p>
              </div>
            );
          })}
        </div>
      </DepthSection>

      {/* C. ADMISSIONS JOURNEY (STICKY EDITORIAL ROADMAP) */}
      <ScrollReveal>
        <JourneyShowcaseSection />
      </ScrollReveal>

      <div className="mx-auto max-w-6xl px-4 pt-12">
        <SectionDivider />
      </div>

      {/* D. LIVE DEADLINE DISCOVERY */}
      <section className="mx-auto max-w-6xl px-4 pt-12 space-y-8">
        <DeadlineCountdownCard calls={data} />

        <div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#D96B27]">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                <span>Live Admission Rounds · A.Y. 2026/27 Intake</span>
              </div>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                Active University Deadlines &amp; Calls
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#4B5563]">
                Verified intake rounds sorted by closing urgency, open status, and upcoming openings.
              </p>
            </div>
            <Link
              to="/deadlines"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs sm:text-sm font-bold text-[#D96B27] hover:underline whitespace-nowrap"
            >
              <span>Explore All Deadlines ({data.length})</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <ScrollStaggerGroup className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.slice(0, 6).map((c) => (
              <ScrollStaggerItem key={c.id}>
                <CallCard call={c} />
              </ScrollStaggerItem>
            ))}
          </ScrollStaggerGroup>
        </div>
      </section>

      {/* E. UNIVERSITY DISCOVERY */}
      <ScrollReveal>
        <DepthSection className="mx-auto max-w-6xl px-4 pt-16">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#D96B27]">
                Destination Showcase · {universities.length} Public Campuses
              </span>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                Featured Italian Public Universities
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#4B5563]">
                Explore DSU-eligible state universities offering English-taught Bachelor&apos;s and Master&apos;s degrees.
              </p>
            </div>
            <Link
              to="/universities"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs sm:text-sm font-bold text-[#D96B27] hover:underline whitespace-nowrap"
            >
              <span>View All {universities.length} Universities</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <ScrollStaggerGroup className="mt-6 grid gap-5 sm:grid-cols-2">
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

          {/* Refined Regional Quick-Access Strip (avoids repeating identical 2x2 photo grids) */}
          <div className="mt-6 rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#4B5563]">
                More Popular Public Campuses
              </span>
              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
                {quickCampuses.map((u) => (
                  <Link
                    key={u.slug}
                    to="/universities/$slug"
                    params={{ slug: u.slug }}
                    className="inline-flex min-h-[40px] items-center justify-between gap-2 rounded-xl border border-[#111827]/10 bg-[var(--background)] px-3.5 py-2 text-xs font-bold text-[#111827] transition-colors hover:border-[#D96B27]/40 hover:text-[#D96B27]"
                  >
                    <span>{u.name}</span>
                    <span className="text-[11px] font-medium text-[#4B5563]">{u.city}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </DepthSection>
      </ScrollReveal>

      {/* F. DSU SCHOLARSHIPS & PHD EDITORIAL SPREAD (WARM DAYLIGHT SPLIT) */}
      <ScrollReveal>
        <section className="mx-auto max-w-6xl px-4 pt-16 space-y-8">
          <div className="grid overflow-hidden rounded-3xl border border-[#111827]/10 bg-[var(--surface)] shadow-sm lg:grid-cols-12">
            <div className="relative min-h-[260px] lg:col-span-6 lg:min-h-[380px]">
              <img
                src={EDITORIAL_IMAGES.scholarshipFinancialPlanning.src}
                srcSet={EDITORIAL_IMAGES.scholarshipFinancialPlanning.srcSet}
                sizes="(max-width: 1024px) 100vw, 576px"
                width={EDITORIAL_IMAGES.scholarshipFinancialPlanning.width}
                height={EDITORIAL_IMAGES.scholarshipFinancialPlanning.height}
                alt={EDITORIAL_IMAGES.scholarshipFinancialPlanning.alt}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-6">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#065F46]">
                <Coins className="h-3.5 w-3.5" />
                <span>DSU Regional Welfare Grants · ISEE Parificato</span>
              </span>
              <h2 className="mt-4 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] leading-tight">
                Regional DSU Scholarships &amp; Tuition Waivers
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed">
                Italian regional welfare agencies (ESU Veneto, ER.GO, DSU Toscana, EDISU Piemonte, LazioDiSCo) offer need-based grants based on ISEE Parificato family income evaluation—covering tuition waivers, canteen access, and accommodation or stipend support subject to regional eligibility.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/scholarships"
                  className="luxury-primary-cta inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-bold text-white"
                >
                  <span>Explore Regional DSU Portals</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/cost-calculator"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#111827]/15 bg-[var(--background)] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#111827] hover:border-[#D96B27]/40 hover:text-[#D96B27] transition-colors"
                >
                  <span>Simulate DSU Budget</span>
                </Link>
              </div>
            </div>
          </div>

          {/* PhD Research Pathway */}
          <div className="rounded-3xl border border-[#111827]/10 bg-[var(--surface)] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D96B27]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#D96B27]">
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>Statutory Research Fellowship · MUR Decree 247/2022</span>
                </span>
                <h3 className="mt-3 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#111827]">
                  PhD in Italy (Dottorato di Ricerca)
                </h3>
                <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                  Public universities offer 3-year doctoral fellowships with statutory monthly stipends, tuition waivers, and annual research budgets.
                </p>
              </div>
              <Link
                to="/guides/$slug"
                params={{ slug: "phd-in-italy" }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D96B27]/30 bg-[#D96B27]/5 px-5 py-2.5 text-xs sm:text-sm font-bold text-[#D96B27] hover:bg-[#D96B27] hover:text-white transition-colors shrink-0"
              >
                <span>Read Step-by-Step PhD Guide</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 border-t border-[#111827]/8 pt-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#D96B27]">Monthly Stipend</p>
                <p className="mt-1 text-lg font-extrabold text-[#111827]">€1,200 – €1,650/mo</p>
                <p className="mt-1 text-xs text-[#4B5563]">Tax-free statutory fellowship under MUR Decree 247/2022.</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#10B981]">Research Abroad</p>
                <p className="mt-1 text-lg font-extrabold text-[#111827]">+50% Supplement</p>
                <p className="mt-1 text-xs text-[#4B5563]">Stipend increase during approved research abroad periods.</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#C89B3C]">Research Budget</p>
                <p className="mt-1 text-lg font-extrabold text-[#111827]">€1,624/yr Allowance</p>
                <p className="mt-1 text-xs text-[#4B5563]">Dedicated annual allowance for conferences and fieldwork.</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#111827]">Tuition &amp; Health</p>
                <p className="mt-1 text-lg font-extrabold text-[#111827]">Tuition Exempt</p>
                <p className="mt-1 text-xs text-[#4B5563]">Scholarship holders are exempt from standard tuition fees.</p>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* G. STUDENT LIFE IN ITALY — EDITORIAL STORYTELLING */}
      <ScrollReveal>
        <section className="mx-auto max-w-6xl px-4 pt-16">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#D96B27]">
                Life in Italy · Editorial Stories
              </span>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                Campus, Cities &amp; Student Living
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#4B5563]">
                Prepare for daily life in Italy—from university dorms and regional trains to Italian cities and arrival paperwork.
              </p>
            </div>
            <Link
              to="/cities"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs sm:text-sm font-bold text-[#D96B27] hover:underline whitespace-nowrap"
            >
              <span>Explore City Guides</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STUDENT_LIFE_STORIES.map((story) => (
              <Link
                key={story.title}
                to={story.to as any}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#111827]/10 bg-[var(--surface)] transition-shadow hover:shadow-md"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#F3F0EA]">
                  <img
                    src={story.image.src}
                    srcSet={story.image.srcSet}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 280px"
                    width={story.image.width}
                    height={story.image.height}
                    alt={story.image.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#D96B27]">
                      {story.eyebrow}
                    </span>
                    <h3 className="mt-1.5 font-display text-base font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors">
                      {story.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#4B5563] leading-relaxed">{story.desc}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#D96B27]">
                    <span>{story.cta}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* H. INTERACTIVE PLANNING TOOLS & VERIFIED GUIDES */}
      <ScrollReveal>
        <section className="mx-auto max-w-6xl px-4 pt-16 space-y-12">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#D96B27]">
              Interactive Planning Suite
            </span>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              Admissions &amp; Budget Tools
            </h2>

            <div className="mt-6 grid gap-4 md:grid-cols-6">
              <Link
                to="/deadlines"
                className="group flex flex-col justify-between rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-6 transition-shadow hover:shadow-md md:col-span-3"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#10B981]/12 text-[#10B981]">
                      <Calendar className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-[#10B981]/25 bg-[#10B981]/10 px-2.5 py-0.5 text-[10px] font-black uppercase text-[#065F46]">
                      {openCount} Open Now
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors">
                    Live Admission Deadlines
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563]">
                    Track 1st, 2nd &amp; 3rd intake rounds with application fees and 15-day closing countdowns.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#D96B27]">
                  <span>Open Deadlines</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>

              <Link
                to="/cents-seat-tracker"
                className="group flex flex-col justify-between rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-6 transition-shadow hover:shadow-md md:col-span-3"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D96B27]/12 text-[#D96B27]">
                      <Zap className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-black uppercase text-amber-800">
                      WhatsApp Alerts
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors">
                    CEnT-S &amp; TOLC Seat Tracker
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563]">
                    Monitor @CASA and in-person exam seats with optional WhatsApp alerts when seats open.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#D96B27]">
                  <span>Track Exam Seats</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>

              <Link
                to="/finder"
                className="group flex flex-col justify-between rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-6 transition-shadow hover:shadow-md md:col-span-2"
              >
                <div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D96B27]/10 text-[#D96B27]">
                    <Search className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors">
                    Course Finder
                  </h3>
                  <p className="mt-1.5 text-xs text-[#4B5563]">
                    Filter English-taught programmes by GPA, IELTS &amp; study stream.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#D96B27]">
                  <span>Find Programmes</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>

              <Link
                to="/cost-calculator"
                className="group flex flex-col justify-between rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-6 transition-shadow hover:shadow-md md:col-span-2"
              >
                <div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C89B3C]/15 text-[#926B18]">
                    <Wallet className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors">
                    Cost Calculator
                  </h3>
                  <p className="mt-1.5 text-xs text-[#4B5563]">
                    Simulate rent, food, tuition &amp; DSU net cost across Italian cities.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#D96B27]">
                  <span>Calculate Budget</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>

              <Link
                to="/map"
                className="group flex flex-col justify-between rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-6 transition-shadow hover:shadow-md md:col-span-2"
              >
                <div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#10B981]/12 text-[#10B981]">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors">
                    Interactive Italy Map
                  </h3>
                  <p className="mt-1.5 text-xs text-[#4B5563]">
                    Explore all {universities.length} public campuses by region and living cost tier.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#D96B27]">
                  <span>Open Campus Map</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </div>
          </div>

          {/* Verified Admissions & Visa Guides */}
          <div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-widest text-[#D96B27]">
                  Admissions &amp; Visa Playbook
                </span>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                  Step-by-Step Italy Student Guides
                </h2>
              </div>
              <Link
                to="/guides"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-xs sm:text-sm font-bold text-[#D96B27] hover:underline whitespace-nowrap"
              >
                <span>View All {guides.length} Guides</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {guides.slice(0, 6).map((g) => (
                <Link
                  key={g.slug}
                  to="/guides/$slug"
                  params={{ slug: g.slug }}
                  className="group flex flex-col justify-between rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-5 transition-shadow hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#4B5563]">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#D96B27]">
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>{g.category}</span>
                      </span>
                      <span>{g.sections.length} sections</span>
                    </div>
                    <h3 className="mt-2.5 font-display text-base font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors leading-snug">
                      {g.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#4B5563] line-clamp-2 leading-relaxed">{g.summary}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#D96B27]">
                    <span>Read Guide</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* Academic Pathways, Reviews Banner & FAQ */}
      <HomeExtras />

      {/* I. STUDENT SUPPORT & CONSULTATION CONVERSION */}
      <section className="mx-auto max-w-6xl px-4 py-16 space-y-10">
        <div className="grid overflow-hidden rounded-3xl border border-[#111827]/10 bg-[#111827] text-white shadow-lg lg:grid-cols-12">
          <div className="relative min-h-[240px] lg:col-span-5">
            <img
              src={EDITORIAL_IMAGES.admissionsConsultation.src}
              srcSet={EDITORIAL_IMAGES.admissionsConsultation.srcSet}
              sizes="(max-width: 1024px) 100vw, 480px"
              width={EDITORIAL_IMAGES.admissionsConsultation.width}
              height={EDITORIAL_IMAGES.admissionsConsultation.height}
              alt={EDITORIAL_IMAGES.admissionsConsultation.alt}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7 space-y-4">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#D96B27]/45 bg-[#D96B27]/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              <span>1-on-1 Profile Assessment</span>
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              Get Your GPA, CIMEA &amp; DSU Eligibility Reviewed
            </h2>
            <p className="text-sm text-white/80 leading-relaxed max-w-xl">
              Connect with Euro-Bangla admissions advisors for honest university shortlisting, document legalisation guidance, and Dhaka Embassy visa timeline planning.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/consultation"
                className="luxury-primary-cta inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-bold text-white"
              >
                <GraduationCap className="h-4 w-4" />
                <span>Book Free Consultation</span>
              </Link>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#10B981] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#059669] transition-colors"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>

        <ConsultationForm />
      </section>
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
    <section className="mx-auto max-w-6xl px-4 pt-14">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#D96B27]">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            <span>Step-by-Step Admissions Roadmap</span>
          </span>
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#111827] leading-tight">
            Your 6-Step Pathway to Italy
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
            From checking eligibility and CEnT-S seat availability to Universitaly pre-enrolment, DSU funding, and visa approval.
          </p>

          <div className="hidden lg:block rounded-2xl border border-[#D96B27]/20 bg-[var(--surface)] p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-[#D96B27]">
              <span>ACTIVE STAGE · {current.step} / 06</span>
              <span className="text-[#10B981]">Admissions Workflow</span>
            </div>
            <h3 className="mt-2 font-display text-lg font-extrabold text-[#111827]">{current.title}</h3>
            <p className="mt-1 text-xs text-[#4B5563] leading-relaxed">{current.desc}</p>
            <div className="mt-4 h-1.5 w-full rounded-full bg-[#111827]/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#D96B27] to-[#10B981] transition-all duration-300"
                style={{ width: `${Math.round(((activeIdx + 1) / JOURNEY_STEPS.length) * 100)}%` }}
              />
            </div>
          </div>

          <Link
            to="/checklist"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs sm:text-sm font-bold text-[#D96B27] hover:underline"
          >
            <span>Open Full 14-Step Checklist</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          {JOURNEY_STEPS.map((s, idx) => {
            const isActive = idx === activeIdx;
            return (
              <Link
                key={s.step}
                to={s.to as any}
                data-journey-step={idx}
                onMouseEnter={() => setActiveIdx(idx)}
                className={`group flex flex-col justify-between rounded-2xl border bg-[var(--surface)] p-5 transition duration-200 hover:shadow-md ${
                  isActive ? "lg:border-[#D96B27]/45 lg:shadow-sm" : "border-[#111827]/10"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-xs font-black transition-colors ${
                        isActive
                          ? "bg-[#D96B27] text-white"
                          : "bg-[#D96B27]/10 text-[#D96B27] group-hover:bg-[#D96B27] group-hover:text-white"
                      }`}
                    >
                      {s.step}
                    </span>
                    <CheckCircle2 className="h-4 w-4 text-[#10B981]/80 group-hover:text-[#10B981] transition-colors" />
                  </div>
                  <h3 className="mt-3 font-display text-base font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors">
                    {s.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#4B5563] leading-snug">{s.desc}</p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#D96B27]">
                  <span>Explore</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
