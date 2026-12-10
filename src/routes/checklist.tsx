import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, useMemo, useEffect, useRef } from "react";
import rawUnis from "@/data/universities.json";
import { generateChecklist, type ChecklistResult, type Status } from "@/lib/checklist.functions";
import { Ambient3DBackdrop, DepthSection, ScrollReveal } from "@/components/motion";
import { ReadinessRing } from "@/components/engagement";

export const Route = createFileRoute("/checklist")({
  head: () => ({
    meta: [
      { title: "Personal Study, Visa & Arrival Checklist – All 47 Italian Universities" },
      { name: "description", content: "Personalized step-by-step checklist for admission, CIMEA, Universitaly, student visa at VFS Dhaka, DSU scholarship, and arrival in Italy. Covers all 47 Italian public universities." },
      { property: "og:title", content: "Your Personal Study-in-Italy Checklist" },
      { property: "og:description", content: "Step-by-step application, visa and arrival checklist with official links." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Checklist,
});

const ALL_UNIS = [...(rawUnis as { slug: string; name: string; city: string; region: string }[])].sort((a, b) =>
  a.name.localeCompare(b.name)
);

const STATUSES: [Status, string][] = [
  ["researching", "1. Researching / not applied yet"],
  ["applied", "2. Applied, waiting for admission result"],
  ["offer", "3. Got offer/admission letter (preparing visa)"],
  ["visa", "4. Visa applied or approved (preparing to travel)"],
  ["arrived", "5. Already arrived in Italy (matriculation & residency)"],
];

function Checklist() {
  const run = useServerFn(generateChecklist);
  const [slug, setSlug] = useState<string>(ALL_UNIS[0]?.slug ?? "polimi");
  const [level, setLevel] = useState<string>("masters");
  const [status, setStatus] = useState<Status>("researching");
  const [notes, setNotes] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);
  const [res, setRes] = useState<ChecklistResult | null>(null);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [filterRegion, setFilterRegion] = useState<string>("all");
  const [copySuccess, setCopySuccess] = useState<boolean>(false);

  // Processing timer state
  const [elapsedMs, setElapsedMs] = useState(0);
  const timerRef = useRef<any>(null);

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

  const filteredUnis = useMemo(() => {
    if (filterRegion === "all") return ALL_UNIS;
    return ALL_UNIS.filter((u) => u.region.toLowerCase().includes(filterRegion.toLowerCase()));
  }, [filterRegion]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setRes(null);
    setDone(new Set());
    setCopySuccess(false);

    try {
      const result = await run({ data: { slug, level, status, notes } });
      setRes(result);
    } catch (err) {
      setRes({
        university: null,
        items: [],
        error: err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setBusy(false);
    }
  }

  const phases = [...new Set(res?.items.map((i) => i.phase) ?? [])];
  const toggle = (i: number) =>
    setDone((d) => {
      const n = new Set(d);
      if (n.has(i)) {
        n.delete(i);
      } else {
        n.add(i);
      }
      return n;
    });

  const completionPct = res?.items.length
    ? Math.round((done.size / res.items.length) * 100)
    : 0;

  function handleCopyChecklist() {
    if (!res?.items.length) return;
    const text = `📋 Study in Italy Checklist for ${res.university}\n` +
      res.items.map((it, idx) => `${idx + 1}. [${it.phase}] ${it.task}: ${it.detail}`).join("\n\n");
    navigator.clipboard.writeText(text).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2500);
    });
  }

  const elapsedSec = (elapsedMs / 1000).toFixed(1);
  const checklistPct =
    res && res.items.length > 0 ? Math.round((done.size / res.items.length) * 100) : 0;

  return (
    <div className="relative mx-auto max-w-5xl px-4 py-12 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="emerald" className="-z-10" />
      <DepthSection className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="max-w-3xl">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
            All 47 Italian Universities Available
          </span>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl text-foreground">
            Study & Arrival Checklist
          </h1>
          <p className="mt-3 text-base text-muted-foreground leading-relaxed">
            Select your target Italian university and current application stage. Generate a complete, chronological step-by-step checklist linked to official portals (Universitaly, CIMEA, VFS Global, Questura, Agenzia delle Entrate, and DSU).
          </p>
        </div>
        <div className="shrink-0">
          <ReadinessRing
            percentage={checklistPct}
            label="Checklist Progress"
            sublabel={
              res && res.items.length > 0
                ? `${done.size} of ${res.items.length} steps completed`
                : "Generate your checklist below"
            }
            size={84}
          />
        </div>
      </DepthSection>

      {/* Official Embassy in Dhaka & VFS Checklists Download Card */}
      <ScrollReveal>
      <div className="mt-8 rounded-3xl border-2 border-primary/20 bg-gradient-to-br from-card via-card to-primary/5 p-6 shadow-soft md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground text-sm font-bold shadow-sm">
              🇮🇹
            </span>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-primary">Official Documents Required</span>
              <h2 className="text-xl font-extrabold text-foreground tracking-tight sm:text-2xl">
                Embassy of Italy & VFS Global Study Checklists & Forms
              </h2>
            </div>
          </div>
          <Link
            to="/guides/$slug"
            params={{ slug: "declaration-of-value-dov" }}
            className="inline-flex items-center gap-1.5 rounded-full bg-secondary text-primary px-4 py-2 text-xs font-bold hover:bg-primary hover:text-primary-foreground transition shadow-sm"
          >
            <span>DOV vs CIMEA Guide</span>
            <span>→</span>
          </Link>
        </div>

        {/* Critical Embassy IELTS Notice */}
        <div className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/10 p-4">
          <div className="flex items-start gap-3">
            <span className="text-xl">⚠️</span>
            <div className="text-xs sm:text-sm leading-relaxed text-destructive-foreground">
              <strong className="font-bold text-destructive uppercase tracking-wide">
                WARNING: IELTS 6.0 is Mandatory for the Embassy of Italy in Dhaka!
              </strong>
              <p className="mt-1 text-foreground">
                Even if an Italian public university accepted an English Medium of Instruction (MOI) certificate or granted an interview waiver during academic pre-evaluation, the <strong>Embassy of Italy in Dhaka and VFS Global strictly enforce an official IELTS Academic score of at least 6.0 overall</strong> (or certified TOEFL iBT equivalent) for the National Type D Study Visa. Applying for a visa relying solely on an MOI without meeting this threshold is one of the leading causes of visa refusals or administrative holds in Bangladesh.
              </p>
            </div>
          </div>
        </div>

        {/* Essential Submission Rules (Embassy & VFS Center) */}
        <div className="mt-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
            Essential Submission Rules (Embassy & VFS Center)
          </h3>
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <div className="flex items-start gap-2.5 rounded-xl bg-background/80 border p-3.5 shadow-2xs">
              <span className="text-primary font-bold text-base">📑</span>
              <div>
                <strong className="font-bold text-foreground">A4 Photocopy Set:</strong>
                <p className="text-muted-foreground mt-0.5">
                  Applicants must bring a complete matching set of photocopies of all documents on standard A4 size paper to reduce queue and submission time at the VFS center.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-background/80 border p-3.5 shadow-2xs">
              <span className="text-primary font-bold text-base">🛂</span>
              <div>
                <strong className="font-bold text-foreground">Passport Validity:</strong>
                <p className="text-muted-foreground mt-0.5">
                  The applicant's passport must be valid for at least <strong>6 months</strong> from the date of submission at the VFS center, with at least two blank pages.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-background/80 border p-3.5 shadow-2xs">
              <span className="text-primary font-bold text-base">📝</span>
              <div>
                <strong className="font-bold text-foreground">Application Form:</strong>
                <p className="text-muted-foreground mt-0.5">
                  Must be printed on A4 paper, filled out legibly in Latin block letters, and signed identically to the passport.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* PDF Download Links Grid */}
        <div className="mt-6">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-3">
            Official Embassy & VFS Dhaka Documents & Checklists
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            <a
              href="https://visa.vfsglobal.com/one-pager/italy/bangladesh/english/pdf/STUDY-VISA-University-pre-enrolment_updated.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border bg-background p-3.5 text-xs font-bold text-foreground hover:border-primary hover:bg-secondary/40 transition group shadow-sm"
            >
              <div className="flex items-center gap-2.5 truncate">
                <span className="text-base text-primary group-hover:scale-110 transition-transform">📄</span>
                <span className="truncate">Checklist for Study (University Pre-Enrolment) (PDF)</span>
              </div>
              <span className="text-[10px] uppercase font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md ml-2 shrink-0">PDF ↗</span>
            </a>

            <a
              href="https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/studiare-in-italia/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border bg-background p-3.5 text-xs font-bold text-foreground hover:border-primary hover:bg-secondary/40 transition group shadow-sm"
            >
              <div className="flex items-center gap-2.5 truncate">
                <span className="text-base text-primary group-hover:scale-110 transition-transform">💶</span>
                <span className="truncate">MAECI Official Study Visa Financial FAQ</span>
              </div>
              <span className="text-[10px] uppercase font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md ml-2 shrink-0">MAECI ↗</span>
            </a>

            <a
              href="https://ambdhaka.esteri.it/it/news/dall_ambasciata/2026/06/comunicato-avviso-per-i-richiedenti-visto-per-studio/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border bg-background p-3.5 text-xs font-bold text-foreground hover:border-primary hover:bg-secondary/40 transition group shadow-sm"
            >
              <div className="flex items-center gap-2.5 truncate">
                <span className="text-base text-primary group-hover:scale-110 transition-transform">🏛️</span>
                <span className="truncate">Embassy of Italy Dhaka Notice (10 June 2026)</span>
              </div>
              <span className="text-[10px] uppercase font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md ml-2 shrink-0">Notice ↗</span>
            </a>

            <a
              href="https://visa.vfsglobal.com/one-pager/italy/bangladesh/english/index.html"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border bg-background p-3.5 text-xs font-bold text-foreground hover:border-primary hover:bg-secondary/40 transition group shadow-sm"
            >
              <div className="flex items-center gap-2.5 truncate">
                <span className="text-base text-primary group-hover:scale-110 transition-transform">🌐</span>
                <span className="truncate">VFS Global Bangladesh Study Visa Info</span>
              </div>
              <span className="text-[10px] uppercase font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md ml-2 shrink-0">Portal ↗</span>
            </a>

            <a
              href="https://assets.ctfassets.net/xxg4p8gt3sg6/5AanIIEbAj8M0u9U5q5gc4/a7fb40356daf586dadb5fc5abbdb3e5b/visa-d-long-term.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border-2 border-primary/40 bg-primary/5 p-3.5 text-xs font-bold text-primary hover:bg-primary hover:text-primary-foreground transition group shadow-sm"
            >
              <div className="flex items-center gap-2.5 truncate">
                <span className="text-base group-hover:scale-110 transition-transform">📝</span>
                <span className="truncate">Long Term (Type D, &gt;90 Days) Visa Application Form (PDF)</span>
              </div>
              <span className="text-[10px] uppercase font-bold text-primary-foreground bg-primary px-2 py-0.5 rounded-md ml-2 shrink-0 group-hover:bg-background group-hover:text-primary">PDF ↗</span>
            </a>

            <a
              href="https://assets.ctfassets.net/xxg4p8gt3sg6/6JrqGCgUEzKs8lEw33B0Lh/45c90ef3e9165026e9efbb0022d5e365/study_-_internship.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border bg-background p-3.5 text-xs font-bold text-foreground hover:border-primary hover:bg-secondary/40 transition group shadow-sm"
            >
              <div className="flex items-center gap-2.5 truncate">
                <span className="text-base text-primary group-hover:scale-110 transition-transform">📄</span>
                <span className="truncate">Checklist for Study (Internship / Tirocinio) (PDF)</span>
              </div>
              <span className="text-[10px] uppercase font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md ml-2 shrink-0">PDF ↗</span>
            </a>

            <a
              href="https://assets.ctfassets.net/xxg4p8gt3sg6/6gjHrbFijnoGZmkDvsvG5V/71496088024153f68a784e8823851367/Study_-_single_course.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border bg-background p-3.5 text-xs font-bold text-foreground hover:border-primary hover:bg-secondary/40 transition group shadow-sm"
            >
              <div className="flex items-center gap-2.5 truncate">
                <span className="text-base text-primary group-hover:scale-110 transition-transform">📄</span>
                <span className="truncate">Checklist for Study (Single Courses, Exchange) (PDF)</span>
              </div>
              <span className="text-[10px] uppercase font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md ml-2 shrink-0">PDF ↗</span>
            </a>

            <a
              href="https://assets.ctfassets.net/xxg4p8gt3sg6/7yZgg15nOHGTIXXxiTHTzz/d178a321bcf5431d123a6f9da1d6dac3/Study_-_vocational_training.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border bg-background p-3.5 text-xs font-bold text-foreground hover:border-primary hover:bg-secondary/40 transition group shadow-sm"
            >
              <div className="flex items-center gap-2.5 truncate">
                <span className="text-base text-primary group-hover:scale-110 transition-transform">📄</span>
                <span className="truncate">Checklist for Study (Vocational Training) (PDF)</span>
              </div>
              <span className="text-[10px] uppercase font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md ml-2 shrink-0">PDF ↗</span>
            </a>

            <Link
              to="/guides/$slug"
              params={{ slug: "declaration-of-value-dov" }}
              className="flex items-center justify-between rounded-xl border border-olive/30 bg-olive/5 p-3.5 text-xs font-bold text-olive hover:bg-olive hover:text-white transition group shadow-sm"
            >
              <div className="flex items-center gap-2.5 truncate">
                <span className="text-base group-hover:scale-110 transition-transform">⚖️</span>
                <span className="truncate">DOV vs CIMEA: Full Guide & Process</span>
              </div>
              <span className="text-[10px] uppercase font-bold bg-olive/10 group-hover:bg-white group-hover:text-olive px-2 py-0.5 rounded-md ml-2 shrink-0">Guide →</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Generation Form */}
      <form onSubmit={submit} className="mt-8 grid gap-4 rounded-3xl border bg-card p-6 shadow-soft md:p-8 sm:grid-cols-3">
        {/* Region Pre-filter & University Select */}
        <div className="sm:col-span-3 grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-foreground">
              Target Italian University ({filteredUnis.length} of {ALL_UNIS.length} shown)
            </label>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span>Filter Region:</span>
              <select
                value={filterRegion}
                onChange={(e) => setFilterRegion(e.target.value)}
                className="rounded-lg border bg-background px-2 py-1 text-xs font-semibold"
              >
                <option value="all">All Regions (47 Universities)</option>
                <option value="lombardy">Lombardy (Milan, Pavia...)</option>
                <option value="lazio">Lazio (Rome)</option>
                <option value="emilia">Emilia-Romagna (Bologna...)</option>
                <option value="veneto">Veneto (Padua, Venice...)</option>
                <option value="piedmont">Piedmont (Turin)</option>
                <option value="tuscany">Tuscany (Pisa, Florence)</option>
                <option value="campania">Campania (Naples)</option>
                <option value="sicily">Sicily (Messina, Palermo)</option>
              </select>
            </div>
          </div>

          <select
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="rounded-2xl border bg-background p-3.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {filteredUnis.map((u) => (
              <option key={u.slug} value={u.slug}>
                {u.name} — {u.city} ({u.region})
              </option>
            ))}
          </select>
        </div>

        {/* Degree Level */}
        <label className="grid gap-1.5 text-xs font-bold text-foreground">
          Degree Level
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="rounded-xl border bg-background p-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="masters">Master's Degree (Laurea Magistrale)</option>
            <option value="bachelors">Bachelor's Degree (Laurea Triennale)</option>
            <option value="phd">PhD / Doctorate</option>
          </select>
        </label>

        {/* Application Stage */}
        <label className="grid gap-1.5 text-xs font-bold text-foreground sm:col-span-2">
          Current Progress Status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as Status)}
            className="rounded-xl border bg-background p-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {STATUSES.map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>

        {/* Additional Student Notes */}
        <label className="grid gap-1.5 text-xs font-bold text-foreground sm:col-span-3">
          Special Notes or Circumstances (Optional)
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={400}
            placeholder="e.g. from Bangladesh, planning to apply for DSU scholarship, IELTS score 6.5, arriving in September..."
            className="rounded-xl border bg-background p-3 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </label>

        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-primary py-3.5 px-8 text-xs font-bold text-primary-foreground shadow-soft hover:opacity-90 disabled:opacity-50 transition sm:col-span-3 flex items-center justify-center gap-2"
        >
          {busy ? (
            <>
              <span className="animate-spin text-sm">⏳</span>
              <span>Building Official Checklist ({elapsedSec}s)...</span>
            </>
          ) : (
            <>
              <span>📋 Generate My Step-by-Step Checklist</span>
            </>
          )}
        </button>
      </form>

      {/* Processing Timer Display */}
      {busy && (
        <div className="mt-8 rounded-3xl border border-primary/20 bg-primary/5 p-6 shadow-soft text-center animate-pulse">
          <div className="flex items-center justify-center gap-2 text-sm font-bold text-primary">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex h-3 w-3 rounded-full bg-primary"></span>
            </span>
            <span>Checklist Generator: {elapsedSec}s elapsed</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {elapsedMs < 1200
              ? "Retrieving official admission portal and consulate guidelines..."
              : elapsedMs < 2500
              ? "Synthesizing CIMEA, Universitaly, VFS Global, and DSU scholarship steps..."
              : "Compiling chronological milestones and verifying source URLs..."}
          </p>
          <div className="mt-4 mx-auto max-w-xs h-1.5 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-200"
              style={{ width: `${Math.min(95, (elapsedMs / 3000) * 100)}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Error state */}
      {res?.error && (
        <p className="mt-6 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-xs font-semibold text-destructive">
          {res.error}
        </p>
      )}

      {/* Generated Checklist Result */}
      {res && !res.error && (
        <div className="mt-10 space-y-6">
          {/* Header Summary & Actions */}
          <div className="rounded-3xl border bg-card p-6 shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-olive">Official Step-by-Step Roadmap</span>
                <h2 className="text-2xl font-bold text-foreground mt-0.5">
                  Action Checklist for {res.university}
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  {done.size} of {res.items.length} tasks completed ({completionPct}%)
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyChecklist}
                  className="rounded-full border bg-background px-4 py-2 text-xs font-bold hover:bg-muted transition shadow-sm"
                >
                  {copySuccess ? "Copied to Clipboard! ✓" : "Copy Checklist 📋"}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 transition shadow-sm"
                >
                  Print / Save PDF 🖨️
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-4 w-full h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              ></div>
            </div>
          </div>

          {/* Render Phases */}
          {phases.map((ph) => (
            <section key={ph} className="rounded-3xl border bg-card p-6 shadow-soft">
              <h3 className="text-base font-bold text-primary border-b pb-3 flex items-center gap-2">
                <span>{ph}</span>
              </h3>

              <ul className="mt-4 divide-y divide-border/60">
                {res.items
                  .filter((it) => it.phase === ph)
                  .map((it, idx) => {
                    const globalIdx = res.items.indexOf(it);
                    const isDone = done.has(globalIdx);
                    return (
                      <li key={idx} className="py-4 flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={isDone}
                          onChange={() => toggle(globalIdx)}
                          className="mt-1 h-5 w-5 rounded text-primary cursor-pointer shrink-0"
                          aria-label={`Mark "${it.task}" done`}
                        />
                        <div className="flex-1">
                          <p className={`text-sm font-bold text-foreground ${isDone ? "line-through opacity-50" : ""}`}>
                            {it.task}
                          </p>
                          <p className={`mt-1 text-xs text-muted-foreground leading-relaxed ${isDone ? "opacity-50" : ""}`}>
                            {it.detail}
                          </p>

                          <div className="mt-3 flex flex-wrap gap-2 text-xs">
                            {it.sources.map((s) => (
                              <a
                                key={s.url}
                                href={s.url}
                                target={s.url.startsWith("/") ? "_self" : "_blank"}
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-[11px] font-semibold text-primary hover:bg-secondary hover:text-primary transition"
                              >
                                🔗 {s.title} {s.url.startsWith("http") ? "↗" : ""}
                              </a>
                            ))}
                          </div>
                        </div>
                      </li>
                    );
                  })}
              </ul>
            </section>
          ))}
        </div>
      )}
      </ScrollReveal>
    </div>
  );
}
