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

// Sections 1–3 and 5 keep the published wording; additions describe only what the current code does
// (see design-redesign/T14-INTEGRATION-AND-SECURITY-REPORT.md, "Privacy data inventory").
function PrivacyPolicyPage() {
  return (
    <LegalDocument
      updated={<>Last updated: December 14, 2026 · {BRAND.name} (it.alii.uk)</>}
      sections={[
        {
          id: "information-we-collect",
          title: "1. Information We Collect",
          body: (
            <>
              <p>
                When you submit a consultation request, eligibility check, review, or CEnT-S WhatsApp seat alert registration
                on <strong>it.alii.uk</strong>, we collect only the details you voluntarily provide (such as your name, WhatsApp
                phone number, academic scores, target degree level, and email address).
              </p>
              <p>Depending on what you use, this includes:</p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Student portal accounts.</strong> Your adviser creates your account. We keep your name, email, phone,
                  study details and the applications, shortlist and notes you or your adviser add. If you store a university
                  portal login, the password is kept encrypted and is not shown back to you in the portal. Signing in sets a
                  session cookie that lasts up to 24 hours.
                </li>
                <li>
                  <strong>Documents you upload.</strong> Files are stored privately in the project&apos;s Google Drive account
                  through a server-side connection; they are not shared by public link. Our database keeps only information
                  about each file (its name, type, size, category, upload date and review status, plus any note from the staff
                  member who reviewed it), not the file itself. In the portal you see the list and review status of your own uploads; only authorised staff can open the files.
                </li>
                <li>
                  <strong>Consultation requests</strong> are stored in our database so an adviser can contact you.
                </li>
                <li>
                  <strong>Reviews</strong> are stored and read by a member of our team. Only approved reviews are published on
                  the Reviews page, with the name, country, rating and text you gave.
                </li>
                <li>
                  <strong>Readiness check details</strong> you choose to send (your phone number, an optional name and a summary
                  of your readiness answers) and <strong>CEnT-S seat alert</strong> registrations are added to our contact
                  management system so a counsellor can follow up or send the alerts you asked for.
                </li>
                <li>
                  <strong>Chat and assisted tools.</strong> Messages you send to the chat assistant, and text you enter in the
                  course finder, eligibility comparison and checklist notes, may be sent to an external AI service to produce
                  an answer. The site does not save your chat messages in its own database.
                </li>
                <li>
                  <strong>Security.</strong> We use your IP address to limit repeated sign-in attempts and form submissions.
                </li>
              </ul>
            </>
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
              <li>
                To tell staff that a student has uploaded a document. These WhatsApp notifications contain no file, file name or
                personal details; documents are never sent through WhatsApp.
              </li>
            </ul>
          ),
        },
        {
          id: "cookies",
          title: "3. Cookies & Local Storage",
          body: (
            <>
              <p>
                We use essential browser storage for portal authentication sessions and to remember your cookie consent preference
                (<code className="rounded bg-[var(--surface-subtle)] px-1 py-0.5 text-sm">eb_cookie_consent</code>). Non-essential
                pageview analytics only run if you click <strong>Accept All</strong> in the consent banner.
              </p>
              <p>
                When you accept, each page view is counted with a one-way daily identifier made from your IP address and browser
                details; no analytics cookie is set. Only aggregate totals are shown, and only to staff.
              </p>
            </>
          ),
        },
        {
          id: "service-providers",
          title: "4. Where Your Information Is Processed",
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li><strong>Cloudflare</strong> hosts the website and its database for accounts, seat alerts and analytics.</li>
              <li><strong>Supabase</strong> hosts the database for consultation requests, reviews and document information.</li>
              <li><strong>Google Drive</strong> stores uploaded documents privately.</li>
              <li><strong>WhatsApp (Meta)</strong> carries seat alerts you opt in to and staff document notifications.</li>
              <li>Our <strong>contact management system</strong> (wp.alii.uk) holds readiness and seat-alert contacts.</li>
              <li><strong>External AI services</strong> answer chat messages and assisted-tool requests.</li>
            </ul>
          ),
        },
        {
          id: "retention-and-rights",
          title: "5. Data Retention & Your Rights",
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
