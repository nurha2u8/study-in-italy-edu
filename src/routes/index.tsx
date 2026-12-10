import { useEffect, useState } from "react";
import { ConsultationForm } from "@/components/Consultation";
import { createFileRoute, Link } from "@tanstack/react-router";
import { buildFaqPageJsonLd } from "@/data/faq";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ScrollHero } from "@/components/ScrollHero";
import { UniversityPhotoCard } from "@/components/ui/university-photo-card";
import { UniversalSearchBar } from "@/components/UniversalSearchBar";
import { ScrollReveal, ScrollStaggerGroup, ScrollStaggerItem, DepthSection, ImageReveal, SectionDivider } from "@/components/motion";
import { EDITORIAL_IMAGES, HERO_MEDIA } from "@/data/editorial-assets";
import { PILLARS } from "@/components/ScrollHero";
import { DeadlineCountdownCard } from "@/components/DeadlineCountdownCard";
import { BookmarkButton, LivePulseStrip } from "@/components/engagement";
import { useBookmarkedUniversities } from "@/hooks/useBookmarkedUniversities";
import { universities } from "@/data/universities";
import { UNIVERSITY_IMAGES } from "@/data/university-images";
import { guides } from "@/data/guides";
import { callsQuery } from "@/lib/calls";
import { cmsConfigQuery, DEFAULT_CMS_CONFIG, buildWhatsappUrl } from "@/lib/cms-store";
import { sortCalls, callStatus, getCallStatusDetail, getLiveUniversityFee } from "@/lib/deadlines";
import { CallCard } from "@/components/CallCard";
import { HomeExtras } from "@/components/HomeExtras";
import { BRAND } from "@/data/brand";
import { motion } from "motion/react";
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
  { step: "05", title: "Visa & IELTS 6.0", desc: "Dhaka VFS file & financial proof", to: "/guides/student-visa" },
  { step: "06", title: "Arrival & Permesso", desc: "Codice Fiscale, housing & residence permit", to: "/guides" },
] as const;

const FEATURED_SLUGS = ["padova", "bologna", "sapienza", "polimi"] as const;

