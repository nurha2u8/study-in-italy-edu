import { createFileRoute, Link } from "@tanstack/react-router";
import { ConsultationForm } from "@/components/Consultation";

export const Route = createFileRoute("/consultation")({
  head: () => ({
    meta: [
      { title: "Talk to an adviser about studying in Italy – Euro-Bangla Student Helpline" },
      {
        name: "description",
        content:
          "Send a consultation request to Euro-Bangla Student Helpline about applying to Italian universities: choosing programmes, documents, CIMEA and the visa. An adviser contacts you to talk it through.",
      },
      { property: "og:title", content: "Talk to an adviser about studying in Italy" },
      { property: "og:description", content: "Send a request and an adviser contacts you about universities, documents and the visa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ConsultationPage,
});

const STEPS = [
  { title: "Send a request", body: "Tell us your level, your last degree and what you want to ask. It takes a couple of minutes." },
  { title: "We read it", body: "The team reviews new requests. Sending one does not book a time slot." },
  { title: "An adviser contacts you", body: "Usually on WhatsApp or by phone, on the number you give, to agree when to talk." },
];

const ASK = [
  "Which universities and programmes fit your degree and grades",
  "Entry requirements, English proof and the programme call",
  "CIMEA statements or a Declaration of Value",
  "Universitaly pre-enrolment and the study visa",
  "Regional DSU scholarships and costs",
];

const PREPARE = [
  "Your latest degree or school certificate and your grades (CGPA / GPA)",
  "Your English test result, or what you plan to take",
  "The intake you are aiming for",
  "A shortlist of subjects or universities, if you have one",
];

function ConsultationPage() {
  return (
    <div className="pb-24">
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:pt-10">
        <p className="max-w-3xl text-base leading-relaxed text-[var(--foreground)]">
          A consultation is a first conversation with an adviser about your plans for Italy. You send a short request; an adviser
          contacts you to talk it through. It does not decide admission, scholarships or the visa — universities and the
          embassy do.
        </p>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <section aria-labelledby="how-heading">
            <h2 id="how-heading" className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)]">How it works</h2>
            <ol className="mt-5 space-y-4" data-testid="consultation-steps">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--foreground)] text-sm font-bold text-white tabular-nums">{i + 1}</span>
                  <div>
                    <h3 className="text-base font-bold text-[var(--foreground)]">{s.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)]">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-sm">
              <a href="#consultation" className="inline-flex min-h-11 items-center rounded-xl bg-[var(--primary)] px-5 font-bold text-white hover:bg-[var(--primary-hover)]">
                Go to the request form
              </a>
            </p>
          </section>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-1">
            <section aria-labelledby="ask-heading">
              <h2 id="ask-heading" className="text-lg font-bold text-[var(--foreground)]">What you can ask</h2>
              <ul className="mt-3 space-y-2">
                {ASK.map((a) => (
                  <li key={a} className="flex gap-2.5 text-sm leading-relaxed text-[var(--foreground)]">
                    <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--primary)]" />
                    {a}
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="prepare-heading">
              <h2 id="prepare-heading" className="text-lg font-bold text-[var(--foreground)]">Good to have ready</h2>
              <ul className="mt-3 space-y-2">
                {PREPARE.map((a) => (
                  <li key={a} className="flex gap-2.5 text-sm leading-relaxed text-[var(--foreground)]">
                    <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--primary)]" />
                    {a}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs leading-relaxed text-[var(--muted-foreground)]">You do not need to send documents with the request.</p>
            </section>
          </div>
        </div>

        <p className="mt-10 text-sm text-[var(--muted-foreground)]">
          Prefer to read first?{" "}
          <Link to="/eligibility" className="font-semibold text-[var(--primary-text)] underline underline-offset-4">Eligibility guidance</Link>
          {" · "}
          <Link to="/checklist" className="font-semibold text-[var(--primary-text)] underline underline-offset-4">Document checklist</Link>
        </p>
      </div>

      <ConsultationForm />
    </div>
  );
}
