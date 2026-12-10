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
  const showVideo = cfg.videoEnabled && Boolean(videoUrl);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || reducedMotion || !showVideo) return;
    if (v.readyState >= 2) setVideoReady(true);
  }, [reducedMotion, showVideo, videoUrl]);

  if (!cfg.isPublished) {
    return (
      <section className="bg-[#111827] text-[#FAF9F6] py-12 px-4 text-center">
        <p className="text-sm font-semibold text-white/80">
          {cfg.customNotice || "This page is currently hidden by the site administrator."}
        </p>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden bg-[#111827] text-[#FAF9F6]">
      <div
        className={`relative mx-auto flex w-full items-end ${
          isCompact
            ? "min-h-[210px] sm:min-h-[240px]"
            : "min-h-[380px] sm:min-h-[460px]"
        }`}
      >
        {/* Frame-1 Instant Poster */}
        <img
          src={posterUrl}
          alt={title}
          width={1280}
          height={720}
          fetchPriority="high"
          decoding="sync"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Progressive Auto-Playing Loop Video */}
        {!reducedMotion && showVideo && (
          <video
            ref={videoRef}
            src={videoUrl}
            poster={posterUrl}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            aria-hidden="true"
            onCanPlay={() => {
              if ((videoRef.current?.readyState ?? 0) >= 2) setVideoReady(true);
            }}
            onLoadedData={() => setVideoReady(true)}
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 pointer-events-none ${
              videoReady ? "opacity-100" : "opacity-0"
            }`}
          />
        )}

        {/* Single-layer editorial scrim */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(105deg, rgba(17,24,39,0.92) 0%, rgba(17,24,39,0.74) 55%, rgba(17,24,39,0.45) 100%)",
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(to top, rgba(17,24,39,0.90) 0%, rgba(17,24,39,0.22) 60%, transparent 100%)",
          }}
        />

        {/* Foreground Content */}
        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 sm:py-10 lg:py-12">
          <div className="max-w-3xl">
            {eyebrow && (
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-3.5 py-1 text-xs font-semibold text-white/95">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                <span>{eyebrow}</span>
              </div>
            )}

            {headingAs === "h1" ? (
              <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl leading-[1.12]">
                {title}
              </h1>
            ) : (
              <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl leading-[1.12]">
                {title}
              </h2>
            )}

            {subtitle && (
              <p className="mt-2.5 max-w-2xl text-sm sm:text-base text-white/85 leading-relaxed">
                {subtitle}
              </p>
            )}

            {cfg.customNotice && (
              <div className="mt-3 inline-flex items-center rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-3.5 py-2 text-xs font-semibold text-[#FDE68A]">
                {cfg.customNotice}
              </div>
            )}

            {cfg.ctaLabel && cfg.ctaHref && !children && (
              <div className="mt-5 flex flex-col sm:flex-row flex-wrap gap-3">
                <Link
                  to={cfg.ctaHref as any}
                  className="luxury-primary-cta inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-white"
                >
                  <span>{cfg.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>

          {children && <div className="mt-6">{children}</div>}
        </div>
      </div>
    </section>
  );
}
