import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { scholarshipsQuery, type ScholarshipRow } from "@/lib/scholarships";
import { sortCalls, getCallStatusDetail, daysLeft, type CallRow } from "@/lib/deadlines";
import { StatusBadge } from "@/components/CallCard";
import { bySlug, byRegion, universities } from "@/data/universities";
import { BRAND } from "@/data/brand";
import { CardDeal } from "@/components/ui/card-deal";
import { Tilt3DCard, Ambient3DBackdrop, DepthSection, ScrollReveal } from "@/components/motion";
import {
  Search,
  MapPin,
  ArrowRight,
  GraduationCap,
  Coins,
  CheckCircle2,
  Calendar,
  Filter,
  X,
  ShieldCheck,
  FileText,
  User,
  Home,
  CreditCard,
  BookOpen,
  ExternalLink,
} from "@/components/Icons";

export const Route = createFileRoute("/scholarships")({
  head: () => ({
    meta: [
      { title: "Italian Regional Scholarships (DSU) – Complete Guide & Regional Portals" },
      {
        name: "description",
        content: "Complete guide to Italian DSU regional scholarships for international students: cash stipends, 100% tuition waivers, ISEE Parificato rules, Bangladesh document checklist, and regional portals.",
      },
      { property: "og:title", content: "Italian Regional Scholarships (DSU) – Complete Guide" },
      { property: "og:description", content: "Learn how every admitted student can receive up to €8,500/year living stipend and 100% tuition waiver in Italy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(scholarshipsQuery),
  component: Page,
});

const fmt = (d: string | null) => (d ? new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "TBA");

const SCHOLARSHIP_TYPES = {
  dsu: { label: "Regional DSU", color: "emerald", icon: ShieldCheck, desc: "Need-based regional scholarships administered by Italian regional authorities" },
  tuition_waiver: { label: "University Tuition Waiver", color: "amber", icon: Coins, desc: "University-specific tuition reductions or exemptions" },
  merit: { label: "Merit-Based", color: "blue", icon: GraduationCap, desc: "Academic achievement-based scholarships" },
  other: { label: "Other Funding", color: "purple", icon: CreditCard, desc: "Other scholarships, grants, and exchange programme funding" },
} as const;

function inferScholarshipType(s: ScholarshipRow): keyof typeof SCHOLARSHIP_TYPES {
  const agency = s.agency.toLowerCase();
  const notes = (s.notes || "").toLowerCase();
  if (agency.includes("dsu") || agency.includes("ersu") || agency.includes("edu") || agency.includes("adisu") || agency.includes("ersu") || agency.includes("ards") || agency.includes("aliseo") || agency.includes("ersu") || agency.includes("opera")) return "dsu";
  if (notes.includes("merit") || notes.includes("excellence") || notes.includes("academic")) return "merit";
  return "dsu";
}

const ALL_REGIONS = Array.from(new Set(
  universities.map(u => u.region).filter(Boolean)
)).sort();

export function Page() {
  const { data } = useSuspenseQuery(scholarshipsQuery);
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [iseeEur, setIseeEur] = useState<number>(8500);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const estimatedStipend = useMemo(() => iseeEur <= 12000 ? 7800 : iseeEur <= 18000 ? 5200 : iseeEur <= 23000 ? 2800 : 0, [iseeEur]);
  const estimatedTuitionWaiver = useMemo(() => iseeEur <= 23000 ? "100% Free Tuition (€0)" : "Standard Bracket", [iseeEur]);

  const filtered = useMemo(() => {
    return data.filter((s) => {
      const type = inferScholarshipType(s);
      if (typeFilter !== "all" && type !== typeFilter) return false;
      if (regionFilter !== "all" && s.region !== regionFilter) return false;

      const qLower = q.toLowerCase();
      const matchAgency = s.agency.toLowerCase().includes(qLower);
      const matchRegion = s.region.toLowerCase().includes(qLower);
      const matchUni = s.university_slugs.some((slug) => (bySlug(slug)?.name || "").toLowerCase().includes(qLower));
      if (q && !(matchAgency || matchRegion || matchUni)) return false;

      // Status filter
      const { official: st } = getCallStatusDetail(s as unknown as CallRow);
      if (statusFilter !== "all" && st !== statusFilter) return false;

      return true;
    });
  }, [data, q, typeFilter, regionFilter, statusFilter]);

  const groupedByRegion = useMemo(() => {
    const map: Record<string, ScholarshipRow[]> = {};
    for (const s of filtered) {
      const region = s.region || "Unknown";
      if (!map[region]) map[region] = [];
      map[region].push(s);
    }
    return map;
  }, [filtered]);

  const regionOptions = useMemo(() => [
    ...new Set(filtered.map(s => s.region))
  ].sort(), [filtered]);

  const typeOptions = useMemo(() => [
    ...new Set(filtered.map(inferScholarshipType))
  ].sort(), [filtered]);

  const activeFilterCount = [typeFilter, regionFilter, statusFilter].filter(v => v !== "all").length + (q ? 1 : 0);

  return (
    <main className="min-h-screen bg-[#FBFBFD] pb-24">
      {/* PREMIUM CINEMATIC HEADER */}
      <section className="relative overflow-hidden bg-[#0B1623] pt-20 pb-32">
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          <div className="absolute -right-1/4 -top-1/4 h-[80%] w-full rounded-full bg-emerald-500/10 blur-[120px]" />
          <div className="absolute -left-1/4 bottom-0 h-[60%] w-full rounded-full bg-amber-500/5 blur-[100px]" />
        </div>

        <div className="container relative mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="inline-block mb-6 text-[10px] font-bold uppercase tracking-[0.3em] text-emerald-400 border border-emerald-400/30 px-3 py-1 rounded-full bg-emerald-400/5">
              Financial Support for Study in Italy
            </span>
            <h1 className="max-w-4xl font-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-[1.1]">
              Scholarships & <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-white to-amber-200">
                Regional DSU Grants.
              </span>
            </h1>
            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-slate-400 font-medium">
              Understand the difference between regional DSU grants, university tuition waivers, and merit-based awards.
              Explore verified regional portals, eligibility guidance, and document checklists for Italian scholarships.
            </p>
          </motion.div>

          {/* STATS TILES */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-16 grid gap-4 sm:grid-cols-4"
          >
            {[
              { label: "REGIONAL DSU AGENCIES", value: 21, icon: ShieldCheck, color: "text-emerald-400", sub: "Across 15 Italian regions" },
              { label: "UNIVERSITIES COVERED", value: 47, icon: Home, color: "text-amber-400", sub: "All Italian public universities" },
              { label: "MAX ANNUAL GRANT", value: "€8,500", icon: Coins, color: "text-emerald-400", sub: "Need-based cash stipend" },
              { label: "TUITION WAIVER", value: "100%", icon: CreditCard, color: "text-amber-400", sub: "Full tuition exemption" }
            ].map((stat, i) => (
              <div key={i} className="group relative rounded-3xl border border-white/10 bg-white/5 p-8 transition-all hover:bg-white/[0.07] hover:border-white/20">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] font-bold tracking-[0.2em] text-slate-500 uppercase">{stat.label}</span>
                  <stat.icon className={`h-4 w-4 ${stat.color} opacity-80 group-hover:scale-110 transition-transform`} />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-white tracking-tight tabular-nums">{stat.value}</span>
                  <span className="text-sm font-medium text-slate-500">{stat.sub}</span>
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto px-6 -mt-16 relative z-10 space-y-12">
        {/* DSU GRANT ESTIMATOR */}
        <section className="flex flex-col gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-100">
              <Coins className="h-5 w-5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-slate-900 flex items-center gap-2">
                Interactive DSU Grant Estimator
              </p>
              <p className="text-xs font-medium text-slate-400 mt-0.5">
                Slide your family ISEE Parificato to estimate your annual cash grant and tuition status
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400">
                Family ISEE Parificato (€)
              </label>
              <input
                type="range"
                min={0}
                max={26000}
                step={500}
                value={iseeEur}
                onChange={(e) => setIseeEur(Number(e.target.value))}
                aria-label="Family ISEE Parificato in EUR"
                className="w-full accent-emerald-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-semibold text-slate-500 tabular-nums mt-1">
                <span>€0 (Full Grant)</span>
                <span>€12,000 (Top Band)</span>
                <span>€23,000 (Cutoff)</span>
                <span>€26,000+</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 shrink-0 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-50 px-4 py-3 text-center">
                <p className="text-[11px] font-bold uppercase text-emerald-600">Annual Cash Grant</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900">€{estimatedStipend.toLocaleString()}</p>
              </div>
              <div className="rounded-2xl border border-amber-500/25 bg-amber-50 px-4 py-3 text-center">
                <p className="text-[11px] font-bold uppercase text-amber-600">Tuition Status</p>
                <p className="mt-1 text-sm font-extrabold text-slate-900">{estimatedTuitionWaiver}</p>
              </div>
            </div>
          </div>
        </section>

        {/* SCHOLARSHIP TYPE KEY */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
            Understanding Scholarship Types
          </h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {Object.entries(SCHOLARSHIP_TYPES).map(([key, config]) => {
              const Icon = config.icon;
              return (
                <div key={key} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 transition-all hover:border-primary/30 hover:bg-slate-50">
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${config.color}-50`}>
                      <Icon className={`h-5 w-5 ${config.color}-600`} />
                    </div>
                    <h4 className="font-bold text-slate-900">{config.label}</h4>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{config.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* FILTERS PANEL */}
        <section className="rounded-[2.5rem] border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-6 mb-10">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Discovery Filters</h2>
              <p className="text-sm font-medium text-slate-400 mt-1">Refine scholarships by type, region, and status</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                className="h-11 flex items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-bold uppercase tracking-widest text-slate-600 md:hidden transition-all active:scale-95"
              >
                <Filter className="h-3.5 w-3.5" />
                {mobileFiltersOpen ? "Hide" : `Filters${activeFilterCount ? ` (${activeFilterCount})` : ""}`}
              </button>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQ("");
                    setTypeFilter("all");
                    setRegionFilter("all");
                    setStatusFilter("all");
                  }}
                  className="h-11 rounded-xl bg-slate-50 px-5 text-xs font-bold uppercase tracking-widest text-slate-950 hover:bg-slate-100 transition-all active:scale-95"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-8">
            <div className="relative group">
              <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Search Scholarships</label>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 pointer-events-none group-focus-within:text-emerald-500 transition-colors" />
                <input
                  type="search"
                  className={`${fieldClass} pl-11 h-14 text-base font-medium`}
                  value={q}
                  onChange={(event) => setQ(event.target.value)}
                  placeholder="Agency, region, university..."
                />
              </div>
            </div>

            <div className={`${mobileFiltersOpen ? "grid" : "hidden md:grid"} grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4`}>
              <SelectField label="Type" value={typeFilter} onChange={setTypeFilter}>
                <option value="all">All Types</option>
                {Object.entries(SCHOLARSHIP_TYPES).map(([key, config]) => <option key={key} value={key}>{config.label}</option>)}
              </SelectField>
              <SelectField label="Region" value={regionFilter} onChange={setRegionFilter}>
                <option value="all">All Regions</option>
                {ALL_REGIONS.map((v) => <option key={v}>{v}</option>)}
              </SelectField>
              <SelectField label="Status" value={statusFilter} onChange={setStatusFilter}>
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="closing_soon">Closing Soon</option>
                <option value="opening_soon">Opening Soon</option>
                <option value="tba">TBA</option>
                <option value="closed">Ended</option>
              </SelectField>
            </div>
          </div>

          {/* TAB BAR */}
          <div className="mt-12 flex flex-wrap gap-2 p-1.5 bg-slate-50 rounded-2xl border border-slate-100">
            {(["all", ...Object.keys(SCHOLARSHIP_TYPES)] as const).map((key) => {
              const active = typeFilter === key;
              const count = key === "all" ? filtered.length : filtered.filter(s => inferScholarshipType(s) === key).length;
              const config = key === "all" ? { icon: LayoutGrid, color: "text-slate-600" } : SCHOLARSHIP_TYPES[key as keyof typeof SCHOLARSHIP_TYPES];
              const Icon = config.icon;

              const getTypeTabClassName = (active: boolean) => {
                return active ? "bg-white text-slate-950 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600";
              };
              const getTypeTabCountClassName = (active: boolean) => {
                return active ? "text-slate-900" : "text-slate-300";
              };
              const getTypeTabIconClassName = (active: boolean, color: string) => {
                return `h-3.5 w-3.5 ${active ? color : ""}`;
              };
              return (
                <button
                  key={key}
                  onClick={() => setTypeFilter(key as any)}
                  className="relative flex flex-1 min-w-[120px] items-center justify-center gap-2 h-11 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300"
                  style={{ backgroundColor: active ? "white" : "transparent", color: active ? "slate-950" : "slate-400", boxShadow: active ? "0 1px 3px rgba(0,0,0,0.1)" : "none", borderColor: active ? "#e2e8f0" : "transparent", borderWidth: active ? 1 : 0, borderStyle: active ? "solid" : "none" }}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? config.color : ""}`} />
                  <span className="truncate">{key === "all" ? "All Types" : SCHOLARSHIP_TYPES[key as keyof typeof SCHOLARSHIP_TYPES].label}</span>
                  <span className="tabular-nums">{active ? "text-slate-900" : "text-slate-300"} {count}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* RESULTS SUMMARY */}
        <div className="flex items-center gap-4 text-sm font-bold text-slate-400 uppercase tracking-widest px-2">
          <span>Results: {filtered.length}</span>
          <div className="h-px flex-1 bg-slate-200/60" />
          <span>{typeFilter === "all" ? "All Scholarships" : SCHOLARSHIP_TYPES[typeFilter as keyof typeof SCHOLARSHIP_TYPES].label}</span>
        </div>

        {/* REGIONAL DSU DISCOVERY */}
        <section className="space-y-12">
          {Object.entries(groupedByRegion).map(([region, scholarships]) => {
            const uniCount = new Set(scholarships.flatMap(s => s.university_slugs)).size;
            const config = { icon: MapPin, color: "text-emerald-600", bgColor: "bg-emerald-50", borderColor: "border-emerald-200" };
            const Icon = MapPin;

            return (
              <section key={region} className="scroll-mt-24 space-y-8">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200">
                      <Icon className="h-5 w-5 text-emerald-600" />
                    </div>
                    <h2 className="font-display text-3xl font-bold text-slate-900">{region}</h2>
                    <span className="text-slate-300 font-display text-2xl font-light">/</span>
                    <span className="text-sm font-bold text-slate-400 tabular-nums">{scholarships.length} scholarships</span>
                  </div>
                  <p className="text-sm font-medium text-slate-500 max-w-2xl">
                    {scholarships.length} regional scholarship agencies covering {uniCount} universities in {region}.
                    {region === "Lombardy" && " Note: Lombardy has multiple DSU agencies."}
                    {region === "Sicily" && " Note: Sicily has multiple DSU agencies."}
                  </p>
                </div>

                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {scholarships.map((s) => {
                    const type = inferScholarshipType(s);
                    const typeConfig = SCHOLARSHIP_TYPES[type];
                    const { official: st } = getCallStatusDetail(s as unknown as CallRow);
                    const left = daysLeft(s.close_date);

                    return (
                      <div key={s.id} className={`flex flex-col justify-between rounded-3xl border bg-white p-6 shadow-sm transition hover:shadow-md ${st === "closed" ? "opacity-60" : ""}`}>
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-display text-lg font-bold text-slate-900">{s.agency}</h3>
                              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">{s.region}</p>
                            </div>
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${typeConfig.color}-100 text-${typeConfig.color}-800 border-${typeConfig.color}-200`}>
                              {typeConfig.label}
                            </span>
                          </div>

                          <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-3 text-xs">
                            <div>
                              <p className="text-slate-400">Application Opens</p>
                              <p className="font-bold text-slate-900">{fmt(s.open_date)}</p>
                            </div>
                            <div>
                              <p className="text-slate-400">Deadline</p>
                              <p className="font-bold text-slate-900">{fmt(s.close_date)}</p>
                            </div>
                          </div>

                          {st === "open" && left !== null && (
                            <p className="mt-2 text-xs font-bold text-emerald-600">
                              🔥 {left} days left to submit online application
                            </p>
                          )}

                          <div className="mt-4">
                            <p className="text-xs font-semibold text-slate-400">Universities Covered:</p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {s.university_slugs.map((slug) => {
                                const uni = bySlug(slug);
                                return uni && (
                                  <Link
                                    key={slug}
                                    to="/universities/$slug"
                                    params={{ slug }}
                                    className="rounded-full bg-slate-50 border border-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 hover:border-emerald-200 transition"
                                  >
                                    {uni.name}
                                  </Link>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="mt-6 pt-4 border-t flex items-center justify-between">
                          <span className="text-[11px] text-slate-400">Max Grant: ~€7,800/yr</span>
                          {s.portal_url && (
                            <a
                              href={s.portal_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-white transition-all hover:bg-emerald-600 shadow-sm"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>Official Portal</span>
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </section>

        {/* SCHOLARSHIP BENEFITS */}
        <section className="rounded-[2.5rem] border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight mb-6 flex items-center gap-2">
            <Coins className="h-5 w-5 text-amber-500" />
            Scholarship Benefits
          </h2>
          <p className="text-slate-500 mb-6">
            DSU regional scholarships typically provide a combination of benefits. The exact package varies by region and agency.
            Always verify with the official agency portal for the current academic year.
          </p>
          <div className="grid gap-6 md:grid-cols-4">
            {[
              { icon: CreditCard, label: "Tuition Waiver", desc: "100% tuition fee exemption at public universities", color: "amber" },
              { icon: Coins, label: "Cash Stipend", desc: "Up to €8,500/year direct deposit (ISEE-based tiers)", color: "emerald" },
              { icon: Home, label: "Accommodation", desc: "Free or subsidized dormitory room (availability varies)", color: "blue" },
              { icon: BookOpen, label: "Meal Services", desc: "Free or subsidized meals at university canteens", color: "rose" },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.label} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 transition-all hover:border-primary/30 hover:bg-slate-50">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-{b.color}-50 mb-4">
                    <Icon className={`h-6 w-6 {b.color}-600`} />
                  </div>
                  <h3 className="font-bold text-slate-900">{b.label}</h3>
                  <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">{b.desc}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
            <strong>Important:</strong> Not every student receives every benefit. Cash stipend amounts depend on ISEE tier (in/out-of-town). Accommodation and meals depend on availability. Tuition waiver applies only to public university tuition fees.
          </div>
        </section>

        {/* ELIGIBILITY GUIDANCE */}
        <section className="rounded-[2.5rem] border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight mb-6 flex items-center gap-2">
            <User className="h-5 w-5 text-emerald-500" />
            Eligibility Guidance
          </h2>
          <p className="text-slate-500 mb-6">
            DSU scholarships are need-based, not merit-based. Eligibility is determined by the ISEE Parificato calculation for international students.
          </p>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: FileText, label: "Financial Eligibility", desc: "ISEE Parificato ≤ €25,000/year (varies by region). Based on family income, property, and bank balance from Bangladesh." },
              { icon: GraduationCap, label: "Academic Status", desc: "Must be enrolled or conditionally admitted to an Italian public university. No minimum CGPA required." },
              { icon: ShieldCheck, label: "Enrollment", desc: "Must be regularly enrolled in a Bachelor's, Master's, or PhD programme at a public university." },
              { icon: FileText, label: "Documentation", desc: "Family Certificate (FRC), Income Certificate, Property Deed/Valuation, Bank Balance (Dec 31) – all legalized." },
            ].map((e) => {
              const Icon = e.icon;
              return (
                <div key={e.label} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 transition-all hover:border-emerald-200 hover:bg-slate-50">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 mb-3">
                    <Icon className="h-5 w-5 text-emerald-600" />
                  </div>
                  <h3 className="font-bold text-slate-900">{e.label}</h3>
                  <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">{e.desc}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-sm">
            <strong>International Applicants:</strong> All documents must be legalized at the Ministry of Foreign Affairs (MOFA) in Bangladesh, translated into Italian, and legalized at the Italian Embassy/Consulate. Use an Italian CAF office to submit your ISEE Parificato application online.
          </div>
        </section>

        {/* APPLICATION PROCESS */}
        <section className="rounded-[2.5rem] border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight mb-6 flex items-center gap-2">
            <ArrowRight className="h-5 w-5 text-emerald-500" />
            Application Process
          </h2>
          <p className="text-slate-500 mb-6">
            The general application journey for DSU regional scholarships. Exact steps may vary by agency.
          </p>
          <div className="space-y-4">
            {[
              { step: "01", title: "Identify Your Region & Agency", desc: "Find your university's region to determine which DSU agency administers your scholarship." },
              { step: "02", title: "Read the Current Call", desc: "Visit the agency's official portal and download the current academic year's scholarship call (bando)." },
              { step: "03", title: "Check Eligibility", desc: "Verify ISEE Parificato threshold, enrollment status, and document requirements for your region." },
              { step: "04", title: "Prepare Documents", desc: "Gather Family Certificate (FRC), Income & Property Certificates, Bank Balance (Dec 31) – all legalized & translated." },
              { step: "05", title: "Submit Online", desc: "Apply through the agency's official portal or Italian CAF office by the deadline. Keep submission receipt." },
              { step: "06", title: "Monitor Results", desc: "Check the agency portal for ranking lists, document requests, and award notifications. Respond promptly to any requests." },
            ].map((s) => (
              <div key={s.step} className="flex items-start gap-4 p-4 rounded-2xl border border-slate-100 bg-slate-50/50 transition-all hover:border-emerald-200 hover:bg-slate-50">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 font-bold">{s.step}</div>
                <div>
                  <h3 className="font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            <strong>Note:</strong> Exact procedures, portals, and document requirements vary by regional agency. Always refer to the official agency website for the current academic year's bando.
          </div>
        </section>

        {/* DOCUMENT CHECKLIST */}
        <section className="rounded-[2.5rem] border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight mb-6 flex items-center gap-2">
            <FileText className="h-5 w-5 text-emerald-500" />
            The 4 Mandatory Documents for DSU Application
          </h2>
          <p className="text-slate-500 mb-6">
            These four documents are mandatory for every DSU agency in Italy (ER.GO, LazioDiSCo, EDISU, ESU, DSU Toscana, etc.).
          </p>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              { num: "1", title: "Family Certificate (FRC)", desc: "Official Family Registration Certificate showing your father, mother, and unmarried siblings." },
              { num: "2", title: "Income Certificate", desc: "Gross annual salary certificate or trade license profit certificate showing annual family income for the previous year." },
              { num: "3", title: "Property Valuation / Deed", desc: "Deed or valuation of family residential house with exact square meters, or registered house rent agreement if living on rent." },
              { num: "4", title: "Bank Balance (Dec 31)", desc: "Bank balance certificate for all adult family members showing bank balance specifically as of December 31." },
            ].map((d) => (
              <div key={d.num} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 transition-all hover:border-emerald-200 hover:bg-slate-50">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 mb-3">
                  <span className="text-2xl font-extrabold text-emerald-600">{d.num}</span>
                </div>
                <h3 className="font-bold text-slate-900">{d.title}</h3>
                <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">{d.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs">
            <p className="text-slate-500">
              ⚡ <strong>Process:</strong> Attest at MOFA → Translate to Italian → Legalize at Italian Embassy → Submit to Italian CAF office online.
            </p>
            <a
              href={`${BRAND.whatsappUrl}?text=${encodeURIComponent("Hello! I need help preparing my 4 DSU scholarship documents and ISEE Parificato.")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-emerald-600 hover:underline"
            >
              Ask Helpline on WhatsApp →
            </a>
          </div>
        </section>

        {/* DEADLINES & ACADEMIC CYCLES */}
        <section className="rounded-[2.5rem] border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight mb-6 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-emerald-500" />
            Scholarship Deadlines & Academic Cycles
          </h2>
          <p className="text-slate-500 mb-6">
            Scholarship application windows and university admission deadlines are not necessarily the same.
            Deadlines below are from the latest available cycle (2027/28). Always verify current dates on the official agency portal.
          </p>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((s) => {
              const { official: st } = getCallStatusDetail(s as unknown as CallRow);
              const left = daysLeft(s.close_date);

              return (
                <div key={s.id} className={`rounded-3xl border bg-white p-5 shadow-sm transition hover:shadow-md ${st === "closed" ? "opacity-60" : ""}`}>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <h3 className="font-bold text-slate-900">{s.agency}</h3>
                      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">{s.region}</p>
                    </div>
                    <StatusBadge status={st} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs mb-3">
                    <div>
                      <p className="text-slate-400">Opens</p>
                      <p className="font-bold text-slate-900">{fmt(s.open_date)}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">Closes</p>
                      <p className="font-bold text-slate-900">{fmt(s.close_date)}</p>
                    </div>
                  </div>
                  {st === "open" && left !== null && (
                    <p className="text-xs font-bold text-emerald-600 mb-2">🔥 {left} days left to submit</p>
                  )}
                  {s.portal_url && (
                    <a
                      href={s.portal_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-600"
                    >
                      Official Portal →
                    </a>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-sm">
            <strong>Academic Year Distinction:</strong> The dates above reflect the 2027/28 academic cycle. Always verify the current academic year's bando on the official agency portal. Scholarship deadlines are independent of university admission deadlines.
          </div>
        </section>

        {/* FINANCIAL TRANSPARENCY */}
        <section className="rounded-[2.5rem] border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight mb-6 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
            Financial Transparency & Trust
          </h2>
          <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
            <p>• Scholarships are subject to their own calls (bandi) and eligibility requirements.</p>
            <p>• Regional rules may differ — always verify with the specific agency.</p>
            <p>• Application does not guarantee selection; ranking lists determine awards.</p>
            <p>• Published benefit values may depend on the current academic year and available budget.</p>
            <p>• Official provider instructions take precedence where applicable.</p>
            <p>• Euro-Bangla does not award scholarships and does not control regional scholarship decisions.</p>
            <p>• No legal or financial guarantees are implied by this information.</p>
          </div>
        </section>

        {/* FOOTER NOTE */}
        <aside className="rounded-3xl bg-slate-900 p-8 text-slate-400 shadow-xl shadow-slate-950/10">
          <div className="flex flex-col md:flex-row gap-8 items-start">
            <div className="flex-1 space-y-4">
              <h4 className="text-white font-bold tracking-tight text-lg">Need Personalized Guidance?</h4>
              <p className="text-sm leading-relaxed">
                Our team provides step-by-step guidance for DSU scholarship applications, ISEE Parificato preparation,
                and document legalization through our verified Italian CAF partners.
              </p>
            </div>
            <div className="w-full md:w-px h-px md:h-24 bg-white/10" />
            <div className="flex-1 space-y-4">
              <h4 className="text-white font-bold tracking-tight text-lg">Contact</h4>
              <p className="text-sm leading-relaxed mb-4">
                WhatsApp: <a href={BRAND.whatsappUrl} className="text-emerald-400 hover:text-emerald-300 underline">Euro-Bangla Helpline</a>
              </p>
              <a href="/consultation" className="inline-flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-[0.2em] hover:text-emerald-300 transition-colors">
                Book Free Consultation <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}

const fieldClass =
  "min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/20 focus-visible:border-emerald-500 transition-all appearance-none";

function SelectField({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative group">
      <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400 ml-1">
        {label}
      </label>
      <div className="relative">
        <select
          aria-label={label}
          className={fieldClass}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          {children}
        </select>
        <X className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none group-hover:text-slate-600 transition-colors" />
      </div>
    </div>
  );
}

import { LayoutGrid } from "@/components/Icons";
import { motion } from "motion/react";