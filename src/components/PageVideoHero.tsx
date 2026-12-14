import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fullCmsQuery, resolvePageHeroConfig } from "@/lib/admin-cms";
import { routeHeroMedia, type HeroMediaAsset } from "@/lib/hero-media";
import { ArrowRight } from "@/components/Icons";
import { HeroCard, HeroPanel } from "@/components/HeroCard";

interface PageVideoHeroProps {
  routePath: string;
  eyebrowOverride?: string;
  titleOverride?: string;
  subtitleOverride?: string;
  posterOverride?: string;
  compact?: boolean;
  headingAs?: "h1" | "h2";
  children?: ReactNode;
}

/**
 * Page opener for secondary routes (T3, recomposed as a full-bleed photocard in T16).
 *
 * The route's own photo or video (src/lib/hero-media.ts) fills the whole card; breadcrumb, CMS eyebrow,
 * title, subtitle, notice and CTA sit on top of it behind a scrim. A CMS poster or video set by an
 * administrator replaces the default media. Extra content (stats, search) sits on a frosted panel.
 */
export function PageVideoHero({
  routePath,
  eyebrowOverride,
  titleOverride,
  subtitleOverride,
  posterOverride,
  compact,
  headingAs = "h1",
  children,
}: PageVideoHeroProps) {
  const { data: snapshot } = useQuery(fullCmsQuery);
  const cfg = resolvePageHeroConfig(routePath, snapshot?.pageConfigs);
  const cms = snapshot?.pageConfigs?.[routePath];

  const isCompact = compact ?? cfg.compact ?? false;
  const eyebrow = eyebrowOverride || cfg.eyebrow;
  const title = titleOverride || cfg.title;
  const subtitle = subtitleOverride || cfg.subtitle;

  const base = routeHeroMedia(routePath);
  const cmsPoster = posterOverride || cms?.poster_url;
  const cmsVideo = cms?.video_url;
  const videoAllowed = cfg.videoEnabled;
  const media: HeroMediaAsset = {
    ...base,
    ...(cmsPoster ? { image: cmsPoster, srcSet: undefined } : {}),
    ...(cmsVideo ? { kind: "video" as const, video: cmsVideo } : {}),
    ...(!videoAllowed ? { kind: "image" as const } : {}),
  };

  if (!cfg.isPublished) {
    return (
      <section className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-10 text-center">
        <p className="text-sm font-semibold text-[var(--foreground)]">
          {cfg.customNotice || "This page is currently hidden by the site administrator."}
        </p>
      </section>
    );
  }

  const HeadingTag = headingAs;
  const hasCta = Boolean(cfg.ctaLabel && cfg.ctaHref && !children);

  return (
    <HeroCard media={media} labelledBy="page-header-title" compact={isCompact}>
      <div className="max-w-3xl" data-compact={isCompact ? "true" : "false"}>
        <nav aria-label="Breadcrumb" className="page-header__rise mb-3 hidden sm:block" style={{ animationDelay: "0ms" }}>
          <ol className="flex flex-wrap items-center gap-x-2 text-[13px] text-white/80">
            <li>
              <Link
                to="/"
                className="inline-flex min-h-6 items-center rounded-sm underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Home
              </Link>
            </li>
            <li aria-hidden="true" className="text-white/50">
              /
            </li>
            <li>
              <span aria-current="page" className="font-medium text-white">
                {cfg.label}
              </span>
            </li>
          </ol>
        </nav>

        {eyebrow && (
          <p
            className="page-header__rise flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[#F7C9A3]"
            style={{ animationDelay: "40ms" }}
          >
            <span aria-hidden="true" className="h-px w-6 bg-[#F7C9A3]" />
            <span>{eyebrow}</span>
          </p>
        )}

        <HeadingTag
          id="page-header-title"
          className={`page-header__rise mt-3 max-w-3xl text-balance font-display font-extrabold leading-[1.08] tracking-[-0.02em] text-white ${
            isCompact ? "text-[1.85rem] sm:text-[2.25rem] lg:text-[2.75rem]" : "text-[2rem] sm:text-[2.75rem] lg:text-[3.25rem]"
          }`}
          style={{ animationDelay: "90ms" }}
        >
          {title}
        </HeadingTag>

        {subtitle && (
          <p
            className="page-header__rise mt-3 max-w-2xl text-[15px] leading-relaxed text-white/90 sm:text-base"
            style={{ animationDelay: "140ms" }}
          >
            {subtitle}
          </p>
        )}

        {cfg.customNotice && (
          <p
            role="note"
            className="page-header__rise mt-4 inline-flex max-w-2xl items-start gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] px-3.5 py-2 text-[13px] font-semibold text-[#92400E] [text-shadow:none]"
            style={{ animationDelay: "170ms" }}
          >
            {cfg.customNotice}
          </p>
        )}

        {hasCta && (
          <div className="page-header__rise mt-5" style={{ animationDelay: "190ms" }}>
            <Link
              to={cfg.ctaHref as any}
              className="group inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[var(--foreground)] shadow-soft [text-shadow:none] transition-colors hover:bg-[#FFF4EC] hover:text-[var(--primary-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>{cfg.ctaLabel}</span>
              <ArrowRight className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" />
            </Link>
          </div>
        )}
      </div>

      {children && <HeroPanel className="page-header__rise mt-6">{children}</HeroPanel>}
    </HeroCard>
  );
}
