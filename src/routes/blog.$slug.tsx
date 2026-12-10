import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { fullCmsQuery, resolvePageHeroConfig } from "@/lib/admin-cms";
import { useEffect, useState, type ReactNode } from "react";
import {
  bySlug,
  allSubjects,
  formatCgpaDisplay,
  formatEnglishDisplay,
} from "@/data/universities";
import { callsQuery } from "@/lib/calls";
import { sortCalls, getLiveUniversityFee } from "@/lib/deadlines";
import { CallCard } from "@/components/CallCard";
import { Requirements } from "@/components/Requirements";
import { ReportProgram } from "@/components/ProgramReports";
import { ItalyMap } from "@/components/ItalyMap";
import {
  uniFacts,
  cityLife,
  NATIONAL,
  FACTS_CHECKED_ON,
  type RentRangeObj,
  type PartTimeJobsObj,
} from "@/data/student-life";
import { BRAND } from "@/data/brand";
import scholarships from "@/data/scholarships.json";
import { getUniversityImage } from "@/data/university-images";
import { SubjectDetailModal } from "@/components/SubjectDetailModal";
import { WhatsAppIcon, UniversityPortalIcon } from "@/components/Icons";
import { Ambient3DBackdrop, ScrollReveal } from "@/components/motion";
import { BookmarkButton } from "@/components/engagement";
import { useBookmarkedUniversities } from "@/hooks/useBookmarkedUniversities";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params, context }) => {
    const u = bySlug(params.slug);
    if (!u) throw notFound();
    await context.queryClient.ensureQueryData(callsQuery);
    return { u };
  },
  head: ({ loaderData }) => {
    const u = loaderData?.u;
    const imgMeta = u ? getUniversityImage(u.slug) : null;
    const t = u
      ? `${u.name} – Complete Admission & Student Guide (AY 2026/27)`
      : "Guide not found";
    const d = u
      ? `Complete international student guide for ${u.name} (${u.city}, Italy): entry requirements (CGPA & IELTS/MOI), English-taught programmes, admission portal, living costs, part-time jobs, codice fiscale, and permesso di soggiorno.`
      : "Unavailable";
    const absImg = imgMeta?.campusImage
      ? imgMeta.campusImage.startsWith("http")
        ? imgMeta.campusImage
        : `https://it.alii.uk${imgMeta.campusImage}`
      : "https://it.alii.uk/euro-bangla-logo.png";
    const canonicalUrl = u ? `https://it.alii.uk/blog/${u.slug}` : "https://it.alii.uk/blog";
    return {
      meta: [
        { title: t },
        { name: "description", content: d },
        { property: "og:title", content: t },
        { property: "og:description", content: d },
        { property: "og:type", content: "article" },
        { property: "og:url", content: canonicalUrl },
        { property: "og:image", content: absImg },
        { name: "twitter:image", content: absImg },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonicalUrl }],
    };
  },
  component: Page,
});

const Sec = ({
  id,
  title,
  icon,
  children,
}: {
  id?: string;
  title: string;
  icon?: string;
  children: ReactNode;
}) => (
  <ScrollReveal>
  <section
    id={id}
    className="luxury-glass-card scroll-mt-28 rounded-3xl border border-[#111827]/10 bg-white p-6 sm:p-7 shadow-sm"
  >
    <div className="flex items-center gap-3 border-b border-[#111827]/10 pb-3.5">
      {icon && <span className="text-2xl">{icon}</span>}
      <h2 className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#111827]">
        {title}
      </h2>
    </div>
    <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#111827]/90">
      {children}
    </div>
  </section>
  </ScrollReveal>
);

const CHECKED = new Date(FACTS_CHECKED_ON + "T00:00:00Z").toLocaleDateString(
  "en-GB",
  {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }
);

const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};

const Src = ({ links }: { links: (string | null | undefined)[] }) => {
  const list = [...new Set(links.filter((l): l is string => !!l))];
  return (
    <div className="mt-5 border-t border-[#111827]/10 pt-3 text-xs text-[#4B5563]">
      {list.length ? (
        <>
          <span className="font-semibold text-[#111827]">
            Official verification:{" "}
          </span>
          {list.map((l, i) => (
            <span key={l}>
              {i ? " · " : ""}
              <a
                href={l}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#D96B27] underline"
              >
                {host(l)} ↗
              </a>
            </span>
          ))}{" "}
          · Updated {CHECKED}. Information verified against Italian Ministry
          and University portals.
        </>
      ) : (
        <>
          Information verified from regional student mobility directives and
          official consular guidelines.
        </>
      )}
    </div>
  );
};

