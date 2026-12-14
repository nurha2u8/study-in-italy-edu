import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { checkEligibility, type EligibilityMatch, type Fit } from "@/lib/eligibility.functions";
import { ReadinessChecker } from "@/components/ReadinessChecker";
import { isDeadlinePassed, VISA_DEADLINES } from "@/data/student-guidance";
import {
  CheckedNote,
  DeciderTag,
  GuidanceNav,
  GuidanceSection,
  SectionNav,
  SourceLink,
  SourceList,
  WhoDecides,
} from "@/components/guidance/GuidanceShell";

export const Route = createFileRoute("/eligibility")({
  head: () => ({
    meta: [
      { title: "Eligibility for Italian Universities – Qualifications, Language and Programme Requirements" },
      {
        name: "description",
        content:
          "Understand what Italian public universities, individual programmes and the embassy each decide: academic qualifications, language proof, programme requirements and the pre-enrolment stages, with a readiness check and a comparison with published requirements.",
      },
      { property: "og:title", content: "Eligibility for Italian universities – who decides what" },
      { property: "og:description", content: "Qualifications, language, programme requirements and the official stages, explained without promises." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Eligibility,
});

const SECTIONS = [
  { id: "who-decides", label: "Who decides what" },
  { id: "academic", label: "Academic qualifications" },
  { id: "language", label: "Language requirements" },
  { id: "programme", label: "Programme requirements" },
  { id: "stages", label: "Application and pre-enrolment" },
  { id: "conditional", label: "Only in some cases" },
  { id: "self-check", label: "Check your readiness" },
  { id: "compare", label: "Compare with published requirements" },
  { id: "next", label: "Next steps" },
];

const FIT: Record<Fit, { label: string; tone: string }> = {
  strong: { label: "No published minimum missed", tone: "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-fg)]" },
  possible: { label: "Partly matches", tone: "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]" },
  unclear: { label: "Not enough published data", tone: "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--foreground)]" },
  unlikely: { label: "Below a published minimum", tone: "border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]" },
};

const field =
  "mt-1.5 min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3 text-base text-[var(--foreground)] sm:text-sm";
const labelCls = "text-xs font-semibold text-[var(--muted-foreground)]";

function Eligibility() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <GuidanceNav current="eligibility" />
      <div className="mt-6 max-w-3xl">
        <p className="text-base leading-relaxed text-[var(--foreground)]">
          Eligibility for an Italian degree is decided step by step by different people: the university, the programme and,
          for the visa, the embassy. This page explains each part. <strong>Nothing here is an admission, scholarship or visa
          decision.</strong>
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12">
        <SectionNav sections={SECTIONS} />
        <div className="min-w-0 space-y-12">
          <GuidanceSection
            id="who-decides"
            title="Who decides what"
            lead={
              <>
                Italy&apos;s official procedures give the evaluation of foreign qualifications to each university, and the visa
                decision to the embassy alone. A validated pre-enrolment does not guarantee a visa appointment or a visa (
                <SourceLink id="universitalyProcedures">Universitaly procedures</SourceLink>).
              </>
            }
          >
            <WhoDecides />
          </GuidanceSection>

          <GuidanceSection id="academic" title="Academic qualifications">
            <Rows
              rows={[
                {
                  tag: "university",
                  title: "Bachelor's programmes",
                  body: "You need a secondary-school qualification that gives access to university, normally after 12 years of schooling (for example HSC in Bangladesh). Annex 1 of the procedures lists valid foreign qualifications; the university evaluates yours.",
                },
                {
                  tag: "university",
                  title: "Master's programmes",
                  body: "You need a Bachelor's degree or an equivalent foreign qualification. The university evaluates it and may ask for credits in particular subjects.",
                },
                {
                  tag: "guidance",
                  title: "Recognition documents",
                  body: "A CIMEA statement or a Declaration of Value helps the university and the embassy read your qualification. Who asks for which is explained under “Only in some cases”.",
                },
              ]}
            />
          </GuidanceSection>

          <GuidanceSection id="language" title="Language requirements">
            <Rows
              rows={[
                {
                  tag: "programme",
                  title: "For admission",
                  body: "Each programme states which proof it accepts — for example IELTS, TOEFL or a medium-of-instruction letter — and any minimum score. Our university pages show what each university publishes.",
                },
                {
                  tag: "embassy",
                  title: "For the visa (Embassy of Italy in Dhaka)",
                  body: "IELTS with a score of at least 6.0, not older than two years on the date you apply for the visa. For English the Embassy accepts only IELTS. It is not needed only when your university has verified your language level and recorded a report on Universitaly. An MOI accepted for admission does not count, and applying with MOI only is high-risk.",
                  source: "embassyStudyChecklist",
                },
                {
                  tag: "university",
                  title: "Programmes taught in Italian",
                  body: "The university tests your Italian. Most Bachelor's programmes are taught in Italian; many Master's programmes are taught in English.",
                  source: "universitalyFirstSteps",
                },
              ]}
            />
          </GuidanceSection>

          <GuidanceSection
            id="programme"
            title="Programme requirements"
            lead="Grade minimums, required subjects, entrance tests, interviews, portfolios and deadlines are set programme by programme in each call. When a university publishes nothing, we show “not published” instead of guessing."
          >
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <Link to="/universities" className="inline-flex min-h-10 items-center font-semibold text-[var(--primary-text)] underline underline-offset-4">
                Published requirements by university
              </Link>
              <Link to="/finder" className="inline-flex min-h-10 items-center font-semibold text-[var(--primary-text)] underline underline-offset-4">
                Find a programme
              </Link>
            </div>
          </GuidanceSection>

          <GuidanceSection id="stages" title="Application and pre-enrolment">
            <ol className="space-y-3">
              {[
                ["Apply to the university on its own portal and wait for its evaluation.", "university"],
                ["Submit the pre-enrolment application on Universitaly. The university validates it online for the embassy.", "university"],
                ["Book and attend the visa appointment. In Bangladesh, VFS Global contacts students registered on Universitaly.", "embassy"],
                ["Within 8 working days of arriving, apply for the permit of stay, then finish enrolment.", "university"],
              ].map(([text, tag], i) => (
                <li key={i} className="flex gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--foreground)] text-xs font-bold text-white">{i + 1}</span>
                  <div className="min-w-0">
                    <p className="text-sm leading-relaxed text-[var(--foreground)]">{text}</p>
                    <div className="mt-2"><DeciderTag decider={tag as "university" | "embassy"} /></div>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm leading-relaxed text-[var(--muted-foreground)]">
              Visa applications for degree programmes close on{" "}
              {VISA_DEADLINES.map((d, i) => (
                <span key={d.year}>
                  {i > 0 && " and "}
                  <strong className="text-[var(--foreground)]">{d.date}</strong> ({d.year}
                  {isDeadlinePassed(d.iso) ? ", now closed" : ""})
                </span>
              ))}
              . Universities may set earlier dates for their programmes.{" "}
              <Link to="/checklist" className="font-semibold text-[var(--primary-text)] underline underline-offset-4">
                Documents for each stage
              </Link>
            </p>
          </GuidanceSection>

          <GuidanceSection id="conditional" title="Only in some cases">
            <Rows
              rows={[
                {
                  tag: "embassy",
                  title: "CIMEA certificate or Declaration of Value",
                  body: "The Embassy of Italy in Dhaka asks for one of the two with the visa application. Some universities also ask for one when you apply.",
                  source: "embassyDhakaNotice",
                },
                {
                  tag: "guidance",
                  title: "Regional DSU scholarship",
                  body: "Only if you apply for one. It has its own income and wealth documents (ISEE) and its own regional call. Applying does not mean you will receive it.",
                },
                {
                  tag: "programme",
                  title: "Medicine, dentistry and veterinary medicine",
                  body: "These single-cycle programmes follow an additional national note on access. Read it on Universitaly before planning.",
                  source: "universitalyProcedures",
                },
              ]}
            />
            <p className="mt-3 text-sm">
              <Link to="/scholarships" className="font-semibold text-[var(--primary-text)] underline underline-offset-4">How DSU scholarships work</Link>
            </p>
          </GuidanceSection>

          <GuidanceSection
            id="self-check"
            title="Check your readiness"
            lead="Four quick questions show what you already have and what is still missing. It is a self-check for planning, not an evaluation."
          >
            <ReadinessChecker />
          </GuidanceSection>

          <GuidanceSection
            id="compare"
            title="Compare with published requirements"
            lead="Enter your grades and English proof. We compare them with the numbers universities publish, as stored on this site; an assistant may help word the result. Universities evaluate applications in full, so a match is never an admission decision."
          >
            <CompareForm />
          </GuidanceSection>

          <GuidanceSection id="next" title="Next steps and official verification">
            <SourceList ids={["universitalyProcedures", "universitalyFirstSteps", "embassyDhakaNotice", "vfsBangladesh", "cimea"]} testId="eligibility-sources" />
            <div className="mt-3"><CheckedNote /></div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/checklist" className="inline-flex min-h-11 items-center rounded-xl bg-[var(--primary)] px-5 text-sm font-bold text-white hover:bg-[var(--primary-hover)]">
                Prepare your documents
              </Link>
              <Link to="/consultation" className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--foreground)]">
                Talk to a counsellor
              </Link>
            </div>
          </GuidanceSection>
        </div>
      </div>
    </div>
  );
}

function Rows({
  rows,
}: {
  rows: { tag: "guidance" | "university" | "programme" | "embassy"; title: string; body: string; source?: Parameters<typeof SourceLink>[0]["id"] }[];
}) {
  return (
    <ul className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)]">
      {rows.map((r) => (
        <li key={r.title} className="grid gap-2 p-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6 sm:p-5">
          <div className="space-y-2">
            <h3 className="text-base font-bold text-[var(--foreground)]">{r.title}</h3>
            <DeciderTag decider={r.tag} />
          </div>
          <div>
            <p className="text-sm leading-relaxed text-[var(--foreground)]">{r.body}</p>
            {r.source && (
              <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                Source: <SourceLink id={r.source} />
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function CompareForm() {
  const run = useServerFn(checkEligibility);
  const [f, setF] = useState({ level: "master" as "bachelor" | "master", gpa: "", scale: "4", english: "IELTS", score: "", nblt: "", background: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<EligibilityMatch[] | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setRes(null);
    try {
      const r = await run({ data: f });
      if (r.error) setErr(r.error);
      else setRes(r.matches);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-6 md:grid-cols-2">
        <label className={labelCls}>Target degree
          <select className={field} value={f.level} onChange={set("level")}>
            <option value="bachelor">Bachelor's</option>
            <option value="master">Master's</option>
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>GPA / CGPA
            <input className={field} value={f.gpa} onChange={set("gpa")} placeholder="3.25" inputMode="decimal" />
          </label>
          <label className={labelCls}>Out of
            <input className={field} value={f.scale} onChange={set("scale")} placeholder="4" inputMode="decimal" />
          </label>
        </div>
        <label className={labelCls}>English proof
          <select className={field} value={f.english} onChange={set("english")}>
            {["IELTS", "TOEFL iBT", "Duolingo", "PTE", "Medium of Instruction (MOI)", "None yet"].map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>Overall score
            <input className={field} value={f.score} onChange={set("score")} placeholder="6.5" inputMode="decimal" />
          </label>
          <label className={labelCls}>Lowest IELTS band
            <input className={field} value={f.nblt} onChange={set("nblt")} placeholder="6.0" inputMode="decimal" />
          </label>
        </div>
        <label className={`${labelCls} md:col-span-2`}>Your background (optional)
          <textarea className={`${field} py-2`} rows={2} value={f.background} onChange={set("background")} placeholder="e.g. BSc in CSE, 4 years; want Computer Science" />
        </label>
        <button disabled={busy} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[var(--primary)] px-6 text-sm font-bold text-white hover:bg-[var(--primary-hover)] disabled:opacity-60 md:col-span-2 md:justify-self-start">
          {busy ? "Comparing…" : "Compare with published requirements"}
        </button>
      </form>

      <div aria-live="polite">
        {err && <p role="alert" className="mt-5 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-4 text-sm text-[var(--status-danger-fg)]">{err}</p>}
        {res && (
          <div className="mt-6 space-y-4" data-testid="compare-results">
            <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 text-sm leading-relaxed text-[var(--foreground)]">
              <strong>Guidance only.</strong> This compares your inputs with numbers universities publish. Most requirements are
              set per programme, and each university decides on admission. Check the programme&apos;s call before applying.
            </p>
            {res.length === 0 && <p className="text-sm text-[var(--muted-foreground)]">No comparison could be made with the published data.</p>}
            <ul className="space-y-3">
              {res.map((m) => (
                <li key={m.slug} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <Link to="/universities/$slug" params={{ slug: m.slug }} className="text-base font-bold text-[var(--foreground)] underline-offset-4 hover:underline">{m.university}</Link>
                      <p className="text-sm text-[var(--muted-foreground)]">{m.city}</p>
                    </div>
                    <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${FIT[m.fit].tone}`}>{FIT[m.fit].label}</span>
                  </div>
                  <p className="mt-3 text-sm text-[var(--foreground)]">{m.explanation}</p>
                  {m.gaps && <p className="mt-2 text-sm text-[var(--muted-foreground)]"><span className="font-semibold text-[var(--foreground)]">Check: </span>{m.gaps}</p>}
                  <dl className="mt-3 grid gap-1 text-xs text-[var(--muted-foreground)] sm:grid-cols-2">
                    {([["GPA", m.published.gpa], ["IELTS", m.published.ielts], ["Other English", m.published.other_english], ["Tests", m.published.tests]] as const).map(([k, v]) => (
                      <div key={k}><dt className="inline font-semibold text-[var(--foreground)]">{k}: </dt><dd className="inline">{v ?? "Not published"}</dd></div>
                    ))}
                  </dl>
                  <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {m.sources.slice(0, 3).map((u) => (
                      <li key={u}>
                        <a href={u} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1 font-semibold text-[var(--primary-text)] underline underline-offset-4">
                          {(() => { try { return new URL(u).hostname; } catch { return u; } })()}
                          <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                          <span className="sr-only">(opens in a new tab)</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
