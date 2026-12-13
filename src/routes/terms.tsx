import { createFileRoute } from "@tanstack/react-router";
import { BRAND } from "@/data/brand";
import { LegalDocument } from "@/components/LegalDocument";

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
  }),
  component: TermsPage,
});

// The wording below is the published terms text; only its layout changed.
function TermsPage() {
  return (
    <LegalDocument
      updated={<>Last updated: December 4, 2026 · {BRAND.name} (it.alii.uk)</>}
      sections={[
        {
          id: "informational-purpose",
          title: "1. Informational Purpose",
          body: (
            <p>
              {BRAND.name} provides an independent informational and guidance platform for international students applying to
              Italian public universities. While we verify deadlines, tuition rules, CEnT-S schedules, and regional DSU
              guidelines regularly, official university calls (<em>bandi</em>), Universitaly portals, and Italian Embassy / VFS
              directives always govern final eligibility.
            </p>
          ),
        },
        {
          id: "no-guarantee",
          title: "2. No Guaranteed Admission or Visa",
          body: (
            <p>
              Admission decisions are made solely by Italian university committees, and student visa decisions are made solely
              by the relevant Embassy of Italy. Using our calculators, eligibility checkers, or consultation services does not
              guarantee admission, scholarship awards, or visa issuance.
            </p>
          ),
        },
        {
          id: "acceptable-use",
          title: "3. Acceptable Use & Accuracy",
          body: (
            <p>
              You agree to submit accurate personal and academic information in all forms and not to abuse automated
              endpoints, submit spam, or scrape seat-alert services.
            </p>
          ),
        },
        {
          id: "contact",
          title: "4. Contact",
          body: (
            <p>
              For questions about these terms, contact <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>.
            </p>
          ),
        },
      ]}
    />
  );
}
