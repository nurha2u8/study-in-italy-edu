import { requirementsForProgrammes, publishedRequirement, type ProgrammeRequirement } from "@/lib/programme-requirements";

const fields: [keyof Pick<ProgrammeRequirement, "gpa" | "ielts" | "ielts_nblt" | "other_english" | "tests">, string][] = [
  ["gpa", "GPA / CGPA and country-specific grades"],
  ["ielts", "IELTS overall — source wording"],
  ["ielts_nblt", "IELTS no band less than"],
  ["other_english", "English proof, alternatives & exemptions"],
  ["tests", "Tests / interviews"],
];

export function ProgrammeRequirements({ slug }: { slug: string }) {
  const levels = (["bachelor", "master"] as const).map((level) => ({ level, rows: requirementsForProgrammes(slug, level) }));
  if (!levels.some(({ rows }) => rows.length)) return null;
  return (
    <section className="mt-8 min-w-0 border-t pt-6">
      <h3 className="text-xl font-bold">Individual programme requirements</h3>
      <p className="mt-2 text-sm text-muted-foreground">Selected official programme pages, not a complete catalogue. Missing scores have not been inferred from CEFR levels or university-wide figures. Follow the current call and linked country-specific tables.</p>
      {levels.filter(({ rows }) => rows.length).map(({ level, rows }) => (
        <div key={level} className="mt-6 min-w-0">
          <h4 className="font-semibold">{level === "bachelor" ? "Bachelor's" : "Master's"} · {rows.length} programmes checked</h4>
          <div className="mt-3 divide-y border-y">
            {rows.map((r) => (
              <details key={r.source_url} className="min-w-0 py-4">
                <summary className="cursor-pointer break-words font-semibold text-primary">{r.programme}</summary>
                <div className="mt-3 min-w-0 space-y-4 pl-2 text-sm">
                  <p className="text-xs text-muted-foreground">Page checked {new Date(`${r.checked_on}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" })} · <a href={r.source_url} target="_blank" rel="noopener noreferrer" className="text-primary underline">Official programme requirements ↗</a></p>
                  <dl className="space-y-3">
                    {fields.map(([field, label]) => (
                      <div key={field}>
                        <dt className="font-semibold">{label}</dt>
                        <dd className={`mt-1 whitespace-pre-line break-words leading-relaxed ${r[field] ? "" : "text-muted-foreground"}`}>{publishedRequirement(r[field])}</dd>
                      </div>
                    ))}
                  </dl>
                  {r.notes && <p className="border-l-2 border-primary pl-3 text-muted-foreground">{r.notes}</p>}
                </div>
              </details>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}