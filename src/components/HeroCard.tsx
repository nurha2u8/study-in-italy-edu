import { useEffect, useState, type ReactNode, type SyntheticEvent } from "react";
import type { HeroMediaAsset } from "@/lib/hero-media";

/**
 * Hero photocard (T16): one full-bleed rounded card. The page's photo or video fills the whole card
 * (absolute, inset 0, object-cover), a scrim sits above it, and every piece of text (breadcrumb,
 * eyebrow, headline, subtitle, CTAs) is layered on top. Light panels (stats, search, chips) sit on
 * the photo as frosted surfaces so their own colours stay readable.
 */

export type HeroTone = "ivory" | "paper" | "sand";

const TONE: Record<HeroTone, string> = {
  ivory: "page-header",
  paper: "bg-[var(--surface-subtle)]/60",
  sand: "bg-[#F4EFE6]/70",
};

function usePrefersReducedMotion(): boolean {
  // Assume reduced motion until the browser says otherwise, so no video starts before we know.
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** The media layer: the photo, or the video over its poster; reduced motion keeps the poster only. */
export function HeroMediaLayer({
  media,
  priority = true,
  onImageError,
}: {
  media: HeroMediaAsset;
  priority?: boolean;
  onImageError?: ((e: SyntheticEvent<HTMLImageElement>) => void) | undefined;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [videoReady, setVideoReady] = useState(false);
  const playVideo = media.kind === "video" && Boolean(media.video) && !reducedMotion;

  useEffect(() => setVideoReady(false), [media.video]);

  return (
    <div className="hero-card__media absolute inset-0 z-0 overflow-hidden rounded-[inherit]" aria-hidden={media.alt ? undefined : "true"}>
      <img
        src={media.image}
        srcSet={media.srcSet}
        sizes="(min-width: 1280px) 1216px, 100vw"
        alt={media.alt}
        width={1376}
        height={768}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        onError={onImageError}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: media.position }}
      />
      {playVideo && (
        <video
          key={media.video}
          src={media.video}
          poster={media.image}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          tabIndex={-1}
          onLoadedData={() => setVideoReady(true)}
          onCanPlay={() => setVideoReady(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 motion-reduce:hidden ${
            videoReady ? "opacity-100" : "opacity-0"
          }`}
          style={{ objectPosition: media.position }}
        />
      )}
    </div>
  );
}

export function HeroCard({
  media,
  tone = "ivory",
  as: Tag = "section",
  labelledBy,
  compact = false,
  wide = false,
  className = "",
  onImageError,
  children,
}: {
  media: HeroMediaAsset;
  tone?: HeroTone;
  as?: "section" | "header";
  labelledBy?: string;
  /** Shorter card for tool pages whose working area should start sooner. */
  compact?: boolean;
  /** Match pages whose body uses the wider 7xl column. */
  wide?: boolean;
  className?: string;
  onImageError?: ((e: SyntheticEvent<HTMLImageElement>) => void) | undefined;
  children: ReactNode;
}) {
  return (
    <Tag className={`hero-card-band ${TONE[tone]} ${className}`} aria-labelledby={labelledBy}>
      <div className={`mx-auto w-full ${wide ? "max-w-7xl lg:px-8" : "max-w-6xl"} px-3 pt-3 pb-5 sm:px-6 sm:pt-6 sm:pb-8`}>
        <div
          data-hero-media={media.kind}
          className={`hero-card relative isolate flex flex-col justify-end rounded-[1.5rem] bg-[#1F1A16] shadow-elevated ring-1 ring-black/5 sm:rounded-[1.75rem] ${
            compact ? "min-h-[22rem] sm:min-h-[24rem] lg:min-h-[26rem]" : "min-h-[26rem] sm:min-h-[28rem] lg:min-h-[32rem]"
          }`}
        >
          <HeroMediaLayer media={media} onImageError={onImageError} />
          <div aria-hidden="true" className="hero-scrim" data-strength={media.scrim} />
          <div className="hero-card__content relative z-10 min-w-0 px-5 pt-16 pb-6 text-white sm:px-9 sm:pt-20 sm:pb-9 lg:px-12 lg:pb-11">
            {children}
          </div>
        </div>
      </div>
    </Tag>
  );
}

/** Frosted light surface for stats, search and fact strips that sit on the photo. */
export function HeroPanel({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div
      data-hero-panel
      className={`rounded-2xl bg-white/[0.93] p-3.5 text-[var(--foreground)] shadow-soft ring-1 ring-white/40 backdrop-blur-md sm:p-4 ${className}`}
    >
      {children}
    </div>
  );
}
