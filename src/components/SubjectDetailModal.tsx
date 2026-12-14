import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import { getSubjectIntelligence } from "@/data/subject-details";
import { bySlug, formatCgpaDisplay, formatEnglishDisplay } from "@/data/universities";
import { BRAND } from "@/data/brand";

export interface SubjectDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjectName: string;
  level?: "Bachelor" | "Master" | "PhD" | string;
  universitySlugs?: string[];
}

export function SubjectDetailModal({
  isOpen,
  onClose,
  subjectName,
  level = "Master",
  universitySlugs = [],
}: SubjectDetailModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = "";
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
    return undefined;
  }, [isOpen, onClose]);

  if (!isOpen || !subjectName || !mounted) return null;

  const info = getSubjectIntelligence(subjectName, level);

  // Normalized display level
  const displayLevel =
    info.level === "Bachelor"
      ? "Bachelor's Degree (3 Years · 180 ECTS)"
      : info.level === "PhD"
      ? "PhD Research Doctorate (3 Years · Funded)"
      : "Master's Degree (2 Years · 120 ECTS)";

  // Prefilled WhatsApp link
  const waMessage = encodeURIComponent(
    `Hello Euro-Bangla Student Helpline, I would like to evaluate my eligibility for studying "${subjectName}" (${displayLevel}) in Italy with up to 100% DSU tuition waiver & annual stipend (subject to regional ISEE eligibility). Could you please guide me?`
  );
  const waUrl = `${BRAND.whatsappUrl}?text=${waMessage}`;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="luxury-glass-card relative flex flex-col w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl sm:rounded-3xl text-[#111827] shadow-2xl transition-all my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="relative border-b border-black/8 bg-gradient-to-r from-white via-[#FAF9F6] to-white p-5 sm:p-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-muted/80 text-muted-foreground transition hover:bg-muted hover:text-foreground cursor-pointer z-10"
          >
            ✕
          </button>

          <div className="flex items-start gap-4 pr-10">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-2xl shadow-sm border border-primary/20">
              {info.icon}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-bold text-primary">
                  {displayLevel}
                </span>
                <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                  {info.badge}
                </span>
              </div>
              <h2 className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight text-foreground leading-snug">
                {subjectName}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground font-medium">
                Academic Discipline: <span className="text-foreground font-semibold">{info.categoryName}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Section 1: Field Overview */}
          <div className="rounded-xl border border-border/70 bg-background/60 p-4 sm:p-5 shadow-sm">
            <div className="flex items-center gap-2 text-primary">
              <span className="text-lg">📘</span>
              <h3 className="text-base font-bold text-foreground">
                Programme Overview & Curriculum Focus
              </h3>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md bg-primary/10 px-2.5 py-0.5 font-bold text-primary border border-primary/20">
                {info.overview.degreeType}
              </span>
              <span className="rounded-md bg-muted px-2.5 py-0.5 font-semibold text-foreground border border-border/60">
                {info.overview.credits}
              </span>
              <span className="rounded-md bg-muted px-2.5 py-0.5 font-semibold text-muted-foreground border border-border/60">
                {info.overview.duration}
              </span>
            </div>
            <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-foreground font-medium">
              {info.overview.description}
            </p>
            <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Core Modules & Key Focus Areas:
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {info.overview.coreFocus.map((focus, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg bg-muted px-2.5 py-1 text-xs font-semibold text-foreground border border-border/50"
                  >
                    ✓ {focus}
                  </span>
                ))}
              </div>
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">
              Official Reference: <span className="font-semibold text-foreground">{info.overview.officialFramework}</span>
            </p>
          </div>

          {/* Section 2: Target Audience & Admission Eligibility */}
          <div className="rounded-xl border border-border/70 bg-background/60 p-4 sm:p-5 shadow-sm">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <span className="text-lg">🎯</span>
              <h3 className="text-base font-bold text-foreground">
                Target Audience & Admission Eligibility
              </h3>
            </div>
            <p className="mt-2 text-sm sm:text-base leading-relaxed text-foreground font-medium">
              {info.targetAudience.description}
            </p>

            {/* Level-Specific Alert Banner */}
            {info.level === "Bachelor" && (
              <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
                <span className="font-bold">⚠️ Bachelor's Admission Invariants:</span> Requires strict 12 years of formal schooling (HSC / A-Levels). The programme's call sets the language proof for admission. For the visa, the Embassy of Italy in Dhaka needs IELTS 6.0 (not older than two years) unless the university records language verification on Universitaly. Entrance tests (CISIA English TOLC-I / TOLC-E / TOLC-F, SAT, or IMAT) are mandatory for Italian public universities.
              </div>
            )}
            {info.level === "Master" && (
              <div className="mt-3 rounded-lg border border-blue-500/30 bg-blue-500/10 p-3 text-xs text-blue-900 dark:text-blue-200">
                <span className="font-bold">🎓 Master's Admission Invariants:</span> Requires a recognized 3-4 year Bachelor's degree (minimum 180 ECTS). Some universities issue an offer letter on an English Medium of Instruction (MOI) certificate, but admission and visa are separate: <strong>the Embassy of Italy in Dhaka needs IELTS 6.0, not older than two years</strong>, unless the university records language verification on Universitaly. Applying with MOI only is high-risk.
              </div>
            )}
            {info.level === "PhD" && (
              <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-900 dark:text-emerald-200">
                <span className="font-bold">🔬 Doctoral Fellowship Invariants:</span> Italian PhD positions funded under MUR Ministerial Decree 247/2022 provide a <strong>100% tuition waiver plus a statutory net monthly living stipend (€1,200–€1,650/month)</strong>. Admission requires a recognized 2-year Master's degree (120 ECTS) and a research proposal.
              </div>
            )}

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-muted/60 p-3 border border-border/40">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
                  {info.level === "Bachelor"
                    ? "Eligible Higher Secondary Streams (12 Years):"
                    : info.level === "PhD"
                    ? "Eligible Postgraduate Degrees (Master's):"
                    : "Eligible Undergraduate Degrees (BSc / BBA):"}
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-foreground font-medium">
                  {info.targetAudience.eligibleDegrees.map((deg, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-primary font-bold">•</span>
                      <span>{deg}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg bg-muted/60 p-3 border border-border/40">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
                  {info.level === "Bachelor"
                    ? "High School GPA & Entrance Tests:"
                    : info.level === "PhD"
                    ? "Funding & Selection Procedure:"
                    : "Degree CGPA & Curricular Match:"}
                </p>
                <p className="mt-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {info.targetAudience.recommendedCgpa}
                </p>
                <div className="mt-2 text-xs text-foreground font-medium">
                  <span className="text-muted-foreground">Entrance / Selection: </span>
                  <span>{info.targetAudience.entranceExam}</span>
                </div>
                <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                  {info.targetAudience.prerequisites.map((p, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span>▪</span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Section 3: Why Study in Italy & Regional Advantage */}
          <div className="rounded-xl border border-border/70 bg-background/60 p-4 sm:p-5 shadow-sm">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <span className="text-lg">🇮🇹</span>
              <h3 className="text-base font-bold text-foreground">
                Why Study This Subject in Italy?
              </h3>
            </div>
            <p className="mt-2 text-sm sm:text-base leading-relaxed text-foreground font-medium">
              {info.whyStudyInItaly.description}
            </p>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {info.whyStudyInItaly.reasons.map((r, idx) => (
                <div key={idx} className="rounded-lg bg-muted/50 p-3 border border-border/50">
                  <span className="text-xl">{r.icon}</span>
                  <p className="mt-1 text-xs font-bold text-foreground leading-snug">{r.title}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">{r.desc}</p>
                </div>
              ))}
            </div>

            {/* DSU Scholarship Banner */}
            <div className="mt-3.5 flex items-center gap-3 rounded-lg bg-emerald-500/10 p-3 border border-emerald-500/20 text-xs">
              <span className="text-2xl">💰</span>
              <div>
                <p className="font-bold text-emerald-800 dark:text-emerald-300">
                  100% Tuition Fee Waiver & Regional Cash Grant (DSU Scholarship)
                </p>
                <p className="text-emerald-700/90 dark:text-emerald-400/90">
                  {info.whyStudyInItaly.scholarshipInfo}
                </p>
              </div>
            </div>
          </div>

          {/* Section 4: Career Scope & Salaries */}
          <div className="rounded-xl border border-border/70 bg-background/60 p-4 sm:p-5 shadow-sm">
            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
              <span className="text-lg">💼</span>
              <h3 className="text-base font-bold text-foreground">
                Career Scope & European Salary Benchmarks
              </h3>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-foreground font-medium">
              {info.careerScope.description}
            </p>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-muted/50 p-3 border border-border/40">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
                  Target Job Roles:
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {info.careerScope.roles.map((role, idx) => (
                    <span
                      key={idx}
                      className="rounded bg-background px-2 py-0.5 text-xs font-medium text-foreground border border-border/60"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-lg bg-muted/50 p-3 border border-border/40 space-y-2">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
                  Average Annual Starting Salaries:
                </p>
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">🇮🇹 Italy (Entry to Mid):</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {info.careerScope.salaryItaly}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">🇪🇺 Central & Northern Europe:</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {info.careerScope.salaryEurope}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Stay back visa */}
            <div className="mt-3 flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2 text-xs border border-border/50">
              <div>
                <span className="font-bold text-foreground">🛂 Post-Study Stay-Back: </span>
                <span className="text-muted-foreground">{info.workRights.duration} ({info.workRights.visaType})</span>
              </div>
              <span className="font-semibold text-primary hidden sm:inline">Valid across 27 Schengen countries</span>
            </div>
          </div>

          {/* Section 5: Universities Offering This Programme */}
          {universitySlugs.length > 0 && (
            <div className="rounded-xl border border-border/70 bg-background/60 p-4 sm:p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🏛️</span>
                  <h3 className="text-base font-bold text-foreground">
                    Italian Public Universities Offering This Programme ({universitySlugs.length} Universities)
                  </h3>
                </div>
                <span className="text-xs text-muted-foreground">Click any card to view full guide</span>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                {universitySlugs.map((slug) => {
                  const uni = bySlug(slug);
                  if (!uni) return null;
                  return (
                    <Link
                      key={slug}
                      to="/universities/$slug"
                      params={{ slug }}
                      onClick={onClose}
                      className="group flex flex-col justify-between rounded-xl border border-border/70 bg-card p-3 transition hover:border-primary/60 hover:bg-primary/5 hover:shadow-sm"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold text-muted-foreground uppercase">
                            📍 {uni.city}
                          </span>
                          <span className="rounded-full bg-primary/10 px-2 py-0.2 text-[10px] font-bold text-primary">
                            {uni.fee || "Free"}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                          {uni.name}
                        </p>
                      </div>

                      <div className="mt-2 flex items-center justify-between border-t border-border/40 pt-1.5 text-[10px] text-muted-foreground">
                        <span>
                          {info.level === "Bachelor"
                            ? "12-Yr GPA + TOLC"
                            : info.level === "PhD"
                            ? "100% Tax-Free Stipend"
                            : formatCgpaDisplay(uni.cgpa)}
                        </span>
                        <span className="font-semibold text-primary group-hover:underline">
                          View Guide →
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border bg-card p-4 sm:px-6">
          <p className="text-xs text-muted-foreground text-center sm:text-left">
            Unsure if your academic profile meets the prerequisites? Ask a Euro-Bangla adviser to look at your profile.
          </p>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none rounded-xl border border-border px-4 py-2 text-xs font-bold text-foreground transition hover:bg-muted"
            >
              Close
            </button>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <span>💬</span>
              <span>Free Profile Assessment</span>
            </a>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
