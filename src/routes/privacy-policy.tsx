import { createFileRoute, Link } from "@tanstack/react-router";
import { BRAND } from "@/data/brand";
import { Ambient3DBackdrop, ScrollReveal } from "@/components/motion";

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
    links: [{ rel: "canonical", href: "https://it.alii.uk/privacy-policy" }],
  }),
  component: PrivacyPolicyPage,
});

function PrivacyPolicyPage() {
  return (
    <div className="relative min-h-screen bg-[#FAF9F6] text-[#111827] pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="slate" className="-z-10" />
      <div className="mx-auto max-w-4xl px-4 py-12">
        <nav aria-label="Breadcrumb" className="text-xs text-[#4B5563]">
          <Link to="/" className="font-semibold hover:text-[#D96B27]">
            Home
          </Link>{" "}
          → <span className="font-bold text-[#111827]">Privacy Policy</span>
        </nav>

        <ScrollReveal>
        <article className="luxury-glass-card mt-6 rounded-3xl border border-[#111827]/10 bg-white p-6 sm:p-10 shadow-sm space-y-6">
          <header className="border-b border-[#111827]/10 pb-5">
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#111827]">
              Privacy Policy
            </h1>
            <p className="mt-2 text-xs text-[#4B5563]">
              Last updated: December 4, 2026 · {BRAND.name} (it.alii.uk)
            </p>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-[#111827]/90">
            <h2 className="font-serif text-xl font-bold text-[#111827]">
              1. Information We Collect
            </h2>
            <p>
              When you submit a consultation request, eligibility check, review,
              or CEnT-S WhatsApp seat alert registration on{" "}
              <strong>it.alii.uk</strong>, we collect only the details you
              voluntarily provide (such as your name, WhatsApp phone number,
              academic scores, target degree level, and email address).
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#111827]/90">
            <h2 className="font-serif text-xl font-bold text-[#111827]">
              2. How We Use Your Information
            </h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                To evaluate Italian public university admission eligibility,
                DSU scholarship readiness, and visa documentation requirements.
              </li>
              <li>
                To deliver opted-in CISIA CEnT-S seat availability alerts via
                WhatsApp.
              </li>
              <li>
                To improve platform performance and aggregate, non-personal
                route analytics when you grant cookie/analytics consent.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#111827]/90">
            <h2 className="font-serif text-xl font-bold text-[#111827]">
              3. Cookies &amp; Local Storage
            </h2>
            <p>
              We use essential browser storage for portal authentication
              sessions and to remember your cookie consent preference (
              <code>eb_cookie_consent</code>). Non-essential pageview analytics
              only run if you click <strong>Accept All</strong> in the consent
              banner.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#111827]/90">
            <h2 className="font-serif text-xl font-bold text-[#111827]">
              4. Data Retention &amp; Your Rights
            </h2>
            <p>
              We do not sell or rent student data to third parties. You may
              request deletion or correction of your submitted inquiry or seat
              alert subscription at any time by contacting{" "}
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
