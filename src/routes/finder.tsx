import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, useEffect, useRef } from "react";
import { matchProgrammes, type Level, type Match } from "@/lib/match.functions";
import { SubjectDetailModal } from "@/components/SubjectDetailModal";
import { Tilt3DCard, Ambient3DBackdrop, DepthSection, ScrollReveal } from "@/components/motion";

export const Route = createFileRoute("/finder")({
  head: () => ({
    meta: [
      { title: "AI Programme Finder – English-Taught Degrees in Italy (Fast Match)" },
      { name: "description", content: "Instant AI search across 47 Italian public universities. Match your subject interests, degree level, and preferred city to English-taught bachelor's, master's and PhD programmes with official links." },
      { property: "og:title", content: "AI Programme Finder for Studying in Italy" },
      { property: "og:description", content: "Find matching bachelor's, master's and PhD programmes in Italy with official links." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Finder,
});

const levelLabel: Record<string, string> = { bachelors: "Bachelor's", masters: "Master's", phd: "PhD", any: "Any Degree" };

const QUICK_TAGS = [
  "Artificial Intelligence",
  "Data Science & Analytics",
  "Computer Science & Software",
  "International Business & Finance",
  "Mechanical & Automotive Engineering",
  "Biomedical Engineering & Medicine",
  "Architecture & Sustainable Design",
];

function Finder() {
  const run = useServerFn(matchProgrammes);
  const [interests, setInterests] = useState("");
  const [level, setLevel] = useState<Level>("masters");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ matches: Match[]; note: string | null; error: string | null } | null>(null);

  // Processing timer state
  const [elapsedMs, setElapsedMs] = useState(0);
  const [searchDuration, setSearchDuration] = useState<number | null>(null);
  const timerRef = useRef<any>(null);
  const [selectedModalSubject, setSelectedModalSubject] = useState<{
    name: string;
    level: string;
    unis: string[];
  } | null>(null);

  useEffect(() => {
    if (busy) {
      const start = Date.now();
      timerRef.current = setInterval(() => {
        setElapsedMs(Date.now() - start);
      }, 50);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [busy]);

  async function submit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!interests.trim()) return;

    setBusy(true);
    setRes(null);
    setSearchDuration(null);
    const start = Date.now();

    try {
      const data = await run({ data: { interests, level, location } });
      const duration = (Date.now() - start) / 1000;
      setSearchDuration(duration);
      setRes(data);
    } catch (err) {
      setRes({
        matches: [],
        note: null,
        error: err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setBusy(false);
    }
  }

  const elapsedSec = (elapsedMs / 1000).toFixed(1);

  return (
    <div className="relative mx-auto max-w-5xl px-4 py-8 sm:py-10 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />

      {/* Quick Search Chips */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-muted-foreground mr-1">Popular Fields:</span>
        {QUICK_TAGS.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => {
              setInterests(tag);
            }}
            className="rounded-full border bg-card px-3 py-1 text-xs font-medium text-foreground hover:border-primary hover:text-primary transition shadow-sm"
          >
            {tag}
          </button>
        ))}
      </div>

      {/* Search Input Form */}
      <ScrollReveal>
      <form onSubmit={submit} className="luxury-glass-card mt-6 grid gap-4 rounded-3xl p-6 md:p-8">
        <label className="grid gap-1.5 text-xs font-bold text-foreground">
          Subject Interests or Keywords
          <textarea
            required
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
            rows={2}
            maxLength={600}
            placeholder="e.g. computer science, machine learning, finance, biomedical or automotive engineering..."
            className="rounded-2xl border bg-background p-3.5 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-primary leading-relaxed"
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-bold text-foreground">
            Degree Level
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as Level)}
              className="rounded-xl border bg-background p-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="masters">Master's Degree (Laurea Magistrale - 2 Years)</option>
              <option value="bachelors">Bachelor's Degree (Laurea Triennale - 3 Years)</option>
              <option value="phd">PhD / Doctorate (3 Years)</option>
              <option value="any">Any Degree Level</option>
            </select>
          </label>

          <label className="grid gap-1.5 text-xs font-bold text-foreground">
            Preferred City or Region (Optional)
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={100}
              placeholder="e.g. Milan, Rome, Turin, Padua, or leave empty for all Italy"
              className="rounded-xl border bg-background p-3 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>
        </div>

        {level === "phd" && (
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs text-foreground flex items-center justify-between gap-3 animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <span className="text-base">🎓</span>
              <span>
                <strong>PhD Tip:</strong> Italian PhD positions with scholarship are 100% funded with a tax-free stipend of €1,200–€1,650/month (+50% bonus abroad).
              </span>
            </div>
            <Link
              to="/guides/$slug"
              params={{ slug: "phd-in-italy" }}
              className="text-primary hover:underline font-bold whitespace-nowrap"
            >
              Read PhD Guide →
            </Link>
          </div>
        )}

        <button
          type="submit"
          disabled={busy || !interests.trim()}
          className="luxury-primary-cta rounded-full py-3.5 px-8 text-xs font-bold disabled:opacity-50 transition flex items-center justify-center gap-2 cursor-pointer"
        >
          {busy ? (
            <>
              <span className="animate-spin text-sm">⏳</span>
              <span>Scanning Italian universities ({elapsedSec}s)...</span>
            </>
          ) : (
            <>
              <span>🔍 Find Matching Programmes</span>
            </>
          )}
        </button>
      </form>
      </ScrollReveal>

      {/* Processing Timer & Status Indicator */}
      {busy && (
        <div className="mt-8 rounded-3xl border border-primary/20 bg-primary/5 p-6 shadow-soft text-center animate-pulse">
          <div className="flex items-center justify-center gap-2 text-sm font-bold text-primary">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex h-3 w-3 rounded-full bg-primary"></span>
            </span>
            <span>AI Matching in Progress: {elapsedSec} seconds elapsed</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {elapsedMs < 1500
              ? "Scanning 47 Italian public universities and degree catalogs..."
              : elapsedMs < 3500
              ? "Matching curriculum course structures, IELTS rules, and city profiles..."
              : "Ranking top verified programmes and preparing recommendations..."}
          </p>
          <div className="mt-4 mx-auto max-w-xs h-1.5 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-200"
              style={{ width: `${Math.min(95, (elapsedMs / 4000) * 100)}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Result Status Banner */}
      {searchDuration !== null && res && !res.error && (
        <div className="mt-6 flex items-center justify-between rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-800 font-semibold">
          <span>⚡ Matched {res.matches.length} programme(s) in {searchDuration.toFixed(2)} seconds</span>
          <span className="text-[11px] text-emerald-700">All 47 Italian Public Universities Screened</span>
        </div>
      )}

      {/* Error display */}
      {res?.error && (
        <p className="mt-6 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-xs font-semibold text-destructive">
          {res.error}
        </p>
      )}

      {res?.note && <p className="mt-4 text-xs text-muted-foreground">{res.note}</p>}

      {res && !res.error && res.matches.length === 0 && (
        <div className="mt-8 rounded-2xl border bg-card p-8 text-center text-muted-foreground text-xs">
          No matching programmes found for your exact search. Try broader subject keywords (e.g. "engineering", "economics", "data") or remove location restrictions.
        </div>
      )}

      {/* Matches Grid */}
      <ScrollReveal>
      <div className="mt-6 grid gap-4">
        {res?.matches.map((m, i) => (
          <Tilt3DCard key={i} maxTilt={3.5} elevation="md" className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold text-primary uppercase">
                  {levelLabel[m.level] || m.level}
                </span>
                <h2 className="mt-1 text-xl font-bold text-foreground">{m.programme}</h2>
              </div>
              {m.verified ? (
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
                  ✓ Verified Curriculum
                </span>
              ) : (
                <span className="rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-700">
                  ⚠ Check University Portal
                </span>
              )}
            </div>

            <p className="mt-2 text-xs text-muted-foreground">
              Offered by{" "}
              <Link to="/universities/$slug" params={{ slug: m.slug }} className="text-primary font-bold hover:underline">
                {m.university}
              </Link>{" "}
              · {m.city}, {m.region}
            </p>

            <p className="mt-3 text-xs text-foreground leading-relaxed bg-muted/30 p-3 rounded-2xl border">
              💡 {m.reason}
            </p>

            {m.verifiedNote && (
              <p className="mt-2 text-[11px] text-muted-foreground italic">{m.verifiedNote}</p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3 pt-3 border-t text-xs">
              <button
                type="button"
                onClick={() =>
                  setSelectedModalSubject({
                    name: m.programme,
                    level: m.level,
                    unis: [m.slug],
                  })
                }
                className="font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1 rounded-full transition flex items-center gap-1"
              >
                <span>📘 Subject Overview & Scope ↗</span>
              </button>
              <span className="text-muted-foreground">·</span>
              <a
                href={m.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-primary hover:underline flex items-center gap-1"
              >
                Official Course Page ↗
              </a>
              <span className="text-muted-foreground">·</span>
              <Link
                to="/universities/$slug"
                params={{ slug: m.slug }}
                className="font-semibold text-muted-foreground hover:text-foreground"
              >
                University Guide →
              </Link>
            </div>
          </Tilt3DCard>
        ))}
      </div>
      </ScrollReveal>

      {/* Interactive Subject Detail Modal */}
      {selectedModalSubject && (
        <SubjectDetailModal
          isOpen={!!selectedModalSubject}
          onClose={() => setSelectedModalSubject(null)}
          subjectName={selectedModalSubject.name}
          level={selectedModalSubject.level}
          universitySlugs={selectedModalSubject.unis}
        />
      )}
    </div>
  );
}
