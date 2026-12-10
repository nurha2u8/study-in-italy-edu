import { Link } from "@tanstack/react-router";
import { BRAND } from "@/data/brand";
import { buildWhatsappUrl } from "@/lib/cms-store";
import {
  WhatsAppIcon,
  GraduationCap,
  Calendar,
  Flame,
  Check,
  Search,
  CheckSquare,
  Coins,
  MapPin,
  Globe2,
  BookOpen,
  Sparkles,
  ArrowRight,
  ChevronDown,
} from "@/components/Icons";

export function HeroCtas({
  openCount,
  primaryCtaText,
  secondaryCtaText,
  whatsappNumber,
}: {
  openCount: number;
  primaryCtaText?: string;
  secondaryCtaText?: string;
  whatsappNumber?: string;
}) {
  const waHref = buildWhatsappUrl(
    whatsappNumber || BRAND.whatsapp,
    "Hello! I am planning to study in Italy. Could you please evaluate my profile and guide me on admission and scholarships?"
  );
  return (
    <>
      <div className="mt-8 flex flex-wrap gap-3.5">
        <Link
          to="/consultation"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 font-bold text-primary-foreground shadow-lg hover:bg-primary/90 transition-all btn-interactive"
        >
          <GraduationCap className="h-5 w-5" />
          <span>{primaryCtaText || "Book Free Consultation"}</span>
        </Link>

        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full wa-brand-btn px-6 py-3.5 font-bold transition-all btn-interactive"
        >
          <WhatsAppIcon className="h-5 w-5 fill-current" />
          <span>{secondaryCtaText || "Chat on WhatsApp"}</span>
        </a>

        <Link
          to="/deadlines"
          className="inline-flex items-center gap-2 rounded-full border border-cream/70 bg-cream/10 backdrop-blur-xs px-6 py-3.5 font-bold text-cream hover:bg-cream/20 transition-all btn-interactive"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
          </span>
          <span>{openCount} Calls Open Now</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold opacity-95 text-cream">
        {[
          "Verified University Intakes",
          "CIMEA & DOV Assistance",
          "up to 100% DSU tuition waiver & annual stipend (subject to regional ISEE eligibility)",
          "Mandatory IELTS 6.0 Visa Guidance",
          "Landing & Permesso Support",
        ].map((t) => (
          <li key={t} className="inline-flex items-center gap-1.5">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              <Check className="h-3 w-3 stroke-[3]" />
            </span>
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

const ELIGIBILITY = [
  {
    t: "Bachelor's Degree (Laurea Triennale)",
    icon: GraduationCap,
    badge: "12-YEAR SCHOOLING",
    badgeColor: "bg-sky-100 text-sky-900 border-sky-200",
    d: "For applicants with 12 years of formal education (HSC / A-Levels / High School Diploma). Requires high school GPA (not CGPA), mandatory IELTS Academic (MOI is never accepted for undergraduate visas), and entrance examinations (CISIA English TOLC, SAT, or IMAT).",
    to: "/finder",
  },
  {
    t: "Master's Degree (Laurea Magistrale)",
    icon: BookOpen,
    badge: "180 ECTS MINIMUM",
    badgeColor: "bg-indigo-100 text-indigo-900 border-indigo-200",
    d: "For university graduates holding a recognized 3–4 year Bachelor's degree. Requires degree CGPA and relevant academic credit match. English MOI is accepted by universities for admission; an official IELTS Academic 6.0 overall is strictly required by the Italian Embassy in Dhaka for the student visa.",
    to: "/finder",
  },
  {
    t: "PhD Doctoral Research (Dottorato)",
    icon: Sparkles,
    badge: "100% FULLY FUNDED",
    badgeColor: "bg-emerald-100 text-emerald-900 border-emerald-200",
    d: "Prestigious 3-year doctoral research positions funded under MUR Ministerial Decree 247/2022. Guaranteed tax-free statutory monthly stipend (€1,200–€1,650/month), zero tuition fees, and annual conference travel allowances. Requires a 2-year Master's degree and research proposal.",
    to: "/guides/phd-in-italy",
  },
] as const;

const TOOLS = [
  {
    t: "Interactive Course Finder",
    icon: Search,
    d: "Search and filter English-taught Bachelor's, Master's, and PhD programmes across all 47 Italian public universities with official curriculum links.",
    to: "/finder",
  },
  {
    t: "Cost & Budget Calculator",
    icon: Coins,
    d: "Calculate city living expenses, university fees, pre-departure visa costs in Bangladesh, and up to 100% DSU tuition waiver & annual stipend (subject to regional ISEE eligibility).",
    to: "/cost-calculator",
  },
  {
    t: "Live Admissions & Deadline Tracker",
    icon: Calendar,
    d: "Monitor 80+ verified 1st, 2nd, and 3rd admission rounds sorted by active open calls, upcoming deadlines, and application fees.",
    to: "/deadlines",
  },
  {
    t: "Personalised Application Checklist",
    icon: CheckSquare,
    d: "A tailored step-by-step roadmap from initial evaluation to CIMEA, Universitaly pre-enrolment, DSU, and VFS visa submission.",
    to: "/checklist",
  },
  {
    t: "Regional DSU Scholarship Hub",
    icon: Sparkles,
    d: "Official portals and calls for regional welfare agencies (ER.GO, DSU Toscana, EDISU Piemonte, LazioDiSCo, ALiSEO) — amounts vary by region and ISEE.",
    to: "/scholarships",
  },
  {
    t: "Campus & University Map",
    icon: MapPin,
    d: "Explore every public university campus across Italy categorized by city, region, cost of living tier, and regional scholarship body.",
    to: "/map",
  },
] as const;

const STEPS = [
  [
    "Free Profile Evaluation",
    "We evaluate your academic transcripts, graduation stream, IELTS scores, and study gaps thoroughly with transparent, honest feedback.",
  ],
  [
    "University Shortlisting",
    "A carefully targeted list of Italian public universities matching your degree background, budget tier, and admission deadlines.",
  ],
  [
    "Application & Verification Dossier",
    "Professional submission through official portals, including SOP/CV drafting, CIMEA equivalence verification, and Universitaly pre-enrolment.",
  ],
  [
    "DSU Scholarship & Tuition Waiver",
    "Preparation of foreign family income papers (ISEE Parificato) for regional DSU tuition waivers and living support (amounts vary by regional call).",
  ],
  [
    "Embassy Visa File Preparation",
    "Complete consular visa file assembly: applicant and sponsor bank statements covering the previous 12 months, justifiable sources of funds, repatriation/return-ticket evidence, mandatory IELTS 6.0, medical insurance, and VFS Dhaka submission. Scholarship assignment does not remove proof-of-funds requirements; confirm current sponsor rules with Embassy Dhaka / VFS Global.",
  ],
  [
    "Post-Arrival Settlement in Italy",
    "Guidance on Codice Fiscale, Permesso di Soggiorno kit, student bank accounts, city transit passes, and university matriculation.",
  ],
] as const;

const FAQ = [
  [
    "Is the initial consultation completely free?",
    "Yes. The first consultation is 100% free with no commitment required. We evaluate your eligibility for Italian public universities and regional scholarships transparently.",
  ],
  [
    "Can I receive full guidance remotely online?",
    "Yes. Most of our students connect directly via WhatsApp, Google Meet, or phone from anywhere in Bangladesh or abroad. You do not need to visit an office in person.",
  ],
  [
    "Do you guarantee university admission or a student visa?",
    "No honest professional can guarantee admission or visa issuance. Italian public universities decide academic admissions independently, and the Embassy of Italy in Dhaka determines visa approvals based on official consular requirements. We ensure your documentation, curricular equivalence, and legalisations are complete, compliant, and submitted ahead of deadlines.",
  ],
  [
    "Can I apply with a low CGPA or high school GPA?",
    "Yes. Italian public universities evaluate complete academic dossiers. While competitive engineering and business programmes may prefer higher metrics, many universities admit candidates based on holistic profile strength and relevant course credits. Our advisors will identify universities aligned with your exact profile.",
  ],
  [
    "Is an IELTS exam compulsory for studying in Italy?",
    "Yes for the visa. While some Italian universities may issue an academic offer letter with an English Medium of Instruction (MOI) certificate for Master's programmes, the Embassy of Italy in Dhaka and VFS Global strictly enforce an official IELTS Academic score of at least 6.0 overall (or certified TOEFL iBT) for the National Type D Student Visa. For Bachelor's programmes, MOI is never accepted and IELTS is strictly mandatory.",
  ],
  [
    "What is the total financial budget required to study in Italy?",
    "Italian public universities charge income-based fees (or only the regional student tax for eligible DSU recipients). Regional DSU scholarships offer tuition waivers and annual living grants subject to each region's official call and ISEE/ISPE eligibility (MUR AY 2026/27 national minimum €7,171.11/year for fuori sede students; regional terms vary). For AY 2026–2027 and 2027–2028 university-enrolment student visas, official MAECI guidance specifies minimum financial resources of €10,179.85/year (first year for multi-year courses); complementarily, the VFS Bangladesh checklist requires applicant and sponsor personal bank statements covering the previous 12 months, justifiable sources of funds, and repatriation/return-ticket evidence, and scholarship assignment does not exempt an applicant from proving financial means.",
  ],
] as const;

export function HomeExtras() {
  return (
    <>
      {/* Target Eligibility Pathways */}
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="flex flex-col gap-1 text-center sm:text-left">
          <span className="text-xs font-bold uppercase tracking-wider text-[#D96B27]">Academic Admission Framework</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
            Academic Pathways & Eligibility Criteria
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563]">
            Select your academic entry level to understand entry qualifications, language requirements, and scholarship provisions.
          </p>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {ELIGIBILITY.map((e) => {
            const Icon = e.icon;
            return (
              <Link
                key={e.t}
                to={e.to as any}
                className="luxury-glass-card group rounded-3xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D96B27]/10 text-[#D96B27] group-hover:bg-[#D96B27] group-hover:text-white transition-colors shrink-0">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black border uppercase tracking-wide ${e.badgeColor}`}>
                      {e.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base sm:text-lg font-bold text-[#111827] group-hover:text-[#D96B27] transition-colors leading-snug">
                    {e.t}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                    {e.d}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-black/5 pt-3 text-xs font-bold text-[#D96B27]">
                  <span>Explore Suitable Programmes</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Student Feedback & Reviews Banner */}
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="luxury-glass-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6 sm:p-8">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#111827]">Student Experiences & Verified Reviews</h2>
            <p className="mt-1 text-xs sm:text-sm text-[#4B5563]">
              Read authentic reviews from students who navigated Italian admissions and DSU scholarships with Euro-Bangla.
            </p>
          </div>
          <Link
            to="/reviews"
            className="luxury-primary-cta inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs sm:text-sm font-bold"
          >
            <span>Read Student Reviews</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="mx-auto max-w-4xl px-4 pt-16">
        <div className="text-center space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-[#D96B27]">Clear Answers</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">Frequently Asked Questions</h2>
          <p className="text-xs sm:text-sm text-[#4B5563]">
            Essential facts on admissions, visa criteria, regional scholarships, and financial budgets.
          </p>
        </div>

        <div className="luxury-glass-card mt-6 divide-y divide-black/5 rounded-3xl overflow-hidden">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group p-5 transition-colors hover:bg-white/60">
              <summary className="flex cursor-pointer items-center justify-between font-bold text-[#111827] text-sm group-open:text-[#D96B27] list-none">
                <span>{q}</span>
                <ChevronDown className="h-4 w-4 text-[#4B5563] transition-transform duration-200 group-open:rotate-180 shrink-0 ml-3" />
              </summary>
              <p className="mt-3 text-xs sm:text-sm text-[#4B5563] leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
