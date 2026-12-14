import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { Check, Copy, Printer } from "lucide-react";
import rawUnis from "@/data/universities.json";
import { generateChecklist, type ChecklistResult, type Status } from "@/lib/checklist.functions";
import { APPLICATION_STAGES, isDeadlinePassed, OFFICIAL_CHECKLISTS, VISA_DEADLINES } from "@/data/student-guidance";
import {
  CheckedNote,
  DeciderTag,
  GuidanceNav,
  GuidanceSection,
  SectionNav,
  SourceLink,
  SourceList,
} from "@/components/guidance/GuidanceShell";
import { JourneyStill3D } from "@/components/JourneyStill3D";

export const Route = createFileRoute("/checklist")({
  head: () => ({
    meta: [
      { title: "Application & Visa Document Checklist – Studying in Italy" },
      {
        name: "description",
        content:
          "Prepare your documents for an Italian public university: the five official stages from the programme call to the permit of stay, the embassy's requirements in Dhaka, and a personal checklist with official links.",
      },
      { property: "og:title", content: "Application & visa document checklist for Italy" },
      { property: "og:description", content: "The official stages, the documents each one needs, and the official checklists to follow." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Checklist,
});

const ALL_UNIS = [...(rawUnis as { slug: string; name: string; city: string; region: string }[])].sort((a, b) =>
  a.name.localeCompare(b.name),
);
const REGIONS = [...new Set(ALL_UNIS.map((u) => u.region))].sort((a, b) => a.localeCompare(b));

const STATUSES: [Status, string][] = [
  ["researching", "Researching, not applied yet"],
  ["applied", "Applied, waiting for the result"],
  ["offer", "Admitted, preparing the visa"],
  ["visa", "Visa applied for or issued"],
  ["arrived", "Arrived in Italy"],
];

const SECTIONS = [
  { id: "stages", label: "The five stages" },
  { id: "official", label: "Official checklists" },
  { id: "personal", label: "Your personal checklist" },
];

const field =
  "min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3 text-base text-[var(--foreground)] sm:text-sm";

function Checklist() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_26rem] xl:items-center xl:gap-10">
        <div className="min-w-0">
          <GuidanceNav current="checklist" />

          <div className="mt-6 max-w-3xl">
            <p className="text-base leading-relaxed text-[var(--foreground)]">
              Prepare your documents in the order the official process runs. Each stage says who decides and which documents an
              official source asks for. <strong>Ticking an item records your own preparation only</strong> — it does not mean a
              university or the embassy has accepted anything.
            </p>
          </div>
        </div>
        {/* T20: decorative student-journey still life beside the introduction (blank objects, no real documents) */}
        <JourneyStill3D className="mx-auto mt-6 w-full max-w-[26rem] xl:mt-0 xl:max-w-none" />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12">
        <SectionNav sections={SECTIONS} />
        <div className="min-w-0 space-y-12">
          <GuidanceSection
            id="stages"
            title="The five stages"
            lead={
              <>
                From choosing a programme to your permit of stay, in the order Universitaly gives. Visa applications for degree
                programmes close on{" "}
                {VISA_DEADLINES.map((d, i) => (
                  <span key={d.year}>
                    {i > 0 && " and "}
                    <strong className="text-[var(--foreground)]">{d.date}</strong> ({d.year}
                    {isDeadlinePassed(d.iso) ? ", now closed" : ""})
                  </span>
                ))}
                ; your university may set an earlier date.
              </>
            }
          >
            <ol className="space-y-4" data-testid="stages">
              {APPLICATION_STAGES.map((stage, i) => {
                const required = stage.documents.filter((d) => d.need === "required");
                const conditional = stage.documents.filter((d) => d.need === "conditional");
                return (
                  <li key={stage.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-6">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--foreground)] text-sm font-bold text-white tabular-nums">
                        {i + 1}
                      </span>
                      <h3 className="text-lg font-bold text-[var(--foreground)]">{stage.title}</h3>
                      <DeciderTag decider={stage.decider} />
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--foreground)]">{stage.summary}</p>
                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <DocList title="You need" items={required} />
                      {conditional.length > 0 && <DocList title="Only in some cases" items={conditional} />}
                    </div>
                    <p className="mt-4 text-xs text-[var(--muted-foreground)]">
                      Source:{" "}
                      {stage.sources.map((id, j) => (
                        <span key={id}>
                          {j > 0 && " · "}
                          <SourceLink id={id} />
                        </span>
                      ))}
                    </p>
                  </li>
                );
              })}
            </ol>
            <p className="mt-4 text-sm text-[var(--muted-foreground)]">
              Applying for a regional DSU scholarship as well? It has its own documents (ISEE).{" "}
              <Link to="/scholarships" className="font-semibold text-[var(--primary-text)] underline underline-offset-4">
                How DSU scholarships work
              </Link>
            </p>
          </GuidanceSection>

          <GuidanceSection
            id="official"
            title="Official checklists and forms"
            lead="These are the documents the embassy and its service provider publish. Always use the current version from the official site."
          >
            <SourceList ids={OFFICIAL_CHECKLISTS} testId="official-checklists" />
            <div className="mt-3">
              <CheckedNote />
            </div>
          </GuidanceSection>

          <GuidanceSection
            id="personal"
            title="Your personal checklist"
            lead="Pick your university and where you are now. We list the next tasks with links to that university's pages and the official portals."
          >
            <PersonalChecklist />
          </GuidanceSection>
        </div>
      </div>
    </div>
  );
}

