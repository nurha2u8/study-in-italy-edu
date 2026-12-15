import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import fallbackHeroImg from "@/assets/hero-italy.jpg";
import { HERO_MEDIA } from "@/data/editorial-assets";
import { bySlug, universities } from "@/data/universities";
import { UniversalSearchBar } from "@/components/UniversalSearchBar";
import { fullCmsQuery, resolvePageHeroConfig } from "@/lib/admin-cms";
import { ArrowRight, Calendar } from "@/components/Icons";
import {
  callAnchorId,
  classifyDeadline,
  daysLeft,
  deadlineInstant,
  decodeHtmlEntities,
  formatDeadlineDate,
  resolveCanonicalUniversitySlug,
  type CallRow,
} from "@/lib/deadlines";
import { useQuery } from "@tanstack/react-query";
import { HeroCard } from "@/components/HeroCard";
import { ItalyMap3D } from "@/components/ItalyMap3D";
import { ITALY_HERO_VIDEO, type HeroMediaAsset } from "@/lib/hero-media";

interface ScrollHeroProps {
  calls: CallRow[];
  openCount: number;
  closingSoonCount?: number;
  badgeText: string;
  headline: string;
  subheadline: string;
  primaryCtaText?: string;
}

function selectNextUpcomingDeadline(calls: CallRow[]): {
  call: CallRow;
  universityName: string;
  callLabel: string;
  closeLabel: string;
  days: number | null;
  isUrgent: boolean;
} | null {
  const candidates = calls
    .filter((c) => {
      if (c.hidden) return false;
      const cat = classifyDeadline(c);
      return (cat === "closing_soon" || cat === "open") && deadlineInstant(c.close_date) !== null;
    })
    .sort((a, b) => (deadlineInstant(a.close_date) ?? Infinity) - (deadlineInstant(b.close_date) ?? Infinity));

  const next = candidates[0];
  if (!next) return null;

  const canonicalSlug = resolveCanonicalUniversitySlug(next.university_slug);
  const uni = bySlug(canonicalSlug);
  const universityName = decodeHtmlEntities(next.university_name || uni?.name || next.university_slug);
  const callLabel = decodeHtmlEntities(next.call_name || "").trim();
  const closeLabel = formatDeadlineDate(next.close_date);
  const remaining = daysLeft(next.close_date);
  const isUrgent = classifyDeadline(next) === "closing_soon";

  return {
    call: next,
    universityName,
    callLabel,
    closeLabel,
    days: remaining,
    isUrgent,
  };
}

