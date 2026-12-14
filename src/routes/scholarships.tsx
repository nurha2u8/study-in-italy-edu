import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useId, useMemo, useState, type ReactNode } from "react";
import { scholarshipsFeedQuery, type ScholarshipRow } from "@/lib/scholarships";
import {
  classifyDeadline,
  DEADLINE_CATEGORIES,
  DEADLINE_CATEGORY_LABEL,
  formatDeadlineDate,
  type DeadlineCategory,
} from "@/lib/deadlines";
import { MUR_DSU_REFERENCE_MINIMUMS } from "@/lib/cost-calculator";
import { bySlug } from "@/data/universities";
import { EDITORIAL_IMAGES } from "@/data/editorial-assets";
import { PageVideoHero } from "@/components/PageVideoHero";
import { AcademicStill3D } from "@/components/AcademicStill3D";
import { EmptyState, PageContainer, PageSection, StatusBadge } from "@/components/ui/primitives";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Coins,
  CreditCard,
  ExternalLink,
  FileText,
  GraduationCap,
  Home,
  MapPin,
  MessageCircle,
  RotateCcw,
  Search,
  Wallet,
} from "@/components/Icons";

export const Route = createFileRoute("/scholarships")({
  head: () => ({
    meta: [
      { title: "Italian Regional Scholarships (DSU) – Official Agency Directory & Guide" },
      {
        name: "description",
        content:
          "How Italy's regional DSU (Diritto allo Studio Universitario) scholarships work, who can apply, the application stages, the ISEE Parificato documents, and every regional agency's official portal.",
      },
      {
        property: "og:title",
        content: "Italian Regional Scholarships (DSU) – Official Agency Directory",
      },
      {
        property: "og:description",
        content:
          "Understand DSU, prepare ISEE Parificato documents, and find the regional agency that covers your university.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(scholarshipsFeedQuery),
  component: ScholarshipsPage,
});

/* ------------------------------------------------------------------ */
/* Shared styles                                                        */
/* ------------------------------------------------------------------ */

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus-ring)]";

const fieldClass = `min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-sm text-[var(--foreground)] ${focusRing}`;

const STATUS_LABEL = (status: DeadlineCategory) =>
  status === "tba" ? "TBA / Unverified" : DEADLINE_CATEGORY_LABEL[status];

/* ------------------------------------------------------------------ */
/* Editorial content (existing, sourced copy — no new figures)          */
/* ------------------------------------------------------------------ */

const ACTORS = [
  {
    icon: GraduationCap,
    who: "Your university",
    does: "Admits you and enrols you. Admission is a separate application, and it comes first.",
  },
  {
    icon: FileText,
    who: "A CAF tax centre",
    does: "Turns your family's income and property documents into the ISEE Parificato the agency asks for.",
  },
  {
    icon: Building2,
    who: "The regional DSU agency",
    does: "Publishes the yearly call (bando), ranks applicants, then pays the grant and assigns housing and meals.",
  },
] as const;

const NOT_DSU = [
  "Not merit-only: it is primarily need-based, measured on your family's finances.",
  "Not automatic: you apply to the agency every year, separately from your university.",
  "Not a university or MAECI award: those are listed on each university's page.",
] as const;

const BENEFITS = [
  {
    icon: GraduationCap,
    title: "Tuition exemption",
    desc: "Recipients are usually exempt from public university fees, apart from the regional tax and stamp duty set in the bando.",
  },
  {
    icon: Coins,
    title: "Annual grant",
    desc: "Paid in instalments. The amount depends on your region, your ISEE bracket and whether you are in-town, commuter or out-of-town.",
  },
  {
    icon: Home,
    title: "Housing",
    desc: "Residence places are allocated by ranking and availability. Housing and meals can be deducted from the grant.",
  },
  {
    icon: CreditCard,
    title: "Meals",
    desc: "Many agencies give free or reduced-price canteen (mensa) meals as part of the package.",
  },
] as const;

const MUR_ROWS = [
  { key: "fuori_sede", label: "Out-of-town", italian: "Fuori sede", note: "You move to the university city" },
  { key: "pendolare", label: "Commuter", italian: "Pendolare", note: "You travel in from nearby" },
  { key: "in_sede", label: "In-town", italian: "In sede", note: "You already live in the city" },
] as const;

const ELIGIBILITY = [
  {
    title: "A university the agency covers",
    detail: "You must be enrolled, or enrolling, at a university in that agency's region. Use the directory below to match them.",
  },
  {
    title: "Your family's economic condition",
    detail: "Measured with ISEE Parificato for families whose income and property are abroad. The ceilings are set in each bando.",
  },
  {
    title: "A new application each year",
    detail: "Each academic year has its own call. Being a recipient once does not carry over automatically.",
  },
  {
    title: "Credits to keep it",
    detail: "The second instalment and renewal depend on earning the minimum credits (CFU) the bando sets for your year.",
  },
] as const;

const TIMELINE = [
  { when: "Before you apply", title: "Get your university admission", detail: "Admission and pre-enrolment come first; the DSU application needs your university and course." },
  { when: "After 31 December", title: "Collect family documents", detail: "They describe the previous calendar year, including bank balances on 31 December." },
  { when: "Before the CAF step", title: "Legalise and translate", detail: "Attestation in Bangladesh, MOFA legalisation, then a certified Italian translation." },
  { when: "Before the DSU deadline", title: "Get your ISEE Parificato", detail: "Submit the translated dossier to an authorised CAF, online or in Italy." },
  { when: "Calls typically publish June–July", title: "Apply on the agency portal", detail: "Deadlines usually fall from late August to early September. Ask for grant, housing and meals together." },
  { when: "Typically September–October", title: "Check the rankings", detail: "A provisional ranking (graduatoria provvisoria) comes first, then the final one." },
  { when: "During your first year", title: "Earn your credits", detail: "The second instalment and next year's renewal depend on the credits your bando requires." },
] as const;

const DOCUMENTS = [
  {
    title: "Family Composition Certificate",
    detail: "Issued by the Union Parishad, Municipality, or City Corporation listing all household members.",
  },
  {
    title: "Household Annual Income Certificate",
    detail: "Official income statement for all earning family members for the reference tax year required by the regional Bando.",
  },
  {
    title: "Property & Bank Asset Statements",
    detail: "Land/property valuation and year-end bank balance certificates for calculating ISEE Parificato in Italy.",
  },
  {
    title: "Translation, Legalization & CAF Filing",
    detail: "Certified Italian translation, Apostille/consular legalization as required, and submission via an authorized CAF office in Italy.",
  },
  {
    title: "Passport and admission summary",
    detail: "A valid passport and your university admission or pre-enrolment summary.",
  },
] as const;

const NEXT_STEPS = [
  {
    to: "/guides/$slug",
    params: { slug: "scholarship-dsu" },
    icon: BookOpen,
    title: "Read the full DSU guide",
    desc: "Every step in detail, with the official agency links.",
    cta: "Open the guide",
  },
  {
    to: "/cost-calculator",
    icon: Wallet,
    title: "Plan your budget",
    desc: "See your yearly costs with and without a DSU grant.",
    cta: "Calculate your budget",
  },
  {
    to: "/deadlines",
    icon: Calendar,
    title: "Line up admission first",
    desc: "University application rounds come before the DSU call.",
    cta: "View admission deadlines",
  },
  {
    to: "/consultation",
    icon: MessageCircle,
    title: "Get help with documents",
    desc: "Review your university choice, agency and legalisation timeline with an adviser.",
    cta: "Book consultation",
  },
] as const;

/* ------------------------------------------------------------------ */
/* Small building blocks                                                */
/* ------------------------------------------------------------------ */

function Chapter({
  id,
  index,
  kicker,
  title,
  description,
}: {
  id: string;
  index: string;
  kicker: string;
  title: string;
  description?: ReactNode;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
      <div className="lg:col-span-7">
        <p className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--primary-text)]">
          <span className="tabular-nums">{index}</span>
          <span aria-hidden="true" className="h-px w-6 bg-[var(--primary)]" />
          <span>{kicker}</span>
        </p>
        <h2
          id={id}
          className="mt-3 font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.025em] text-[var(--foreground)] text-balance sm:text-4xl"
        >
          {title}
        </h2>
      </div>
      {description && (
        <div className="lg:col-span-5 lg:pb-1">
          <p className="text-sm leading-relaxed text-[var(--muted-foreground)] sm:text-base">{description}</p>
        </div>
      )}
    </div>
  );
}