function Index() {
  const { data } = useSuspenseQuery(callsQuery);
  const { data: cmsData } = useQuery(cmsConfigQuery);
  const cms = cmsData ?? DEFAULT_CMS_CONFIG;
  const { isBookmarked, toggleBookmark } = useBookmarkedUniversities();
  const sorted = sortCalls(data);
  const openCount = data.filter((c) => getCallStatusDetail(c).official === "open").length;

  const waHref = buildWhatsappUrl(
    cms.branding.whatsappNumber || BRAND.whatsapp,
    "Hello! I want free consultation for Italian public university admission and DSU scholarship."
  );

  const trustMetrics = [
    {
      icon: Building2,
      value: `${universities.length}`,
      label: "Public Universities",
      desc: "Across 20 Italian Regions",
      accent: "text-[#D96B27] bg-[#D96B27]/10",
    },
    {
      icon: Calendar,
      value: `${Math.max(84, data.length)}+`,
      label: "Live Calls",
      desc: `${openCount} active intake rounds open`,
      accent: "text-[#10B981] bg-[#10B981]/10",
    },
    {
      icon: Coins,
      value: "Up to 100%",
      label: "DSU Tuition Waiver",
      desc: "+ €7,500–€8,500/yr ISEE stipend",
      accent: "text-[#C89B3C] bg-[#C89B3C]/12",
    },
    {
      icon: ShieldCheck,
      value: "IELTS 6.0",
      label: "Visa Track",
      desc: "CIMEA, DOV & Embassy compliant",
      accent: "text-[#111827] bg-black/5",
    },
  ];

  const featuredUniversities = FEATURED_SLUGS.map((slug) => universities.find((u) => u.slug === slug)).filter(
    (u): u is NonNullable<typeof u> => Boolean(u)
  );

  return (
    <>
      {/* 1. PREMIUM CINEMATIC HERO */}
      <section
        data-hero-section
        className="relative overflow-hidden bg-[#111827] text-[#FAF9F6]"
        style={{ willChange: "transform" }}
      >
        <div className="relative mx-auto flex min-h-[600px] sm:min-h-[680px] lg:min-h-[720px] w-full items-end">
          {/* Frame-1 instant poster layer (identical on SSR and client) */}
          <img
            src={HERO_MEDIA.poster.src}
            srcSet={HERO_MEDIA.poster.srcSet}
            sizes="100vw"
            alt={HERO_MEDIA.poster.alt}
            width={1376}
            height={768}
            fetchPriority="high"
            decoding="sync"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />

          {/* Smooth auto-playing looping video on both mobile and desktop */}
          <video
            src={HERO_MEDIA.videoUrl}
            poster={HERO_MEDIA.poster.src}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-100"
          />

          {/* Premium editorial gradient scrim with subtle noise texture */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(110deg, rgba(17,24,39,0.95) 0%, rgba(17,24,39,0.7) 50%, rgba(17,24,39,0.3) 100%)",
            }}
          />

          {/* Subtle vignette overlay for depth */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at 50% 0%, rgba(17,24,39,0.4) 0%, transparent 70%)",
            }}
          />

          {/* Foreground Content */}
          <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/85">
                <GraduationCap className="h-3.5 w-3.5 text-[#D96B27]" />
                <span>{cms.homepageHero.badgeText}</span>
              </div>

              <h1 className="mt-5 max-w-[13ch] font-display text-[2.65rem] font-extrabold tracking-[-0.045em] text-white sm:text-6xl lg:text-[4.75rem] leading-[1.04]">
                {cms.homepageHero.headline}
              </h1>

              <p className="mt-6 max-w-xl text-base sm:text-lg text-white/80 leading-relaxed">
                {cms.homepageHero.subheadline}
              </p>

              {/* Mobile-first stacked CTAs */}
              <div className="mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
                <Link
                  to="/consultation"
                  className="luxury-primary-cta inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold text-white"
                >
                  <span>{cms.homepageHero.primaryCtaText || "Book Free Consultation"}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <a
                  href={buildWhatsappUrl(
                    cms.branding.whatsappNumber || BRAND.whatsapp,
                    "Hello! I am planning to study in Italy. Could you please evaluate my profile and guide me on admission and scholarships?"
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-white/40 px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-white/10"
                >
                  <WhatsAppIcon className="h-4 w-4 fill-current" />
                  <span>{cms.homepageHero.secondaryCtaText || "Chat on WhatsApp"}</span>
                </a>

                <Link
                  to="/deadlines"
                  className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-3 py-3.5 text-sm font-semibold text-white/85 transition-colors hover:text-white hover:bg-white/10"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  <span>Explore Live Deadlines ({openCount} Open)</span>
                </Link>
              </div>
            </div>

            {/* Premium 4-Pillar Trust Strip */}
            <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-white/20 pt-6 sm:grid-cols-4 md:pr-28 lg:mt-12">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div key={pillar.title} className="min-w-0">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
                      <span className="flex items-center justify-center h-8 w-8 rounded-xl bg-[#D96B27]/15 text-[#D96B27]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="leading-snug">{pillar.title}</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                      {pillar.desc}
                    </p>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </section>

    {/* 2. UNIVERSAL INSTANT SEARCH BAR */}
    <UniversalSearchBar calls={data} />

    {/* 2b. LIVE PULSE ENGAGEMENT STRIP */}
    <section className="mx-auto max-w-6xl px-4 pt-5">
      <LivePulseStrip calls={data} />
    </section>

    {/* 3. TRUST METRICS STRIP - Enhanced */}
    <section className="mx-auto max-w-6xl px-4 pt-8">
      <DepthSection className="mx-auto max-w-6xl px-4 pt-8">
        <div className="grid grid-cols-2 divide-x divide-y divide-[#111827]/10 border-y border-[#111827]/10 md:grid-cols-4 md:divide-y-0">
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
    </section>

    {/* 3b. DEADLINE COUNTDOWN CARD */}
    <section className="mx-auto max-w-6xl px-4 pt-8">
      <DeadlineCountdownCard calls={data} />
    </section>

      {/* 4. APPLE-STYLE 6-STEP STUDENT JOURNEY SHOWCASE */}
      <ScrollReveal>
        <JourneyShowcaseSection />
      </ScrollReveal>

      {/* 5. FEATURED ITALIAN UNIVERSITIES SHOWCASE - Enhanced with actual campus imagery */}
      <ScrollReveal>
        <DepthSection className="relative mx-auto max-w-6xl px-4 pt-16">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#D96B27]">
                Destination Showcase · 47 Public Campuses
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                Featured Italian Public Universities
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#4B5563]">
                Explore tuition-free / DSU-eligible state universities with English-taught Bachelor's & Master's degrees.
              </p>
            </div>
            <Link
              to="/universities"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#D96B27] hover:underline whitespace-nowrap"
            >
              <span>View All {universities.length} Universities</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <ScrollStaggerGroup className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-2">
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
        </DepthSection>
      </ScrollReveal>

      {/* 5b. ADDITIONAL FEATURED UNIVERSITIES - Second Row */}
      <ScrollReveal>
        <DepthSection className="relative mx-auto max-w-6xl px-4 pt-10">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#D96B27]">
                More Featured Campuses
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                More Leading Italian Public Universities
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#4B5563]">
                Discover more tuition-free / DSU-eligible state universities with English-taught programmes.
              </p>
            </div>
            <Link
              to="/universities"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#D96B27] hover:underline whitespace-nowrap"
            >
              <span>View All {universities.length} Universities</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <ScrollStaggerGroup className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-2">
            {[
              "florence",
              "pisa",
              "turin",
              "milan",
            ].map((slug) => {
              const u = universities.find((uni) => uni.slug === slug);
              if (!u) return null;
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
        </DepthSection>
      </ScrollReveal>

      {/* 5b. EDITORIAL SPLIT: WHY STUDY IN ITALY & STUDENT LIFE - Enhanced with actual imagery */}
      <SectionDivider label="Life & Study in Italy" className="pt-14" />
      <ScrollReveal>
        <section className="mx-auto max-w-6xl px-4 pt-8">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div className="relative overflow-hidden rounded-3xl">
              <ImageReveal asset={EDITORIAL_IMAGES.campusLifeOutdoor} sizes="(max-width: 1024px) 100vw, 560px" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#111827]/80 via-transparent to-transparent" />
              <div className="relative z-10 p-8 sm:p-12 md:p-16">
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#D96B27]">
                  European Public Education
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                  World-class Italian campuses with regional DSU support
                </h2>
                <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#4B5563]">
                  Public universities in Italy combine centuries of academic tradition with 720+ English-taught Bachelor's, Master's, and PhD programmes—backed by income-based DSU tuition waivers and living grants.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to="/cities"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#111827]/15 bg-white px-5 py-2.5 text-xs sm:text-sm font-bold text-[#111827] hover:bg-[#F3F0EA] transition-colors"
                  >
                    <span>Explore 40+ University Cities</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/subjects"
                    className="inline-flex min-h-11 items-center gap-2 text-xs sm:text-sm font-bold text-[#D96B27] hover:underline px-2"
                  >
                    <span>Browse English Programmes</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-3xl">
              <ImageReveal asset={EDITORIAL_IMAGES.universityCampus} sizes="(max-width: 1024px) 100vw, 560px" />
              <div className="absolute inset-0 bg-gradient-to-l from-[#111827]/80 via-transparent to-transparent" />
              <div className="relative z-10 p-8 sm:p-12 md:p-16">
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#10B981]">
                  Beyond the Lecture Hall
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                  Daily student life, housing &amp; regional mobility
                </h2>
                <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#4B5563]">
                  From university canteens and student residences to regional rail passes and part-time work rights, plan your realistic monthly budget before you depart Dhaka.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to="/cost-calculator"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#111827]/15 bg-white px-5 py-2.5 text-xs sm:text-sm font-bold text-[#111827] hover:bg-[#F3F0EA] transition-colors"
                  >
                    <span>Open Living Cost Calculator</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/checklist"
                    className="inline-flex min-h-11 items-center gap-2 text-xs sm:text-sm font-bold text-[#D96B27] hover:underline px-2"
                  >
                    <span>Pre-Departure Checklist</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* NEW: WHY STUDY IN ITALY - Enhanced Editorial Section */}
      <ScrollReveal>
        <SectionDivider label="Why Choose Italy" className="pt-14" />
        <section className="mx-auto max-w-6xl px-4 pt-8">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div className="relative overflow-hidden rounded-3xl">
              <ImageReveal asset={EDITORIAL_IMAGES.italianTownSunset} sizes="(max-width: 1024px) 100vw, 560px" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#111827]/80 via-transparent to-transparent" />
              <div className="relative z-10 p-8 sm:p-12 md:p-16">
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#D96B27]">
                  Timeless Beauty
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                  Where History Meets Innovation
                </h2>
                <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#4B5563]">
                  Italy offers an unparalleled blend of Renaissance heritage and cutting-edge research. From medieval university towns like Bologna and Padua to modern innovation hubs in Milan and Turin, your education unfolds in inspiring surroundings.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to="/cities"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#111827]/15 bg-white px-5 py-2.5 text-xs sm:text-sm font-bold text-[#111827] hover:bg-[#F3F0EA] transition-colors"
                  >
                    <span>Explore 40+ University Cities</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/subjects"
                    className="inline-flex min-h-11 items-center gap-2 text-xs sm:text-sm font-bold text-[#D96B27] hover:underline px-2"
                  >
                    <span>Browse English Programmes</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-3xl">
              <ImageReveal asset={EDITORIAL_IMAGES.graduationCeremony} sizes="(max-width: 1024px) 100vw, 560px" />
              <div className="absolute inset-0 bg-gradient-to-l from-[#111827]/80 via-transparent to-transparent" />
              <div className="relative z-10 p-8 sm:p-12 md:p-16">
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#10B981]">
                  Proven Outcomes
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                  Your Degree Opens Global Doors
                </h2>
                <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#4B5563]">
                  Italian degrees are recognized worldwide. Graduates access EU job markets, prestigious PhD programs, and international research networks—all with the DSU scholarship backing your journey.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to="/scholarships"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#111827]/15 bg-white px-5 py-2.5 text-xs sm:text-sm font-bold text-[#111827] hover:bg-[#F3F0EA] transition-colors"
                  >
                    <span>Explore DSU Scholarships</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/guides"
                    className="inline-flex min-h-11 items-center gap-2 text-xs sm:text-sm font-bold text-[#D96B27] hover:underline px-2"
                  >
                    <span>Read Success Stories</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* 6. LIVE ADMISSION CALLS & DEADLINES */}
      <ScrollReveal>
        <section className="mx-auto max-w-6xl px-4 pt-16">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#D96B27]">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]"></span>
                </span>
                <span>Live Admission Rounds · A.Y. 2026/27 Intake</span>
              </div>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                Active University Deadlines & Calls
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#4B5563]">
                Verified intake rounds open for international students: Bachelor's and Master's admissions, fees, and requirements.
              </p>
            </div>
            <Link
              to="/deadlines"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#D96B27] hover:underline whitespace-nowrap"
            >
              <span>Explore All Deadlines ({data.length})</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <ScrollStaggerGroup className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {sorted.slice(0, 6).map((c) => (
              <ScrollStaggerItem key={c.id}>
                <CallCard call={c} />
              </ScrollStaggerItem>
            ))}
          </ScrollStaggerGroup>
        </section>
      </ScrollReveal>

      {/* 7. DSU SCHOLARSHIP EDITORIAL BANNER - Enhanced with actual imagery */}
      <ScrollReveal>
        <section className="mx-auto max-w-6xl px-4 pt-16">
          <div className="relative overflow-hidden rounded-3xl border border-black/10 bg-[#111827] shadow-xl">
            <div className="relative overflow-hidden rounded-3xl">
              <img
                src={EDITORIAL_IMAGES.scholarshipFinancialPlanning.src}
                srcSet={EDITORIAL_IMAGES.scholarshipFinancialPlanning.srcSet}
                sizes="(max-width: 1024px) 100vw, 1152px"
                width={EDITORIAL_IMAGES.scholarshipFinancialPlanning.width}
                height={EDITORIAL_IMAGES.scholarshipFinancialPlanning.height}
                alt={EDITORIAL_IMAGES.scholarshipFinancialPlanning.alt}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#111827]/95 via-[#111827]/70 to-transparent" />
              <div className="relative z-10 p-7 sm:p-10 md:p-14 max-w-2xl text-white space-y-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/20 border border-[#10B981]/40 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#6EE7B7]">
                  <Coins className="h-3.5 w-3.5" />
                  <span>DSU Regional Welfare Grants · ISEE Parificato</span>
                </span>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
                  Up to 100% Tuition Waiver + €7,500–€8,500 Annual Stipend
                </h2>
                <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                  Every Italian region (ER.GO, DSU Toscana, EDISU Piemonte, LazioDiSCo, ALiSEO) awards need-based scholarships covering full tuition, free canteen meals, and housing support.
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link
                    to="/scholarships"
                    className="luxury-primary-cta inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs sm:text-sm font-bold"
                  >
                    <span>Explore Regional DSU Portals</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/cost-calculator"
                    className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 backdrop-blur-md px-5 py-3 text-xs sm:text-sm font-bold text-white hover:bg-white/20 transition"
                  >
                    <span>Simulate Your DSU Budget</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* 8. LIVE TOOLS BENTO GRID */}
      <ScrollReveal>
        <section className="mx-auto max-w-6xl px-4 pt-16">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#D96B27]">
              Interactive Planning Suite
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              Live Admissions & Eligibility Tools
            </h2>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-6">
            <Link
              to="/deadlines"
              className="luxury-glass-card group rounded-3xl p-6 md:col-span-3 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#10B981]/12 text-[#10B981]">
                    <Calendar className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-[#10B981]/10 border border-[#10B981]/25 px-2.5 py-0.5 text-[10px] font-black text-[#065F46] uppercase">
                    {openCount} Open Now
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors">
                  Live Admission Deadlines
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563]">
                  Track 1st, 2nd & 3rd intake rounds with application fees and closing countdowns.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#D96B27]">
                <span>Open Deadlines</span>
                <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>

            <Link
              to="/cents-seat-tracker"
              className="luxury-glass-card group rounded-3xl p-6 md:col-span-3 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D96B27]/12 text-[#D96B27]">
                    <Zap className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-black text-amber-800 uppercase">
                    WhatsApp Alerts
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors">
                  CEnT-S & TOLC Seat Tracker
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563]">
                  Monitor live @CASA and in-person exam seats with instant WhatsApp alerts when seats open.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#D96B27]">
                <span>Track Exam Seats</span>
                <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>

            <Link
              to="/finder"
              className="luxury-glass-card group rounded-3xl p-6 md:col-span-2 flex flex-col justify-between"
            >
              <div>
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#D96B27]/10 text-[#D96B27]">
                  <Search className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors">
                  AI Course Finder
                </h3>
                <p className="mt-1.5 text-xs text-[#4B5563]">
                  Match English-taught programmes to your GPA, IELTS & study stream.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#D96B27]">
                <span>Find Programmes</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              to="/cost-calculator"
              className="luxury-glass-card group rounded-3xl p-6 md:col-span-2 flex flex-col justify-between"
            >
              <div>
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#C89B3C]/15 text-[#926B18]">
                  <Wallet className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors">
                  Cost Calculator
                </h3>
                <p className="mt-1.5 text-xs text-[#4B5563]">
                  Simulate rent, food, tuition & DSU net cost across 40+ Italian cities.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#D96B27]">
                <span>Calculate Budget</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              to="/map"
              className="luxury-glass-card group rounded-3xl p-6 md:col-span-2 flex flex-col justify-between"
            >
              <div>
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#10B981]/12 text-[#10B981]">
                  <MapPin className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors">
                  Interactive Italy Map
                </h3>
                <p className="mt-1.5 text-xs text-[#4B5563]">
                  Explore all 47 campuses geographically by region and cost tier.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#D96B27]">
                <span>Open Campus Map</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        </section>
      </ScrollReveal>

      {/* 9. 100% FULLY FUNDED ITALIAN PHD RESEARCH SECTION */}
      <ScrollReveal>
        <section className="mx-auto max-w-6xl px-4 pt-16">
          <div className="luxury-glass-card relative overflow-hidden rounded-3xl p-6 sm:p-8 md:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D96B27]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#D96B27]">
                  <GraduationCap className="h-3.5 w-3.5" />
                  100% Fully Funded · Statutory Research Fellowship
                </span>
                <h2 className="mt-3 text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-[#111827]">
                  PhD in Italy (Dottorato di Ricerca)
                </h2>
                <p className="mt-2 max-w-2xl text-sm sm:text-base text-[#4B5563] leading-relaxed">
                  Italian public universities offer prestigious 3-year doctoral positions with guaranteed tax-free monthly stipends, zero tuition fees, and complete research funding.
                </p>
              </div>
              <Link
                to="/guides/$slug"
                params={{ slug: "phd-in-italy" }}
                className="luxury-primary-cta inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs sm:text-sm font-bold shrink-0"
              >
                <span>Explore Step-by-Step PhD Guide</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-black/8 bg-white/80 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-[#D96B27]">Monthly Stipend</p>
                <p className="mt-1 text-xl font-bold text-[#111827]">€1,200 – €1,650/mo</p>
                <p className="mt-1 text-xs text-[#4B5563]">
                  Tax-free statutory stipend deposited directly into your bank under MUR Decree 247/2022.
                </p>
              </div>
              <div className="rounded-2xl border border-black/8 bg-white/80 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-[#10B981]">Research Abroad</p>
                <p className="mt-1 text-xl font-bold text-[#111827]">+50% Extra Bonus</p>
                <p className="mt-1 text-xs text-[#4B5563]">
                  Monthly stipend increases by 50% (approx. +€600/mo) when conducting research abroad (up to 12 months).
                </p>
              </div>
              <div className="rounded-2xl border border-black/8 bg-white/80 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-700">Research Budget</p>
                <p className="mt-1 text-xl font-bold text-[#111827]">€1,624/yr Allowance</p>
                <p className="mt-1 text-xs text-[#4B5563]">
                  Dedicated annual budget for international conferences, journal publications, hardware, and travel.
                </p>
              </div>
              <div className="rounded-2xl border border-black/8 bg-white/80 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">No Age Limit</p>
                <p className="mt-1 text-xl font-bold text-[#111827]">Zero Tuition Fees</p>
                <p className="mt-1 text-xs text-[#4B5563]">
                  100% tuition waiver, National Health Insurance (SSN) access, and open to graduating Master's students.
                </p>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* 10. CONSULTATION JOURNEY EDITORIAL CTA BANNER - Enhanced with actual imagery */}
      <ScrollReveal>
        <section className="mx-auto max-w-6xl px-4 pt-16">
          <div className="relative overflow-hidden rounded-3xl border border-black/10 bg-[#111827] shadow-xl">
            <div className="relative overflow-hidden rounded-3xl">
              <img
                src={EDITORIAL_IMAGES.admissionsConsultation.src}
                srcSet={EDITORIAL_IMAGES.admissionsConsultation.srcSet}
                sizes="(max-width: 1024px) 100vw, 1152px"
                width={EDITORIAL_IMAGES.admissionsConsultation.width}
                height={EDITORIAL_IMAGES.admissionsConsultation.height}
                alt={EDITORIAL_IMAGES.admissionsConsultation.alt}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#111827]/95 via-[#111827]/70 to-transparent" />
              <div className="relative z-10 p-7 sm:p-10 md:p-14 max-w-2xl text-white space-y-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D96B27]/25 border border-[#D96B27]/45 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>1-on-1 Free Profile Assessment</span>
                </span>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
                  Get Your GPA, CIMEA & DSU Eligibility Reviewed Today
                </h2>
                <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                  Speak directly with our Euro-Bangla admissions counselors for honest university shortlisting, SOP/CV review, and Dhaka Embassy visa timeline planning.
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link
                    to="/consultation"
                    className="luxury-primary-cta inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs sm:text-sm font-bold"
                  >
                    <GraduationCap className="h-4 w-4" />
                    <span>Book Free Consultation</span>
                  </Link>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#10B981] px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-lg hover:bg-[#059669] transition"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    <span>Chat on WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* NEW: PREMIUM FOOTER */}
      <footer className="bg-[#111827] text-white/80 pt-16 pb-8">
        <div className="mx-auto max-w-6xl px-4">
          <div className="grid gap-10 lg:grid-cols-4">
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-8 w-8 text-[#D96B27]" />
                <span className="font-display text-xl font-extrabold text-white">Euro-Bangla</span>
              </div>
              <p className="text-white/60 max-w-md">
                Your trusted pathway to study in Italy. Expert guidance for admissions, scholarships, and student visa—backed by consular-aligned expertise.
              </p>
              <div className="flex gap-4">
                <a href="https://wa.me/8801XXXXXXXXX" target="_blank" rel="noopener noreferrer" className="text-white/60 hover:text-white transition-colors">
                  <WhatsAppIcon className="h-5 w-5" />
                </a>
                <a href="https://facebook.com/eurobangla" target="_blank" rel="noopener noreferrer" className="text-white/60 hover:text-white transition-colors">
                  <span className="h-5 w-5">📘</span>
                </a>
                <a href="https://instagram.com/eurobangla" target="_blank" rel="noopener noreferrer" className="text-white/60 hover:text-white transition-colors">
                  <span className="h-5 w-5">📷</span>
                </a>
                <a href="https://youtube.com/@eurobangla" target="_blank" rel="noopener noreferrer" className="text-white/60 hover:text-white transition-colors">
                  <span className="h-5 w-5">▶️</span>
                </a>
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="font-bold text-white">Quick Links</h4>
              <nav className="space-y-2">
                <Link to="/universities" className="block text-white/70 hover:text-white transition-colors">Universities</Link>
                <Link to="/deadlines" className="block text-white/70 hover:text-white transition-colors">Deadlines</Link>
                <Link to="/scholarships" className="block text-white/70 hover:text-white transition-colors">Scholarships</Link>
                <Link to="/cents-seat-tracker" className="block text-white/70 hover:text-white transition-colors">CEnT-S Tracker</Link>
                <Link to="/finder" className="block text-white/70 hover:text-white transition-colors">Course Finder</Link>
                <Link to="/cost-calculator" className="block text-white/70 hover:text-white transition-colors">Cost Calculator</Link>
                <Link to="/guides" className="block text-white/70 hover:text-white transition-colors">Guides</Link>
              </nav>
            </div>
            <div className="space-y-4">
              <h4 className="font-bold text-white">Resources</h4>
              <nav className="space-y-2">
                <Link to="/checklist" className="block text-white/70 hover:text-white transition-colors">Pre-Departure Checklist</Link>
                <Link to="/cost-calculator" className="block text-white/70 hover:text-white transition-colors">Cost Calculator</Link>
                <Link to="/map" className="block text-white/70 hover:text-white transition-colors">Campus Map</Link>
                <Link to="/guides" className="block text-white/70 hover:text-white transition-colors">All Guides</Link>
                <Link to="/guides" className="block text-white/70 hover:text-white transition-colors">FAQ</Link>
              </nav>
            </div>
            <div className="space-y-4">
              <h4 className="font-bold text-white">Contact</h4>
              <address className="not-italic text-white/70 space-y-2">
                <p>Euro-Bangla Student Helpline</p>
                <p>Dhaka, Bangladesh</p>
                <p><a href="mailto:info@eurobangla.com" className="hover:text-white transition-colors">info@eurobangla.com</a></p>
                <p><a href="tel:+8801XXXXXXXXX" className="hover:text-white transition-colors">+880 1XXX XXXXXXX</a></p>
              </address>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-white/50 text-sm">© 2025 Euro-Bangla. All rights reserved.</p>
            <div className="flex gap-6 text-sm text-white/50">
              <Link to="/privacy-policy" className="hover:text-white transition-colors">Privacy</Link>
              <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
              <Link to="/privacy-policy" className="hover:text-white transition-colors">Cookies</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* 11. OFFICIAL GUIDES & STEP-BY-STEP TUTORIALS */}
      <ScrollReveal>
        <section className="mx-auto max-w-6xl px-4 pt-16">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#D96B27]">
                <span className="h-2 w-2 rounded-full bg-[#D96B27] inline-block"></span>
                <span>Official Guides & Step-by-Step Tutorials</span>
              </div>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                Your Complete Pathway to Italy
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#4B5563]">
                Verified, consular-aligned instructions for admissions, scholarships, legalisations, and student visas.
              </p>
            </div>
            <Link
              to="/guides"
              className="text-xs sm:text-sm font-bold text-[#D96B27] hover:underline whitespace-nowrap inline-flex items-center gap-1"
            >
              <span>Explore All Guides ({guides.length})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <ScrollStaggerGroup className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                guide: guides.find((g) => g.slug === "phd-in-italy"),
                badge: "100% FUNDED",
                badgeColor: "bg-emerald-100 text-emerald-900 border-emerald-200",
              },
              {
                guide: guides.find((g) => g.slug === "declaration-of-value-dov"),
                badge: "DOV vs CIMEA",
                badgeColor: "bg-blue-100 text-blue-900 border-blue-200",
              },
              {
                guide: guides.find((g) => g.slug === "student-visa"),
                badge: "IELTS 6.0 MANDATORY",
                badgeColor: "bg-rose-100 text-rose-900 border-rose-200",
              },
              {
                guide: guides.find((g) => g.slug === "scholarship-dsu"),
                badge: "€7k–€8.5k/YR + WAIVER",
                badgeColor: "bg-amber-100 text-amber-900 border-amber-200",
              },
              {
                guide: guides.find((g) => g.slug === "application-requirements-documents"),
                badge: "GPA / CGPA RULES",
                badgeColor: "bg-purple-100 text-purple-900 border-purple-200",
              },
              {
                guide: guides.find((g) => g.slug === "offer-letter"),
                badge: "ADMISSION CALLS",
                badgeColor: "bg-sky-100 text-sky-900 border-sky-200",
              },
            ]
              .filter((item): item is { guide: (typeof guides)[0]; badge: string; badgeColor: string } => Boolean(item.guide))
              .map(({ guide: g, badge, badgeColor }, i) => (
                <ScrollStaggerItem key={g.slug}>
                  <Link
                    to="/guides/$slug"
                    params={{ slug: g.slug }}
                    className="luxury-glass-card group rounded-3xl p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                          {String(i + 1).padStart(2, "0")} · {g.category}
                        </p>
                        <span className={`rounded-full px-2 py-0.5 text-[9px] font-black border uppercase tracking-wide ${badgeColor}`}>
                          {badge}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base sm:text-lg font-bold tracking-tight text-[#111827] group-hover:text-[#D96B27] transition-colors leading-snug">
                        {g.title}
                      </h3>
                      <p className="mt-2 text-xs sm:text-sm text-[#4B5563] line-clamp-2 leading-relaxed">
                        {g.summary}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-black/5 pt-3 text-xs">
                      <span className="font-semibold text-[#4B5563]">Step-by-step tutorial</span>
                      <span className="inline-flex items-center font-bold text-[#D96B27] group-hover:translate-x-1 transition-transform">
                        Read guide →
                      </span>
                    </div>
                  </Link>
                </ScrollStaggerItem>
              ))}
          </ScrollStaggerGroup>
        </section>
      </ScrollReveal>

      {/* 12. EXTENDED FEATURES, REVIEWS & FAQ */}
      <HomeExtras />

      {/* 13. CONSULTATION BOOKING SECTION */}
      <ConsultationForm />
    </>
  );
}

