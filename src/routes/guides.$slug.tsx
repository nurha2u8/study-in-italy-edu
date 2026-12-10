import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { guideBySlug, guides } from "@/data/guides";
import { BRAND } from "@/data/brand";
import {
  WhatsAppIcon,
  ArrowRight,
  ShieldCheck,
  Check,
  ExternalLink,
  BookOpen,
  MapPin,
  Coins,
  GraduationCap,
  FileText,
  User,
  Globe2,
} from "@/components/Icons";
import { Ambient3DBackdrop, ScrollReveal } from "@/components/motion";
import { EDITORIAL_IMAGES } from "@/data/editorial-assets";

export const Route = createFileRoute("/guides/$slug")({
  loader: ({ params }) => {
    const g = guideBySlug(params.slug);
    if (!g) throw notFound();
    return { g };
  },
  head: ({ loaderData }) => {
    const g = loaderData?.g;
    const t = g ? `${g.title} – Official Italian Admission & Visa Tutorial` : "Guide not found";
    const d = g?.summary ?? "Unavailable";
    return {
      meta: [
        { title: t },
        { name: "description", content: d },
        { property: "og:title", content: t },
        { property: "og:description", content: d },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: Page,
});

function Page() {
  const { g } = Route.useLoaderData();
  const [copiedTemplate, setCopiedTemplate] = useState<string | null>(null);
  const [readProgress, setReadProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setReadProgress(0);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, (window.scrollY / total) * 100)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleCopy = (text: string, id: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedTemplate(id);
      setTimeout(() => setCopiedTemplate(null), 2500);
    }
  };

  const waEnquiryUrl = `${BRAND.whatsappUrl}?text=${encodeURIComponent(
    `Hello! I am reading the guide "${g.title}" on Euro-Bangla and have a question regarding my application.`
  )}`;
  const idx = guides.findIndex((x) => x.slug === g.slug);
  const next = guides[(idx + 1) % guides.length]!;

  const getGuideImage = (guide: typeof g) => {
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
      "accommodation": "studentAccommodation",
      "scholarship-dsu": "scholarshipFinancialPlanning",
      "culture": "italianFoodCulture",
      "health-insurance": "studentWellbeing",
      "bank-sim-jobs": "applicationWorkspace",
      "phd-in-italy": "universityResearch",
      "post-arrival-health-permesso": "studentArrivalItaly",
    };

    const key = slugMap[guide.slug];
    if (key && EDITORIAL_IMAGES[key]) {
      return EDITORIAL_IMAGES[key];
    }
    const categoryMap: Record<string, keyof typeof EDITORIAL_IMAGES> = {
      "Before you apply": "admissionsConsultation",
      "Applying": "applicationWorkspace",
      "Visa & documents": "studentVisaDocuments",
      "Arriving": "studentArrivalItaly",
      "Living in Italy": "studentLifeItaly",
    };
    const fallbackKey = categoryMap[guide.category] || "studentLifeItaly";
    return EDITORIAL_IMAGES[fallbackKey];
  };

  const guideImage = getGuideImage(g);

  return (
    <article className="relative mx-auto max-w-3xl px-4 py-10 sm:py-14 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      <div
        className="fixed top-[64px] left-0 right-0 z-30 h-1 bg-[#111827]/5 pointer-events-none"
        aria-hidden="true"
      >
        <div
          className="h-full bg-gradient-to-r from-[#D96B27] to-[#10B981] transition-[width] duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>
      <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <Link to="/" className="hover:text-foreground transition">Home</Link>
        <span>/</span>
        <Link to="/guides" className="text-primary hover:underline">Official Guides</Link>
        <span>/</span>
        <span className="truncate max-w-[200px] text-foreground">{g.title}</span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-olive/15 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-olive border border-olive/30">
          {g.category}
        </span>
        <span className="text-xs text-muted-foreground font-semibold">
          • Verified for Academic Year 2026/27
        </span>
      </div>
      <ScrollReveal>
        <div className="mt-6 relative overflow-hidden rounded-3xl">
          <img
            src={guideImage.src}
            srcSet={guideImage.srcSet}
            sizes="(max-width: 1024px) 100vw, 800px"
            width={guideImage.width}
            height={guideImage.height}
            alt={guideImage.alt}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#111827]/80 via-transparent to-transparent" />
          <div className="relative z-10 p-8 sm:p-12 md:p-16">
            <div className="flex items-center gap-2 text-xs font-semibold text-white/80">
              <Link to="/" className="hover:text-white/80 transition">Home</Link>
              <span>/</span>
              <Link to="/guides" className="text-emerald-400 hover:underline">Official Guides</Link>
              <span>/</span>
              <span className="truncate max-w-[200px] text-white/80">{g.title}</span>
            </div>
            <div className="mt-8 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#D96B27]/20 border border-[#D96B27]/40 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#D96B27]">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                {g.category}
              </div>
              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[3.5rem] leading-[1.05]">
                {g.title}
              </h1>
              <p className="mt-4 max-w-xl text-base sm:text-lg text-white/80 leading-relaxed">
                {g.summary}
              </p>
            </div>
          </div>
        </div>
      </ScrollReveal>
      <ScrollReveal>
        <div className="mx-auto max-w-3xl px-4 pt-12">
          <div className="prose-guide">
            {g.sections.map((s, sIdx) => (
              <section key={s.h} className="mb-12">
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#111827] mb-4">{s.h}</h2>
                {s.warning && (
                  <div className="my-6 rounded-2xl border-2 border-destructive/40 bg-destructive/10 p-4 shadow-2xs">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl shrink-0">⚠️</span>
                      <div className="text-xs sm:text-sm leading-relaxed text-destructive-foreground">
                        <strong className="font-extrabold text-destructive uppercase tracking-wide">
                          Mandatory Notice:
                        </strong>
                        <p className="mt-1 text-foreground leading-relaxed">{s.warning}</p>
                      </div>
                    </div>
                  </div>
                )}
                {s.p?.map((t, pIdx) => (
                  <p key={pIdx} className="mb-4 text-sm sm:text-base text-[#4B5563] leading-relaxed">{t}</p>
                ))}
                {s.table && (
                  <div className="my-8 overflow-x-auto rounded-2xl border border-border bg-card shadow-2xs">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="border-b bg-muted/70 text-foreground font-bold">
                        <tr>
                          {s.table.headers.map((th, i) => (
                            <th key={i} className="p-3.5 sm:p-4 whitespace-nowrap">
                              {th}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {s.table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-muted/30 transition-colors">
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className={`p-3.5 sm:p-4 ${cIdx === 0 ? "font-bold text-foreground" : "text-muted-foreground"}`}>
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
                  <ol className="my-6 space-y-3">
                    {s.steps.map((t, stIdx) => (
                      <li key={stIdx} className="relative pl-8 text-sm sm:text-base text-[#4B5563] leading-relaxed">
                        <span className="absolute left-0 top-0.5 text-[#D96B27] font-bold">{stIdx + 1}.</span>
                        {t}
                      </li>
                    ))}
                  </ol>
                )}
                {s.list && (
                  <ul className="my-6 space-y-2">
                    {s.list.map((t, lIdx) => (
                      <li key={lIdx} className="relative pl-6 text-sm sm:text-base text-[#4B5563] leading-relaxed">
                        <span className="absolute left-0 top-0.5 text-[#D96B27]">•</span>
                        {t}
                      </li>
                    ))}
                  </ul>
                )}
                {s.template && (
                  <div className="my-8 rounded-2xl border border-border bg-muted/50 p-4 shadow-2xs">
                    <div className="flex items-center justify-between pb-2 border-b border-border/60 mb-3">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                        Copyable Format Template
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(s.template!, `template-${sIdx}`)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 hover:bg-primary/20 text-primary px-3.5 py-1 text-xs font-bold transition btn-interactive"
                      >
                        {copiedTemplate === `template-${sIdx}` ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span className="text-emerald-700">✓ Copied to clipboard!</span>
                          </>
                        ) : (
                          <span>Copy Template</span>
                        )}
                      </button>
                    </div>
                    <pre className="text-xs sm:text-sm font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed text-foreground bg-transparent p-0">
                      {s.template}
                    </pre>
                  </div>
                )}
              </section>
            ))}
          </div>
        </div>
      </ScrollReveal>
      {g.links.length > 0 && (
        <section className="mt-14 border-t border-border/80 pt-10">
          <h2 className="text-xl font-bold tracking-tight text-[#111827]">
            Official Downloads &amp; Verified Sources
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {g.links.map((l) => {
              const isPdf = l.url.endsWith(".pdf") || l.label.includes("(PDF)");
              const isInternal = l.url.startsWith("/");
              const cardClass = `flex items-center justify-between rounded-2xl p-4 text-xs font-bold transition shadow-2xs border card-hover-lift ${
                isPdf
                  ? "border-primary/40 bg-primary/5 text-primary hover:bg-primary hover:text-primary-foreground"
                  : isInternal
                  ? "border-olive/40 bg-olive/5 text-olive hover:bg-olive hover:text-olive-foreground"
                  : "border-border bg-card text-foreground hover:border-primary hover:bg-muted"
              }`;
              const badgeText = isPdf ? "Download PDF ↗" : isInternal ? "Open Guide →" : "Official Portal ↗";
              return isInternal ? (
                <Link key={l.url} to={l.url} className={cardClass}>
                  <span className="truncate pr-2">{l.label}</span>
                  <span className="text-[10px] uppercase font-extrabold shrink-0">{badgeText}</span>
                </Link>
              ) : (
                <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className={cardClass}>
                  <span className="truncate pr-2">{l.label}</span>
                  <span className="text-[10px] uppercase font-extrabold shrink-0">{badgeText}</span>
                </a>
              );
            })}
          </div>
        </section>
      )}
    </article>
  );
}