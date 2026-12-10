import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { callsQuery, callsSyncMetaQuery } from "@/lib/calls";
import { mergeDeadlineOverrides } from "@/lib/deadlines-merge";
import { cmsConfigQuery, DEFAULT_CMS_CONFIG } from "@/lib/cms-store";
import { fullCmsQuery } from "@/lib/admin-cms";
import {
  classifyDeadline,
  deadlineInstant,
  DEADLINE_CATEGORIES,
  DEADLINE_CATEGORY_LABEL,
  formatDeadlineDate,
  isClosingSoon,
  parseFee,
  sortCalls,
  type CallRow,
  type DeadlineCategory,
} from "@/lib/deadlines";
import { CallCard } from "@/components/CallCard";
import { DeadlineCountdownCard } from "@/components/DeadlineCountdownCard";
import { bySlug, universities } from "@/data/universities";
import { motion, AnimatePresence } from "motion/react";
import {
  Calendar,
  BookOpen,
  Zap,
  CheckCircle2,
  Search,
  Filter,
  RotateCcw,
  LayoutGrid,
  ChevronDown,
  ArrowRight
} from "@/components/Icons";

export const Route = createFileRoute("/deadlines")({
  head: () => ({
    meta: [
      { title: "Italian University Application Deadlines | Euro-Bangla" },
      {
        name: "description",
        content:
          "Explore Italian university application calls, opening dates, deadlines, fees and official application portals. Filter by university, degree, city and region.",
      },
      { property: "og:title", content: "Italian University Application Deadlines | Euro-Bangla" },
      { property: "og:type", content: "website" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(callsQuery),
      context.queryClient.ensureQueryData(callsSyncMetaQuery),
    ]);
  },
  component: Page,
});

const fieldClass =
  "min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/20 focus-visible:border-amber-500 transition-all appearance-none";

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const SECTION_DESCRIPTIONS: Record<DeadlineCategory, string> = {
  closing_soon: "Active calls closing within the next 15 calendar days.",
  open: "Active calls currently open with more than 15 days remaining.",
  opening_soon: "Verified calls with a future opening date.",
  tba: "Calls whose official dates are not yet published or verified.",
  closed: "Calls whose verified closing date has passed.",
};

const CATEGORY_CONFIG: Record<DeadlineCategory, { icon: React.ComponentType<{ className?: string }>; color: string; bgColor: string; borderColor: string }> = {
  closing_soon: { icon: Calendar, color: "text-amber-600", bgColor: "bg-amber-50", borderColor: "border-amber-200" },
  open: { icon: BookOpen, color: "text-emerald-600", bgColor: "bg-emerald-50", borderColor: "border-emerald-200" },
  opening_soon: { icon: Zap, color: "text-sky-600", bgColor: "bg-sky-50", borderColor: "border-sky-200" },
  tba: { icon: Calendar, color: "text-slate-500", bgColor: "bg-slate-50", borderColor: "border-slate-200" },
  closed: { icon: CheckCircle2, color: "text-slate-400", bgColor: "bg-slate-50/50", borderColor: "border-slate-100" },
};

function roundOf(call: CallRow): string {
  const match = call.call_name.match(/(?:round|call|phase|intake|session)\s*(\d+)|\b(\d+)(?:st|nd|rd|th)\s*(?:round|call)/i);
  return match ? "Round " + (match[1] || match[2]) : "Unspecified";
}

function timestamp(value: string | null | undefined): string {
  if (!value || !Number.isFinite(Date.parse(value))) return "Not recorded";
  return (
    new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" }).format(
      new Date(value),
    ) + " (Dhaka)"
  );
}

function SelectField({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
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
        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none group-hover:text-slate-600 transition-colors" />
      </div>
    </div>
  );
}

