import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  scholarshipsFeedQuery,
  type ScholarshipRow,
} from "@/lib/scholarships";
import {
  classifyDeadline,
  DEADLINE_CATEGORIES,
  DEADLINE_CATEGORY_LABEL,
  formatDeadlineDate,
  type DeadlineCategory,
} from "@/lib/deadlines";
import { bySlug } from "@/data/universities";
import { EDITORIAL_IMAGES } from "@/data/editorial-assets";
import {
  Search,
  MapPin,
  ArrowRight,
  ShieldCheck,
  FileText,
  Home,
  CreditCard,
  GraduationCap,
  Coins,
  ExternalLink,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
} from "@/components/Icons";

export const Route = createFileRoute("/scholarships")({
  head: () => ({
    meta: [
      { title: "Italian Regional Scholarships (DSU) – Official Agency Directory & Guide" },
      {
        name: "description",
        content:
          "Directory of Italian Regional DSU (Diritto allo Studio Universitario) scholarship agencies, ISEE Parificato documentation guidance, and covered public universities for Bangladeshi students.",
      },
      {
        property: "og:title",
        content: "Italian Regional Scholarships (DSU) – Official Agency Directory",
      },
      {
        property: "og:description",
        content:
          "Explore 21 regional DSU agencies across 18 Italian regions, check official agency portals, and prepare ISEE Parificato documents.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(scholarshipsFeedQuery),
  component: ScholarshipsPage,
});

const STATUS_BADGE_CLASSES: Record<DeadlineCategory, string> = {
  closing_soon:
    "bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border-[var(--status-danger-border)]",
  open:
    "bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border-[var(--status-success-border)]",
  opening_soon:
    "bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border-[var(--status-warning-border)]",
  tba: "bg-[var(--bg-surface-muted)] text-[var(--ink-secondary)] border-[var(--border-subtle)]",
  closed:
    "bg-[var(--bg-surface-muted)] text-[var(--ink-muted)] border-[var(--border-subtle)]",
};

const DSU_BENEFIT_PILLARS = [
  {
    icon: GraduationCap,
    title: "Tuition Fee Exemption",
    desc: "Eligible DSU recipients are typically exempted from annual public university tuition fees, subject to regional rules and minimal regional tax/stamp duties.",
  },
  {
    icon: Coins,
    title: "Annual Cash Grant",
    desc: "Cash stipend amounts vary by region, academic year, ISEE income bracket, and whether you are classified as a local, commuter, or non-resident student.",
  },
  {
    icon: Home,
    title: "Student Accommodation",
    desc: "Regional agencies allocate subsidized residence halls based on ranking and availability, or factor off-campus rent contracts into non-resident grants.",
  },
  {
    icon: CreditCard,
    title: "Subsidized Mensa Meals",
    desc: "Many regional DSU agencies provide free or reduced-cost daily meals at university canteens (mensa) as part of the regional benefit package.",
  },
] as const;

const BANGLADESH_DOC_CHECKLIST = [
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
] as const;

type PortalFilter = "all" | "portal_checked" | "portal_pending";

function ScholarshipsPage() {
  const { data: feed } = useSuspenseQuery(scholarshipsFeedQuery);
  const rows = feed.rows;

  const [searchQuery, setSearchQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | DeadlineCategory>("all");
  const [portalFilter, setPortalFilter] = useState<PortalFilter>("all");

  const regions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.region))).sort((a, b) => a.localeCompare(b)),
    [rows]
  );

  const coveredUniversities = useMemo(() => {
    const slugs = new Set<string>();
    for (const r of rows) {
      for (const s of r.university_slugs) slugs.add(s);
    }
    return slugs.size;
  }, [rows]);

  const enrichedRows = useMemo(
    () =>
      rows.map((row) => {
        const status = classifyDeadline({
          open_date: row.application_start ?? null,
          close_date: row.application_end ?? null,
        });
        return { row, status };
      }),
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
    for (const item of enrichedRows) {
      counts[item.status] += 1;
    }
    return counts;
  }, [enrichedRows]);

  const verifiedCallCount = useMemo(
    () => rows.filter((r) => r.verification_status === "officially_verified").length,
    [rows]
  );

  const portalCheckedCount = useMemo(
    () => rows.filter((r) => Boolean(r.verified_at)).length,
    [rows]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedRows.filter(({ row, status }) => {
      if (regionFilter !== "all" && row.region !== regionFilter) return false;
      if (statusFilter !== "all" && status !== statusFilter) return false;
      if (portalFilter === "portal_checked" && !row.verified_at) return false;
      if (portalFilter === "portal_pending" && row.verified_at) return false;
      if (!q) return true;

      const uniNames = row.university_slugs
        .map((slug) => bySlug(slug)?.name ?? slug)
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

  const groupedByRegion = useMemo(() => {
    const map = new Map<string, Array<{ row: ScholarshipRow; status: DeadlineCategory }>>();
    for (const item of filteredItems) {
      const list = map.get(item.row.region) ?? [];
      list.push(item);
      map.set(item.row.region, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredItems]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    regionFilter !== "all" ||
    statusFilter !== "all" ||
    portalFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setRegionFilter("all");
    setStatusFilter("all");
    setPortalFilter("all");
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Editorial Hero */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-[var(--ink-secondary)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Regional DSU Directory · Italy
              </div>
              <h1 className="mt-5 font-serif text-4xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-5xl">
                Italian Regional DSU Scholarships &amp; Official Portals
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
                Italy&apos;s regional <em>Diritto allo Studio Universitario</em> (DSU) agencies administer
                need-based tuition waivers, grants, housing, and canteen support. Exact amounts and
                application windows depend on each region&apos;s official annual call (<em>Bando</em>) and
                your verified ISEE Parificato assessment.
              </p>

              {/* Verified Dataset Metrics */}
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="font-serif text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                    {rows.length}
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--ink-muted)]">DSU Agencies</div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="font-serif text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                    {regions.length}
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--ink-muted)]">Italian Regions</div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="font-serif text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                    {coveredUniversities}
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--ink-muted)]">Universities Linked</div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="font-serif text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                    {verifiedCallCount}
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--ink-muted)]">Confirmed Active Calls</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-sm">
                <img
                  src={EDITORIAL_IMAGES.scholarshipLibrary.src}
                  srcSet={EDITORIAL_IMAGES.scholarshipLibrary.srcSet}
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  width={EDITORIAL_IMAGES.scholarshipLibrary.width}
                  height={EDITORIAL_IMAGES.scholarshipLibrary.height}
                  alt={EDITORIAL_IMAGES.scholarshipLibrary.alt}
                  loading="eager"
                  decoding="async"
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="border-t border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--ink-muted)]">
                  Dataset scope: <strong className="font-medium text-[var(--ink-primary)]">Regional DSU agencies only</strong>.
                  University-specific merit awards and MAECI government calls are tracked separately on individual university pages.
                </div>
              </div>
            </div>
          </div>

          {/* Transparent Data Provenance Notice */}
          <div className="mt-8 flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-primary)]" />
              <div className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                <span className="font-medium text-[var(--ink-primary)]">
                  Source &amp; Verification Status:
                </span>{" "}
                Loaded from{" "}
                <span className="font-medium text-[var(--ink-primary)]">
                  {feed.sourceKind === "supabase"
                    ? "Supabase regional_scholarships"
                    : "Bundled regional DSU directory (local fallback)"}
                </span>
                . Official agency portal URLs were last checked on{" "}
                <span className="font-medium text-[var(--ink-primary)]">10 Dec 2026</span> (
                {portalCheckedCount}/{rows.length} reachable). Upcoming academic-year call dates are
                marked <strong>TBA / Unverified</strong> until officially published by each agency.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How DSU Works & Bangladesh Document Checklist */}
      <section className="border-b border-[var(--border-subtle)] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="font-serif text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
                How Regional DSU Benefits Work
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Unlike merit-only scholarships, DSU support is primarily need-based. Benefits and
                thresholds are defined annually by each region&apos;s official <em>Bando</em>—we never
                publish unverified universal grant caps.
              </p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {DSU_BENEFIT_PILLARS.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={pillar.title}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                    >
                      <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--bg-surface-muted)] text-[var(--accent-primary)]">
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <h3 className="mt-3 font-serif text-lg font-medium text-[var(--ink-primary)]">
                        {pillar.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {pillar.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--accent-primary)]">
                  <FileText className="h-4 w-4" />
                  ISEE Parificato Preparation
                </div>
                <h2 className="mt-2 font-serif text-2xl font-semibold text-[var(--ink-primary)]">
                  Bangladesh Document Checklist
                </h2>
                <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                  Prepare these core family financial records early, then confirm exact formatting and
                  reference years in your target agency&apos;s official call.
                </p>
                <ul className="mt-5 space-y-4">
                  {BANGLADESH_DOC_CHECKLIST.map((doc) => (
                    <li key={doc.title} className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--accent-primary)]" />
                      <div>
                        <div className="text-sm font-medium text-[var(--ink-primary)]">
                          {doc.title}
                        </div>
                        <div className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {doc.detail}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Search Controls */}
      <section className="py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
                Regional DSU Agency Directory
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Showing{" "}
                <span className="font-medium text-[var(--ink-primary)]">
                  {filteredItems.length}
                </span>{" "}
                of{" "}
                <span className="font-medium text-[var(--ink-primary)]">{rows.length}</span>{" "}
                regional agencies across{" "}
                <span className="font-medium text-[var(--ink-primary)]">
                  {groupedByRegion.length}
                </span>{" "}
                {groupedByRegion.length === 1 ? "region" : "regions"}.
              </p>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-surface-muted)] sm:self-auto"
              >
                <X className="h-3.5 w-3.5" />
                Reset filters
              </button>
            )}
          </div>

          <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <div className="grid gap-3 md:grid-cols-12">
              <div className="relative md:col-span-5">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search agency, region, or university..."
                  aria-label="Search regional DSU agencies"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              <div className="md:col-span-4">
                <select
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                  aria-label="Filter by Italian region"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="all">All Regions ({regions.length})</option>
                  {regions.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <select
                  value={portalFilter}
                  onChange={(e) => setPortalFilter(e.target.value as PortalFilter)}
                  aria-label="Filter by portal check status"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="all">All Agencies ({rows.length})</option>
                  <option value="portal_checked">Portal Reachable ({portalCheckedCount})</option>
                  <option value="portal_pending">
                    Blocked / Timeout ({rows.length - portalCheckedCount})
                  </option>
                </select>
              </div>
            </div>

            {/* Five Official Deadline Status Filters */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
              <span className="mr-1 text-xs font-medium text-[var(--ink-muted)]">Call status:</span>
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  statusFilter === "all"
                    ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-canvas)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                All ({rows.length})
              </button>
              {DEADLINE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setStatusFilter(cat)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    statusFilter === cat
                      ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-canvas)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {cat === "tba" ? "TBA / Unverified" : DEADLINE_CATEGORY_LABEL[cat]} (
                  {statusCounts[cat]})
                </button>
              ))}
            </div>
          </div>

          {/* Empty State or Region-Grouped Agency Cards */}
          {groupedByRegion.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
              <p className="font-serif text-xl font-medium text-[var(--ink-primary)]">
                No regional DSU agencies match your filters
              </p>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                Try clearing your search query or switching back to all call statuses.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-95"
              >
                Reset all filters
              </button>
            </div>
          ) : (
            <div className="mt-8 space-y-10">
              {groupedByRegion.map(([regionName, items]) => (
                <div key={regionName}>
                  <div className="mb-4 flex items-baseline justify-between border-b border-[var(--border-subtle)] pb-2">
                    <h3 className="flex items-center gap-2 font-serif text-xl font-semibold text-[var(--ink-primary)]">
                      <MapPin className="h-4.5 w-4.5 text-[var(--accent-primary)]" />
                      {regionName}
                    </h3>
                    <span className="text-xs text-[var(--ink-muted)]">
                      {items.length} {items.length === 1 ? "agency" : "agencies"}
                    </span>
                  </div>

                  <div className="grid gap-5 md:grid-cols-2">
                    {items.map(({ row, status }) => {
                      const officialUrl = row.source_url ?? row.portal_url;
                      const isVerifiedCall =
                        row.verification_status === "officially_verified" &&
                        Boolean(row.academic_year);

                      return (
                        <article
                          key={row.id}
                          className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition hover:border-[var(--border-strong)]"
                        >
                          <div>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="text-xs font-medium uppercase tracking-wider text-[var(--accent-primary)]">
                                  {row.scholarship_type ?? "Regional DSU"}
                                </div>
                                <h4 className="mt-1 font-serif text-xl font-semibold text-[var(--ink-primary)]">
                                  {row.agency_name ?? row.agency}
                                </h4>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${STATUS_BADGE_CLASSES[status]}`}
                              >
                                <Clock className="h-3 w-3" />
                                {status === "tba"
                                  ? "TBA / Unverified"
                                  : DEADLINE_CATEGORY_LABEL[status]}
                              </span>
                            </div>

                            {/* Call Window & Provenance */}
                            <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs">
                              {isVerifiedCall ? (
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--ink-primary)]">
                                  <span>
                                    Academic Year: <strong>{row.academic_year}</strong>
                                  </span>
                                  <span className="tabular-nums">
                                    {formatDeadlineDate(row.application_start ?? null)} –{" "}
                                    {formatDeadlineDate(row.application_end ?? null)}
                                  </span>
                                </div>
                              ) : (
                                <div className="space-y-1 text-[var(--ink-secondary)]">
                                  <div className="font-medium text-[var(--ink-primary)]">
                                    Next call dates: Not yet officially announced
                                  </div>
                                  <div>
                                    {row.verified_at
                                      ? `Official portal URL reachable on ${row.verified_at}. Check agency site for current Bando.`
                                      : "Automated portal check timed out or blocked; verify directly in browser."}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Covered Universities */}
                            <div className="mt-4">
                              <div className="text-xs font-medium text-[var(--ink-muted)]">
                                Covered Public Universities ({row.university_slugs.length})
                              </div>
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {row.university_slugs.map((slug) => {
                                  const uni = bySlug(slug);
                                  return (
                                    <Link
                                      key={slug}
                                      to="/universities/$slug"
                                      params={{ slug }}
                                      className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                                    >
                                      {uni?.name ?? slug}
                                    </Link>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
                            <span className="text-xs text-[var(--ink-muted)]">
                              Region: {row.region}
                            </span>
                            {officialUrl ? (
                              <a
                                href={officialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                              >
                                Official Agency Portal
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span className="text-xs text-[var(--ink-muted)]">
                                Portal URL unavailable
                              </span>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Consultation CTA */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[var(--ink-primary)]">
                Need Help Preparing Your DSU &amp; ISEE Parificato Documents?
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[var(--ink-secondary)]">
                Review your university choices, regional agency requirements, and document
                legalization timeline with an admissions advisor.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/consultation"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-medium text-white transition hover:opacity-95"
              >
                Book Consultation
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/deadlines"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-surface-muted)]"
              >
                View Admission Deadlines
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
