import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import fallbackHeroImg from "@/assets/hero-italy.jpg";
import { BRAND } from "@/data/brand";
import { HERO_MEDIA } from "@/data/editorial-assets";
import { buildWhatsappUrl } from "@/lib/cms-store";
import { fullCmsQuery, resolvePageHeroConfig } from "@/lib/admin-cms";
import {
  GraduationCap,
  WhatsAppIcon,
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
  whatsappNumber,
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
  const [isVisible, setIsVisible] = useState(false);

  const effectiveEyebrow = cmsSnapshot?.pageConfigs?.["/"]?.eyebrow || badgeText || pageCfg.eyebrow;
  const effectiveHeadline = cmsSnapshot?.pageConfigs?.["/"]?.title || headline || pageCfg.title;
  const effectiveSubheadline = cmsSnapshot?.pageConfigs?.["/"]?.subtitle || subheadline || pageCfg.subtitle;
  const effectivePrimaryCta = cmsSnapshot?.pageConfigs?.["/"]?.cta_label || primaryCtaText || "Book Free Consultation";
  const effectivePrimaryHref = cmsSnapshot?.pageConfigs?.["/"]?.cta_href || "/consultation";
  const effectiveVideoUrl = cmsSnapshot?.pageConfigs?.["/"]?.video_url || HERO_MEDIA.videoUrl;
  const showVideo = pageCfg.videoEnabled && videoAvailable;

  useEffect(() => {
    if (hasCustomPoster && pageCfg.posterUrl) setPosterSrc(pageCfg.posterUrl);
  }, [hasCustomPoster, pageCfg.posterUrl]);

  const waHref = buildWhatsappUrl(
    whatsappNumber || BRAND.whatsapp,
    "Hello! I am planning to study in Italy. Could you please evaluate my profile and guide me on admission and scholarships?"
  );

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
    if (!v || reducedMotion) return;
    if (v.readyState >= 2) {
      setVideoReady(true);
    }
  }, [reducedMotion]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.1, rootMargin: "0px" }
    );
    const heroSection = document.querySelector('[data-hero-section]');
    if (heroSection) observer.observe(heroSection);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      data-hero-section
      className="relative overflow-hidden bg-[#111827] text-[#FAF9F6]"
      style={{ willChange: "transform" }}
    >
      <div className="relative mx-auto flex min-h-[600px] sm:min-h-[680px] lg:min-h-[720px] w-full items-end">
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

        {/* Smooth auto-playing looping video on both mobile and desktop */}
        {!reducedMotion && showVideo && (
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
            {/* Motion animated eyebrow */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/85"
            >
              <motion.span
                initial={{ scale: 0.8, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ duration: 0.5, delay: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
                className="flex items-center justify-center h-7 w-7 rounded-xl bg-[#D96B27]/20 text-[#D96B27]"
              >
                <GraduationCap className="h-3.5 w-3.5" />
              </motion.span>
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
              >
                {effectiveEyebrow}
              </motion.span>
            </motion.div>

            {/* Animated headline with premium typography */}
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="mt-5 max-w-[13ch] font-display text-[2.65rem] font-extrabold tracking-[-0.045em] text-white sm:text-6xl lg:text-[4.75rem] leading-[1.04]"
            >
              {effectiveHeadline}
            </motion.h1>

            {/* Animated subheadline */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="mt-6 max-w-xl text-base sm:text-lg text-white/80 leading-relaxed"
            >
              {effectiveSubheadline}
            </motion.p>

            {/* Mobile-first stacked CTAs with premium styling */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3"
            >
              <Link
                to={effectivePrimaryHref as any}
                className="luxury-primary-cta inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold text-white"
              >
                <span>{effectivePrimaryCta}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-white/40 px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-white/10"
              >
                <WhatsAppIcon className="h-4 w-4 fill-current" />
                <span>{secondaryCtaText || "Chat on WhatsApp"}</span>
              </a>

              <Link
                to="/deadlines"
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-3 py-3.5 text-sm font-semibold text-white/85 transition-colors hover:text-white hover:bg-white/10"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                <span>Explore Live Deadlines ({openCount} Open)</span>
              </Link>
            </motion.div>

            {/* Premium 4-Pillar Trust Strip */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="mt-10 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-white/20 pt-6 sm:grid-cols-4 md:pr-28 lg:mt-12"
            >
              {PILLARS.map((pillar, index) => {
                const Icon = pillar.icon;
                return (
                  <motion.div
                    key={pillar.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.7 + index * 0.1 }}
                    className="min-w-0"
                  >
                    <motion.div
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.8 + index * 0.1 }}
                      className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white"
                    >
                      <motion.span
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.9 + index * 0.1 }}
                        className="flex items-center justify-center h-8 w-8 rounded-xl bg-[#D96B27]/15 text-[#D96B27]"
                      >
                        <Icon className="h-5 w-5" />
                      </motion.span>
                      <span className="leading-snug">{pillar.title}</span>
                    </motion.div>
                    <motion.p
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: 1 + index * 0.1 }}
                      className="mt-1.5 text-xs leading-relaxed text-white/65"
                    >
                      {pillar.desc}
                    </motion.p>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
