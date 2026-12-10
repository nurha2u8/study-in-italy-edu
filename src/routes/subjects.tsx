import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { allSubjects, bySlug, universitiesNormalized } from "@/data/universities";
import { SubjectDetailModal } from "@/components/SubjectDetailModal";
import { z } from "zod";
import { Ambient3DBackdrop, DepthSection, ScrollReveal } from "@/components/motion";

const searchSchema = z.object({
  q: z.string().optional().catch(""),
  lvl: z.string().optional().catch(""),
  name: z.string().optional().catch(""),
  subject: z.string().optional().catch(""),
});

export const Route = createFileRoute("/subjects")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "English-Taught Subjects in Italy – Curriculum, Scope & European Salaries" },
      { name: "description", content: "Explore English-taught Bachelor's, Master's, and PhD degree courses across 47 Italian public universities. Full curriculum overview, admission criteria, DSU scholarship eligibility, and European salary benchmarks." },
      { property: "og:title", content: "English-Taught Subjects in Italy – Curriculum, Scope & Salaries" },
      { property: "og:description", content: "Explore English-taught Bachelor's, Master's, and PhD courses across 47 Italian public universities with curriculum details, DSU scholarship, and career scope." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

// Map quick tags to cluster IDs for direct linking
const QUICK_TAGS: { label: string; clusterId: string }[] = [
  { label: "Computer Science", clusterId: "computer-science" },
  { label: "Economics", clusterId: "economics-finance" },
  { label: "Artificial Intelligence", clusterId: "ai-robotics" },
  { label: "Data Science", clusterId: "data-science" },
  { label: "Mechanical Engineering", clusterId: "mechanical-aerospace" },
  { label: "Management", clusterId: "business-management" },
  { label: "Biotechnology", clusterId: "biomedical-biotech" },
  { label: "Medicine", clusterId: "medicine-pharmacy" },
  { label: "Architecture", clusterId: "architecture-design" },
  { label: "Cybersecurity", clusterId: "cybersecurity" },
  { label: "Civil Engineering", clusterId: "civil-environmental" },
  { label: "International Relations", clusterId: "international-relations" },
];

const PAGE_SIZE = 24;

function Page() {
  const search = useSearch({ from: "/subjects" });
  const navigate = useNavigate();

  const all = useMemo(() => allSubjects(), []);

  const normalizeLvl = (val?: string): "" | "Bachelor" | "Master" | "PhD" => {
    if (!val) return "";
    const lower = val.toLowerCase();
    if (lower.startsWith("bach")) return "Bachelor";
    if (lower.startsWith("mast")) return "Master";
    if (lower.startsWith("phd")) return "PhD";
    return "";
  };

  const [q, setQ] = useState(search.q || "");
  const [lvl, setLvl] = useState<"" | "Bachelor" | "Master" | "PhD">(normalizeLvl(search.lvl));
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [selectedSubject, setSelectedSubject] = useState<{
    name: string;
    level: "Bachelor" | "Master" | "PhD" | string;
    unis: string[];
  } | null>(null);

  // Sync URL search parameters on navigation
  useEffect(() => {
    if (search.q !== undefined) setQ(search.q);
    if (search.lvl !== undefined) setLvl(normalizeLvl(search.lvl));
  }, [search.q, search.lvl]);

  // Deep linking: auto-open subject detail modal if 'subject' or 'name' is in query
  useEffect(() => {
    const targetName = search.subject || search.name;
    if (targetName && targetName.trim()) {
      const clean = targetName.trim().toLowerCase();
      const match = all.find((s) => s.name.toLowerCase() === clean);
      if (match) {
        setSelectedSubject(match);
      }
    }
  }, [all, search.subject, search.name]);

  // Reset pagination when search or level filter changes
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [q, lvl]);

  // Fast memoized filtered list
  const list = useMemo(() => {
    return all
      .filter((s) => {
        if (lvl && s.level !== lvl) return false;
        if (!q.trim()) return true;
        const cleanQ = q.trim().toLowerCase();
        const target = s.name.toLowerCase();
        if (target.includes(cleanQ)) return true;
        const terms = cleanQ.split(/\s+/).filter((t) => t.length > 2);
        return terms.length > 0 && terms.every((t) => target.includes(t));
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [all, lvl, q]);

  const levelCounts = useMemo(() => ({
    "": all.length,
    Bachelor: all.filter((s) => s.level === "Bachelor").length,
    Master: all.filter((s) => s.level === "Master").length,
    PhD: all.filter((s) => s.level === "PhD").length,
  }), [all]);

  const visibleList = useMemo(() => {
    return list.slice(0, visibleCount);
  }, [list, visibleCount]);

  const LEVEL_COLORS: Record<string, string> = {
    Bachelor: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800",
    Master: "bg-primary/10 text-primary border-primary/20",
    PhD: "bg-olive/10 text-olive border-olive/20",
  };

  const handleUniClick = (e: React.MouseEvent, slug: string) => {
    e.stopPropagation();
    navigate({ to: "/blog/$slug", params: { slug } });
  };

  // Compute unique universities count
  const uniCount = universitiesNormalized.length;

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-10 sm:py-12 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      {/* Header Banner */}
      <DepthSection className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary border border-primary/20">
          <span>📘</span>
          <span>Subjects Scope & Overview</span>
        </span>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl md:text-5xl text-foreground">
          English-Taught Subjects & Career Scope
        </h1>
        <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
          Explore <strong>{all.length.toLocaleString()}</strong> English-taught Bachelor&apos;s, Master&apos;s, and PhD degree courses across all {uniCount} Italian public universities. Click any subject card to inspect full curriculum overviews, entry eligibility invariants, 100% DSU scholarship coverage, and European starting salaries.
        </p>
      </DepthSection>

      {/* Search Bar & Level Filters */}
      <ScrollReveal>
      <div className="luxury-glass-card mt-8 rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">🔍</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search subjects – e.g. Computer Science, Economics, Mechanical Engineering…"
              className="w-full rounded-2xl border bg-card pl-10 pr-9 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary shadow-xs transition"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs font-bold p-1 rounded-full"
                aria-label="Clear search input"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["", "Bachelor", "Master", "PhD"] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLvl(l)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all shadow-2xs ${
                  lvl === l
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-card text-muted-foreground hover:text-foreground border-border/80 hover:bg-muted"
                }`}
              >
                {l || "All Degrees"} ({levelCounts[l]})
              </button>
            ))}
          </div>
        </div>

        {/* Quick Tag Recommendations */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground/80 mr-1">Popular Fields:</span>
          {QUICK_TAGS.map((tag) => (
            <button
              key={tag.clusterId}
              type="button"
              onClick={() => setQ(tag.label)}
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition ${
                q.toLowerCase() === tag.label.toLowerCase()
                  ? "bg-primary text-primary-foreground border-primary font-bold"
                  : "bg-muted/70 text-muted-foreground hover:text-foreground border-border/60 hover:bg-muted"
              }`}
            >
              {tag.label}
            </button>
          ))}
          {q && (
            <button
              type="button"
              onClick={() => { setQ(""); setLvl(""); }}
              className="text-primary hover:underline font-bold text-[11px] ml-1"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Results Count & Quick Stats */}
      <div className="mt-5 flex items-center justify-between text-xs sm:text-sm text-muted-foreground border-b border-border/50 pb-3">
        <span>
          Showing <strong className="text-foreground">{visibleList.length}</strong> of{" "}
          <strong className="text-foreground">{list.length}</strong> matching programmes
          {q && <span> for &ldquo;{q}&rdquo;</span>}
          {lvl && <span> ({lvl})</span>}
        </span>
        {list.length > 0 && (
          <span className="hidden sm:inline font-semibold text-primary">
            Click any card to open Scope & Intelligence Modal ↗
          </span>
        )}
      </div>

      {/* High-Performance Programme Cards Grid */}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {visibleList.map((s) => (
          <div
            key={`${s.level}-${s.name}`}
            onClick={() => setSelectedSubject(s)}
            className="luxury-glass-card group relative flex flex-col justify-between rounded-3xl p-4 sm:p-5 cursor-pointer text-left"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${LEVEL_COLORS[s.level] ?? "bg-muted text-muted-foreground"}`}>
                  {s.level === "Bachelor" ? "🎓 Bachelor's" : s.level === "Master" ? "📚 Master's" : "🔬 PhD"}
                </span>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedSubject(s);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all shadow-2xs"
                >
                  <span>Overview & Scope ↗</span>
                </button>
              </div>

              <h2 className="mt-2.5 text-base sm:text-lg font-bold text-foreground leading-snug group-hover:text-primary transition-colors">
                {s.name}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                Click to explore curriculum, who can apply, Italian advantages & European career salaries.
              </p>
            </div>

            <div className="mt-4 border-t border-border/60 pt-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                <span className="font-semibold text-foreground flex items-center gap-1">
                  <span>🏛️</span>
                  <span>Offered at {s.unis.length} public {s.unis.length === 1 ? "university" : "universities"}:</span>
                </span>
                <span className="text-[11px] font-bold text-primary group-hover:underline">
                  View Scope ↗
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {s.unis.slice(0, 6).map((slug) => {
                  const uni = bySlug(slug);
                  if (!uni) return null;
                  return (
                    <span
                      key={slug}
                      role="button"
                      tabIndex={0}
                      onClick={(e) => handleUniClick(e, slug)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") handleUniClick(e as unknown as React.MouseEvent, slug);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-muted/90 hover:bg-primary hover:text-primary-foreground px-2.5 py-1 text-[11px] font-semibold text-foreground transition shadow-2xs cursor-pointer"
                      title={`Open full ${uni.name} guide`}
                    >
                      📍 {uni.name}
                    </span>
                  );
                })}
                {s.unis.length > 6 && (
                  <span className="inline-flex items-center rounded-full bg-primary/10 text-primary px-2 py-0.5 text-[10px] font-bold">
                    +{s.unis.length - 6} more unis
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination / Load More Controls */}
      {visibleList.length < list.length && (
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, list.length))}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3 text-xs font-bold shadow-soft transition btn-interactive"
          >
            <span>Load More Programmes (+{Math.min(PAGE_SIZE, list.length - visibleList.length)})</span>
          </button>
          <button
            type="button"
            onClick={() => setVisibleCount(list.length)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-border/80 bg-card hover:bg-muted text-foreground px-6 py-3 text-xs font-bold transition shadow-xs"
          >
            <span>Show All {list.length} Courses</span>
          </button>
        </div>
      )}

      {/* No Results Empty State */}
      {list.length === 0 && (
        <div className="mt-16 rounded-3xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-3xl">🔍</p>
          <h3 className="mt-2 text-lg font-bold text-foreground">No subjects found matching your criteria</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Try a broader search keyword (e.g. &ldquo;Engineering&rdquo;, &ldquo;Business&rdquo;) or select &ldquo;All Degrees&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => { setQ(""); setLvl(""); }}
            className="mt-4 rounded-2xl bg-primary text-primary-foreground px-6 py-2.5 text-xs font-bold shadow-soft hover:bg-primary/90 transition"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Interactive Subject Detail Modal */}
      {selectedSubject && (
        <SubjectDetailModal
          isOpen={!!selectedSubject}
          onClose={() => setSelectedSubject(null)}
          subjectName={selectedSubject.name}
          level={selectedSubject.level}
          universitySlugs={selectedSubject.unis}
        />
      )}
      </ScrollReveal>
    </div>
  );
}