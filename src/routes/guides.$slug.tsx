import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { guideBySlug, guides } from "@/data/guides";
import { BRAND } from "@/data/brand";
import { EDITORIAL_IMAGES } from "@/data/editorial-assets";
import { ArrowLeft, ListChecks } from "lucide-react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ExternalLink,
  WhatsAppIcon,
} from "@/components/Icons";

export const Route = createFileRoute("/guides/$slug")({
  loader: ({ params }) => {
    const g = guideBySlug(params.slug);
    if (!g) throw notFound();
    return { g };
  },
  head: ({ loaderData }) => {
    const g = loaderData?.g;
    const t = g
      ? `${g.title} – Study in Italy Guide`
      : "Guide not found";
    const d = g?.summary ?? "Guide not found.";
    const canonical = g
      ? `https://it.alii.uk/guides/${g.slug}`
      : "https://it.alii.uk/guides";
    return {
      meta: [
        { title: t },
        { name: "description", content: d },
        { property: "og:title", content: t },
        { property: "og:description", content: d },
        { property: "og:type", content: "article" },
        { property: "og:url", content: canonical },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: GuideDetailPage,
});

function resolveGuideImage(slug: string, category: string) {
  const slugMap: Record<string, keyof typeof EDITORIAL_IMAGES> = {
    "declaration-of-value-dov": "admissionsConsultation",
    "student-visa": "studentVisaDocuments",
    "apply-cimea": "admissionsConsultation",
    "what-is-cimea": "admissionsConsultation",
    "apply-through-portal": "applicationWorkspace",
    "offer-letter": "applicationWorkspace",
    "how-to-contact-universities": "admissionsConsultation",
    "europass-cv": "applicationWorkspace",
    "cover-letter-offer-letter": "applicationWorkspace",
    "application-requirements-documents": "studentVisaDocuments",
    "cover-letter-visa": "studentVisaDocuments",
    "dummy-air-ticket": "studentVisaDocuments",
    "codice-fiscale": "studentArrivalItaly",
    "permesso-di-soggiorno": "studentArrivalItaly",
    "airport-to-city": "studentArrivalItaly",
    "train-pass": "studentTransport",
    accommodation: "studentAccommodation",
    "scholarship-dsu": "scholarshipFinancialPlanning",
    culture: "italianFoodCulture",
    "health-insurance": "studentWellbeing",
    "bank-sim-jobs": "applicationWorkspace",
    "phd-in-italy": "universityResearch",
    "post-arrival-health-permesso": "studentArrivalItaly",
  };
  const key = slugMap[slug];
  if (key && EDITORIAL_IMAGES[key]) return EDITORIAL_IMAGES[key];

  const categoryMap: Record<string, keyof typeof EDITORIAL_IMAGES> = {
    "Before you apply": "admissionsConsultation",
    Applying: "applicationWorkspace",
    "Visa & documents": "studentVisaDocuments",
    Arriving: "studentArrivalItaly",
    "Living in Italy": "studentLifeItaly",
  };
  return EDITORIAL_IMAGES[categoryMap[category] || "studentLifeItaly"];
}

function GuideDetailPage() {
  const { g } = Route.useLoaderData();
  const [copiedTemplate, setCopiedTemplate] = useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedTemplate(id);
      setTimeout(() => setCopiedTemplate(null), 2500);
    }
  };

  const guideImage = resolveGuideImage(g.slug, g.category);
  const idx = guides.findIndex((x) => x.slug === g.slug);
  const nextGuide = guides[(idx + 1) % guides.length]!;
  const relatedGuides = guides
    .filter((x) => x.category === g.category && x.slug !== g.slug)
    .slice(0, 3);

  const waEnquiryUrl = `${BRAND.whatsappUrl}?text=${encodeURIComponent(
    `Hello! I am reading the guide "${g.title}" on Euro-Bangla and have a question regarding my application.`
  )}`;

  return (
    <article className="min-h-screen bg-[#FAF9F6] text-[#111827] pb-20">
      {/* Editorial Article Header */}
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-slate-500"
          >
            <Link to="/" className="hover:text-[#111827] transition-colors">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              to="/guides"
              className="font-medium text-[#D96B27] hover:underline"
            >
              Guides
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#111827] font-medium truncate max-w-[260px]">
              {g.title}
            </span>
          </nav>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D96B27]/25 bg-[#D96B27]/8 px-3 py-0.5 font-medium text-[#D96B27]">
                <BookOpen className="h-3.5 w-3.5" />
                {g.category}
              </span>
              <span className="text-slate-500">
                {g.sections.length} sections
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#111827] leading-[1.12]">
              {g.title}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
              {g.summary}
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 aspect-[16/9]">
            <img
              src={guideImage.src}
              srcSet={guideImage.srcSet}
              sizes="(max-width: 1024px) 100vw, 832px"
              width={guideImage.width}
              height={guideImage.height}
              alt={guideImage.alt}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </header>

      {/* Main Article Body + Section Jump Nav */}
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-10 space-y-12">
        {g.sections.length > 2 && (
          <nav
            aria-label="In this guide"
            className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <ListChecks className="h-4 w-4 text-[#D96B27]" />
              <span>In This Guide</span>
            </div>
            <ol className="grid gap-1.5 sm:grid-cols-2 text-xs sm:text-sm">
              {g.sections.map((s, sIdx) => (
                <li key={s.h}>
                  <a
                    href={`#section-${sIdx + 1}`}
                    className="inline-flex items-baseline gap-2 text-slate-700 hover:text-[#D96B27] transition-colors"
                  >
                    <span className="font-semibold text-[#D96B27] tabular-nums">
                      {sIdx + 1}.
                    </span>
                    <span>{s.h}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <div className="space-y-10">
          {g.sections.map((s, sIdx) => (
            <section
              key={s.h}
              id={`section-${sIdx + 1}`}
              className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 space-y-4"
            >
              <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#111827]">
                {s.h}
              </h2>

              {s.warning && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs sm:text-sm text-rose-900 leading-relaxed">
                  <strong className="block font-semibold uppercase tracking-wider text-[11px] text-rose-800">
                    Important Notice
                  </strong>
                  <p className="mt-1">{s.warning}</p>
                </div>
              )}

              {s.p?.map((t, pIdx) => (
                <p
                  key={pIdx}
                  className="text-sm sm:text-base text-slate-700 leading-relaxed"
                >
                  {t}
                </p>
              ))}

              {s.table && (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="border-b border-slate-200 bg-[#FAF9F6] text-[#111827] font-semibold">
                      <tr>
                        {s.table.headers.map((th, i) => (
                          <th key={i} className="p-3.5 whitespace-nowrap">
                            {th}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {s.table.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`p-3.5 ${
                                cIdx === 0
                                  ? "font-medium text-[#111827]"
                                  : "text-slate-600"
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {s.steps && (
                <ol className="space-y-2.5 pt-1">
                  {s.steps.map((t, stIdx) => (
                    <li
                      key={stIdx}
                      className="relative pl-7 text-sm sm:text-base text-slate-700 leading-relaxed"
                    >
                      <span className="absolute left-0 top-0 font-semibold text-[#D96B27] tabular-nums">
                        {stIdx + 1}.
                      </span>
                      {t}
                    </li>
                  ))}
                </ol>
              )}

              {s.list && (
                <ul className="space-y-2 pt-1">
                  {s.list.map((t, lIdx) => (
                    <li
                      key={lIdx}
                      className="relative pl-5 text-sm sm:text-base text-slate-700 leading-relaxed"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-0 text-[#D96B27]"
                      >
                        •
                      </span>
                      {t}
                    </li>
                  ))}
                </ul>
              )}

              {s.template && (
                <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Copyable Template
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(s.template!, `template-${sIdx}`)}
                      className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-[#111827] hover:border-[#D96B27]"
                    >
                      {copiedTemplate === `template-${sIdx}` ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                          <span className="text-emerald-800">Copied</span>
                        </>
                      ) : (
                        <span>Copy template</span>
                      )}
                    </button>
                  </div>
                  <pre className="text-xs sm:text-sm font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed text-[#111827]">
                    {s.template}
                  </pre>
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Official Links & Related Resources */}
        {g.links.length > 0 && (
          <section
            aria-labelledby="guide-links-heading"
            className="space-y-4 border-t border-slate-200 pt-8"
          >
            <h2
              id="guide-links-heading"
              className="font-serif text-2xl font-semibold text-[#111827]"
            >
              Official Links &amp; Related Resources
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {g.links.map((l) => {
                const isPdf = l.url.endsWith(".pdf") || l.label.includes("(PDF)");
                const isInternal = l.url.startsWith("/");
                const cardClass =
                  "flex min-h-[48px] items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:text-sm font-medium text-[#111827] hover:border-[#D96B27]/60 transition-colors";
                return isInternal ? (
                  <Link key={l.url} to={l.url} className={cardClass}>
                    <span className="truncate">{l.label}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#D96B27]">
                      Open
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                ) : (
                  <a
                    key={l.url}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cardClass}
                  >
                    <span className="truncate">{l.label}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#D96B27]">
                      {isPdf ? "PDF" : "External"}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </span>
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {/* Related Guides in Same Category */}
        {relatedGuides.length > 0 && (
          <section
            aria-labelledby="related-guides-heading"
            className="space-y-4 border-t border-slate-200 pt-8"
          >
            <h2
              id="related-guides-heading"
              className="font-serif text-2xl font-semibold text-[#111827]"
            >
              More in {g.category}
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {relatedGuides.map((rel) => (
                <Link
                  key={rel.slug}
                  to="/guides/$slug"
                  params={{ slug: rel.slug }}
                  className="group rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between hover:border-[#D96B27]/50 transition-colors"
                >
                  <div>
                    <h3 className="font-serif text-base font-semibold text-[#111827] group-hover:text-[#D96B27]">
                      {rel.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">
                      {rel.summary}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#D96B27]">
                    Read guide
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Contextual Navigation & Helpline Footer */}
        <footer className="border-t border-slate-200 pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/guides"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:border-[#D96B27]/60"
            >
              <ArrowLeft className="h-4 w-4" />
              All {guides.length} Guides
            </Link>
            <Link
              to="/guides/$slug"
              params={{ slug: nextGuide.slug }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:border-[#D96B27]/60"
            >
              Next: {nextGuide.title}
              <ArrowRight className="h-4 w-4 text-[#D96B27]" />
            </Link>
          </div>

          <a
            href={waEnquiryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#D96B27] px-4 py-2 text-xs font-semibold text-white hover:bg-[#c05c1e]"
          >
            <WhatsAppIcon className="h-4 w-4" />
            Ask an Advisor
          </a>
        </footer>
      </div>
    </article>
  );
}
