import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { universities } from "@/data/universities";
import { guides } from "@/data/guides";
import type { CallRow } from "@/lib/deadlines";
import { callStatus, getCallStatusDetail } from "@/lib/deadlines";
import {
  Search,
  Building2,
  Calendar,
  BookOpen,
  GraduationCap,
  ArrowRight,
  X as CloseIcon,
} from "@/components/Icons";

interface UniversalSearchBarProps {
  calls: CallRow[];
  submitLabel?: string;
  emptyDestination?: string;
}

interface SearchHit {
  id: string;
  kind: "University" | "Programme" | "Deadline" | "Guide";
  title: string;
  subtitle: string;
  to: string;
  params?: Record<string, string>;
}

const QUICK_CHIPS = [
  { label: "Computer Science", query: "Computer" },
  { label: "DSU Scholarship", query: "DSU" },
  { label: "Padova", query: "Padova" },
  { label: "Visa & IELTS 6.0", query: "Visa" },
] as const;

export function UniversalSearchBar({
  calls,
  submitLabel = "Search",
  emptyDestination = "/finder",
}: UniversalSearchBarProps) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const navigate = useNavigate();

  const results = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];

    const hits: SearchHit[] = [];

    // 1. Universities
    for (const u of universities) {
      if (
        u.name.toLowerCase().includes(q) ||
        u.slug.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.region.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `uni-${u.slug}`,
          kind: "University",
          title: u.name,
          subtitle: `${u.city}, ${u.region} · ${u.bachelors.length + u.masters.length} English programmes`,
          to: "/universities/$slug",
          params: { slug: u.slug },
        });
      }
      if (hits.length >= 4) break;
    }

    // 2. Programmes across universities
    let progCount = 0;
    for (const u of universities) {
      const allProgs = [...u.bachelors, ...u.masters, ...(u.phd ?? [])];
      const match = allProgs.find((p) => p.toLowerCase().includes(q));
      if (match) {
        hits.push({
          id: `prog-${u.slug}-${match}`,
          kind: "Programme",
          title: match,
          subtitle: `${u.name} (${u.city})`,
          to: "/universities/$slug",
          params: { slug: u.slug },
        });
        progCount++;
      }
      if (progCount >= 3) break;
    }

    // 3. Live Deadlines
    let callCount = 0;
    for (const c of calls) {
      const uniName = c.university_name || c.university_slug;
      if (
        uniName.toLowerCase().includes(q) ||
        c.call_name.toLowerCase().includes(q) ||
        c.level.toLowerCase().includes(q)
      ) {
        const { official: st } = getCallStatusDetail(c);
        hits.push({
          id: `call-${c.id}`,
          kind: "Deadline",
          title: `${uniName} — ${c.call_name}`,
          subtitle: `${st.toUpperCase()} · Deadline: ${c.deadline_str || c.close_date || "See portal"}`,
          to: "/deadlines",
        });
        callCount++;
      }
      if (callCount >= 2) break;
    }

    // 4. Guides
    let guideCount = 0;
    for (const g of guides) {
      if (
        g.title.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `guide-${g.slug}`,
          kind: "Guide",
          title: g.title,
          subtitle: `${g.category} · Official Step-by-Step Guide`,
          to: "/guides/$slug",
          params: { slug: g.slug },
        });
        guideCount++;
      }
      if (guideCount >= 3) break;
    }

    return hits.slice(0, 8);
  }, [query, calls]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (results[0]) {
      const first = results[0];
      navigate({ to: first.to as any, params: first.params as any });
    } else if (query.trim()) {
      navigate({ to: "/finder" });
    } else {
      navigate({ to: emptyDestination as any });
    }
  };

  const kindMeta = {
    University: { icon: Building2, badge: "bg-amber-50 text-amber-900 border-amber-200" },
    Programme: { icon: GraduationCap, badge: "bg-orange-50 text-orange-900 border-orange-200" },
    Deadline: { icon: Calendar, badge: "bg-emerald-50 text-emerald-900 border-emerald-200" },
    Guide: { icon: BookOpen, badge: "bg-slate-100 text-slate-800 border-slate-200" },
  };

  return (
    <div className="home-search relative z-30 w-full">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3.5 shadow-soft sm:p-4">
        <p id="home-search-label" className="mb-2 px-0.5 text-sm font-bold text-[var(--foreground)]">
          Find a university or programme
        </p>
        <form
          onSubmit={handleSubmit}
          role="search"
          aria-label="Search universities, programmes, deadlines, and guides"
          className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center"
        >
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--primary)]" />
            <label htmlFor="universal-search" className="sr-only">University, course, city, deadline, or guide</label>
            <input
              id="universal-search"
              type="text"
              value={query}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 180)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="University, course, or city"
              aria-label="Universal search across universities, programmes, deadlines, and guides"
              className="min-h-12 w-full min-w-0 rounded-xl border border-[var(--border-strong)] bg-white pl-10 pr-9 py-2.5 text-sm font-medium text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)] transition"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#4B5563] hover:bg-black/5 hover:text-[#111827]"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="luxury-primary-cta inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold whitespace-nowrap cursor-pointer"
          >
            <span>{submitLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Quick discovery chips */}
        <div className="mt-2.5 hidden flex-wrap items-center gap-1.5 px-0.5 sm:flex">
          <span className="text-[11px] font-semibold text-[var(--muted-foreground)] mr-0.5">Popular:</span>
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => {
                setQuery(chip.query);
                setFocused(true);
              }}
              className="min-h-8 rounded-full border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-[11px] font-semibold text-[var(--foreground)] transition hover:border-[var(--primary)]/50 hover:text-[var(--primary-hover)] cursor-pointer"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Instant Results Dropdown */}
        {focused && query.trim().length >= 2 && (
          <div className="home-search__results mt-3 overflow-hidden rounded-xl border border-[var(--border)] bg-white shadow-elevated divide-y divide-[var(--border)]">
            {results.length === 0 ? (
              <div className="p-4 text-center text-sm text-[var(--muted-foreground)]">
                No direct match for "{query}".{" "}
                  <Link to="/finder" className="font-bold text-[var(--primary-hover)] hover:underline">
                  Open AI Course Finder →
                </Link>
              </div>
            ) : (
              results.map((hit) => {
                const meta = kindMeta[hit.kind];
                const Icon = meta.icon;
                return (
                  <Link
                    key={hit.id}
                    to={hit.to as any}
                    params={hit.params as any}
                    className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--background)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FAF9F6] border border-black/5 text-[#D96B27]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[var(--foreground)]">{hit.title}</p>
                          <p className="truncate text-xs text-[var(--muted-foreground)]">{hit.subtitle}</p>
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${meta.badge}`}>
                      {hit.kind}
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
