import { useEffect, useState } from "react";

export interface GlobalRouteLoaderProps {
  /** Whether TanStack Router is currently in a pending navigation state. */
  isLoading: boolean;
  /** Optional target pathname to contextualize the editorial travel label. */
  targetPath?: string;
  /** Explicit override label when needed. */
  label?: string;
  /** Delay before showing the floating route indicator (prevents flicker on instant navigations). */
  delayMs?: number;
}

function resolveRouteLabel(targetPath?: string, fallback = "Opening page…"): string {
  if (!targetPath) return fallback;
  if (targetPath === "/") return "Returning to Study in Italy…";
  if (targetPath.startsWith("/deadlines") || targetPath.startsWith("/deadline")) {
    return "Opening live deadlines…";
  }
  if (targetPath.startsWith("/universities/")) return "Opening university dossier…";
  if (targetPath.startsWith("/universities")) return "Exploring 47 universities…";
  if (targetPath.startsWith("/scholarships")) return "Loading DSU scholarships…";
  if (targetPath.startsWith("/cents-seat-tracker")) return "Checking CEnT-S seats…";
  if (targetPath.startsWith("/guides")) return "Opening admissions guide…";
  if (targetPath.startsWith("/cities") || targetPath.startsWith("/regions")) {
    return "Exploring Italian cities…";
  }
  if (targetPath.startsWith("/cost-calculator")) return "Loading cost calculator…";
  if (targetPath.startsWith("/student") || targetPath.startsWith("/admin") || targetPath.startsWith("/login")) {
    return "Opening portal…";
  }
  return fallback;
}

/**
 * Global non-blocking route transition experience inspired by calm Italian
 * editorial travel motion (Riva / Quietude / Terrace / Spire):
 * - Immediate 2.5px terracotta-to-gold hairline progress bar at viewport top.
 * - Delayed warm-ivory travel-route pill with an animated abstract path +
 *   terracotta location marker SVG (static under prefers-reduced-motion).
 * Never blocks visible content, never gets stuck, and clears cleanly on
 * completion or navigation error.
 */
export function GlobalRouteLoader({
  isLoading,
  targetPath,
  label,
  delayMs = 200,
}: GlobalRouteLoaderProps) {
  const [showRoutePill, setShowRoutePill] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setShowRoutePill(false);
      return;
    }
    const timer = window.setTimeout(() => setShowRoutePill(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [isLoading, delayMs]);

  if (!isLoading) return null;

  const displayLabel = label ?? resolveRouteLabel(targetPath);

  return (
    <>
      <div
        role="progressbar"
        aria-label={displayLabel}
        aria-busy="true"
        data-route-loader="bar"
        className="pointer-events-none fixed left-0 right-0 top-0 z-[100] h-[2.5px] overflow-hidden bg-[var(--surface-subtle)]"
      >
        <div className="h-full w-full bg-gradient-to-r from-[var(--primary)] via-[var(--gold)] to-[var(--primary)] animate-loading-indeterminate motion-reduce:animate-none motion-reduce:w-2/3" />
      </div>

      {showRoutePill && (
        <div
          role="status"
          aria-live="polite"
          data-route-loader="pill"
          className="pointer-events-none fixed left-1/2 top-[4.5rem] z-[95] -translate-x-1/2 inline-flex max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--background)]/96 px-4 py-2 text-xs font-semibold text-[var(--foreground)] shadow-elevated backdrop-blur-xs animate-route-pill-enter motion-reduce:animate-none"
        >
          {/* Editorial Italian route path + terracotta location marker */}
          <svg
            aria-hidden="true"
            viewBox="0 0 28 16"
            className="h-4 w-7 shrink-0 overflow-visible"
            fill="none"
          >
            <path
              d="M2 12 C8 12, 9 4, 16 4 C20 4, 21 8, 25 8"
              stroke="var(--border-strong)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M2 12 C8 12, 9 4, 16 4 C20 4, 21 8, 25 8"
              stroke="var(--primary)"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeDasharray="34"
              className="animate-route-path-draw motion-reduce:animate-none"
            />
            <circle cx="2" cy="12" r="2" fill="var(--gold)" />
            <circle
              cx="25"
              cy="8"
              r="2.5"
              fill="var(--primary)"
              className="animate-pulse motion-reduce:animate-none"
            />
          </svg>
          <span className="whitespace-nowrap tracking-[-0.01em]">{displayLabel}</span>
        </div>
      )}
    </>
  );
}

export interface SkeletonProps {
  className?: string;
}

/** Warm-sand placeholder matching daylight surface tokens to prevent CLS. */
export function Skeleton({ className = "h-4 w-full rounded-lg" }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`editorial-skeleton motion-reduce:animate-none bg-[var(--surface-subtle)] ${className}`}
    />
  );
}

export interface SurfaceLoaderProps {
  label?: string;
  lines?: number;
  className?: string;
}

/** Calm daylight inline loading panel for portal sessions and async modules. */
export function SurfaceLoader({
  label = "Loading content…",
  lines = 3,
  className = "",
}: SurfaceLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 ${className}`}
    >
      <div className="flex items-center gap-2.5 text-xs font-semibold text-[var(--muted-foreground)]">
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full bg-[var(--primary)] animate-pulse motion-reduce:animate-none"
        />
        <span>{label}</span>
      </div>
      <div className="mt-4 space-y-2.5">
        {Array.from({ length: lines }).map((_, idx) => (
          <Skeleton
            key={idx}
            className={`h-3.5 rounded-md ${idx === lines - 1 ? "w-2/3" : "w-full"}`}
          />
        ))}
      </div>
    </div>
  );
}