export function ScrollHero({
  calls,
  openCount,
  closingSoonCount = 0,
  badgeText,
  headline,
  subheadline,
  primaryCtaText,
}: ScrollHeroProps) {
  const { data: cmsSnapshot } = useQuery(fullCmsQuery);
  const pageCfg = resolvePageHeroConfig("/", cmsSnapshot?.pageConfigs);
  const hasCustomPoster = Boolean(cmsSnapshot?.pageConfigs?.["/"]?.poster_url);
  const [posterSrc, setPosterSrc] = useState(
    hasCustomPoster ? pageCfg.posterUrl : HERO_MEDIA.poster.src,
  );

  const effectiveHeadline =
    cmsSnapshot?.pageConfigs?.["/"]?.title || headline || pageCfg.title;
  const effectiveSubheadline =
    cmsSnapshot?.pageConfigs?.["/"]?.subtitle || subheadline || pageCfg.subtitle;
  const effectivePrimaryCta =
    cmsSnapshot?.pageConfigs?.["/"]?.cta_label || primaryCtaText || "Explore Universities";
  const effectivePrimaryHref = cmsSnapshot?.pageConfigs?.["/"]?.cta_href || "/universities";

  useEffect(() => {
    if (hasCustomPoster && pageCfg.posterUrl) setPosterSrc(pageCfg.posterUrl);
  }, [hasCustomPoster, pageCfg.posterUrl]);

  const upcoming = useMemo(() => selectNextUpcomingDeadline(calls), [calls]);

  // The Italy hero loop from design-reference-assets fills the card; a CMS poster replaces its poster.
  const cmsVideo = cmsSnapshot?.pageConfigs?.["/"]?.video_url;
  const heroMedia: HeroMediaAsset = {
    ...ITALY_HERO_VIDEO,
    image: posterSrc,
    srcSet: !hasCustomPoster && posterSrc === HERO_MEDIA.poster.src ? HERO_MEDIA.poster.srcSet : undefined,
    ...(cmsVideo ? { video: cmsVideo } : {}),
    ...(pageCfg.videoEnabled ? {} : { kind: "image" as const }),
  };

  return (
    <HeroCard
      wide
      media={heroMedia}
      labelledBy="home-hero-title"
      className="home-hero-card"
      onImageError={() => setPosterSrc(fallbackHeroImg)}
    >
      <div data-hero-section className="min-w-0">
        {/* Compact deadline highlight → H1 → Context → Description → Search & CTAs */}
        <div className="min-w-0 max-w-xl lg:max-w-[38rem]">
          {/* 1. Compact Upcoming-Deadline Highlight (above headline & intro copy) */}
          {upcoming ? (
            <Link
              to="/deadlines"
              hash={callAnchorId(upcoming.call.id)}
              data-testid="hero-deadline-highlight"
              className="group mb-4 inline-flex w-full sm:w-auto max-w-full flex-wrap items-center justify-between sm:justify-start gap-x-2.5 gap-y-1.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs text-[var(--foreground)] shadow-xs [text-shadow:none] transition-[border-color,box-shadow] duration-150 hover:border-[var(--primary)]/45 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              <span className="inline-flex min-w-0 items-center gap-2">
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    upcoming.isUrgent
                      ? "bg-[#FFFBEB] text-[#92400E] border border-amber-200"
                      : "bg-[#ECFDF5] text-[#065F46] border border-emerald-200"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${
                      upcoming.isUrgent ? "bg-[#D97706]" : "bg-[#10B981]"
                    }`}
                  />
                  {upcoming.days !== null
                    ? upcoming.days === 0
                      ? "Closes today"
                      : upcoming.days === 1
                        ? "1 day left"
                        : `${upcoming.days} days left`
                    : "Next deadline"}
                </span>
                <span className="min-w-0 truncate font-bold text-[var(--foreground)]">
                  {upcoming.universityName}
                  {upcoming.callLabel ? (
                    <span className="font-medium text-[var(--muted-foreground)]"> · {upcoming.callLabel}</span>
                  ) : null}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[var(--muted-foreground)] tabular-nums">
                <span>{upcoming.closeLabel}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--primary)] transition-transform duration-150 motion-safe:group-hover:translate-x-0.5" />
              </span>
            </Link>
          ) : (
            <Link
              to="/deadlines"
              data-testid="hero-deadline-highlight"
              className="group mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--foreground)] shadow-xs [text-shadow:none] transition hover:border-[var(--primary)]/45"
            >
              <Calendar className="h-3.5 w-3.5 text-[var(--primary)]" />
              <span>Track live Italian university deadlines</span>
              <ArrowRight className="h-3.5 w-3.5 text-[var(--primary)] transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          )}

          {/* 2. Primary Homepage Headline */}
          <h1 id="home-hero-title" className="max-w-[18ch] font-display text-[2rem] min-[390px]:text-[2.15rem] font-extrabold leading-[1.05] tracking-[-0.03em] text-white text-balance sm:text-5xl lg:text-[3.35rem]">
            {effectiveHeadline}
          </h1>

          {/* 3. Academic-Year / Admissions Context */}
          {badgeText && (
            <p className="mt-2 text-xs sm:mt-3 sm:text-sm font-semibold text-[#F7C9A3] tracking-[-0.01em]">
              {badgeText}
            </p>
          )}

          {/* 4. Supporting Description */}
          <p className="mt-2 max-w-[60ch] text-sm leading-[1.5] sm:mt-3 text-white/90 sm:text-base lg:text-[1.05rem] lg:leading-[1.6]">
            {effectiveSubheadline}
          </p>
          {!effectiveSubheadline.includes(String(universities.length)) && (
            <p className="mt-2 text-sm font-semibold text-white">
              Compare {universities.length} public universities in Italy.
            </p>
          )}

          {/* 5. Search & Clear Primary / Secondary Actions */}
          <div className="mt-3 max-w-xl sm:mt-5">
            <UniversalSearchBar
              calls={calls}
              submitLabel={effectivePrimaryCta}
              emptyDestination={effectivePrimaryHref}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 pr-14 sm:pr-0">
            <Link
              to="/deadlines"
              className="luxury-secondary-cta [text-shadow:none] inline-flex min-h-12 items-center gap-2 rounded-xl px-5 text-sm font-bold"
            >
              <Calendar className="h-4 w-4 text-[var(--primary)]" />
              <span>Check all deadlines</span>
              {openCount > 0 && <span className="sr-only">({openCount} open{closingSoonCount > 0 ? `, ${closingSoonCount} closing soon` : ""})</span>}
            </Link>
            <Link
              to="/scholarships"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-white underline underline-offset-4 transition hover:text-[#F7C9A3]"
            >
              <span>Explore DSU Scholarships</span>
            </Link>
          </div>
        </div>

        {/* T17 signature visual: the floating Italy map, in the lower area of the same card
            (below the text up to 1279px, lower right beside it from 1280px, where the text column leaves room). */}
        <ItalyMap3D className="mt-6 aspect-[6/5] w-full sm:mt-8 sm:aspect-[8/5] lg:mx-auto lg:max-w-[40rem] xl:absolute xl:mx-0 xl:max-w-none xl:bottom-4 xl:right-2 xl:top-[16%] xl:mt-0 xl:aspect-auto xl:w-[46%]" />
      </div>
    </HeroCard>
  );
}
