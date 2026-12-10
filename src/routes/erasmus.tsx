import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { BRAND } from "@/data/brand";
import { Tilt3DCard, Ambient3DBackdrop, DepthSection, ScrollReveal } from "@/components/motion";

export const Route = createFileRoute("/erasmus")({
  head: () => ({
    meta: [
      { title: "Erasmus Mundus, Erasmus+ Exchange & Italian Government Scholarships" },
      { name: "description", content: "Official guide to Erasmus Mundus Joint Masters (€1,400/mo), Erasmus+ semester exchange, MAECI Italian Government grants (€900/mo), and Invest Your Talent in Italy (IYT) corporate scholarships." },
      { property: "og:title", content: "Erasmus & Government Scholarships for Studying in Italy" },
      { property: "og:description", content: "Portals, funding amounts, eligibility and application timeline for Erasmus Mundus, Erasmus+, MAECI, and IYT." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ErasmusPage,
});

interface ScholarshipProgram {
  id: string;
  category: "mundus" | "exchange" | "government" | "corporate";
  title: string;
  badge: string;
  grantAmount: string;
  targetAudience: string;
  overview: string;
  benefits: string[];
  timeline: string;
  officialUrl: string;
  portalLabel: string;
}

const SCHOLARSHIPS: ScholarshipProgram[] = [
  {
    id: "emjm",
    category: "mundus",
    title: "Erasmus Mundus Joint Masters (EMJM)",
    badge: "100% Fully Funded EU Master's",
    grantAmount: "€1,400 / month (~185,000 BDT)",
    targetAudience: "Students worldwide holding a Bachelor's degree (any nationality)",
    overview: "The most prestigious scholarship awarded by the European Commission. You study across 2 to 4 different European countries over 2 years, receiving joint or double Master's degrees from world-class universities.",
    benefits: [
      "€1,400/month tax-free living allowance for up to 24 months",
      "100% complete tuition fee waiver at all host universities",
      "€1,000 – €3,000 per year travel, visa, and installation grant",
      "Comprehensive worldwide health and medical insurance coverage",
      "Italian consortium partners: Bologna, Polimi, Padua, Sapienza, Pisa, Ca' Foscari",
    ],
    timeline: "Applications open October – November; deadlines close January – March for the next academic year.",
    officialUrl: "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en",
    portalLabel: "Official Erasmus Mundus Catalogue ↗",
  },
  {
    id: "erasmus-exchange",
    category: "exchange",
    title: "Erasmus+ Intra-European Semester Mobility",
    badge: "Study Abroad During Your Italian Degree",
    grantAmount: "€350 – €600 / month EU Grant",
    targetAudience: "Enrolled students at any Italian public university",
    overview: "Once you are studying your Bachelor's or Master's degree in Italy, you have the right to spend 1 or 2 semesters (3 to 12 months) studying in Germany, France, Spain, Sweden, or the Netherlands while paying zero extra tuition.",
    benefits: [
      "Monthly EU Erasmus mobility allowance of €350 to €600 to cover rent and living costs abroad",
      "Zero tuition fee at the host European university",
      "All exam credits (ECTS) transfer seamlessly to your Italian degree transcript",
      "Additional university hardship top-ups for low-income (DSU) students (up to +€400/mo)",
    ],
    timeline: "Internal university calls open twice a year: December–February (Fall semester) and September–October (Spring semester).",
    officialUrl: "https://erasmus-plus.ec.europa.eu/",
    portalLabel: "Erasmus+ EU Official Portal ↗",
  },
  {
    id: "maeci",
    category: "government",
    title: "Italian Government (MAECI) Grants",
    badge: "Ministry of Foreign Affairs Italy",
    grantAmount: "€900 / month + Tuition Exemption",
    targetAudience: "International students applying for Master's or PhD degrees in Italy",
    overview: "Offered annually by the Italian Ministry of Foreign Affairs and International Cooperation (MAECI) to foster international cooperation and cultural exchange between Italy and partner countries.",
    benefits: [
      "Monthly stipend of €900 paid quarterly directly into your Italian bank account",
      "Full exemption from university enrollment tuition fees",
      "National health insurance coverage policy provided for the entire duration",
      "Available for 6 or 9-month Master's durations and 3-year PhD research programs",
    ],
    timeline: "Call opens annually around April – May; application deadline usually in mid-June on Study in Italy portal.",
    officialUrl: "https://studyinitaly.esteri.it/en/call-for-procedure",
    portalLabel: "MAECI Study in Italy Portal ↗",
  },
  {
    id: "iyt",
    category: "corporate",
    title: "Invest Your Talent in Italy (IYT)",
    badge: "Scholarship + Paid Enterprise Internship",
    grantAmount: "€1,000 / month + Corporate Internship",
    targetAudience: "Postgraduate students in Engineering, High-Tech, Architecture, Design & Economics",
    overview: "A prestigious program supported by the Italian Ministry of Foreign Affairs and Italian Trade Agency (ITA). Combines academic study at top Italian universities with a mandatory 3-month paid internship at leading Italian corporations.",
    benefits: [
      "€1,000 monthly living scholarship grant",
      "Complete exemption from university enrollment tuition fees",
      "Guaranteed, paid 3-month corporate internship in Italian high-tech industry (e.g. Ferrari, Eni, Leonardo, Pirelli)",
      "Free Italian language and cultural immersion courses included",
    ],
    timeline: "Annual call opens in December; closing deadline around February – March.",
    officialUrl: "https://postgradinitaly.esteri.it/postgradinitaly/en/invest-your-talent-in-italy",
    portalLabel: "Invest Your Talent in Italy Portal ↗",
  },
];

function ErasmusPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const filtered = SCHOLARSHIPS.filter((s) => {
    if (selectedCategory === "all") return true;
    return s.category === selectedCategory;
  });

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-12 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      {/* Hero Header */}
      <DepthSection className="max-w-3xl">
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
          European & Italian Government Funding
        </span>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight md:text-5xl text-foreground">
          Erasmus & Government Scholarships
        </h1>
        <p className="mt-3 text-base text-muted-foreground leading-relaxed">
          Beyond <Link to="/scholarships" className="text-primary font-bold hover:underline">Italian regional DSU scholarships</Link>, you can study in Italy with prestigious European Union and Italian government grants offering up to <strong>€1,400/month living allowances</strong>, zero tuition, and corporate internships.
        </p>
      </DepthSection>

      {/* Category Filter Pills */}
      <div className="mt-8 flex flex-wrap items-center gap-2">
        {[
          { key: "all", label: "All Scholarships (4 Programmes)" },
          { key: "mundus", label: "🇪🇺 Erasmus Mundus Joint Masters" },
          { key: "exchange", label: "✈️ Erasmus+ Semester Exchange" },
          { key: "government", label: "🏛️ MAECI Italian Government" },
          { key: "corporate", label: "💼 Invest Your Talent (IYT)" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setSelectedCategory(tab.key)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition shadow-sm ${
              selectedCategory === tab.key
                ? "bg-primary text-primary-foreground shadow"
                : "border bg-card text-muted-foreground hover:bg-muted"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Scholarship Cards Grid */}
      <ScrollReveal>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {filtered.map((item) => (
          <Tilt3DCard
            key={item.id}
            maxTilt={4.5}
            elevation="md"
            className="p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <span className="rounded-full bg-olive/15 px-3 py-0.5 text-xs font-bold text-olive">
                  {item.badge}
                </span>
                <span className="text-xs font-black text-primary">
                  {item.grantAmount}
                </span>
              </div>

              <h2 className="mt-3 text-xl font-bold text-foreground">{item.title}</h2>
              <p className="mt-1 text-xs font-semibold text-muted-foreground">
                Target: {item.targetAudience}
              </p>

              <p className="mt-3 text-xs text-foreground leading-relaxed">
                {item.overview}
              </p>

              {/* Key Benefits List */}
              <div className="mt-4 rounded-2xl bg-muted/40 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                  Key Scholarship Inclusions:
                </p>
                <ul className="space-y-1.5 text-xs text-foreground">
                  {item.benefits.map((b, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-4 text-xs text-muted-foreground">
                🗓 <strong>Timeline:</strong> {item.timeline}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t flex flex-wrap items-center justify-between gap-3">
              <a
                href={item.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-primary px-5 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 transition shadow-sm"
              >
                {item.portalLabel}
              </a>

              <a
                href={`${BRAND.whatsappUrl}?text=${encodeURIComponent(
                  `Hello! I would like guidance on applying for the ${item.title}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-olive hover:underline"
              >
                Ask Advisor on WhatsApp ↗
              </a>
            </div>
          </Tilt3DCard>
        ))}
      </div>
      </ScrollReveal>

      {/* Step-by-Step Erasmus Mundus Application Guide */}
      <section className="luxury-glass-card mt-16 rounded-3xl p-6 md:p-8">
        <h2 className="text-2xl font-bold text-foreground">
          Step-by-Step: How to Apply for an Erasmus Mundus Joint Master (EMJM)
        </h2>
        <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
          You do not apply through an agency or a centralized embassy. Follow these 5 proven steps to submit your application directly to the university consortia:
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border bg-muted/30 p-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">1</span>
            <h3 className="mt-2 font-bold text-xs text-foreground">Search EU Catalogue</h3>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Filter the official catalogue by your discipline (Engineering, Data Science, AI, Business, Public Health, Environmental Studies).
            </p>
          </div>

          <div className="rounded-2xl border bg-muted/30 p-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">2</span>
            <h3 className="mt-2 font-bold text-xs text-foreground">Pick 3 Programmes</h3>
            <p className="mt-1 text-[11px] text-muted-foreground">
              You are officially allowed to submit applications to up to <strong>3 different EMJM master's programmes</strong> per year.
            </p>
          </div>

          <div className="rounded-2xl border bg-muted/30 p-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">3</span>
            <h3 className="mt-2 font-bold text-xs text-foreground">Prepare Dossier</h3>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Prepare a Europass CV, tailored Statement of Purpose (SOP), 2 Academic Recommendation Letters, bachelor's transcripts, and IELTS (6.5+).
            </p>
          </div>

          <div className="rounded-2xl border bg-muted/30 p-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">4</span>
            <h3 className="mt-2 font-bold text-xs text-foreground">Submit Online</h3>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Apply directly on the programme's specific consortium portal. Most programmes have <strong>zero application fee (€0)</strong>.
            </p>
          </div>

          <div className="rounded-2xl border bg-muted/30 p-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">5</span>
            <h3 className="mt-2 font-bold text-xs text-foreground">Award & Visa</h3>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Results arrive March – April. Awardees receive the full scholarship letter and apply for the visa of their Country 1 host university.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs">
          <p className="text-muted-foreground">
            💡 Need help crafting a winning Erasmus Mundus SOP or Europass CV?
          </p>
          <div className="flex items-center gap-3">
            <Link to="/guides/$slug" params={{ slug: "europass-cv" }} className="font-bold text-primary hover:underline">
              Europass CV Guide →
            </Link>
            <Link to="/guides/$slug" params={{ slug: "cover-letter-offer-letter" }} className="font-bold text-primary hover:underline">
              Motivation Letter Guide →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
