import { createFileRoute, Link } from "@tanstack/react-router";
import { BRAND } from "@/data/brand";
import {
  CheckedNote,
  GuidanceNav,
  GuidanceSection,
  SectionNav,
  SourceLink,
  SourceList,
} from "@/components/guidance/GuidanceShell";

export const Route = createFileRoute("/erasmus")({
  head: () => ({
    meta: [
      { title: "Erasmus+ and Erasmus Mundus – What They Mean for Studying in Italy" },
      {
        name: "description",
        content:
          "How Erasmus+ exchanges and Erasmus Mundus Joint Masters actually work, who can apply, what the EU grants cover, and why neither is a route to an ordinary full degree in Italy. Checked against European Commission sources.",
      },
      { property: "og:title", content: "Erasmus+ and Erasmus Mundus, explained accurately" },
      { property: "og:description", content: "Exchange, joint Master's or full degree: which route fits, who can apply and how." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ErasmusPage,
});

const SECTIONS = [
  { id: "routes", label: "Which route fits you" },
  { id: "exchange", label: "Erasmus+ exchange" },
  { id: "mundus", label: "Erasmus Mundus Joint Masters" },
  { id: "full-degree", label: "A full degree in Italy" },
  { id: "other", label: "Italian government scholarships" },
  { id: "myths", label: "Common misunderstandings" },
  { id: "sources", label: "Official sources" },
];

const ROUTES = [
  {
    id: "full-degree",
    name: "Full degree in Italy",
    what: "A complete Bachelor's or Master's at an Italian university.",
    who: "Anyone meeting the university's and the programme's requirements.",
    how: "Apply to the university, then pre-enrol on Universitaly and apply for a study visa.",
    funding: "No EU grant. Regional DSU scholarships are means-tested and competitive.",
  },
  {
    id: "exchange",
    name: "Erasmus+ exchange",
    what: "2 to 12 months abroad as part of a degree you are already enrolled in. You stay a student of your home university.",
    who: "Students enrolled at a participating university, chosen by that university.",
    how: "Through the international or Erasmus+ office of your own university. There is no central application.",
    funding: "An EU grant towards travel and living costs; no tuition at the host university.",
  },
  {
    id: "mundus",
    name: "Erasmus Mundus Joint Master",
    what: "A complete Master's taught by a group of universities in different countries.",
    who: "Master's-level students from any country.",
    how: "Directly to each programme, on its own website.",
    funding: "A limited number of EU scholarships for top-ranked applicants.",
  },
];

function ErasmusPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <GuidanceNav current="erasmus" />

      <div className="mt-6 max-w-3xl rounded-2xl border border-[var(--primary)]/25 bg-[var(--primary-soft)] p-5" data-testid="erasmus-key-point">
        <p className="text-base font-bold text-[var(--foreground)]">Erasmus+ is not a scholarship for starting a degree in Italy.</p>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--foreground)]">
          It funds study periods abroad for students who are already enrolled at a participating university, chosen by that
          university. Erasmus Mundus is different: a full joint Master&apos;s with a limited number of competitive scholarships.
          No agency can apply for either on your behalf.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12">
        <SectionNav sections={SECTIONS} />
        <div className="min-w-0 space-y-12">
          <GuidanceSection id="routes" title="Which route fits you" lead="Three different things are often called “Erasmus”. Start from what you want to do.">
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
              <table className="hidden w-full border-collapse text-left text-sm md:table" data-testid="routes-table">
                <thead className="bg-[var(--surface-subtle)]">
                  <tr>
                    <th scope="col" className="w-36 p-4 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]"><span className="sr-only">Question</span></th>
                    {ROUTES.map((r) => (
                      <th key={r.id} scope="col" className="p-4 text-base font-bold text-[var(--foreground)]">
                        <a href={`#${r.id}`} className="underline-offset-4 hover:underline">{r.name}</a>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--surface)]">
                  {(["what", "who", "how", "funding"] as const).map((k) => (
                    <tr key={k}>
                      <th scope="row" className="p-4 align-top text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">
                        {{ what: "What it is", who: "Who can apply", how: "How you apply", funding: "Funding" }[k]}
                      </th>
                      {ROUTES.map((r) => (
                        <td key={r.id} className="p-4 align-top leading-relaxed text-[var(--foreground)]">{r[k]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <ul className="divide-y divide-[var(--border-subtle)] bg-[var(--surface)] md:hidden">
                {ROUTES.map((r) => (
                  <li key={r.id} className="p-4">
                    <h3 className="text-base font-bold text-[var(--foreground)]"><a href={`#${r.id}`} className="inline-flex min-h-10 items-center underline-offset-4 hover:underline">{r.name}</a></h3>
                    <dl className="mt-2 space-y-2 text-sm">
                      {(["what", "who", "how", "funding"] as const).map((k) => (
                        <div key={k}>
                          <dt className="text-xs font-semibold text-[var(--muted-foreground)]">{{ what: "What it is", who: "Who can apply", how: "How you apply", funding: "Funding" }[k]}</dt>
                          <dd className="leading-relaxed text-[var(--foreground)]">{r[k]}</dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                ))}
              </ul>
            </div>
          </GuidanceSection>

          <GuidanceSection
            id="exchange"
            title="Erasmus+ exchange"
            lead={<>A study period of 2 to 12 months within one study cycle (up to 24 months in single-cycle courses such as medicine). You pay no tuition, registration or exam fees at the host university, and your home university recognises the credits (<SourceLink id="erasmusStudyAbroad">European Commission</SourceLink>).</>}
          >
            <div className="grid gap-4 lg:grid-cols-2">
              <Scenario
                title="You study at a university in Bangladesh"
                points={[
                  "Bangladesh is a “third country not associated to the programme” (Region 5, Asia). Exchanges with Italy are possible only when your university and an Italian university have an Erasmus+ inter-institutional agreement.",
                  "Your own university selects students for the places in that agreement. Ask its international office whether such an agreement exists.",
                  "For students coming from these countries, the Programme Guide sets the EU grant to Italy at €900 a month. The receiving institution pays it.",
                  "You stay enrolled at home and return to finish your degree there. It does not give you an Italian degree.",
                ]}
                sources={["erasmusCountries", "erasmusHeMobility"]}
              />
              <Scenario
                title="You are already enrolled at an Italian university"
                points={[
                  "Your Italian university publishes internal calls for exchange places with its partner universities.",
                  "The monthly EU grant is set nationally within ranges: €292–606, or €348–674 when moving to a country with higher living costs.",
                  "Students with fewer opportunities receive a top-up of €250 a month. The criteria are set nationally.",
                  "You must hold an exchange place and sign a learning agreement before you leave.",
                ]}
                sources={["erasmusHeMobility", "erasmusStudyAbroad"]}
              />
            </div>
          </GuidanceSection>

          <GuidanceSection
            id="mundus"
            title="Erasmus Mundus Joint Masters"
            lead="A full Master's delivered by a group of at least three universities in different countries, ending with a joint or multiple degree. Some include Italian universities."
          >
            <ul className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)]">
              {[
                ["Who can apply", "Master's-level students from anywhere in the world, meeting each programme's own entry requirements."],
                ["The scholarship", "€1,400 a month for the length of the programme, covering travel, visa, installation and living costs. Scholarship holders pay no tuition or other mandatory participation costs."],
                ["How competitive", "Scholarships go to the best-ranked applicants and are limited in number. Some listed programmes no longer offer EU scholarships, and you can also join a programme without one."],
                ["When to apply", "Most programmes take applications between October and January for the following academic year."],
                ["Where to apply", "On each programme's own website, found through the official catalogue. Funded programmes cannot charge application fees."],
              ].map(([k, v]) => (
                <li key={k} className="grid gap-1 p-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6 sm:p-5">
                  <h3 className="text-sm font-bold text-[var(--foreground)]">{k}</h3>
                  <p className="text-sm leading-relaxed text-[var(--foreground)]">{v}</p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-[var(--muted-foreground)]">
              Sources: <SourceLink id="erasmusMundusAction">Programme Guide</SourceLink> ·{" "}
              <SourceLink id="erasmusMundusCatalogue">Erasmus Mundus catalogue</SourceLink>
            </p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              <Link to="/guides/$slug" params={{ slug: "europass-cv" }} className="inline-flex min-h-10 items-center text-sm font-semibold text-[var(--primary-text)] underline underline-offset-4">Europass CV guide</Link>
              <Link to="/guides/$slug" params={{ slug: "cover-letter-offer-letter" }} className="inline-flex min-h-10 items-center text-sm font-semibold text-[var(--primary-text)] underline underline-offset-4">Motivation letter guide</Link>
            </div>
          </GuidanceSection>

          <GuidanceSection
            id="full-degree"
            title="A full degree in Italy"
            lead="If you want an Italian Bachelor's or Master's, you apply like any international student: to the university, then pre-enrolment on Universitaly and the study visa. Erasmus+ plays no part in that."
          >
            <div className="flex flex-wrap gap-3">
              <Link to="/eligibility" className="inline-flex min-h-11 items-center rounded-xl bg-[var(--primary)] px-5 text-sm font-bold text-white hover:bg-[var(--primary-hover)]">Check eligibility</Link>
              <Link to="/universities" className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--foreground)]">Browse universities</Link>
              <Link to="/scholarships" className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--foreground)]">Regional DSU scholarships</Link>
            </div>
          </GuidanceSection>

          <GuidanceSection
            id="other"
            title="Italian government scholarships"
            lead={<>The Italian Ministry of Foreign Affairs publishes a yearly call for scholarships for foreign students on <SourceLink id="studyInItaly">Study in Italy</SourceLink>. Amounts, eligible countries, levels and deadlines change with each call, so read the current one; we do not repeat figures that may be out of date.</>}
          >
            <p className="text-sm text-[var(--muted-foreground)]">Questions about the call go to the Ministry at the contact address published on that site.</p>
          </GuidanceSection>

          <GuidanceSection id="myths" title="Common misunderstandings">
            <ul className="space-y-3" data-testid="erasmus-myths">
              {[
                ["“Erasmus+ will pay for my full degree in Italy.”", "It funds exchange periods for students already enrolled at a participating university. A full degree is applied for separately."],
                ["“An agency can get me an Erasmus+ place.”", "Places are allocated by your own university under its agreements. There is no central application form."],
                ["“Every Erasmus Mundus programme pays a scholarship.”", "Scholarships are limited, competitive and not offered by every programme in the catalogue."],
                ["“A scholarship means the visa is certain.”", "The embassy alone decides on the visa, and a scholarship does not replace any document the embassy asks for."],
              ].map(([myth, fact]) => (
                <li key={myth} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4">
                  <p className="text-sm font-bold text-[var(--foreground)]">{myth}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)]">{fact}</p>
                </li>
              ))}
            </ul>
          </GuidanceSection>

          <GuidanceSection id="sources" title="Official sources">
            <SourceList ids={["erasmusStudyAbroad", "erasmusHeMobility", "erasmusCountries", "erasmusMundusAction", "erasmusMundusCatalogue", "studyInItaly"]} testId="erasmus-sources" />
            <div className="mt-3"><CheckedNote /></div>
            <div className="mt-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5">
              <p className="text-sm text-[var(--foreground)]">Not sure which route fits you? A counsellor can talk it through. We cannot apply for Erasmus+ or Erasmus Mundus on your behalf.</p>
              <a
                href={`${BRAND.whatsappUrl}?text=${encodeURIComponent("Hello! I would like guidance on Erasmus+ or Erasmus Mundus options.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-5 text-sm font-bold text-[var(--foreground)]"
              >
                Ask a counsellor on WhatsApp
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          </GuidanceSection>
        </div>
      </div>
    </div>
  );
}

function Scenario({ title, points, sources }: { title: string; points: string[]; sources: Parameters<typeof SourceLink>[0]["id"][] }) {
  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5">
      <h3 className="text-base font-bold text-[var(--foreground)]">{title}</h3>
      <ul className="mt-3 space-y-2.5">
        {points.map((p) => (
          <li key={p} className="flex gap-2.5 text-sm leading-relaxed text-[var(--foreground)]">
            <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--primary)]" />
            <span>{p}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-[var(--muted-foreground)]">
        Source:{" "}
        {sources.map((id, i) => (
          <span key={id}>
            {i > 0 && " · "}
            <SourceLink id={id} />
          </span>
        ))}
      </p>
    </div>
  );
}
