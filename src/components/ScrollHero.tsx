import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import fallbackHeroImg from "@/assets/hero-italy.jpg";
import { HERO_MEDIA } from "@/data/editorial-assets";
import { fullCmsQuery, resolvePageHeroConfig } from "@/lib/admin-cms";
import {
  GraduationCap,
  ArrowRight,
  Building2,
  Coins,
  ShieldCheck,
  BookOpen,
} from "@/components/Icons";
import { motion } from "motion/react";

interface ScrollHeroProps {
  openCount: number;
  badgeText: string;
  headline: string;
  subheadline: string;
  primaryCtaText?: string;
  secondaryCtaText?: string;
  whatsappNumber?: string;
}

export const PILLARS = [
  {
    icon: Building2,
    title: "47 Public Universities",
    desc: "North, Central & Southern Italy",
  },
  {
    icon: BookOpen,
    title: "720+ English Programmes",
    desc: "Bachelor's, Master's & PhD intakes",
  },
  {
    icon: Coins,
    title: "Up to 100% DSU Waiver",
    desc: "Regional ISEE tuition waiver & grant",
  },
  {
    icon: ShieldCheck,
    title: "CIMEA, DOV & IELTS 6.0",
    desc: "End-to-end Embassy & Universitaly",
  },
] as const;

export function ScrollHero({
  openCount,
  badgeText,
  headline,
  subheadline,
  primaryCtaText,
  secondaryCtaText,
}: ScrollHeroProps) {
  const { data: cmsSnapshot } = useQuery(fullCmsQuery);
  const pageCfg = resolvePageHeroConfig("/", cmsSnapshot?.pageConfigs);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hasCustomPoster = Boolean(cmsSnapshot?.pageConfigs?.["/"]?.poster_url);
  const [posterSrc, setPosterSrc] = useState(
    hasCustomPoster ? pageCfg.posterUrl : HERO_MEDIA.poster.src
  );
  const [videoAvailable, setVideoAvailable] = useState(true);
  const [videoReady, setVideoReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [saveDataOrMobile, setSaveDataOrMobile] = useState(false);

  const effectiveEyebrow = cmsSnapshot?.pageConfigs?.["/"]?.eyebrow || badgeText || pageCfg.eyebrow;
  const effectiveHeadline = cmsSnapshot?.pageConfigs?.["/"]?.title || headline || pageCfg.title;
  const effectiveSubheadline = cmsSnapshot?.pageConfigs?.["/"]?.subtitle || subheadline || pageCfg.subtitle;
  const effectivePrimaryCta = cmsSnapshot?.pageConfigs?.["/"]?.cta_label || primaryCtaText || "Explore Universities";
  const effectivePrimaryHref = cmsSnapshot?.pageConfigs?.["/"]?.cta_href || "/universities";
  const effectiveVideoUrl = cmsSnapshot?.pageConfigs?.["/"]?.video_url || HERO_MEDIA.videoUrl;
  const showVideo = pageCfg.videoEnabled && videoAvailable && !reducedMotion && !saveDataOrMobile;

  useEffect(() => {
    if (hasCustomPoster && pageCfg.posterUrl) setPosterSrc(pageCfg.posterUrl);
  }, [hasCustomPoster, pageCfg.posterUrl]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);

    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const isNarrow = window.innerWidth < 640;
    setSaveDataOrMobile(Boolean(conn?.saveData) || isNarrow);

    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !showVideo) return;
    if (v.readyState >= 2) {
      setVideoReady(true);
    }
  }, [showVideo]);

  return (
    <section
      data-hero-section
      className="relative overflow-hidden bg-[#111827] text-[#FAF9F6]"
    >
      <div className="relative mx-auto flex min-h-[580px] sm:min-h-[660px] lg:min-h-[720px] w-full items-end">
        {/* Frame-1 instant poster layer (identical on SSR and client) */}
        <img
          src={posterSrc}
          srcSet={!hasCustomPoster && posterSrc === HERO_MEDIA.poster.src ? HERO_MEDIA.poster.srcSet : undefined}
          sizes="100vw"
          onError={() => setPosterSrc(fallbackHeroImg)}
          alt={HERO_MEDIA.poster.alt}
          width={1376}
          height={768}
          fetchPriority="high"
          decoding="sync"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Smooth auto-playing looping video on desktop when motion & data allow */}
        {showVideo && (
          <video
            ref={videoRef}
            src={effectiveVideoUrl}
            poster={posterSrc}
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
            onError={() => setVideoAvailable(false)}
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 pointer-events-none ${
              videoReady ? "opacity-100" : "opacity-0"
            }`}
          />
        )}

        {/* Editorial gradient scrim */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(110deg, rgba(17,24,39,0.93) 0%, rgba(17,24,39,0.72) 52%, rgba(17,24,39,0.28) 100%)",
          }}
        />

        {/* Subtle top vignette */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at 50% 0%, rgba(17,24,39,0.38) 0%, transparent 70%)",
          }}
        />

        {/* Foreground Content — never hidden at opacity: 0 awaiting JS */}
        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
          <div className="max-w-3xl">
            <motion.div
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/90"
            >
              <span className="flex items-center justify-center h-7 w-7 rounded-xl bg-[#D96B27]/20 text-[#D96B27]">
                <GraduationCap className="h-3.5 w-3.5" />
              </span>
              <span>{effectiveEyebrow}</span>
            </motion.div>

            <motion.h1
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 max-w-[14ch] font-display text-[2.45rem] font-extrabold tracking-[-0.04em] text-white sm:text-6xl lg:text-[4.5rem] leading-[1.05]"
            >
              {effectiveHeadline}
            </motion.h1>

            <motion.p
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 max-w-xl text-base sm:text-lg text-white/85 leading-relaxed"
            >
              {effectiveSubheadline}
            </motion.p>

            {/* Primary: Explore Universities · Secondary: Explore Deadlines · Consultation */}
            <div className="mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
              <Link
                to={effectivePrimaryHref as any}
                className="luxury-primary-cta inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold text-white"
              >
                <span>{effectivePrimaryCta}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/deadlines"
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl border border-white/40 bg-white/10 px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-white/20"
              >
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                <span>Explore Deadlines ({openCount} Open)</span>
              </Link>

              <Link
                to="/consultation"
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-semibold text-white/90 transition-colors hover:text-white hover:bg-white/10"
              >
                <span>{secondaryCtaText || "Book Free Consultation"}</span>
                <ArrowRight className="h-4 w-4 opacity-80" />
              </Link>
            </div>

            {/* 4-Pillar Trust Strip */}
            <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-white/20 pt-6 sm:grid-cols-4 lg:mt-12">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div key={pillar.title} className="min-w-0">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
                      <span className="flex items-center justify-center h-8 w-8 shrink-0 rounded-xl bg-[#D96B27]/15 text-[#D96B27]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="leading-snug">{pillar.title}</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/70">
                      {pillar.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
