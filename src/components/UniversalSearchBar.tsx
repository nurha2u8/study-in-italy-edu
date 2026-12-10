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
  { label: "Engineering", query: "Engineering" },
] as const;

export function UniversalSearchBar({ calls }: UniversalSearchBarProps) {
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
    }
  };

  const kindMeta = {
    University: { icon: Building2, badge: "bg-amber-50 text-amber-800 border-amber-200" },
    Programme: { icon: GraduationCap, badge: "bg-orange-50 text-[#D96B27] border-orange-200" },
    Deadline: { icon: Calendar, badge: "bg-emerald-50 text-emerald-800 border-emerald-200" },
    Guide: { icon: BookOpen, badge: "bg-slate-100 text-slate-800 border-slate-200" },
  };

  return (
    <div className="relative z-30 mx-auto -mt-8 max-w-4xl px-4">
      <div className="luxury-glass-card rounded-3xl p-3 sm:p-4">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#D96B27]" />
            <input
              type="text"
              value={query}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 180)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 47 universities, 720+ English programmes, deadlines, or DSU/visa guides…"
              aria-label="Universal search across universities, programmes, deadlines, and guides"
              className="w-full rounded-2xl border border-black/10 bg-white/95 pl-11 pr-9 py-3 text-xs sm:text-sm font-medium text-[#111827] placeholder:text-[#4B5563]/75 focus:outline-none focus:ring-2 focus:ring-[#D96B27]/40 transition"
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
            className="luxury-primary-cta inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer"
          >
            <span>Search Portal</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Quick discovery chips */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 px-1">
          <span className="text-[11px] font-bold text-[#4B5563] mr-1">Popular:</span>
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => {
                setQuery(chip.query);
                setFocused(true);
              }}
              className="rounded-full border border-black/8 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-[#111827] hover:border-[#D96B27]/40 hover:text-[#D96B27] transition cursor-pointer"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Instant Results Dropdown */}
        {focused && query.trim().length >= 2 && (
          <div className="mt-3 rounded-2xl border border-black/10 bg-white shadow-xl overflow-hidden divide-y divide-black/5">
            {results.length === 0 ? (
              <div className="p-4 text-center text-xs text-[#4B5563]">
                No direct match for "{query}".{" "}
                <Link to="/finder" className="font-bold text-[#D96B27] hover:underline">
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
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#FAF9F6] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FAF9F6] border border-black/5 text-[#D96B27]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-[#111827] truncate">{hit.title}</p>
                        <p className="text-[11px] text-[#4B5563] truncate">{hit.subtitle}</p>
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
