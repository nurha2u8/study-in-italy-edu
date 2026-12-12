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

  return (
    <section data-hero-section className="home-hero bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto grid max-w-7xl items-center gap-7 px-4 pb-6 pt-5 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12 lg:px-8 lg:pb-10 lg:pt-10">
        {/* Left column: Compact deadline highlight → H1 → Context → Description → Search & CTAs */}
        <div className="min-w-0 max-w-2xl">
          {/* 1. Compact Upcoming-Deadline Highlight (above headline & intro copy) */}
          {upcoming ? (
            <Link
              to="/deadlines"
              hash={callAnchorId(upcoming.call.id)}
              data-testid="hero-deadline-highlight"
              className="group mb-4 inline-flex w-full sm:w-auto max-w-full flex-wrap items-center justify-between sm:justify-start gap-x-2.5 gap-y-1.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs text-[var(--foreground)] shadow-xs transition-[border-color,box-shadow] duration-150 hover:border-[var(--primary)]/45 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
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
              className="group mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--foreground)] shadow-xs transition hover:border-[var(--primary)]/45"
            >
              <Calendar className="h-3.5 w-3.5 text-[var(--primary)]" />
              <span>Track live Italian university deadlines</span>
              <ArrowRight className="h-3.5 w-3.5 text-[var(--primary)] transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          )}

          {/* 2. Primary Homepage Headline */}
          <h1 className="max-w-[18ch] font-display text-[2.15rem] font-extrabold leading-[1.05] tracking-[-0.03em] text-[var(--foreground)] text-balance sm:text-5xl lg:text-[3.35rem]">
            {effectiveHeadline}
          </h1>

          {/* 3. Academic-Year / Admissions Context */}
          {badgeText && (
            <p className="mt-3 text-xs sm:text-sm font-semibold text-[var(--primary-hover)] tracking-[-0.01em]">
              {badgeText}
            </p>
          )}

          {/* 4. Supporting Description */}
          <p className="mt-3 max-w-[60ch] text-[0.95rem] leading-[1.55] text-[var(--muted-foreground)] sm:text-base lg:text-[1.05rem] lg:leading-[1.6]">
            {effectiveSubheadline}
          </p>
          {!effectiveSubheadline.includes(String(universities.length)) && (
            <p className="mt-2 text-sm font-semibold text-[var(--foreground)]">
              Compare {universities.length} public universities in Italy.
            </p>
          )}

          {/* 5. Search & Clear Primary / Secondary Actions */}
          <div className="mt-5 max-w-xl">
            <UniversalSearchBar
              calls={calls}
              submitLabel={effectivePrimaryCta}
              emptyDestination={effectivePrimaryHref}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 pr-14 sm:pr-0">
            <Link
              to="/deadlines"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[var(--primary-hover)] underline-offset-4 transition hover:underline"
            >
              <span>Check all deadlines</span>
              <ArrowRight className="h-4 w-4" />
              {openCount > 0 && (
                <span className="tabular-nums font-semibold text-[var(--muted-foreground)]">
                  ({openCount} open{closingSoonCount > 0 ? ` · ${closingSoonCount} closing soon` : ""})
                </span>
              )}
            </Link>
            <Link
              to="/scholarships"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--foreground)] underline-offset-4 transition hover:text-[var(--primary-hover)] hover:underline"
            >
              <span>Explore DSU Scholarships</span>
            </Link>
          </div>
        </div>

        {/* Right column: Sunlit Italian Editorial Photography (no decorative caption below image) */}
        <div className="min-w-0">
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] shadow-soft lg:rounded-3xl">
            <img
              src={posterSrc}
              srcSet={!hasCustomPoster && posterSrc === HERO_MEDIA.poster.src ? HERO_MEDIA.poster.srcSet : undefined}
              sizes="(max-width: 1023px) 100vw, 46vw"
              onError={() => setPosterSrc(fallbackHeroImg)}
              alt={HERO_MEDIA.poster.alt}
              width={HERO_MEDIA.poster.width}
              height={HERO_MEDIA.poster.height}
              fetchPriority="high"
              decoding="async"
              className="home-hero__image aspect-[4/3] w-full object-cover object-center lg:aspect-[5/4]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