function formatEur(value: number) {
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
  }).format(value);
}

function formatCheckDate(iso: string | null) {
  if (!iso) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  if (!Number.isFinite(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/* ------------------------------------------------------------------ */
/* Agency card                                                          */
/* ------------------------------------------------------------------ */

function AgencyCard({ row, status }: { row: ScholarshipRow; status: DeadlineCategory }) {
  const officialUrl = row.source_url ?? row.portal_url;
  const name = row.agency_name ?? row.agency;
  const isVerifiedCall = row.verification_status === "officially_verified" && Boolean(row.academic_year);
  const checked = formatCheckDate(row.verified_at ?? null);

  return (
    <article className="flex h-full flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[var(--primary-text)]">
            <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{row.region}</span>
          </p>
          <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-[var(--foreground)]">{name}</h3>
        </div>
        <StatusBadge tone={status} className="shrink-0">
          {STATUS_LABEL(status)}
        </StatusBadge>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
        {isVerifiedCall ? (
          <>
            <span className="font-semibold text-[var(--foreground)]">{row.academic_year} call:</span>{" "}
            <span className="tabular-nums">
              {formatDeadlineDate(row.application_start ?? null)} – {formatDeadlineDate(row.application_end ?? null)}
            </span>
          </>
        ) : (
          <>
            {checked
              ? `No dates published yet. Portal reachable when we checked on ${checked}.`
              : "No dates published yet. Portal not confirmed in our last check, so open it directly."}
          </>
        )}
      </p>

      <div className="mt-4">
        <p className="text-xs font-semibold text-[var(--muted-foreground)]">
          Covers {row.university_slugs.length} {row.university_slugs.length === 1 ? "university" : "universities"}
        </p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {row.university_slugs.map((slug) => (
            <li key={slug}>
              <Link
                to="/universities/$slug"
                params={{ slug }}
                className={`inline-flex min-h-8 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--background)] px-2.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--primary-text)] hover:text-[var(--primary-text)] ${focusRing}`}
              >
                {bySlug(slug)?.name ?? slug}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto pt-5">
        <div className="border-t border-[var(--border-subtle)] pt-3">
          {officialUrl ? (
            <a
              href={officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--primary-text)] underline-offset-4 hover:underline ${focusRing}`}
            >
              Official agency portal
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
              <span className="sr-only">(opens {name} in a new tab)</span>
            </a>
          ) : (
            <p className="py-2.5 text-sm text-[var(--muted-foreground)]">Portal link not available yet</p>
          )}
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

type PortalFilter = "all" | "portal_checked" | "portal_pending";

const INITIAL_CARDS = 9;

function ScholarshipsPage() {
  const { data: feed } = useSuspenseQuery(scholarshipsFeedQuery);
  const rows = feed.rows;
  const searchId = useId();
  const regionId = useId();
  const portalId = useId();

  const [searchQuery, setSearchQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | DeadlineCategory>("all");
  const [portalFilter, setPortalFilter] = useState<PortalFilter>("all");
  const [showAll, setShowAll] = useState(false);

  const regions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.region))).sort((a, b) => a.localeCompare(b)),
    [rows]
  );

  const coveredUniversities = useMemo(() => {
    const slugs = new Set<string>();
    for (const r of rows) for (const s of r.university_slugs) slugs.add(s);
    return slugs.size;
  }, [rows]);

  const enrichedRows = useMemo(
    () =>
      rows
        .map((row) => ({
          row,
          status: classifyDeadline({
            open_date: row.application_start ?? null,
            close_date: row.application_end ?? null,
          }),
        }))
        .sort(
          (a, b) =>
            a.row.region.localeCompare(b.row.region) ||
            (a.row.agency_name ?? a.row.agency).localeCompare(b.row.agency_name ?? b.row.agency)
        ),
    [rows]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<DeadlineCategory, number> = {
      closing_soon: 0,
      open: 0,
      opening_soon: 0,
      tba: 0,
      closed: 0,
    };
    for (const item of enrichedRows) counts[item.status] += 1;
    return counts;
  }, [enrichedRows]);

  const confirmedCalls = rows.length - statusCounts.tba;
  const portalCheckedCount = useMemo(() => rows.filter((r) => Boolean(r.verified_at)).length, [rows]);
  const lastChecked = useMemo(() => {
    const dates = rows.map((r) => r.verified_at).filter((d): d is string => Boolean(d)).sort();
    return formatCheckDate(dates.at(-1) ?? null);
  }, [rows]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedRows.filter(({ row, status }) => {
      if (regionFilter !== "all" && row.region !== regionFilter) return false;
      if (statusFilter !== "all" && status !== statusFilter) return false;
      if (portalFilter === "portal_checked" && !row.verified_at) return false;
      if (portalFilter === "portal_pending" && row.verified_at) return false;
      if (!q) return true;
      const uniNames = row.university_slugs
        .map((slug) => `${bySlug(slug)?.name ?? ""} ${slug}`)
        .join(" ")
        .toLowerCase();
      return (
        row.agency.toLowerCase().includes(q) ||
        (row.agency_name ?? "").toLowerCase().includes(q) ||
        row.region.toLowerCase().includes(q) ||
        uniNames.includes(q)
      );
    });
  }, [enrichedRows, regionFilter, statusFilter, portalFilter, searchQuery]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || regionFilter !== "all" || statusFilter !== "all" || portalFilter !== "all";

  // Until the visitor searches or filters, show a first page of cards so the directory
  // does not bury the next steps; every card stays one click away.
  const visibleItems =
    hasActiveFilters || showAll ? filteredItems : filteredItems.slice(0, INITIAL_CARDS);
  const hiddenCount = filteredItems.length - visibleItems.length;
  const shownRegions = new Set(visibleItems.map((i) => i.row.region)).size;

  const resetFilters = () => {
    setSearchQuery("");
    setRegionFilter("all");
    setStatusFilter("all");
    setPortalFilter("all");
  };

  const facts = [
    { value: rows.length, label: "Regional agencies listed" },
    { value: regions.length, label: "Italian regions" },
    { value: coveredUniversities, label: "Public universities linked" },
    { value: confirmedCalls, label: "Next-year calls confirmed" },
  ];

  const statusOptions = DEADLINE_CATEGORIES.filter((cat) => statusCounts[cat] > 0 || statusFilter === cat);

  return (
    <div className="pb-8">
      <PageVideoHero routePath="/scholarships" headingAs="h1">
        <dl className="grid grid-cols-2 gap-y-4 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-4 sm:divide-x sm:divide-[var(--border-subtle)]">
          {facts.map((item, index) => (
            <div
              key={item.label}
              className={`flex min-w-0 flex-col-reverse justify-end ${index > 0 ? "sm:pl-5" : ""} ${index % 2 === 1 ? "pl-4 sm:pl-5" : ""}`}
            >
              <dt className="mt-1.5 text-xs font-semibold leading-snug text-[var(--muted-foreground)]">{item.label}</dt>
              <dd className="font-display text-2xl font-extrabold tabular-nums leading-none text-[var(--foreground)] sm:text-[1.75rem]">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
        <nav aria-label="Jump to" className="mt-5 flex flex-wrap gap-2">
          <a
            href="#find-your-agency"
            className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--primary)] px-5 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-hover)] ${focusRing}`}
          >
            <Search aria-hidden="true" className="h-4 w-4" />
            Find your agency
          </a>
          <a
            href="#dsu-documents"
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--foreground)] transition-colors hover:border-[var(--primary-text)] ${focusRing}`}
          >
            <FileText aria-hidden="true" className="h-4 w-4" />
            Document checklist
          </a>
        </nav>
      </PageVideoHero>

      {/* 01 — How it works */}
      <PageSection surface="canvas" aria-labelledby="dsu-how">
        <PageContainer>
          <Chapter
            id="dsu-how"
            index="01"
            kicker="How DSU works"
            title="Three offices, three separate jobs."
            description={
              <>
                <em>Diritto allo Studio Universitario</em> is Italy&apos;s regional right-to-study support. Your
                region&apos;s agency runs it, not your university, and each region writes its own yearly rules.
              </>
            }
          />
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {ACTORS.map((actor, i) => {
              const Icon = actor.icon;
              return (
                <li key={actor.who} className="relative rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-text)]">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <span className="font-display text-sm font-bold tabular-nums text-[var(--muted-foreground)]">
                      Step {i + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-[var(--foreground)]">{actor.who}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted-foreground)]">{actor.does}</p>
                </li>
              );
            })}
          </ol>
          <div className="mt-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--foreground)]">What DSU is not</p>
            <ul className="mt-3 grid gap-3 md:grid-cols-3">
              {NOT_DSU.map((line) => (
                <li key={line} className="text-sm leading-relaxed text-[var(--muted-foreground)]">
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </PageContainer>
      </PageSection>

      {/* 02 — What it can cover */}
      <PageSection surface="white" bordered aria-labelledby="dsu-benefits">
        <PageContainer>
          <Chapter
            id="dsu-benefits"
            index="02"
            kicker="What it can cover"
            title="Fees, a grant, a room and meals."
            description="Every agency offers some mix of these four. How much you receive is set by your region's bando and your ISEE assessment, never by a universal figure."
          />
          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ul className="grid content-start gap-x-8 gap-y-8 sm:grid-cols-2">
                {BENEFITS.map((b) => {
                  const Icon = b.icon;
                  return (
                    <li key={b.title} className="flex gap-4">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-text)]">
                        <Icon aria-hidden="true" className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base font-bold text-[var(--foreground)]">{b.title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)]">{b.desc}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {/* T18: decorative academic still life, filling the space beside the national minimum grant table */}
              <AcademicStill3D className="mx-auto mt-8 w-full max-w-[34rem] lg:mx-0 lg:mt-6 lg:max-w-none" />
            </div>

            <figure className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--background)] p-5 sm:p-6 lg:col-span-5 lg:self-start">
              <figcaption>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--primary-text)]">
                  National minimum grant · AY {MUR_DSU_REFERENCE_MINIMUMS.academicYear}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">
                  The floor the Ministry of University sets for a full yearly grant. Regions may pay more, and
                  housing or meals can be deducted.
                </p>
              </figcaption>
              <table className="mt-4 w-full text-left text-sm">
                <caption className="sr-only">
                  {MUR_DSU_REFERENCE_MINIMUMS.decree} national minimum yearly grant by student category, academic
                  year {MUR_DSU_REFERENCE_MINIMUMS.academicYear}
                </caption>
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--muted-foreground)]">
                    <th scope="col" className="py-2 font-semibold">
                      If you are…
                    </th>
                    <th scope="col" className="py-2 text-right font-semibold">
                      Minimum per year
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {MUR_ROWS.map((r) => (
                    <tr key={r.key} className="border-b border-[var(--border-subtle)] last:border-b-0">
                      <th scope="row" className="py-3 pr-3 font-normal">
                        <span className="block font-semibold text-[var(--foreground)]">
                          {r.label} <span className="font-normal italic text-[var(--muted-foreground)]">({r.italian})</span>
                        </span>
                        <span className="block text-xs text-[var(--muted-foreground)]">{r.note}</span>
                      </th>
                      <td className="py-3 text-right font-display text-lg font-extrabold tabular-nums text-[var(--foreground)]">
                        {formatEur(MUR_DSU_REFERENCE_MINIMUMS[r.key])}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-xs leading-relaxed text-[var(--muted-foreground)]">
                Source: Italian Ministry of University and Research, {MUR_DSU_REFERENCE_MINIMUMS.decree}. Calls for
                later years publish their own figures.
              </p>
            </figure>
          </div>
        </PageContainer>
      </PageSection>

      {/* 03 — Who can apply */}
      <PageSection surface="canvas" aria-labelledby="dsu-eligibility">
        <PageContainer>
          <Chapter
            id="dsu-eligibility"
            index="03"
            kicker="Who can apply"
            title="What the agency checks."
            description="Every bando looks at these four things. The exact limits, ceilings and credit counts are in your region's call."
          />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ELIGIBILITY.map((item) => (
              <li key={item.title} className="border-t-2 border-[var(--primary)] pt-4">
                <h3 className="font-display text-base font-bold text-[var(--foreground)]">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted-foreground)]">{item.detail}</p>
              </li>
            ))}
          </ul>
        </PageContainer>
      </PageSection>

      {/* 04 — Timeline */}
      <PageSection surface="white" bordered aria-labelledby="dsu-timeline">
        <PageContainer>
          <Chapter
            id="dsu-timeline"
            index="04"
            kicker="Application stages"
            title="Start the paperwork before the call opens."
            description={
              confirmedCalls === 0 ? (
                <>
                  No agency has published confirmed dates for the next call yet, so the months below are the usual
                  pattern. Confirm them in your bando.
                </>
              ) : (
                <>
                  {confirmedCalls} of {rows.length} agencies have published confirmed call dates; the rest follow
                  the usual pattern below. Confirm them in your bando.
                </>
              )
            }
          />
          <ol className="mt-10 grid gap-x-10 lg:grid-flow-col lg:grid-cols-2 lg:grid-rows-4">
            {TIMELINE.map((step, i) => (
              <li key={step.title} className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-t border-[var(--border-subtle)] py-5">
                <span className="font-display text-2xl font-extrabold tabular-nums leading-none text-[var(--primary-text)]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--muted-foreground)]">{step.when}</p>
                  <h3 className="mt-1 font-display text-base font-bold text-[var(--foreground)]">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)]">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </PageContainer>
      </PageSection>

      {/* 05 — Documents */}
      <PageSection surface="canvas" aria-labelledby="dsu-documents-title">
        <PageContainer>
          <div id="dsu-documents" className="scroll-mt-24">
            <Chapter
              id="dsu-documents-title"
              index="05"
              kicker="ISEE Parificato documents"
              title="Your Bangladesh document checklist."
              description="Prepare these family records early, then confirm the format and reference year in your agency's call."
            />
          </div>
          <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
            <figure className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] lg:col-span-5">
              <img
                src={EDITORIAL_IMAGES.studentVisaDocuments.src}
                srcSet={EDITORIAL_IMAGES.studentVisaDocuments.srcSet}
                sizes="(min-width: 1024px) 40vw, 100vw"
                width={EDITORIAL_IMAGES.studentVisaDocuments.width}
                height={EDITORIAL_IMAGES.studentVisaDocuments.height}
                alt={EDITORIAL_IMAGES.studentVisaDocuments.alt}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full object-cover"
              />
            </figure>
            <ol className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] lg:col-span-7">
              {DOCUMENTS.map((doc) => (
                <li key={doc.title} className="flex gap-3.5 p-5">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary-text)]" />
                  <div>
                    <h3 className="text-sm font-bold text-[var(--foreground)]">{doc.title}</h3>
                    <p className="mt-0.5 text-sm leading-relaxed text-[var(--muted-foreground)]">{doc.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </PageContainer>
      </PageSection>

      {/* 06 — Directory */}
      <PageSection surface="white" bordered aria-labelledby="find-your-agency-title">
        <PageContainer>
          <div id="find-your-agency" className="scroll-mt-24">
            <Chapter
              id="find-your-agency-title"
              index="06"
              kicker="Regional agency directory"
              title="Find the agency for your university."
              description="Search by your university, city, region or agency. Each card links to the agency's official portal, where the current call is published."
            />
          </div>

          <div className="mt-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--background)] p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
              <div className="sm:col-span-2 lg:col-span-6">
                <label htmlFor={searchId} className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]">
                  University, region or agency
                </label>
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]"
                  />
                  <input
                    id={searchId}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. Padova, Bologna, Sicily"
                    className={`${fieldClass} pl-10 placeholder:text-[var(--muted-foreground)]`}
                  />
                </div>
              </div>
              <div className="lg:col-span-3">
                <label htmlFor={regionId} className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]">
                  Region
                </label>
                <select
                  id={regionId}
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                  className={fieldClass}
                >
                  <option value="all">All regions ({regions.length})</option>
                  {regions.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-3">
                <label htmlFor={portalId} className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]">
                  Portal check
                </label>
                <select
                  id={portalId}
                  value={portalFilter}
                  onChange={(e) => setPortalFilter(e.target.value as PortalFilter)}
                  className={fieldClass}
                >
                  <option value="all">All agencies ({rows.length})</option>
                  <option value="portal_checked">Reachable ({portalCheckedCount})</option>
                  <option value="portal_pending">Not confirmed ({rows.length - portalCheckedCount})</option>
                </select>
              </div>
            </div>

            <div
              role="group"
              aria-label="Call status"
              className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4"
            >
              <span className="mr-1 text-xs font-semibold text-[var(--muted-foreground)]">Call status</span>
              {(["all", ...statusOptions] as const).map((cat) => {
                const active = statusFilter === cat;
                const count = cat === "all" ? rows.length : statusCounts[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(cat)}
                    className={`inline-flex min-h-9 items-center rounded-full border px-3.5 text-xs font-semibold transition-colors ${focusRing} ${
                      active
                        ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]"
                        : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--primary-text)]"
                    }`}
                  >
                    {cat === "all" ? "All" : STATUS_LABEL(cat)}
                    <span className="ml-1.5 tabular-nums opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--muted-foreground)]" aria-live="polite">
              Showing <strong className="font-semibold text-[var(--foreground)]">{visibleItems.length}</strong> of{" "}
              {rows.length} agencies in {shownRegions} {shownRegions === 1 ? "region" : "regions"}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className={`inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--primary-text)] underline-offset-4 hover:underline ${focusRing}`}
              >
                <RotateCcw aria-hidden="true" className="h-4 w-4" />
                Reset filters
              </button>
            )}
          </div>

          {filteredItems.length === 0 ? (
            <EmptyState
              className="mt-5"
              title="No regional agency matches"
              description="Try your university's city, clear the search, or show all call statuses."
              action={
                <button
                  type="button"
                  onClick={resetFilters}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--primary)] px-5 text-sm font-bold text-white hover:bg-[var(--primary-hover)] ${focusRing}`}
                >
                  Reset all filters
                </button>
              }
            />
          ) : (
            <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visibleItems.map(({ row, status }) => (
                <li key={row.id}>
                  <AgencyCard row={row} status={status} />
                </li>
              ))}
            </ul>
          )}

          {hiddenCount > 0 && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--foreground)] transition-colors hover:border-[var(--primary-text)] ${focusRing}`}
              >
                Show all {filteredItems.length} agencies
                <span className="font-normal text-[var(--muted-foreground)]">({hiddenCount} more)</span>
              </button>
            </div>
          )}

          <p className="mt-6 max-w-3xl text-xs leading-relaxed text-[var(--muted-foreground)]">
            <span className="font-semibold text-[var(--foreground)]">About this data.</span> Loaded from{" "}
            {feed.sourceKind === "supabase" ? "our regional scholarship database" : "our bundled regional DSU directory"}.
            {lastChecked ? ` We last checked the official portal links on ${lastChecked}; ${portalCheckedCount} of ${rows.length} were reachable.` : ""}{" "}
            Call dates stay “TBA / Unverified” until an agency publishes them. University merit awards and MAECI
            government scholarships are not part of this directory.
          </p>
        </PageContainer>
      </PageSection>

      {/* 07 — Next steps */}
      <PageSection surface="canvas" aria-labelledby="dsu-next">
        <PageContainer>
          <Chapter id="dsu-next" index="07" kicker="Next steps" title="Where to go from here." />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {NEXT_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <li key={step.title}>
                  <Link
                    to={step.to as never}
                    params={("params" in step ? step.params : undefined) as never}
                    className={`group flex h-full flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--border-strong)] ${focusRing}`}
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-text)]">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-display text-base font-bold text-[var(--foreground)]">{step.title}</h3>
                    <p className="mt-1 flex-1 text-sm leading-relaxed text-[var(--muted-foreground)]">{step.desc}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--primary-text)]">
                      {step.cta}
                      <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </PageContainer>
      </PageSection>
    </div>
  );
}
