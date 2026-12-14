import { Link } from "@tanstack/react-router";
import { GraduationCap, BookOpen, Sparkles, ArrowRight, ChevronDown } from "@/components/Icons";
import { HOME_FAQ } from "@/data/faq";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus-ring)]";

const STUDY_LEVELS = [
  {
    t: "Bachelor's degree (Laurea Triennale)",
    icon: GraduationCap,
    badge: "12-year schooling",
    d: "For applicants with 12 years of formal education (HSC / A-Levels / high school diploma). Requires high school GPA (not CGPA), the language proof the programme's call sets, and entrance examinations (CISIA English TOLC, SAT, or IMAT). For the visa, the Embassy of Italy in Dhaka needs IELTS 6.0 unless the university records language verification on Universitaly.",
    to: "/finder",
    cta: "Explore suitable programmes",
  },
  {
    t: "Master's degree (Laurea Magistrale)",
    icon: BookOpen,
    badge: "180 ECTS minimum",
    d: "For graduates holding a recognised 3–4 year Bachelor's degree. Requires degree CGPA and a relevant credit match. Some universities accept English MOI for admission, but that is a separate check: for the visa, the Embassy of Italy in Dhaka needs IELTS 6.0 (not older than two years) unless the university records language verification on Universitaly. MOI alone is high-risk.",
    to: "/finder",
    cta: "Explore suitable programmes",
  },
  {
    t: "PhD research (Dottorato)",
    icon: Sparkles,
    badge: "Funded positions",
    d: "3-year doctoral positions under MUR Decree 247/2022. Requires a 2-year Master's degree and a research proposal.",
    facts: [
      ["Monthly stipend", "€1,200–€1,650, tax-free"],
      ["Research abroad", "+50% stipend supplement"],
      ["Research budget", "€1,624 per year"],
      ["Tuition", "Exempt for fellowship holders"],
    ],
    to: "/guides/phd-in-italy",
    cta: "Read the PhD guide",
  },
] as const;

/** Chapter 03: entry rules per study level (PhD facts merged here from the old funding block). */
export function StudyLevels() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {STUDY_LEVELS.map((level) => {
        const Icon = level.icon;
        return (
          <Link
            key={level.t}
            to={level.to as never}
            className={`group flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 transition-[transform,border-color,box-shadow] duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--border-strong)] [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-soft ${focusRing}`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-text)]">
                <Icon aria-hidden="true" className="h-5 w-5" />
              </span>
              <span className="rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-bold text-[var(--foreground)]">
                {level.badge}
              </span>
            </div>
            <h3 className="mt-4 font-display text-lg font-extrabold leading-snug text-[var(--foreground)] transition-colors group-hover:text-[var(--primary-text)]">
              {level.t}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">{level.d}</p>
            {"facts" in level && (
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[var(--border-subtle)] pt-4">
                {level.facts.map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted-foreground)]">{label}</dt>
                    <dd className="mt-0.5 text-sm font-bold text-[var(--foreground)]">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-bold text-[var(--primary-text)]">
              {level.cta}
              <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" />
            </span>
          </Link>
        );
      })}
    </div>
  );
}

/**
 * Service questions shown after the structured-data FAQ (`HOME_FAQ`, which feeds the FAQPage JSON-LD).
 * The old visible IELTS and budget answers were dropped: they contradicted or duplicated `HOME_FAQ`.
 */
const SERVICE_FAQ = [
  [
    "What happens in a first consultation?",
    "An adviser talks through your studies, the public universities and programmes that may fit, and the documents and steps ahead, including regional scholarships. Ask the adviser about any costs before you decide to continue.",
  ],
  [
    "Can I receive full guidance remotely online?",
    "Yes. Most of our students connect directly via WhatsApp, Google Meet, or phone from anywhere in Bangladesh or abroad. You do not need to visit an office in person.",
  ],
  [
    "Do you guarantee university admission or a student visa?",
    "No honest professional can guarantee admission or visa issuance. Italian public universities decide academic admissions independently, and the Embassy of Italy in Dhaka determines visa approvals based on official consular requirements. We ensure your documentation, curricular equivalence, and legalisations are complete, compliant, and submitted ahead of deadlines.",
  ],
  [
    "Can I apply with a low CGPA or high school GPA?",
    "Yes. Italian public universities evaluate complete academic dossiers. While competitive engineering and business programmes may prefer higher metrics, many universities admit candidates based on holistic profile strength and relevant course credits. Our advisors will identify universities aligned with your exact profile.",
  ],
] as const;

export function HomeFaq() {
  const items: readonly (readonly [string, string])[] = [
    ...HOME_FAQ.map((item) => [item.question, item.answer] as const),
    ...SERVICE_FAQ,
  ];
  return (
    <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)]">
      {items.map(([q, a]) => (
        <details key={q} className="group">
          <summary
            className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-bold text-[var(--foreground)] transition-colors hover:bg-[var(--surface-subtle)] group-open:text-[var(--primary-text)] [&::-webkit-details-marker]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[color:var(--focus-ring)]`}
          >
            <span>{q}</span>
            <ChevronDown
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-[var(--muted-foreground)] transition-transform duration-200 motion-reduce:transition-none group-open:rotate-180"
            />
          </summary>
          <p className="px-5 pb-5 text-sm leading-relaxed text-[var(--muted-foreground)]">{a}</p>
        </details>
      ))}
    </div>
  );
}
