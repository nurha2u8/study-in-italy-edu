import { createFileRoute } from "@tanstack/react-router";
import { BRAND } from "@/data/brand";
import { LegalDocument } from "@/components/LegalDocument";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | Euro-Bangla Study in Italy" },
      {
        name: "description",
        content:
          "Privacy Policy explaining how Euro-Bangla Student Helpline collects, uses, and protects your admission inquiry, seat alert, and analytics data.",
      },
      { property: "og:title", content: "Privacy Policy | Euro-Bangla Study in Italy" },
      { property: "og:url", content: "https://it.alii.uk/privacy-policy" },
    ],
  }),
  component: PrivacyPolicyPage,
});

// The wording below is the published policy text; only its layout changed.
function PrivacyPolicyPage() {
  return (
    <LegalDocument
      updated={<>Last updated: December 4, 2026 · {BRAND.name} (it.alii.uk)</>}
      sections={[
        {
          id: "information-we-collect",
          title: "1. Information We Collect",
          body: (
            <p>
              When you submit a consultation request, eligibility check, review, or CEnT-S WhatsApp seat alert registration
              on <strong>it.alii.uk</strong>, we collect only the details you voluntarily provide (such as your name, WhatsApp
              phone number, academic scores, target degree level, and email address).
            </p>
          ),
        },
        {
          id: "how-we-use",
          title: "2. How We Use Your Information",
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li>To evaluate Italian public university admission eligibility, DSU scholarship readiness, and visa documentation requirements.</li>
              <li>To deliver opted-in CISIA CEnT-S seat availability alerts via WhatsApp.</li>
              <li>To improve platform performance and aggregate, non-personal route analytics when you grant cookie/analytics consent.</li>
            </ul>
          ),
        },
        {
          id: "cookies",
          title: "3. Cookies & Local Storage",
          body: (
            <p>
              We use essential browser storage for portal authentication sessions and to remember your cookie consent preference
              (<code className="rounded bg-[var(--surface-subtle)] px-1 py-0.5 text-sm">eb_cookie_consent</code>). Non-essential
              pageview analytics only run if you click <strong>Accept All</strong> in the consent banner.
            </p>
          ),
        },
        {
          id: "retention-and-rights",
          title: "4. Data Retention & Your Rights",
          body: (
            <p>
              We do not sell or rent student data to third parties. You may request deletion or correction of your submitted
              inquiry or seat alert subscription at any time by contacting <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>.
            </p>
          ),
        },
      ]}
    />
  );
}
