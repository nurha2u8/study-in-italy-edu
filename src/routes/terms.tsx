import { createFileRoute, Link } from "@tanstack/react-router";
import { BRAND } from "@/data/brand";
import { Ambient3DBackdrop, ScrollReveal } from "@/components/motion";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms & Conditions | Euro-Bangla Study in Italy" },
      {
        name: "description",
        content:
          "Terms and Conditions for using the Euro-Bangla Study in Italy Admissions Portal, deadlines tracker, CEnT-S seat alerts, and DSU guidance.",
      },
      { property: "og:title", content: "Terms & Conditions | Euro-Bangla Study in Italy" },
      { property: "og:url", content: "https://it.alii.uk/terms" },
    ],
    links: [{ rel: "canonical", href: "https://it.alii.uk/terms" }],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <div className="relative min-h-screen bg-[#FAF9F6] text-[#111827] pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="slate" className="-z-10" />
      <div className="mx-auto max-w-4xl px-4 py-12">
        <nav aria-label="Breadcrumb" className="text-xs text-[#4B5563]">
          <Link to="/" className="font-semibold hover:text-[#D96B27]">
            Home
          </Link>{" "}
          → <span className="font-bold text-[#111827]">Terms &amp; Conditions</span>
        </nav>

        <ScrollReveal>
        <article className="luxury-glass-card mt-6 rounded-3xl border border-[#111827]/10 bg-white p-6 sm:p-10 shadow-sm space-y-6">
          <header className="border-b border-[#111827]/10 pb-5">
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#111827]">
              Terms &amp; Conditions
            </h1>
            <p className="mt-2 text-xs text-[#4B5563]">
              Last updated: December 4, 2026 · {BRAND.name} (it.alii.uk)
            </p>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-[#111827]/90">
            <h2 className="font-serif text-xl font-bold text-[#111827]">
              1. Informational Purpose
            </h2>
            <p>
              {BRAND.name} provides an independent informational and guidance
              platform for international students applying to Italian public
              universities. While we verify deadlines, tuition rules, CEnT-S
              schedules, and regional DSU guidelines regularly, official
              university calls (<em>bandi</em>), Universitaly portals, and
              Italian Embassy / VFS directives always govern final eligibility.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#111827]/90">
            <h2 className="font-serif text-xl font-bold text-[#111827]">
              2. No Guaranteed Admission or Visa
            </h2>
            <p>
              Admission decisions are made solely by Italian university
              committees, and student visa decisions are made solely by the
              relevant Embassy of Italy. Using our calculators, eligibility
              checkers, or consultation services does not guarantee admission,
              scholarship awards, or visa issuance.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#111827]/90">
            <h2 className="font-serif text-xl font-bold text-[#111827]">
              3. Acceptable Use &amp; Accuracy
            </h2>
            <p>
              You agree to submit accurate personal and academic information in
              all forms and not to abuse automated endpoints, submit spam, or
              scrape seat-alert services.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#111827]/90">
            <h2 className="font-serif text-xl font-bold text-[#111827]">
              4. Contact
            </h2>
            <p>
              For questions about these terms, contact{" "}
              <a
                href={`mailto:${BRAND.email}`}
                className="font-semibold text-[#D96B27] underline"
              >
                {BRAND.email}
              </a>
              .
            </p>
          </section>
        </article>
        </ScrollReveal>
      </div>
    </div>
  );
}