function JourneyShowcaseSection() {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") return;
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
        {/* Left Sticky Storytelling Panel on Desktop */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#D96B27]">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            Step-by-Step Admissions Roadmap
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#111827] leading-tight">
            Your 6-Step Pathway to Italy
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
            From checking eligibility and CEnT-S seat availability to Universitaly pre-enrolment, DSU funding, and visa approval.
          </p>

          {/* Desktop Active Step Spotlight */}
          <div className="hidden lg:block luxury-glass-card rounded-3xl p-5 border border-[#D96B27]/20">
            <div className="flex items-center justify-between text-xs font-bold text-[#D96B27]">
              <span>ACTIVE STAGE · {current.step} / 06</span>
              <span className="text-[#10B981]">Verified Workflow</span>
            </div>
            <h3 className="mt-2 text-lg font-extrabold text-[#111827]">{current.title}</h3>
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

        {/* Right Step Cards (2-col on mobile, 2-col editorial stack on lg+) */}
        <div className="lg:col-span-7 grid grid-cols-2 gap-3 sm:gap-4">
          {JOURNEY_STEPS.map((s, idx) => {
            const isActive = idx === activeIdx;
            return (
              <Link
                key={s.step}
                to={s.to as any}
                data-journey-step={idx}
                onMouseEnter={() => setActiveIdx(idx)}
                className={`luxury-glass-card group rounded-2xl p-4 sm:p-5 flex flex-col justify-between transition duration-300 ${
                  isActive ? "lg:border-[#D96B27]/45 lg:shadow-md" : ""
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
                  <h3 className="mt-3 text-sm sm:text-base font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors">
                    {s.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#4B5563] leading-snug">{s.desc}</p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#D96B27]">
                  <span>Explore</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
