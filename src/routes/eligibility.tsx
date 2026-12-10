import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { checkEligibility, type EligibilityMatch, type Fit } from "@/lib/eligibility.functions";
import { ReadinessChecker } from "@/components/ReadinessChecker";
import { Tilt3DCard, Ambient3DBackdrop, DepthSection, ScrollReveal } from "@/components/motion";
import { ReadinessRing } from "@/components/engagement";

export const Route = createFileRoute("/eligibility")({
  head: () => ({
    meta: [
      { title: "Eligibility Checker – compare your CGPA & IELTS with Italian universities" },
      { name: "description", content: "Enter your CGPA, IELTS or other English proof and target degree to see which Italian universities' published requirements you may meet." },
      { property: "og:title", content: "Eligibility Checker – Euro-Bangla Student Helpline" },
      { property: "og:description", content: "Compare your grades and English score with published entry requirements of Italian universities." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Eligibility,
});

const FIT: Record<Fit, { label: string; cls: string }> = {
  strong: { label: "Meets published requirements", cls: "bg-olive/15 text-olive" },
  possible: { label: "Possible match", cls: "bg-gold/20 text-foreground" },
  unclear: { label: "Not enough published info", cls: "bg-muted text-muted-foreground" },
  unlikely: { label: "Below a published minimum", cls: "bg-destructive/10 text-destructive" },
};

const input = "mt-1 w-full rounded-lg border bg-background px-3 py-2";

function Eligibility() {
  const run = useServerFn(checkEligibility);
  const [f, setF] = useState({ level: "master" as "bachelor" | "master", gpa: "", scale: "4", english: "IELTS", score: "", nblt: "", background: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<EligibilityMatch[] | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const readinessScore =
    25 +
    (f.gpa.trim() ? 25 : 0) +
    (f.score.trim() || f.english === "Medium of Instruction (MOI)" ? 25 : 0) +
    (f.background.trim() ? 25 : 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null); setRes(null);
    try {
      const r = await run({ data: f });
      if (r.error) setErr(r.error); else setRes(r.matches);
    } catch (x) { setErr(x instanceof Error ? x.message : "Something went wrong."); }
    finally { setBusy(false); }
  }

  return (
    <div className="relative mx-auto max-w-4xl px-4 py-12 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      <DepthSection className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">Eligibility Checker</h1>
          <p className="mt-2 text-muted-foreground">Enter your grades and English proof. AI compares them with the entry requirements each university has published and explains where you may fit.</p>
        </div>
        <div className="shrink-0">
          <ReadinessRing
            percentage={readinessScore}
            label="Profile Readiness"
            sublabel="Fill GPA, English & background"
            size={84}
          />
        </div>
      </DepthSection>

      <ReadinessChecker />

      <ScrollReveal>
      <h2 className="mt-12 text-2xl font-bold">Compare with published university requirements</h2>
      <form onSubmit={submit} className="luxury-glass-card mt-8 grid gap-4 rounded-3xl p-6 md:grid-cols-2">
        <label className="text-sm font-medium">Target degree
          <select className={input} value={f.level} onChange={set("level")}>
            <option value="bachelor">Bachelor's</option><option value="master">Master's</option>
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm font-medium">GPA / CGPA<input className={input} value={f.gpa} onChange={set("gpa")} placeholder="3.25" /></label>
          <label className="text-sm font-medium">Out of<input className={input} value={f.scale} onChange={set("scale")} placeholder="4 / 5 / 10 / 100%" /></label>
        </div>
        <label className="text-sm font-medium">English proof
          <select className={input} value={f.english} onChange={set("english")}>
            {["IELTS", "TOEFL iBT", "Duolingo", "PTE", "Medium of Instruction (MOI)", "None yet"].map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm font-medium">Overall score<input className={input} value={f.score} onChange={set("score")} placeholder="6.5" /></label>
          <label className="text-sm font-medium">Lowest band (IELTS)<input className={input} value={f.nblt} onChange={set("nblt")} placeholder="6.0" /></label>
        </div>
        <label className="text-sm font-medium md:col-span-2">Your background (optional)
          <textarea className={input} rows={2} value={f.background} onChange={set("background")} placeholder="e.g. BSc in CSE, 4 years, Dhaka University; want Computer Science" />
        </label>
        <button disabled={busy} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60 md:col-span-2">
          {busy ? "Comparing…" : "Compare with universities"}
        </button>
      </form>
      </ScrollReveal>

      {err && <p className="mt-6 rounded-lg bg-destructive/10 p-4 text-destructive">{err}</p>}

      {res && (
        <div className="mt-8 space-y-4">
          <p className="rounded-lg bg-secondary p-4 text-sm">
            This is guidance, not an admission decision. Most universities publish requirements per programme — always check the official source and the programme's call before applying. Each university evaluates applicants holistically; published thresholds are indicative only.
          </p>
          {res.length === 0 && <p>No comparison could be made with the published data.</p>}
          {res.map((m) => (
            <article key={m.slug} className="rounded-2xl border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link to="/universities/$slug" params={{ slug: m.slug }} className="text-lg font-semibold hover:text-primary">{m.university}</Link>
                  <p className="text-sm text-muted-foreground">{m.city}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${FIT[m.fit].cls}`}>{FIT[m.fit].label}</span>
              </div>
              <p className="mt-3 text-sm">{m.explanation}</p>
              {m.gaps && <p className="mt-2 text-sm text-muted-foreground"><b>Check / improve:</b> {m.gaps}</p>}
              <dl className="mt-3 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
                <div><dt className="inline font-semibold">GPA: </dt><dd className="inline">{m.published.gpa ?? "Not published"}</dd></div>
                <div><dt className="inline font-semibold">IELTS: </dt><dd className="inline">{m.published.ielts ?? "Not published"}</dd></div>
                <div><dt className="inline font-semibold">Other English: </dt><dd className="inline">{m.published.other_english ?? "Not published"}</dd></div>
                <div><dt className="inline font-semibold">Tests: </dt><dd className="inline">{m.published.tests ?? "Not published"}</dd></div>
              </dl>
              <p className="mt-3 flex flex-wrap gap-3 text-xs">
                {m.sources.slice(0, 3).map((u) => (
                  <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">{(() => { try { return new URL(u).hostname; } catch { return u; } })()} ↗</a>
                ))}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
