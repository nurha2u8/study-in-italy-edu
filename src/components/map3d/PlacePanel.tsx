import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, X } from "lucide-react";
import type { University } from "@/data/universities";
import { UNIVERSITY_IMAGES } from "@/data/university-images";
import { uniFacts } from "@/data/student-life";
import { groupLabel, type MarkerGroup } from "@/lib/map3d/clusters";

/**
 * T24: what the map shows about a selection. Only verified fields from the project data: name, city,
 * region, founding year (uni-facts.json), the campus photograph (university-images.ts) and the number of
 * programmes listed in universities.json, plus a link to the university's own page. Nothing is estimated.
 */

export function UniversityPanel({ university, onClose, autoFocus = false }: { university: University; onClose: () => void; autoFocus?: boolean }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (autoFocus) headingRef.current?.focus();
  }, [autoFocus]);
  const photo = UNIVERSITY_IMAGES[university.slug];
  const founded = uniFacts(university.slug)?.founded;
  const counts = [
    { label: "Bachelor's", n: university.bachelors?.length ?? 0 },
    { label: "Master's", n: university.masters?.length ?? 0 },
    { label: "PhD", n: university.phd?.length ?? 0 },
  ];
  return (
    <div className="map3d-panel" data-map-interactive role="region" aria-labelledby="map3d-panel-title">
      {photo && (
        <div className="map3d-panel__photo">
          <img src={photo.campusImage} alt={photo.alt} loading="lazy" decoding="async" />
        </div>
      )}
      <div className="map3d-panel__body">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 ref={headingRef} tabIndex={-1} id="map3d-panel-title" className="font-display text-base font-extrabold leading-snug text-[var(--foreground)] text-balance outline-none">
              {university.name}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              {university.city} · {university.region}
              {founded ? ` · founded ${founded}` : ""}
            </p>
          </div>
          <button type="button" onClick={onClose} className="map3d-iconbtn shrink-0" aria-label="Close university details">
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3">
          {counts.map((c) => (
            <div key={c.label} className="min-w-0">
              <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">{c.label}</dt>
              <dd className="mt-0.5 font-display text-base font-extrabold tabular-nums text-[var(--foreground)]">{c.n}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">Programmes listed in our directory.</p>
        <Link
          to="/universities/$slug"
          params={{ slug: university.slug }}
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--foreground)] px-4 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
        >
          University details
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}

export function GroupPanel({
  group,
  onChoose,
  onClose,
  autoFocus = false,
}: {
  group: MarkerGroup<University>;
  onChoose: (slug: string) => void;
  onClose: () => void;
  autoFocus?: boolean;
}) {
  const firstRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (autoFocus) firstRef.current?.focus();
  }, [autoFocus]);
  const oneCity = group.cities.length === 1;
  const label = groupLabel(group);
  return (
    <div className="map3d-panel" data-map-interactive role="region" aria-labelledby="map3d-city-title">
      <div className="map3d-panel__body">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id="map3d-city-title" className="font-display text-base font-extrabold leading-snug text-[var(--foreground)] text-balance">
              {label}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              {group.regions.join(", ")} · {group.members.length} universities
            </p>
          </div>
          <button type="button" onClick={onClose} className="map3d-iconbtn shrink-0" aria-label={`Close ${label}`}>
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
        <ul className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
          {group.members.map((u, i) => (
            <li key={u.slug}>
              <button ref={i === 0 ? firstRef : undefined} type="button" onClick={() => onChoose(u.slug)} className="map3d-choice">
                <span className="min-w-0">
                  <span className="block truncate">{u.name}</span>
                  {!oneCity && <span className="block text-xs font-medium text-[var(--muted-foreground)]">{u.city}</span>}
                </span>
                <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--primary-text)]" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