function SectionCallsGrid({
  calls,
  grouped,
  now,
}: {
  calls: CallRow[];
  grouped: boolean;
  now: Date;
}) {
  if (!grouped) {
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {calls.map((call) => (
          <CallCard key={call.id} call={call} showUni now={now} />
        ))}
      </div>
    );
  }

  const byUniversity = new Map<string, { name: string; calls: CallRow[] }>();
  for (const call of calls) {
    const existing = byUniversity.get(call.university_slug);
    const name = call.university_name || bySlug(call.university_slug)?.name || call.university_slug;
    if (existing) existing.calls.push(call);
    else byUniversity.set(call.university_slug, { name, calls: [call] });
  }

  return (
    <div className="space-y-10">
      {[...byUniversity.entries()].map(([slug, group]) => (
        <div key={slug} className="space-y-6">
          <div className="flex items-center gap-4">
            <h3 className="font-display text-xl font-bold text-slate-900">{group.name}</h3>
            <div className="h-px flex-1 bg-slate-100" />
            <span className="rounded-full bg-slate-50 border border-slate-100 px-3 py-1 text-xs font-bold text-slate-500 tabular-nums">
              {group.calls.length} {group.calls.length === 1 ? "call" : "calls"}
            </span>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {group.calls.map((call) => (
              <CallCard key={call.id} call={call} showUni={false} now={now} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Page() {
  const { data } = useSuspenseQuery(callsQuery);
  const { data: syncMeta, isFetching: metaFetching, refetch: refreshMeta } = useQuery(callsSyncMetaQuery);
  const { isFetching, refetch: refreshCalls } = useQuery(callsQuery);
  const { data: cmsData } = useQuery(cmsConfigQuery);
  const cms = cmsData ?? DEFAULT_CMS_CONFIG;
  const { data: fullCms } = useQuery(fullCmsQuery);

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const [category, setCategory] = useState<DeadlineCategory | "all">("all");
  const [search, setSearch] = useState("");
  const [degree, setDegree] = useState("all");
  const [university, setUniversity] = useState("all");
  const [region, setRegion] = useState("all");
  const [city, setCity] = useState("all");
  const [round, setRound] = useState("all");
  const [fee, setFee] = useState("all");
  const [groupByUni, setGroupByUni] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const allCalls = useMemo(() => {
    const custom: CallRow[] = (cms.customDeadlines || []).map((item) => ({
      id: "cms-" + item.id,
      university_slug:
        universities.find((uni) => normalize(uni.name) === normalize(item.university))?.slug ??
        normalize(item.university).replace(/ /g, "-"),
      university_name: item.university,
      call_name: item.programme,
      level: item.degreeLevel || "Master",
      open_date: null,
      close_date: item.deadlineDate || null,
      deadline_str: item.deadlineDate || null,
      fee: item.applicationFee || null,
      portal_url: null,
      status: item.status === "Closed" ? "closed" : null,
      notes: [item.intake, item.region, item.notes].filter(Boolean).join(" · ") || null,
    }));
    return mergeDeadlineOverrides(data || [], custom);
  }, [cms.customDeadlines, data]);

  const universityOptions = useMemo(
    () =>
      [
        ...new Map(
          allCalls.map((call) => [
            call.university_slug,
            call.university_name || bySlug(call.university_slug)?.name || call.university_slug,
          ]),
        ).entries(),
      ].sort((a, b) => a[1].localeCompare(b[1])),
    [allCalls],
  );
  const regions = useMemo(
    () =>
      [
        ...new Set(
          allCalls.map((call) => bySlug(call.university_slug)?.region).filter((value): value is string => Boolean(value)),
        ),
      ].sort(),
    [allCalls],
  );
  const cities = useMemo(
    () =>
      [
        ...new Set(
          allCalls
            .map((call) => bySlug(call.university_slug))
            .filter((uni) => uni && (region === "all" || uni.region === region))
            .map((uni) => uni!.city),
        ),
      ].sort(),
    [allCalls, region],
  );
  const rounds = useMemo(
    () => [...new Set(allCalls.map(roundOf))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [allCalls],
  );

  const matchingCalls = useMemo(
    () =>
      allCalls.filter((call) => {
        if (call.hidden) return false;
        const uni = bySlug(call.university_slug);
        const text = [call.university_name, uni?.name, uni?.city, uni?.region, call.call_name, call.level, call.notes]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (search.trim() && !text.includes(search.trim().toLowerCase())) return false;
        if (university !== "all" && call.university_slug !== university) return false;
        if (region !== "all" && uni?.region !== region) return false;
        if (city !== "all" && uni?.city !== city) return false;
        if (round !== "all" && roundOf(call) !== round) return false;
        const level = call.level.toLowerCase();
        if (degree === "bachelor" && !/bachelor|undergraduate|first cycle/.test(level)) return false;
        if (degree === "master" && !/master|postgraduate|second cycle/.test(level)) return false;
        if (degree === "phd" && !/phd|ph\.d|doctor/.test(level + " " + call.call_name.toLowerCase())) return false;
        const parsed = parseFee(call.fee);
        if (fee === "free" && !parsed.isFree) return false;
        if (fee === "paid" && (!Number.isFinite(parsed.numFee) || parsed.numFee <= 0)) return false;
        if (fee === "unknown" && Number.isFinite(parsed.numFee)) return false;
        return true;
      }),
    [allCalls, search, university, region, city, round, degree, fee],
  );

  const groupedByCategory = useMemo(() => {
    const map = {} as Record<DeadlineCategory, CallRow[]>;
    for (const key of DEADLINE_CATEGORIES) {
      map[key] = sortCalls(
        matchingCalls.filter((call) => classifyDeadline(call, now) === key),
        now,
      );
    }
    return map;
  }, [matchingCalls, now]);

  const counts = useMemo(
    () =>
      Object.fromEntries(DEADLINE_CATEGORIES.map((key) => [key, groupedByCategory[key].length])) as Record<
        DeadlineCategory,
        number
      >,
    [groupedByCategory],
  );

  const visible = useMemo(
    () =>
      category === "all"
        ? sortCalls(matchingCalls, now)
        : groupedByCategory[category],
    [matchingCalls, groupedByCategory, category, now],
  );

  const activeFilterCount = [degree, university, region, city, round, fee].filter((v) => v !== "all").length + (search.trim() ? 1 : 0);
  const busy = isFetching || metaFetching;
  const reset = () => {
    setSearch("");
    setDegree("all");
    setUniversity("all");
    setRegion("all");
    setCity("all");
    setRound("all");
    setFee("all");
    setCategory("all");
  };

  const sourceLabels: Record<string, string> = {
    d1: "Synced D1 database",
    live: "Live official intake registry",
    snapshot: "Verified bundled snapshot",
    legacy: "Registry or bundled snapshot",
  };
  const source = sourceLabels[syncMeta?.source || ""] || "Registry Source";

  return (
    <main className="min-h-screen bg-[#FBFBFD] pb-24">
      {/* PREMIUM CINEMATIC HEADER */}
      <section className="relative overflow-hidden bg-[#0B1623] pt-20 pb-32">
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          <div className="absolute -right-1/4 -top-1/4 h-[80%] w-full rounded-full bg-cyan-500/10 blur-[120px]" />
          <div className="absolute -left-1/4 bottom-0 h-[60%] w-full rounded-full bg-amber-500/5 blur-[100px]" />
        </div>

        <div className="container relative mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="inline-block mb-6 text-[10px] font-bold uppercase tracking-[0.3em] text-cyan-400 border border-cyan-400/30 px-3 py-1 rounded-full bg-cyan-400/5">
              Live Admission Tracker
            </span>
            <h1 className="max-w-4xl font-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-[1.1]">
              Italian Universities <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-amber-200">
                Application Calendar.
              </span>
            </h1>
            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-slate-400 font-medium">
              Real-time monitoring of application windows across 90+ Italian universities.
              Verified opening dates, deadlines, and direct portal access.
            </p>
          </motion.div>

          {/* STATS TILES */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-16 grid gap-4 sm:grid-cols-3"
          >
            {[
              { label: "CLOSING SOON", value: groupedByCategory.closing_soon.length, icon: Calendar, color: "text-amber-400", sub: "Next 15 days" },
              { label: "OPEN CALLS", value: counts.open + counts.closing_soon, icon: BookOpen, color: "text-emerald-400", sub: "Active now" },
              { label: "UNIVERSITIES", value: universityOptions.length, icon: Zap, color: "text-sky-400", sub: "With dated calls" }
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
        {/* SYNC STATUS & TOOLS */}
        <section className="flex flex-col gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 border border-slate-100">
              <RotateCcw className={`h-5 w-5 text-slate-400 ${busy ? "animate-spin" : ""}`} />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-slate-900 flex items-center gap-2">
                {allCalls.length} Official Application Rounds
                {busy && <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />}
              </p>
              <p className="text-xs font-medium text-slate-400 mt-0.5">
                {source} · Last check {timestamp(syncMeta?.fetchedAt)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setGroupByUni((prev) => !prev)}
              className={`inline-flex items-center gap-2 h-11 rounded-xl border px-5 text-xs font-bold uppercase tracking-wider transition-all ${
                groupByUni
                  ? "border-slate-950 bg-slate-950 text-white shadow-lg shadow-slate-950/20"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              {groupByUni ? "Grouped" : "Group by Uni"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => { void Promise.all([refreshCalls(), refreshMeta()]); }}
              className="h-11 rounded-xl border border-slate-200 bg-white px-6 text-xs font-bold uppercase tracking-wider text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
            >
              {busy ? "Updating..." : "Refresh"}
            </button>
          </div>
        </section>

        {/* FEATURED COUNTDOWN */}
        {groupedByCategory.closing_soon.length > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <DeadlineCountdownCard calls={groupedByCategory.closing_soon} hideAllLink />
          </motion.div>
        )}

        {/* FILTERS PANEL */}
        <section className="rounded-[2.5rem] border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-6 mb-10">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Discovery Filters</h2>
              <p className="text-sm font-medium text-slate-400 mt-1">Refine application rounds by criteria</p>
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
                  onClick={reset}
                  className="h-11 rounded-xl bg-slate-50 px-5 text-xs font-bold uppercase tracking-widest text-slate-950 hover:bg-slate-100 transition-all active:scale-95"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-8">
            <div className="relative group">
              <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Search Database</label>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 pointer-events-none group-focus-within:text-amber-500 transition-colors" />
                <input
                  type="search"
                  className={`${fieldClass} pl-11 h-14 text-base font-medium`}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="University, major, city..."
                />
              </div>
            </div>

            <div className={`${mobileFiltersOpen ? "grid" : "hidden md:grid"} grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6`}>
              <SelectField label="Degree" value={degree} onChange={setDegree}>
                <option value="all">All Degrees</option>
                <option value="bachelor">Bachelor</option>
                <option value="master">Master</option>
                <option value="phd">PhD</option>
              </SelectField>
              <SelectField label="University" value={university} onChange={setUniversity}>
                <option value="all">All Universities</option>
                {universityOptions.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
              </SelectField>
              <SelectField label="Region" value={region} onChange={(v) => { setRegion(v); setCity("all"); }}>
                <option value="all">All Regions</option>
                {regions.map((v) => <option key={v}>{v}</option>)}
              </SelectField>
              <SelectField label="City" value={city} onChange={setCity}>
                <option value="all">All Cities</option>
                {cities.map((v) => <option key={v}>{v}</option>)}
              </SelectField>
              <SelectField label="Intake" value={round} onChange={setRound}>
                <option value="all">All Rounds</option>
                {rounds.map((v) => <option key={v}>{v}</option>)}
              </SelectField>
              <SelectField label="Application Fee" value={fee} onChange={setFee}>
                <option value="all">Any Fee</option>
                <option value="free">Free Only</option>
                <option value="paid">Published Fee</option>
                <option value="unknown">Not Published</option>
              </SelectField>
            </div>
          </div>

          {/* TAB BAR */}
          <div className="mt-12 flex flex-wrap gap-2 p-1.5 bg-slate-50 rounded-2xl border border-slate-100">
            {(["all", ...DEADLINE_CATEGORIES] as const).map((key) => {
              const active = category === key;
              const count = key === "all" ? matchingCalls.length : counts[key];
              const config = key === "all" ? { icon: LayoutGrid, color: "text-slate-600" } : CATEGORY_CONFIG[key];
              const Icon = config.icon;

              return (
                <button
                  key={key}
                  onClick={() => setCategory(key)}
                  className={`relative flex flex-1 min-w-[120px] items-center justify-center gap-2 h-11 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 ${
                    active
                      ? "bg-white text-slate-950 shadow-sm border border-slate-200"
                      : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? config.color : ""}`} />
                  <span className="truncate">{key === "all" ? "Explore All" : DEADLINE_CATEGORY_LABEL[key]}</span>
                  <span className={`tabular-nums ${active ? "text-slate-900" : "text-slate-300"}`}>{count}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* RESULTS SUMMARY */}
        <div className="flex items-center gap-4 text-sm font-bold text-slate-400 uppercase tracking-widest px-2">
          <span>Results: {visible.length}</span>
          <div className="h-px flex-1 bg-slate-200/60" />
          <span>{category === "all" ? "Master Database" : DEADLINE_CATEGORY_LABEL[category]}</span>
        </div>

        {/* GRID CONTENT */}
        <AnimatePresence mode="wait">
          <motion.div
            key={category + groupByUni}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            {category === "all" ? (
              <div className="space-y-16">
                {DEADLINE_CATEGORIES.map((sectionKey) => {
                  const sectionCalls = groupedByCategory[sectionKey];
                  if (sectionCalls.length === 0) return null;

                  const uniCount = new Set(sectionCalls.map((c) => c.university_slug)).size;
                  const config = CATEGORY_CONFIG[sectionKey];
                  const Icon = config.icon;

                  return (
                    <section key={sectionKey} className="scroll-mt-24 space-y-8">
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-3">
                          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${config.bgColor} border ${config.borderColor}`}>
                            <Icon className={`h-5 w-5 ${config.color}`} />
                          </div>
                          <h2 className="font-display text-3xl font-bold text-slate-900">{DEADLINE_CATEGORY_LABEL[sectionKey]}</h2>
                          <span className="text-slate-300 font-display text-2xl font-light">/</span>
                          <span className="text-sm font-bold text-slate-400 tabular-nums">{sectionCalls.length}</span>
                        </div>
                        <p className="text-sm font-medium text-slate-500 max-w-256">{SECTION_DESCRIPTIONS[sectionKey]}</p>
                      </div>

                      <SectionCallsGrid calls={sectionCalls} grouped={groupByUni} now={now} />
                    </section>
                  );
                })}
              </div>
            ) : visible.length > 0 ? (
              <SectionCallsGrid calls={visible} grouped={groupByUni} now={now} />
            ) : (
              <section className="rounded-[2.5rem] border-2 border-dashed border-slate-200 bg-white py-24 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 mb-6">
                  <Search className="h-6 w-6 text-slate-300" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">No application rounds found</h2>
                <p className="mx-auto mt-2 max-w-md text-sm font-medium text-slate-400">
                  Try adjusting your filters or search keywords to find more opportunities.
                  Dates still to be announced appear under TBA.
                </p>
                <button
                  type="button"
                  onClick={reset}
                  className="mt-8 inline-flex items-center gap-2 h-12 rounded-xl bg-slate-950 px-8 text-xs font-bold uppercase tracking-widest text-white shadow-xl shadow-slate-950/20 hover:bg-slate-800 transition-all active:scale-95"
                >
                  Clear all filters
                </button>
              </section>
            )}
          </motion.div>
        </AnimatePresence>

        {/* FOOTER NOTE */}
        <aside className="rounded-3xl bg-slate-900 p-8 text-slate-400 shadow-xl shadow-slate-950/10">
          <div className="flex flex-col md:flex-row gap-8 items-start">
            <div className="flex-1 space-y-4">
              <h4 className="text-white font-bold tracking-tight text-lg">Understanding the Calendar</h4>
              <p className="text-sm leading-relaxed">
                The tracking system monitors official university portals in real-time. Closing Soon includes calls with verified deadlines within 15 days.
                Dates are based on Europe/Rome time (CET/CEST). Always verify exact cutoff times and local requirements on the official
                University admission portal before finalizing your application.
              </p>
            </div>
            <div className="w-full md:w-px h-px md:h-24 bg-white/10" />
            <div className="flex-1 space-y-4">
              <h4 className="text-white font-bold tracking-tight text-lg">Need Assistance?</h4>
              <p className="text-sm leading-relaxed mb-4">
                Our team provides guidance for degree programmes across all regions of Italy.
              </p>
              <a href="https://eurobangla.edu/contact" className="inline-flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-[0.2em] hover:text-amber-300 transition-colors">
                Contact Advisors <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}