function DocList({ title, items }: { title: string; items: { label: string; detail: string }[] }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted-foreground)]">{title}</p>
      <ul className="mt-2 space-y-2">
        {items.map((d) => (
          <li key={d.label} className="flex gap-2.5 text-sm">
            <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--primary)]" />
            <span>
              <span className="font-semibold text-[var(--foreground)]">{d.label}</span>
              <span className="block leading-relaxed text-[var(--muted-foreground)]">{d.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PersonalChecklist() {
  const run = useServerFn(generateChecklist);
  const [region, setRegion] = useState("");
  const [slug, setSlug] = useState<string>(ALL_UNIS[0]?.slug ?? "");
  const [level, setLevel] = useState("masters");
  const [status, setStatus] = useState<Status>("researching");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<ChecklistResult | null>(null);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [copied, setCopied] = useState(false);

  const unis = useMemo(() => (region ? ALL_UNIS.filter((u) => u.region === region) : ALL_UNIS), [region]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setRes(null);
    setDone(new Set());
    setCopied(false);
    try {
      setRes(await run({ data: { slug, level, status, notes } }));
    } catch (err) {
      setRes({ university: null, items: [], error: err instanceof Error ? err.message : "Something went wrong." });
    } finally {
      setBusy(false);
    }
  }

  const toggle = (i: number) =>
    setDone((d) => {
      const n = new Set(d);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  const items = res?.items ?? [];
  const phases = [...new Set(items.map((i) => i.phase))];
  const pct = items.length ? Math.round((done.size / items.length) * 100) : 0;

  function copyList() {
    if (!items.length) return;
    const text =
      `Study in Italy checklist – ${res?.university}\n` +
      items.map((it, idx) => `${done.has(idx) ? "[x]" : "[ ]"} ${idx + 1}. ${it.task}: ${it.detail}`).join("\n\n");
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }

  return (
    <div>
      <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:grid-cols-2 sm:p-6">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="cl-region" className="text-xs font-semibold text-[var(--muted-foreground)]">Region (to shorten the list)</label>
          <select id="cl-region" className={field} value={region} onChange={(e) => { setRegion(e.target.value); const first = ALL_UNIS.find((u) => !e.target.value || u.region === e.target.value); if (first) setSlug(first.slug); }}>
            <option value="">All regions</option>
            {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="cl-uni" className="text-xs font-semibold text-[var(--muted-foreground)]">University ({unis.length})</label>
          <select id="cl-uni" className={field} value={slug} onChange={(e) => setSlug(e.target.value)}>
            {unis.map((u) => <option key={u.slug} value={u.slug}>{u.name} — {u.city}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="cl-level" className="text-xs font-semibold text-[var(--muted-foreground)]">Degree level</label>
          <select id="cl-level" className={field} value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="masters">Master's</option>
            <option value="bachelors">Bachelor's</option>
            <option value="phd">PhD</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="cl-status" className="text-xs font-semibold text-[var(--muted-foreground)]">Where you are now</label>
          <select id="cl-status" className={field} value={status} onChange={(e) => setStatus(e.target.value as Status)}>
            {STATUSES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="cl-notes" className="text-xs font-semibold text-[var(--muted-foreground)]">Anything we should know (optional)</label>
          <input id="cl-notes" className={field} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={400} placeholder="e.g. applying for a DSU scholarship, arriving in September" />
          <p className="text-xs text-[var(--muted-foreground)]">If you add a note, our assistant may add one suggestion. It is not official guidance.</p>
        </div>
        <button
          type="submit"
          disabled={busy || !slug}
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[var(--primary)] px-6 text-sm font-bold text-white hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2 sm:justify-self-start"
        >
          {busy ? "Building your checklist…" : "Build my checklist"}
        </button>
      </form>

      <div aria-live="polite">
        {res?.error && (
          <p role="alert" className="mt-5 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-4 text-sm text-[var(--status-danger-fg)]">
            {res.error}
          </p>
        )}
      </div>

      {res && !res.error && items.length > 0 && (
        <div className="mt-6 space-y-5" data-testid="personal-checklist">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-[var(--foreground)]">Checklist for {res.university}</h3>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]" aria-live="polite">
                  <span className="font-semibold text-[var(--foreground)] tabular-nums">{done.size} of {items.length}</span> ticked as prepared by you
                </p>
              </div>
              <div className="flex flex-wrap gap-2 print:hidden">
                <button type="button" onClick={copyList} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3.5 text-sm font-semibold text-[var(--foreground)]">
                  {copied ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button type="button" onClick={() => window.print()} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3.5 text-sm font-semibold text-[var(--foreground)]">
                  <Printer aria-hidden="true" className="h-4 w-4" /> Print or save PDF
                </button>
              </div>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]" role="progressbar" aria-label="Items ticked" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
              <div className="h-full rounded-full bg-[var(--primary)] transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[var(--muted-foreground)]">
              Your ticks stay on this page only. They are cleared when you reload or build a new list, and they are not sent to
              anyone.
            </p>
          </div>

          {phases.map((ph) => {
            const assistant = /assistant|ai /i.test(ph) || ph.startsWith("⭐");
            return (
              <section key={ph} aria-label={ph} className={`rounded-2xl border p-5 ${assistant ? "border-dashed border-[var(--border-strong)] bg-[var(--background)]" : "border-[var(--border-subtle)] bg-[var(--surface)]"}`}>
                <h4 className="text-base font-bold text-[var(--foreground)]">{ph.replace(/^⭐\s*/, "")}</h4>
                {assistant && <p className="mt-1 text-xs text-[var(--muted-foreground)]">Generated suggestion. Check it against the official sources before acting on it.</p>}
                <ul className="mt-3 divide-y divide-[var(--border-subtle)]">
                  {items.map((it, idx) =>
                    it.phase !== ph ? null : (
                      <li key={idx} className="flex gap-3 py-4">
                        <input
                          id={`cl-item-${idx}`}
                          type="checkbox"
                          checked={done.has(idx)}
                          onChange={() => toggle(idx)}
                          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-[var(--primary)]"
                        />
                        <div className="min-w-0 flex-1">
                          <label htmlFor={`cl-item-${idx}`} className={`cursor-pointer text-sm font-bold ${done.has(idx) ? "text-[var(--muted-foreground)] line-through" : "text-[var(--foreground)]"}`}>
                            {it.task}
                          </label>
                          <p className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)]">{it.detail}</p>
                          {it.sources.length > 0 && (
                            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                              {it.sources.map((s) => {
                                const external = s.url.startsWith("http");
                                return (
                                  <li key={s.url}>
                                    <a
                                      href={s.url}
                                      target={external ? "_blank" : undefined}
                                      rel={external ? "noopener noreferrer" : undefined}
                                      className="inline-flex min-h-8 items-center font-semibold text-[var(--primary-text)] underline decoration-[var(--primary)]/40 underline-offset-4"
                                    >
                                      {s.title}
                                      {external && <span className="sr-only"> (opens in a new tab)</span>}
                                    </a>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      </li>
                    ),
                  )}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