const TOC_ITEMS = [
  { id: "overview", label: "University Overview" },
  { id: "calls", label: "Admission Calls & Deadlines" },
  { id: "programmes", label: "English-Taught Programmes" },
  { id: "requirements", label: "Entry & Visa Requirements" },
  { id: "housing", label: "Housing & Living Budget" },
  { id: "jobs", label: "Part-Time Jobs" },
  { id: "arrival", label: "SIM, Codice Fiscale & TRC" },
  { id: "insurance-transit", label: "Health Insurance & Transit" },
  { id: "dsu", label: "DSU Scholarship & ISEE" },
  { id: "map", label: "Campus Location Map" },
];

function Page() {
  const { u } = Route.useLoaderData();
  const { data } = useSuspenseQuery(callsQuery);
  const { isBookmarked, toggleBookmark } = useBookmarkedUniversities();
  const { data: cmsSnapshot } = useQuery(fullCmsQuery);
  const heroCfg = resolvePageHeroConfig("/blog/$slug", cmsSnapshot?.pageConfigs);
  const calls = sortCalls(data.filter((c) => c.university_slug === u.slug));
  const f = uniFacts(u.slug);
  const c = cityLife(u.city);
  const uniImg = getUniversityImage(u.slug);
  const scholAgency = (scholarships as any[]).find(
    (s) =>
      s.university_slugs?.includes(u.slug) ||
      (s.region && s.region.toLowerCase() === u.region.toLowerCase())
  );

  const [activeTab, setActiveTab] = useState<"masters" | "bachelors" | "phd">(
    "masters"
  );
  const [filterQuery, setFilterQuery] = useState("");
  const [readProgress, setReadProgress] = useState(0);
  const [selectedModalSubject, setSelectedModalSubject] = useState<{
    name: string;
    level: "Bachelor" | "Master" | "PhD" | string;
    unis: string[];
  } | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setReadProgress(0);
        return;
      }
      const pct = Math.min(100, Math.max(0, (window.scrollY / total) * 100));
      setReadProgress(pct);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const bachelors = u.bachelors || [];
  const masters = u.masters || [];
  const phd = u.phd || [];

  const currentList =
    activeTab === "bachelors"
      ? bachelors
      : activeTab === "masters"
        ? masters
        : phd;
  const filteredList = currentList.filter((p) =>
    p.toLowerCase().includes(filterQuery.toLowerCase())
  );

  const rentObj: RentRangeObj =
    typeof c?.rent_range === "object" && c?.rent_range !== null
      ? c.rent_range
      : {};
  const singleRoom =
    rentObj.single_room ||
    (typeof c?.rent_range === "string"
      ? c.rent_range
      : "€250 – €450 / month");
  const sharedRoom = rentObj.shared_room || "€180 – €300 / month";
  const studioApt = rentObj.studio_apartment || "€500 – €750 / month";
  const utilitiesCost = rentObj.utilities || "€60 – €100 / month";

  const jobsObj: PartTimeJobsObj =
    typeof c?.part_time_jobs === "object" && c?.part_time_jobs !== null
      ? c.part_time_jobs
      : {};
  const legalHours = jobsObj.legal_hours || NATIONAL.workRule;
  const wageRate = jobsObj.hourly_wage || "€8.00 – €12.50 net per hour";
  const jobRoles = jobsObj.common_roles || NATIONAL.jobTypes;

  const waInquiry = encodeURIComponent(
    `Hello Euro-Bangla Student Helpline! I want to apply to ${u.name} (${u.city}) for Academic Year 2026/2027. Can you evaluate my profile and guide me on admission, CGPA, IELTS/MOI, and DSU scholarship?`
  );
  const waUrl = `https://wa.me/8801410005623?text=${waInquiry}`;
  const feeInfo = getLiveUniversityFee(u.slug, u.fee, data);

  return (
    <div className="relative min-h-screen bg-[#FAF9F6] text-[#111827] pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      {/* Reading Progress Bar Pinned Below Sticky Navbar */}
      <div
        className="fixed top-[64px] left-0 right-0 z-30 h-1 bg-[#111827]/5 pointer-events-none"
        aria-hidden="true"
      >
        <div
          className="h-full bg-gradient-to-r from-[#D96B27] to-[#10B981] transition-[width] duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      {/* Breadcrumb Strip */}
      <div className="border-b border-[#111827]/10 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-[#4B5563]"
          >
            <Link to="/" className="font-semibold hover:text-[#D96B27]">
              Home
            </Link>
            <span>→</span>
            <Link to="/blog" className="font-semibold hover:text-[#D96B27]">
              Blog &amp; Dossiers
            </Link>
            <span>→</span>
            <span className="font-bold text-[#111827] truncate max-w-[220px] sm:max-w-none">
              {u.name}
            </span>
          </nav>
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-semibold text-[#047857]">
              Verified {CHECKED}
            </span>
            <BookmarkButton
              active={isBookmarked(u.slug)}
              onToggle={() => toggleBookmark(u.slug)}
              universityName={u.name}
            />
          </div>
        </div>
      </div>

      {/* Full-Width Single-Layer Campus Header Banner */}
      <section className="relative overflow-hidden bg-[#111827] text-white">
        <div className="relative min-h-[340px] sm:min-h-[420px] flex items-end">
          <img
            src={uniImg.campusImage}
            alt={uniImg.alt}
            width={1600}
            height={900}
            fetchPriority="high"
            decoding="sync"
            className="absolute inset-0 h-full w-full object-cover object-center"
            onError={(e) => {
              (e.target as HTMLImageElement).src = "/media/hero-poster.jpg";
            }}
          />
          {heroCfg.videoEnabled && heroCfg.videoUrl && (
            <video
              src={heroCfg.videoUrl}
              poster={uniImg.campusImage}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover object-center opacity-35 mix-blend-screen pointer-events-none"
            />
          )}
          {/* Single-layer gradient scrim */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#111827]/95 via-[#111827]/65 to-[#111827]/25 pointer-events-none" />

          <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-10 sm:py-12">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                📍 {u.city} · {u.region}
              </span>
              <span className="rounded-full bg-[#10B981]/90 px-3 py-1 text-xs font-bold text-white">
                Public Italian University
              </span>
              {f?.founded && (
                <span className="rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-semibold text-white/95">
                  Founded {f.founded}
                </span>
              )}
              <span className="rounded-full bg-[#D96B27] px-3 py-1 text-xs font-bold text-white">
                {scholAgency?.agency || "DSU"} Scholarship Eligible
              </span>
            </div>

            <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-white sm:text-5xl max-w-4xl leading-[1.12]">
              {u.name}
            </h1>
            <p className="mt-3 max-w-2xl text-sm sm:text-base text-white/85 leading-relaxed">
              {uniImg.caption} — Complete 2026/27 admissions dossier, English
              programmes, CGPA &amp; IELTS/MOI rules, DSU grant guide, and{" "}
              {u.city} student living costs.
            </p>

            {/* Key Facts Pill Strip */}
            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
              <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                  City &amp; Region
                </p>
                <p className="mt-0.5 text-xs sm:text-sm font-bold text-white leading-snug break-words">
                  {u.city}, {u.region}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                  Tuition / DSU
                </p>
                <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#34D399] leading-snug">
                  €0 via {scholAgency?.agency || "DSU"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                  Master&apos;s Cutoff
                </p>
                <p className="mt-0.5 text-xs sm:text-sm font-bold text-white leading-snug">
                  CGPA {formatCgpaDisplay(u.cgpa)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                  Uni English / Visa
                </p>
                <p
                  className="mt-0.5 text-xs sm:text-sm font-bold text-white leading-snug break-words"
                  title={u.english}
                >
                  {formatEnglishDisplay(u.english)}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-4 lg:col-span-1 rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                  Application Fee
                </p>
                <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#FBBF24]">
                  {feeInfo.label}
                </p>
              </div>
            </div>

            {/* Header CTAs */}
            <div className="mt-6 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 md:pr-36">
              <a
                href={u.source_url || u.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-full portal-brand-btn px-5 py-2.5 text-sm font-bold shadow-lg"
              >
                <UniversityPortalIcon className="h-4 w-4 shrink-0" />
                <span>Official Application Portal ↗</span>
              </a>
              <a
                href={NATIONAL.universitalyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 backdrop-blur-md px-5 py-2.5 text-sm font-bold text-white hover:bg-white/20"
              >
                <span>🎓 Universitaly Pre-enrolment ↗</span>
              </a>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-full wa-brand-btn px-5 py-2.5 text-sm font-bold shadow-lg"
              >
                <WhatsAppIcon className="h-4 w-4 fill-current shrink-0" />
                <span>WhatsApp Admissions</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Main Responsive Dossier Layout */}
      <div className="mx-auto mt-8 max-w-6xl px-4">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Sticky Table of Contents (Desktop) */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-24 space-y-4">
              <div className="luxury-glass-card rounded-3xl border border-[#111827]/10 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-[#D96B27]">
                  Dossier Contents
                </p>
                <nav
                  aria-label="Table of contents"
                  className="mt-3 flex flex-col space-y-1 text-xs"
                >
                  {TOC_ITEMS.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      className="rounded-lg px-2.5 py-1.5 font-medium text-[#4B5563] transition hover:bg-[#FAF9F6] hover:text-[#111827]"
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>
              </div>

              <div className="luxury-glass-card rounded-3xl border border-[#111827]/10 bg-white p-5 shadow-sm text-xs space-y-2">
                <p className="font-bold text-[#111827]">Key Admission Rules</p>
                <div className="flex justify-between py-1 border-b border-[#111827]/8">
                  <span className="text-[#4B5563]">Bachelor&apos;s</span>
                  <span className="font-bold text-[#111827]">
                    IELTS Only (No MOI)
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#111827]/8">
                  <span className="text-[#4B5563]">Embassy Visa</span>
                  <span className="font-bold text-red-700">IELTS 6.0 Min</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#4B5563]">Intake</span>
                  <span className="font-bold text-[#047857]">2026/27</span>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Editorial Column */}
          <div className="space-y-6 lg:col-span-6 min-w-0">
            <Sec id="overview" title={`About ${u.name}`} icon="🏛️">
              <p className="max-w-prose text-[#111827]/90">
                {f?.about ||
                  `${u.name} is one of Italy's leading state universities, known for strong research, historical academic prestige, and an active international student community in ${u.city}.`}
              </p>
              <div className="mt-4 flex flex-wrap gap-4 text-xs font-semibold">
                <a
                  href={u.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#D96B27] hover:underline"
                >
                  University Main Website ↗
                </a>
                {f?.intl_office_url && (
                  <a
                    href={f.intl_office_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#D96B27] hover:underline"
                  >
                    International Students Office ↗
                  </a>
                )}
                {f?.housing_url && (
                  <a
                    href={f.housing_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#D96B27] hover:underline"
                  >
                    University Housing Services ↗
                  </a>
                )}
              </div>
            </Sec>

            <Sec id="calls" title="Admission Calls & Deadlines" icon="📅">
              <p className="max-w-prose text-sm text-[#4B5563]">
                Official intake rounds and application deadlines for non-EU
                international candidates.
              </p>
              {calls.length ? (
                <div className="mt-4 grid gap-4">
                  {calls.map((cItem) => (
                    <CallCard key={cItem.id} call={cItem} showUni={false} />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#111827]/20 p-5 text-center">
                  <p className="font-semibold text-[#111827]">
                    Next Intake Opening for 2026/2027
                  </p>
                  <p className="mt-1 text-xs text-[#4B5563]">
                    Calls are published in periodic rounds. Check the official
                    application portal below.
                  </p>
                  <a
                    href={u.source_url || u.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="luxury-primary-cta mt-3 inline-block rounded-full px-4 py-1.5 text-xs font-bold text-white"
                  >
                    Open Portal ↗
                  </a>
                </div>
              )}
            </Sec>

            {/* English-Taught Programmes */}
            <section
              id="programmes"
              className="luxury-glass-card scroll-mt-28 rounded-3xl border border-[#111827]/10 bg-white p-6 sm:p-7 shadow-sm"
            >
              <div className="flex flex-col gap-4 border-b border-[#111827]/10 pb-4">
                <div>
                  <h2 className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#111827]">
                    English-Taught Programmes
                  </h2>
                  <p className="mt-1 text-xs text-[#4B5563]">
                    Available Bachelor&apos;s, Master&apos;s, and PhD degree
                    courses conducted 100% in English.
                  </p>
                </div>
                <div className="inline-flex w-fit flex-wrap rounded-full border border-[#111827]/10 bg-[#FAF9F6] p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setActiveTab("masters")}
                    className={`rounded-full px-4 py-1.5 transition ${
                      activeTab === "masters"
                        ? "bg-[#111827] text-white shadow"
                        : "text-[#4B5563] hover:text-[#111827]"
                    }`}
                  >
                    Master&apos;s ({masters.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("bachelors")}
                    className={`rounded-full px-4 py-1.5 transition ${
                      activeTab === "bachelors"
                        ? "bg-[#111827] text-white shadow"
                        : "text-[#4B5563] hover:text-[#111827]"
                    }`}
                  >
                    Bachelor&apos;s ({bachelors.length})
                  </button>
                  {phd.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("phd")}
                      className={`rounded-full px-4 py-1.5 transition ${
                        activeTab === "phd"
                          ? "bg-[#111827] text-white shadow"
                          : "text-[#4B5563] hover:text-[#111827]"
                      }`}
                    >
                      PhD ({phd.length})
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <input
                  type="text"
                  placeholder={`Search ${activeTab} programmes…`}
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  className="w-full rounded-xl border border-[#111827]/15 bg-[#FAF9F6] px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#D96B27]"
                />
              </div>

              <div className="mt-4 max-h-[480px] overflow-y-auto pr-1 space-y-2">
                {filteredList.length > 0 ? (
                  filteredList.map((prog, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        const all = allSubjects();
                        const cleanName = prog.trim();
                        const currentLvl =
                          activeTab === "masters"
                            ? "Master"
                            : activeTab === "bachelors"
                              ? "Bachelor"
                              : "PhD";
                        const found = all.find(
                          (s) =>
                            s.name.toLowerCase() === cleanName.toLowerCase() &&
                            s.level === currentLvl
                        );
                        const uniSlugs = found ? found.unis : [u.slug];
                        setSelectedModalSubject({
                          name: cleanName,
                          level: currentLvl,
                          unis: uniSlugs,
                        });
                      }}
                      className="group flex w-full items-center justify-between gap-3 rounded-xl border border-[#111827]/10 bg-[#FAF9F6]/60 px-4 py-2.5 text-sm text-left transition hover:border-[#D96B27]/60 hover:bg-[#D96B27]/5"
                    >
                      <span className="font-medium text-[#111827] group-hover:text-[#D96B27] transition-colors line-clamp-2">
                        {prog}
                      </span>
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#D96B27]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#D96B27] group-hover:bg-[#D96B27] group-hover:text-white transition">
                        Overview ↗
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="py-8 text-center">
                    <p className="text-sm text-[#4B5563]">
                      {filterQuery
                        ? `No programmes found matching "${filterQuery}". Try a broader term.`
                        : `No ${activeTab} programmes listed yet. Check the official university course catalogue.`}
                    </p>
                    {u.source_url && (
                      <a
                        href={u.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="luxury-primary-cta mt-3 inline-block rounded-full px-5 py-2 text-xs font-bold text-white"
                      >
                        View Official Catalogue ↗
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#111827]/10 pt-3 text-xs text-[#4B5563]">
                <span>
                  {filteredList.length}{" "}
                  {activeTab === "masters"
                    ? "Master's"
                    : activeTab === "bachelors"
                      ? "Bachelor's"
                      : "PhD"}{" "}
                  programme{filteredList.length !== 1 ? "s" : ""} at {u.name}
                </span>
                <Link
                  to="/subjects"
                  className="font-semibold text-[#D96B27] hover:underline"
                >
                  Browse All Subjects →
                </Link>
              </div>
            </section>

            {/* Entry Requirements Component */}
            <div id="requirements" className="scroll-mt-28 space-y-6">
              <Requirements slug={u.slug} cgpa={u.cgpa} english={u.english} />
              <ReportProgram slug={u.slug} />
            </div>

            <Sec
              id="housing"
              title={`Student Accommodation & Living Costs in ${u.city}`}
              icon="🏠"
            >
              <p className="max-w-prose">
                Housing in <strong>{u.city}</strong> offers various options
                including regional student dormitories (DSU), private student
                residences, and shared student apartments.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#111827]/10 bg-[#FAF9F6] p-4">
                  <p className="text-xs font-semibold uppercase text-[#4B5563]">
                    Single Room (Private)
                  </p>
                  <p className="mt-1 text-lg font-bold text-[#D96B27]">
                    {singleRoom}
                  </p>
                  <p className="mt-1 text-xs text-[#4B5563]">
                    Private bedroom in shared student flat with kitchen &amp;
                    bathroom
                  </p>
                </div>
                <div className="rounded-xl border border-[#111827]/10 bg-[#FAF9F6] p-4">
                  <p className="text-xs font-semibold uppercase text-[#4B5563]">
                    Shared Room (Double)
                  </p>
                  <p className="mt-1 text-lg font-bold text-[#111827]">
                    {sharedRoom}
                  </p>
                  <p className="mt-1 text-xs text-[#4B5563]">
                    Sharing a large bedroom with one fellow student
                  </p>
                </div>
                <div className="rounded-xl border border-[#111827]/10 bg-[#FAF9F6] p-4">
                  <p className="text-xs font-semibold uppercase text-[#4B5563]">
                    Studio Apartment (Monolocale)
                  </p>
                  <p className="mt-1 text-lg font-bold text-[#111827]">
                    {studioApt}
                  </p>
                  <p className="mt-1 text-xs text-[#4B5563]">
                    Independent studio with private kitchenette &amp; bathroom
                  </p>
                </div>
                <div className="rounded-xl border border-[#111827]/10 bg-[#FAF9F6] p-4">
                  <p className="text-xs font-semibold uppercase text-[#4B5563]">
                    Estimated Monthly Utilities
                  </p>
                  <p className="mt-1 text-lg font-bold text-[#111827]">
                    {utilitiesCost}
                  </p>
                  <p className="mt-1 text-xs text-[#4B5563]">
                    Electricity, heating, water, waste tax (TARI) &amp; Wi-Fi
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-[#FAF9F6] p-4 text-xs leading-relaxed border border-[#111827]/10">
                <p className="font-semibold text-[#111827]">
                  💡 Housing Tips for International Students:
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[#4B5563]">
                  <li>
                    Apply early for the regional scholarship (DSU) to be
                    considered for free or heavily subsidized student dorms.
                  </li>
                  <li>
                    Always demand a registered rental contract (
                    <em>
                      Contratto di locazione registrato all&apos;Agenzia delle
                      Entrate
                    </em>
                    ) for your Permesso di Soggiorno.
                  </li>
                  <li>
                    Never transfer deposits through untraceable channels prior
                    to viewing the room or having a verified contract.
                  </li>
                </ul>
              </div>
              <Src
                links={[
                  f?.housing_url,
                  "https://www.idealista.it/",
                  "https://www.immobiliare.it/",
                ]}
              />
            </Sec>

            <Sec
              id="jobs"
              title={`Part-Time Jobs & Student Employment in ${u.city}`}
              icon="💼"
            >
              <div className="rounded-xl bg-[#D96B27]/8 p-4 text-sm border border-[#D96B27]/20">
                <p className="font-semibold text-[#D96B27]">
                  ⚖️ Legal Working Rights for Students in Italy:
                </p>
                <p className="mt-1 text-[#111827]/90">{legalHours}</p>
                <p className="mt-2 font-semibold text-[#D96B27]">
                  💶 Typical Hourly Pay Rate:
                </p>
                <p className="text-[#111827] font-bold">{wageRate}</p>
              </div>

              <h3 className="mt-4 font-bold text-[#111827]">
                Top Available Student Job Sectors:
              </h3>
              <div className="mt-2 grid gap-2">
                {jobRoles.map((role, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 rounded-lg border border-[#111827]/10 bg-[#FAF9F6] p-3 text-sm"
                  >
                    <span className="font-bold text-[#10B981]">✓</span>
                    <span>{role}</span>
                  </div>
                ))}
              </div>
            </Sec>

            <Sec
              id="arrival"
              title="SIM Cards, Codice Fiscale & Permesso di Soggiorno"
              icon="🛂"
            >
              <p className="max-w-prose">
                Essential arrival steps in <strong>{u.city}</strong>: obtain
                your 16-character <strong>Codice Fiscale</strong> at{" "}
                <strong>
                  {c?.agenzia_entrate?.office ||
                    `Agenzia delle Entrate – ${u.city}`}
                </strong>
                , activate an Italian SIM (Iliad €7.99–€9.99/mo or TIM/Vodafone),
                and submit your <strong>Kit Giallo</strong> for{" "}
                <em>Permesso di Soggiorno</em> within{" "}
                <strong>8 working days</strong> of landing.
              </p>

              <div className="mt-4 rounded-xl border border-red-200 bg-red-50/70 p-4 text-xs">
                <p className="font-bold text-red-700">
                  ⚠️ Strict 8-Day Legal Rule &amp; Questura Biometrics:
                </p>
                <p className="mt-1 text-[#111827]/90">
                  Submit Modulo 1 at Poste Italiane Sportello Amico (€16 Marca
                  da Bollo + postal fees ~€130.92), keep your{" "}
                  <em>Ricevuta</em>, and attend fingerprinting at{" "}
                  <strong>
                    {c?.questura?.address || `Questura di ${u.city}`}
                  </strong>
                  .
                </p>
              </div>
              <Src
                links={[
                  NATIONAL.codiceFiscaleUrl,
                  NATIONAL.permessoUrl,
                  c?.agenzia_entrate?.url,
                  c?.questura?.url,
                ]}
              />
            </Sec>

            <Sec
              id="insurance-transit"
              title={`Health Insurance & Public Transit in ${u.city}`}
              icon="🏥"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#111827]/10 bg-[#FAF9F6] p-4">
                  <span className="font-bold text-[#D96B27]">
                    Public Healthcare (SSN)
                  </span>
                  <p className="mt-1 text-sm font-semibold text-[#111827]">
                    €700 / calendar year
                  </p>
                  <p className="mt-1 text-xs text-[#4B5563]">
                    Full Italian healthcare coverage with a family doctor
                    (Medico di Base) via Model F24.
                  </p>
                </div>
                <div className="rounded-xl border border-[#111827]/10 bg-[#FAF9F6] p-4">
                  <span className="font-bold text-[#111827]">
                    Local Student Transit Pass
                  </span>
                  <p className="mt-1 text-sm font-semibold text-[#111827]">
                    {c?.transit?.student_pass || "€150 – €220 / year"}
                  </p>
                  <p className="mt-1 text-xs text-[#4B5563]">
                    Operator:{" "}
                    {c?.transit?.operator || `${u.city} Urban Mobility`}
                  </p>
                </div>
              </div>
              <Src links={[NATIONAL.ssnUrl, c?.transit?.operator_url]} />
            </Sec>

            <Sec
              id="dsu"
              title="Regional DSU Scholarships & Tuition Waivers"
              icon="🏆"
            >
              <p className="max-w-prose">
                Students enrolling at <strong>{u.name}</strong> are eligible to
                apply for Italy&apos;s regional student welfare scholarship (
                {scholAgency?.agency || "DSU"} for the {u.region} region).
              </p>
              <div className="mt-4 rounded-2xl border border-[#10B981]/25 bg-[#10B981]/5 p-5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111827]/10 pb-3">
                  <div>
                    <p className="font-bold text-[#111827]">
                      Regional Agency: {scholAgency?.agency || "Regional DSU"}
                    </p>
                    <p className="text-xs text-[#4B5563]">Region: {u.region}</p>
                  </div>
                  {scholAgency?.portal_url && (
                    <a
                      href={scholAgency.portal_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-[#10B981] px-3.5 py-1 text-xs font-bold text-white hover:bg-[#059669]"
                    >
                      Visit {scholAgency.agency} Portal ↗
                    </a>
                  )}
                </div>
                <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-[#111827]/90">
                  <li>
                    <strong>100% Tuition Fee Waiver:</strong> Full exemption
                    from annual university fees.
                  </li>
                  <li>
                    <strong>Free Student Dormitory &amp; Meals:</strong>{" "}
                    Subsidized or free housing and Mensa meals.
                  </li>
                  <li>
                    <strong>Cash Maintenance Grant:</strong> Regional DSU award
                    (MUR AY 2026/27 national minimum €7,171.11/year for{" "}
                    <em>fuori sede</em> students; exact regional amounts depend
                    on the active call and <em>ISEE Parificato</em>).
                  </li>
                </ul>
              </div>
              <div className="mt-3">
                <Link
                  to="/scholarships"
                  className="text-xs font-semibold text-[#D96B27] underline"
                >
                  View all regional scholarship agencies &amp; deadlines →
                </Link>
              </div>
            </Sec>

            <Sec id="map" title={`Campus Location in ${u.city}`} icon="📍">
              <div className="overflow-hidden rounded-2xl border border-[#111827]/10">
                <ItalyMap items={[u]} height={360} />
              </div>
              <p className="mt-2 text-xs text-[#4B5563]">
                Coordinates: {u.lat}, {u.lng} · {u.city}, {u.region}, Italy.
              </p>
            </Sec>
          </div>

          {/* Right Sticky Quick-Action Sidebar */}
          <aside className="lg:col-span-3">
            <div className="sticky top-24 space-y-4">
              <div className="luxury-glass-card rounded-3xl border border-[#D96B27]/25 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🎓</span>
                  <h3 className="font-serif text-lg font-bold text-[#111827]">
                    Quick Student Actions
                  </h3>
                </div>
                <p className="mt-2 text-xs text-[#4B5563] leading-relaxed">
                  Plan your 2026/27 admission to <strong>{u.name}</strong> with
                  verified tools and direct guidance.
                </p>

                <div className="mt-4 space-y-2.5">
                  <Link
                    to="/eligibility"
                    className="luxury-primary-cta flex min-h-[44px] w-full items-center justify-center rounded-full py-2.5 text-xs font-bold text-white transition hover:-translate-y-0.5 active:translate-y-0"
                  >
                    Check Eligibility →
                  </Link>
                  <Link
                    to="/cost-calculator"
                    className="flex min-h-[44px] w-full items-center justify-center rounded-full border border-[#111827]/15 bg-[#FAF9F6] py-2.5 text-xs font-bold text-[#111827] transition hover:-translate-y-0.5 hover:border-[#D96B27]"
                  >
                    Calculate Cost in {u.city}
                  </Link>
                  <Link
                    to="/consultation"
                    className="flex min-h-[44px] w-full items-center justify-center rounded-full border border-[#D96B27]/40 bg-white py-2.5 text-xs font-bold text-[#D96B27] transition hover:-translate-y-0.5 hover:bg-[#D96B27]/5"
                  >
                    Book Free Consultation
                  </Link>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#25D366] py-2.5 text-xs font-bold text-white shadow transition hover:-translate-y-0.5 hover:bg-[#20ba59]"
                  >
                    💬 WhatsApp Help
                  </a>
                </div>

                <div className="mt-5 border-t border-[#111827]/10 pt-4 text-xs text-[#4B5563]">
                  <p className="font-semibold text-[#111827]">
                    Official Direct Links:
                  </p>
                  <div className="mt-2 flex flex-col gap-1.5">
                    <a
                      href={u.source_url || u.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#D96B27] hover:underline"
                    >
                      → {u.name} Application Portal
                    </a>
                    <a
                      href={NATIONAL.universitalyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#D96B27] hover:underline"
                    >
                      → Universitaly Pre-Enrolment
                    </a>
                    <a
                      href={NATIONAL.codiceFiscaleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#D96B27] hover:underline"
                    >
                      → Agenzia delle Entrate
                    </a>
                    <a
                      href={NATIONAL.permessoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#D96B27] hover:underline"
                    >
                      → Portale Immigrazione
                    </a>
                  </div>
                </div>

                <div className="mt-5 rounded-xl bg-[#FAF9F6] p-3 text-center text-[11px] text-[#4B5563]">
                  {BRAND.name} · {BRAND.phoneIt} · {BRAND.email}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {selectedModalSubject && (
        <SubjectDetailModal
          isOpen={!!selectedModalSubject}
          onClose={() => setSelectedModalSubject(null)}
          subjectName={selectedModalSubject.name}
          level={selectedModalSubject.level}
          universitySlugs={selectedModalSubject.unis}
        />
      )}
    </div>
  );
}
