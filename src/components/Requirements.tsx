import reqs from "@/data/requirements.json";
import { ProgrammeRequirements } from "@/components/ProgrammeRequirements";
import { formatCgpaDisplay, formatEnglishDisplay } from "@/data/universities";
import { EMBASSY_LANGUAGE, EMBASSY_CHECKLIST_URL, EMBASSY_NOTICE_URL } from "@/data/embassy-language-policy";
import { ShieldCheck, Check, BadgeAlert, ExternalLink, GraduationCap, Building2 } from "@/components/Icons";

type Level = {
  gpa: string | null;
  ielts: string | null;
  ielts_nblt?: string | null;
  other_english: string | null;
  tests: string | null;
};
type Req = {
  slug: string;
  bachelor: Level | null;
  master: Level | null;
  notes: string | null;
  sources: string[];
};

export function Requirements({
  slug,
  cgpa,
  english,
}: {
  slug: string;
  cgpa: string;
  english: string;
}) {
  const r = (reqs as Req[]).find((x) => x.slug === slug);

  return (
    <section className="mt-12 rounded-3xl border border-border/80 bg-card p-6 shadow-soft sm:p-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-primary">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Official Academic Standards</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Entry Requirements & Language Verification
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-primary/10 border border-primary/20 px-3 py-1 font-bold text-primary">
            CGPA: {formatCgpaDisplay(cgpa)}
          </span>
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-bold text-emerald-800">
            {formatEnglishDisplay(english)}
          </span>
        </div>
      </div>

      <p className="mt-4 text-xs sm:text-sm text-muted-foreground leading-relaxed">
        Admission rules below come from each university's call and differ between undergraduate and postgraduate levels. The Embassy's visa language rule is a separate check, shown after them.
      </p>

      {/* Two-Column Grid: Bachelor's vs Master's */}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {/* Bachelor's Column */}
        <div className="flex flex-col justify-between rounded-2xl border-2 border-[var(--border-subtle)] bg-[var(--surface)] p-5 shadow-xs">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] shadow-xs">
                  <GraduationCap className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-extrabold text-base text-[var(--foreground)]">
                    Bachelor's Degree (Undergraduate)
                  </h3>
                  <p className="text-[11px] font-semibold text-[var(--muted-foreground)]">
                    Laurea Triennale · 12 Years Schooling Required
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-[10px] font-extrabold text-[var(--primary-text)] uppercase">
                12-Yr HSC
              </span>
            </div>

            <dl className="mt-4 space-y-3 text-xs">
              <div>
                <dt className="text-[11px] font-bold text-[var(--muted-foreground)] uppercase tracking-wide">
                  Academic Grade Metric
                </dt>
                <dd className="mt-0.5 font-bold text-foreground">
                  High School GPA (from 12-Year SSC + HSC / A-Levels)
                  <p className="text-[11px] font-normal text-muted-foreground mt-0.5">
                    <em>Note: Bachelor applicants use high school GPA (out of 5.0 in BD), NOT university CGPA.</em>
                  </p>
                </dd>
              </div>

              <div>
                <dt className="text-[11px] font-bold text-[var(--muted-foreground)] uppercase tracking-wide">
                  University Admission English Proof
                </dt>
                <dd className="mt-0.5 font-bold text-[var(--success)]">
                  {r?.bachelor?.ielts ? `IELTS ${r.bachelor.ielts}` : "Not published — check the university's call"}
                  {r?.bachelor?.other_english ? (
                    <p className="text-[11px] font-normal text-muted-foreground mt-0.5">{r.bachelor.other_english}</p>
                  ) : null}
                </dd>
              </div>

              <div>
                <dt className="text-[11px] font-bold text-[var(--muted-foreground)] uppercase tracking-wide">
                  IELTS Band Rule (Admission)
                </dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {/* The data already holds the full rule ("No band less than 5.5", "No strict band requirement…"); show it as written. */}
                  {r?.bachelor?.ielts_nblt || "Not published"}
                </dd>
              </div>

              <div>
                <dt className="text-[11px] font-bold text-[var(--muted-foreground)] uppercase tracking-wide">
                  Entrance Tests (TOLC / SAT / IMAT)
                </dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {r?.bachelor?.tests || "CISIA English TOLC (TOLC-E / TOLC-I / TOLC-F), SAT, or IMAT for Medicine"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] p-3 text-[11px] text-[var(--foreground)]">
            <strong>Bachelor Guidance:</strong> Non-EU students must complete 12 years of formal schooling and register on Universitaly.
          </div>
        </div>

        {/* Master's Column */}
        <div className="flex flex-col justify-between rounded-2xl border-2 border-[var(--border-subtle)] bg-[var(--surface)] p-5 shadow-xs">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] shadow-xs">
                  <Building2 className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-extrabold text-base text-[var(--foreground)]">
                    Master's Degree (Postgraduate)
                  </h3>
                  <p className="text-[11px] font-semibold text-[var(--muted-foreground)]">
                    Laurea Magistrale · 2-Year Program (120 ECTS)
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-[10px] font-extrabold text-[var(--primary-text)] uppercase">
                BSc / CGPA
              </span>
            </div>

            <dl className="mt-4 space-y-3 text-xs">
              <div>
                <dt className="text-[11px] font-bold text-[var(--muted-foreground)] uppercase tracking-wide">
                  Academic Grade Metric
                </dt>
                <dd className="mt-0.5 font-bold text-foreground">
                  {r?.master?.gpa || "Bachelor's Degree CGPA (Typically Min. 2.80 - 3.20 / 4.00)"}
                  <p className="text-[11px] font-normal text-muted-foreground mt-0.5">
                    <em>Evaluated on undergraduate degree transcripts and curriculum credits.</em>
                  </p>
                </dd>
              </div>

              <div>
                <dt className="text-[11px] font-bold text-[var(--muted-foreground)] uppercase tracking-wide">
                  University Admission English Proof
                </dt>
                <dd className="mt-0.5 font-bold text-[var(--success)]">
                  {r?.master?.ielts ? `IELTS ${r.master.ielts}` : "IELTS: not published — check the university's call"}
                  {r?.master?.other_english ? (
                    <p className="text-[11px] font-normal text-muted-foreground mt-0.5">{r.master.other_english}</p>
                  ) : null}
                </dd>
              </div>

              <div>
                <dt className="text-[11px] font-bold text-[var(--muted-foreground)] uppercase tracking-wide">
                  Curricular Alignment & Syllabus
                </dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {r?.master?.tests || "Academic Transcript Curricular Evaluation (Min. 60-80 ECTS in related prerequisite fields)"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] p-3 text-[11px] text-[var(--foreground)]">
            <strong>Master Guidance:</strong> Prepare complete degree syllabus, CIMEA Statement of Comparability, and the visa language certificate described below.
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-5 text-xs leading-relaxed text-foreground">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-[var(--status-warning-fg)]">
          <BadgeAlert className="h-4 w-4" />
          {EMBASSY_LANGUAGE.heading}
        </h3>
        <p className="mt-2 font-semibold">{EMBASSY_LANGUAGE.rule}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>{EMBASSY_LANGUAGE.exception}</li>
          <li>{EMBASSY_LANGUAGE.notice}</li>
          <li>{EMBASSY_LANGUAGE.otherLanguages}</li>
        </ul>
        <p className="mt-2 font-semibold text-[var(--status-warning-fg)]">{EMBASSY_LANGUAGE.moiRisk}</p>
        <p className="mt-2 text-muted-foreground">
          Sources:{" "}
          <a href={EMBASSY_CHECKLIST_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">
            Embassy study visa checklist, item 6 ↗
          </a>
          {" · "}
          <a href={EMBASSY_NOTICE_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">
            Embassy notice of 10 June 2026 ↗
          </a>
        </p>
      </div>

      {r?.notes && (
        <div className="mt-4 rounded-2xl bg-muted/50 p-4 text-xs text-foreground/90 leading-relaxed border border-border/60">
          <p className="font-bold text-foreground">University Specific Notes:</p>
          <p className="mt-1">{r.notes}</p>
        </div>
      )}

      {r?.sources?.length ? (
        <p className="mt-3 text-xs text-muted-foreground">
          Verified Sources:{" "}
          {r.sources.map((s, i) => (
            <span key={s}>
              {i ? ", " : ""}
              <a href={s} target="_blank" rel="noopener noreferrer" className="underline font-semibold text-primary">
                {new URL(s).hostname} ↗
              </a>
            </span>
          ))}
        </p>
      ) : null}

      <div className="mt-6 border-t border-border/60 pt-6">
        <ProgrammeRequirements slug={slug} />
      </div>
    </section>
  );
}
