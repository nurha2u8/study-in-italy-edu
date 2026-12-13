import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fullCmsQuery, resolvePageHeroConfig } from "@/lib/admin-cms";
import { ArrowRight } from "@/components/Icons";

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

/** Pages whose body already renders its own breadcrumb trail. */
const ROUTES_WITH_OWN_BREADCRUMB = new Set(["/privacy-policy", "/terms"]);

/** The image plate (and its video) only exists from this width up. */
const PLATE_MEDIA = "(min-width: 1024px)";

/** 1ÃƒÆ’Ã¢â‚¬â€1 transparent GIF: phones get this instead of the poster. */
const BLANK_PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia(query);
    setMatches(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

/**
 * Daylight page opener for secondary routes (T3).
 *
 * Text column: breadcrumb, CMS eyebrow, title, subtitle, notice and one quiet CTA.
 * From 1024px a framed image plate shows the CMS poster, and the CMS video when
 * enabled and motion is allowed. Phones download neither.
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

  const isCompact = compact ?? cfg.compact ?? false;
  const eyebrow = eyebrowOverride || cfg.eyebrow;
  const title = titleOverride || cfg.title;
  const subtitle = subtitleOverride || cfg.subtitle;
  const posterUrl = posterOverride || cfg.posterUrl;
  const videoUrl = cfg.videoUrl;

  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const wide = useMediaQuery(PLATE_MEDIA);
  const showVideo = cfg.videoEnabled && Boolean(videoUrl) && wide && !reducedMotion;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    setVideoReady(false);
  }, [videoUrl]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !showVideo) return;
    if (v.readyState >= 2) setVideoReady(true);
  }, [showVideo, videoUrl]);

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
  const showBreadcrumb = !ROUTES_WITH_OWN_BREADCRUMB.has(routePath);
  const hasCta = Boolean(cfg.ctaLabel && cfg.ctaHref && !children);

  return (
    <section
      className="page-header relative border-b border-[var(--border-subtle)]"
      data-compact={isCompact ? "true" : "false"}
      aria-labelledby="page-header-title"
    >
      <div
        className={`relative mx-auto grid w-full max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14 ${
          isCompact ? "py-7 sm:py-9 lg:py-10" : "py-9 sm:py-12 lg:py-14"
        }`}
      >
        <div className="min-w-0">
          {showBreadcrumb && (
            <nav aria-label="Breadcrumb" className="page-header__rise mb-2 hidden sm:block" style={{ animationDelay: "0ms" }}>
              <ol className="flex flex-wrap items-center gap-x-2 text-[13px] text-[var(--muted-foreground)]">
                <li>
                  <Link
                    to="/"
                    className="inline-flex min-h-6 items-center rounded-sm underline-offset-4 transition-colors hover:text-[var(--foreground)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                  >
                    Home
                  </Link>
                </li>
                <li aria-hidden="true" className="text-[var(--border-strong,#D1D5DB)]">
                  /
                </li>
                <li>
                  <span aria-current="page" className="font-medium text-[var(--foreground)]">
                    {cfg.label}
                  </span>
                </li>
              </ol>
            </nav>
          )}

          {eyebrow && (
            <p
              className="page-header__rise flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--primary-text)]"
              style={{ animationDelay: "40ms" }}
            >
              <span aria-hidden="true" className="h-px w-6 bg-[var(--primary)]" />
              <span>{eyebrow}</span>
            </p>
          )}

          <HeadingTag
            id="page-header-title"
            className={`page-header__rise mt-3 max-w-3xl text-balance font-display font-extrabold leading-[1.1] tracking-[-0.02em] text-[var(--foreground)] ${
              isCompact ? "text-[1.75rem] sm:text-[2.125rem] lg:text-[2.5rem]" : "text-3xl sm:text-[2.5rem] lg:text-5xl"
            }`}
            style={{ animationDelay: "90ms" }}
          >
            {title}
          </HeadingTag>

          {subtitle && (
            <p
              className="page-header__rise mt-2.5 max-w-2xl text-[15px] leading-relaxed text-[var(--muted-foreground)] sm:text-base"
              style={{ animationDelay: "140ms" }}
            >
              {subtitle}
            </p>
          )}

          {cfg.customNotice && (
            <p
              role="note"
              className="page-header__rise mt-4 inline-flex max-w-2xl items-start gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] px-3.5 py-2 text-[13px] font-semibold text-[#92400E]"
              style={{ animationDelay: "170ms" }}
            >
              {cfg.customNotice}
            </p>
          )}

          {hasCta && (
            <div className="page-header__rise mt-4" style={{ animationDelay: "190ms" }}>
              <Link
                to={cfg.ctaHref as any}
                className="group inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[var(--foreground)]/15 bg-[var(--surface,#fff)] px-5 py-2.5 text-sm font-semibold text-[var(--foreground)] shadow-soft transition-colors hover:border-[var(--primary-text)] hover:text-[var(--primary-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <span>{cfg.ctaLabel}</span>
                <ArrowRight className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" />
              </Link>
            </div>
          )}

          {children && <div className="mt-6">{children}</div>}
        </div>

        {posterUrl && (
          <div
            aria-hidden="true"
            className="page-header__plate relative hidden aspect-[3/2] overflow-hidden rounded-2xl bg-[var(--surface-subtle)] shadow-soft ring-1 ring-[var(--border-subtle)] lg:block"
          >
            <picture>
              <source media={PLATE_MEDIA} srcSet={posterUrl} />
              <img
                src={BLANK_PIXEL}
                alt=""
                width={640}
                height={480}
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </picture>
            {showVideo && (
              <video
                ref={videoRef}
                src={videoUrl}
                poster={posterUrl}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                tabIndex={-1}
                onCanPlay={() => {
                  if ((videoRef.current?.readyState ?? 0) >= 2) setVideoReady(true);
                }}
                onLoadedData={() => setVideoReady(true)}
                className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                  videoReady ? "opacity-100" : "opacity-0"
                }`}
              />
            )}
          </div>
        )}
      </div>
    </section>
  );
}
