import { Link } from "@tanstack/react-router";
import { ArrowRight } from "@/components/Icons";

interface UniversityPhotoCardProps {
  slug: string;
  name: string;
  city: string;
  region: string;
  imageSrc?: string;
  feeLabel: string;
}

export function UniversityPhotoCard({ slug, name, city, region, imageSrc, feeLabel }: UniversityPhotoCardProps) {
  return (
    <Link
      to="/universities/$slug"
      params={{ slug }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] transition-[box-shadow,border-color,transform] duration-200 hover:border-[var(--border-strong)] hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-[var(--surface-subtle)]">
        <img
          src={imageSrc || "/images/placeholder.jpg"}
          alt={name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="absolute inset-x-4 bottom-3.5 text-white">
          <p className="font-display text-lg font-extrabold leading-snug tracking-[-0.02em] text-balance">
            {name}
          </p>
          <p className="mt-0.5 text-xs font-medium text-white/90">
            {city}, {region}
          </p>
        </div>
      </div>
      <div className="flex flex-1 items-start justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="inline-flex max-w-full items-center truncate rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#065F46] tabular-nums">
            {feeLabel}
          </span>
          <span className="inline-flex shrink-0 items-center rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--secondary-foreground)]">
            Visa: IELTS 6.0
          </span>
        </div>
        <span className="inline-flex min-h-[26px] shrink-0 items-center gap-1 text-xs font-bold text-[var(--primary-hover)] whitespace-nowrap">
          <span>View</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-150 motion-safe:group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
