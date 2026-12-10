import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { callsQuery, callsSyncMetaQuery } from "@/lib/calls";
import { mergeDeadlineOverrides } from "@/lib/deadlines-merge";
import { cmsConfigQuery, DEFAULT_CMS_CONFIG } from "@/lib/cms-store";
import {
  classifyDeadline,
  DEADLINE_CATEGORIES,
  DEADLINE_CATEGORY_LABEL,
  parseFee,
  resolveCanonicalUniversitySlug,
  sortCalls,
  type CallRow,
  type DeadlineCategory,
} from "@/lib/deadlines";
import { EDITORIAL_IMAGES } from "@/data/editorial-assets";
import { CallCard } from "@/components/CallCard";
import { DeadlineCountdownCard } from "@/components/DeadlineCountdownCard";
import { bySlug, universities } from "@/data/universities";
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
  X,
} from "@/components/Icons";

export const Route = createFileRoute("/deadlines")({
  head: () => ({
    meta: [
      { title: "Italian University Application Deadlines | Euro-Bangla" },
      {
        name: "description",
        content:
          "Track Italian university application rounds across five statuses: Closing Soon (within 15 days), Opened, Opening Soon, TBA, and Ended.",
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
  "min-h-[42px] w-full rounded-xl border border-[#111827]/12 bg-[var(--background)] px-3.5 text-xs sm:text-sm text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D96B27]/40 transition-colors appearance-none";

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const SECTION_DESCRIPTIONS: Record<DeadlineCategory, string> = {
  closing_soon: "Active rounds closing within the next 15 days (Europe/Rome deadline).",
  open: "Active rounds currently opened with more than 15 days remaining.",
  opening_soon: "Verified rounds with an upcoming future opening date.",
  tba: "Rounds whose official opening or closing dates are not yet published.",
  closed: "Rounds whose verified closing date has passed.",
};

const CATEGORY_CONFIG: Record<
  DeadlineCategory,
  { icon: React.ComponentType<{ className?: string }>; color: string; pillCls: string }
> = {
  closing_soon: { icon: Calendar, color: "text-amber-700", pillCls: "bg-amber-50 border-amber-200 text-amber-800" },
  open: { icon: BookOpen, color: "text-emerald-700", pillCls: "bg-emerald-50 border-emerald-200 text-emerald-800" },
  opening_soon: { icon: Zap, color: "text-sky-700", pillCls: "bg-sky-50 border-sky-200 text-sky-800" },
  tba: { icon: Calendar, color: "text-slate-600", pillCls: "bg-slate-50 border-slate-200 text-slate-700" },
  closed: { icon: CheckCircle2, color: "text-slate-500", pillCls: "bg-slate-50 border-slate-200 text-slate-600" },
};

function roundOf(call: CallRow): string {
  const match = call.call_name.match(
    /(?:round|call|phase|intake|session)\s*(\d+)|\b(\d+)(?:st|nd|rd|th)\s*(?:round|call)/i
  );
  return match ? "Round " + (match[1] || match[2]) : "Unspecified";
}

function formatSyncTimestamp(value: string | null | undefined): string {
  if (!value || !Number.isFinite(Date.parse(value))) return "Not recorded";
  return (
    new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Dhaka",
    }).format(new Date(value)) + " (Dhaka)"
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
    <div className="relative">
      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#4B5563]">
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
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4B5563]" />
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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {calls.map((call) => (
          <CallCard key={call.id} call={call} showUni now={now} />
        ))}
      </div>
    );
  }

  const byUniversity = new Map<string, { name: string; calls: CallRow[] }>();
  for (const call of calls) {
    const canonicalSlug = resolveCanonicalUniversitySlug(call.university_slug);
    const existing = byUniversity.get(canonicalSlug);
    const name = bySlug(canonicalSlug)?.name || call.university_name || canonicalSlug;
    if (existing) existing.calls.push(call);
    else byUniversity.set(canonicalSlug, { name, calls: [call] });
  }

  return (
    <div className="space-y-8">
      {[...byUniversity.entries()].map(([slug, group]) => (
        <div key={slug} className="space-y-4">
          <div className="flex items-center gap-3">
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#111827]">
              {group.name}
            </h3>
            <div className="h-px flex-1 bg-[#111827]/10" />
            <span className="rounded-full border border-[#111827]/12 bg-[var(--surface)] px-3 py-1 text-xs font-bold text-[#4B5563] tabular-nums">
              {group.calls.length} {group.calls.length === 1 ? "round" : "rounds"}
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
          allCalls.map((call) => {
            const canonical = resolveCanonicalUniversitySlug(call.university_slug);
            return [
              canonical,
              bySlug(canonical)?.name || call.university_name || canonical,
            ] as const;
          })
        ).entries(),
      ].sort((a, b) => a[1].localeCompare(b[1])),
    [allCalls]
  );

  const regions = useMemo(
    () =>
      [
        ...new Set(
          allCalls
            .map((call) => bySlug(resolveCanonicalUniversitySlug(call.university_slug))?.region)
            .filter((value): value is string => Boolean(value))
        ),
      ].sort(),
    [allCalls]
  );

  const cities = useMemo(
    () =>
      [
        ...new Set(
          allCalls
            .map((call) => bySlug(resolveCanonicalUniversitySlug(call.university_slug)))
            .filter((uni) => uni && (region === "all" || uni.region === region))
            .map((uni) => uni!.city)
        ),
      ].sort(),
    [allCalls, region]
  );

  const rounds = useMemo(
    () => [...new Set(allCalls.map(roundOf))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [allCalls]
  );

  const matchingCalls = useMemo(
    () =>
      allCalls.filter((call) => {
        if (call.hidden) return false;
        const canonical = resolveCanonicalUniversitySlug(call.university_slug);
        const uni = bySlug(canonical);
        const text = [
          call.university_name,
          call.university_slug,
          canonical,
          uni?.name,
          uni?.city,
          uni?.region,
          call.call_name,
          call.level,
          call.notes,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (search.trim() && !text.includes(search.trim().toLowerCase())) return false;
        if (university !== "all" && canonical !== university) return false;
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
    [allCalls, search, university, region, city, round, degree, fee]
  );

  const groupedByCategory = useMemo(() => {
    const map = {} as Record<DeadlineCategory, CallRow[]>;
    for (const key of DEADLINE_CATEGORIES) {
      map[key] = sortCalls(
        matchingCalls.filter((call) => classifyDeadline(call, now) === key),
        now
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
    [groupedByCategory]
  );

  const visible = useMemo(
    () => (category === "all" ? sortCalls(matchingCalls, now) : groupedByCategory[category]),
    [matchingCalls, groupedByCategory, category, now]
  );

  const activeFilterCount =
    [degree, university, region, city, round, fee].filter((v) => v !== "all").length +
    (search.trim() ? 1 : 0) +
    (category !== "all" ? 1 : 0);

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
    live: "Live intake registry",
    snapshot: "Verified bundled snapshot",
    legacy: "Registry or bundled snapshot",
  };
  const source = sourceLabels[syncMeta?.source || ""] || "Registry source";

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] pb-24">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12 space-y-8">
        {/* A. EDITORIAL HEADER (never hidden at opacity: 0) */}
        <section className="grid overflow-hidden rounded-3xl border border-[#111827]/10 bg-[var(--surface)] shadow-sm lg:grid-cols-12">
          <div className="flex flex-col justify-center p-6 sm:p-9 lg:col-span-7">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#D96B27]/25 bg-[#D96B27]/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#D96B27]">
              <Calendar className="h-3.5 w-3.5" />
              <span>Admission Rounds · A.Y. 2026/27</span>
            </span>

            <h1 className="mt-3.5 font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#111827] leading-[1.08]">
              Italian University Application Deadlines
            </h1>

            <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed max-w-2xl">
              Track {allCalls.length} verified application rounds across {universityOptions.length} institutions (covering{" "}
              {universities.length} directory universities). Closing Soon countdowns start exactly 15 days before closing.
            </p>

            {/* Accurate separate metrics */}
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-[#111827]/8 pt-5">
              <div>
                <p className="font-display text-xl sm:text-2xl font-extrabold text-amber-700 tabular-nums">
                  {counts.closing_soon}
                </p>
                <p className="text-[11px] font-bold text-[#4B5563]">Closing Soon (≤15d)</p>
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-extrabold text-emerald-700 tabular-nums">
                  {counts.open}
                </p>
                <p className="text-[11px] font-bold text-[#4B5563]">Opened</p>
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-extrabold text-[#111827] tabular-nums">
                  {universityOptions.length}
                </p>
                <p className="text-[11px] font-bold text-[#4B5563]">Universities in Feed</p>
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-extrabold text-[#111827] tabular-nums">
                  {allCalls.length}
                </p>
                <p className="text-[11px] font-bold text-[#4B5563]">Application Rounds</p>
              </div>
            </div>
          </div>

          <div className="relative min-h-[220px] lg:col-span-5 bg-[#F3F0EA]">
            <img
              src={EDITORIAL_IMAGES.applicationDeadlines.src}
              srcSet={EDITORIAL_IMAGES.applicationDeadlines.srcSet}
              sizes="(max-width: 1024px) 100vw, 480px"
              width={EDITORIAL_IMAGES.applicationDeadlines.width}
              height={EDITORIAL_IMAGES.applicationDeadlines.height}
              alt={EDITORIAL_IMAGES.applicationDeadlines.alt}
              className="h-full w-full object-cover"
            />
          </div>
        </section>

        {/* SYNC STATUS & TOOLS BAR */}
        <section className="flex flex-col gap-4 rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-4 sm:p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--background)] border border-[#111827]/10">
              <RotateCcw className={`h-4 w-4 text-[#4B5563] ${busy ? "animate-spin" : ""}`} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#111827]">
                {allCalls.length} Application Rounds · {universityOptions.length} Universities
              </p>
              <p className="text-xs text-[#4B5563]">
                {source} · Last check: {formatSyncTimestamp(syncMeta?.fetchedAt)}
                {syncMeta?.lastAttemptStatus === "error" && syncMeta.lastAttemptError
                  ? ` · Sync warning: ${syncMeta.lastAttemptError}`
                  : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setGroupByUni((prev) => !prev)}
              aria-pressed={groupByUni}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-4 text-xs font-bold transition-colors cursor-pointer ${
                groupByUni
                  ? "border-[#111827] bg-[#111827] text-white"
                  : "border-[#111827]/15 bg-[var(--background)] text-[#111827] hover:border-[#D96B27]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>{groupByUni ? "Grouped by University" : "Group by University"}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                void Promise.all([refreshCalls(), refreshMeta()]);
              }}
              className="min-h-[40px] rounded-xl border border-[#111827]/15 bg-[var(--background)] px-4 text-xs font-bold text-[#111827] hover:border-[#D96B27] disabled:opacity-50 cursor-pointer"
            >
              {busy ? "Updating…" : "Refresh"}
            </button>
          </div>
        </section>

        {/* B. 15-DAY CLOSING SOON COUNTDOWN */}
        {groupedByCategory.closing_soon.length > 0 && (
          <DeadlineCountdownCard calls={groupedByCategory.closing_soon} hideAllLink />
        )}

        {/* C. FIVE-STATE NAVIGATION & FILTERS */}
        <section
          aria-label="Deadline filters"
          className="rounded-2xl border border-[#111827]/10 bg-[var(--surface)] p-4 sm:p-6 space-y-5"
        >
          {/* 5 Status Tabs + Explore All (mobile-safe grid, zero clipped labels) */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap">
            {(["all", ...DEADLINE_CATEGORIES] as const).map((key) => {
              const active = category === key;
              const count = key === "all" ? matchingCalls.length : counts[key];
              const config = key === "all" ? { icon: LayoutGrid, color: "text-[#111827]" } : CATEGORY_CONFIG[key];
              const Icon = config.icon;
              const label = key === "all" ? "All Rounds" : DEADLINE_CATEGORY_LABEL[key];

              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(key)}
                  className={`flex min-h-[42px] lg:flex-1 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? "border-[#111827] bg-[#111827] text-white"
                      : "border-[#111827]/10 bg-[var(--background)] text-[#111827] hover:border-[#D96B27]/50"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-white" : config.color}`} />
                    <span className="truncate">{label}</span>
                  </span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-black tabular-nums ${
                      active ? "bg-white/20 text-white" : "bg-[#111827]/8 text-[#111827]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search + Mobile Filter Toggle */}
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 min-w-0">
              <label htmlFor="deadlines-search" className="sr-only">
                Search universities, programmes, cities, or rounds
              </label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#D96B27]" />
              <input
                id="deadlines-search"
                type="search"
                className="min-h-[44px] w-full rounded-xl border border-[#111827]/12 bg-[var(--background)] pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#6B7280] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D96B27]/40"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search university, call name, city, or region…"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className="inline-flex md:hidden min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#111827]/15 bg-[var(--background)] px-3.5 text-xs font-bold text-[#111827]"
            >
              <Filter className="h-3.5 w-3.5 text-[#D96B27]" />
              <span>{mobileFiltersOpen ? "Hide" : "Filters"}</span>
            </button>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border border-[#D96B27]/30 bg-[#D96B27]/10 px-3.5 text-xs font-bold text-[#D96B27] hover:bg-[#D96B27]/20 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* Attribute Selectors */}
          <div
            className={`${
              mobileFiltersOpen ? "grid" : "hidden md:grid"
            } grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6`}
          >
            <SelectField label="Degree" value={degree} onChange={setDegree}>
              <option value="all">All Degrees</option>
              <option value="bachelor">Bachelor</option>
              <option value="master">Master</option>
              <option value="phd">PhD</option>
            </SelectField>
            <SelectField label="University" value={university} onChange={setUniversity}>
              <option value="all">All Universities ({universityOptions.length})</option>
              {universityOptions.map(([slug, name]) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Region"
              value={region}
              onChange={(v) => {
                setRegion(v);
                setCity("all");
              }}
            >
              <option value="all">All Regions</option>
              {regions.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </SelectField>
            <SelectField label="City" value={city} onChange={setCity}>
              <option value="all">All Cities</option>
              {cities.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </SelectField>
            <SelectField label="Round" value={round} onChange={setRound}>
              <option value="all">All Rounds</option>
              {rounds.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </SelectField>
            <SelectField label="Application Fee" value={fee} onChange={setFee}>
              <option value="all">Any Fee</option>
              <option value="free">Free (€0)</option>
              <option value="paid">Published Fee</option>
              <option value="unknown">Not Published</option>
            </SelectField>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#111827]/8 pt-3 text-xs text-[#4B5563]">
            <span>
              {category === "all"
                ? "Showing all five categories sorted by urgency (Closing Soon → Opened → Opening Soon → TBA → Ended)."
                : SECTION_DESCRIPTIONS[category]}
            </span>
            <span className="font-bold text-[#111827] tabular-nums">
              {visible.length} {visible.length === 1 ? "round" : "rounds"} shown
            </span>
          </div>
        </section>

        {/* D & E. APPLICATION ROUND CARDS OR EMPTY STATE */}
        <section aria-label="Deadline results">
          {visible.length === 0 ? (
            <div className="rounded-3xl border border-[#111827]/10 bg-[var(--surface)] p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D96B27]/10 text-[#D96B27]">
                <Search className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-xl font-extrabold text-[#111827]">
                No matching application rounds found
              </h2>
              <p className="mt-2 mx-auto max-w-md text-sm text-[#4B5563]">
                Try clearing your search query or switching to &ldquo;All Rounds&rdquo; to view every tracked deadline.
              </p>
              <button
                type="button"
                onClick={reset}
                className="luxury-primary-cta mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-bold text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
                <span>Reset All Filters</span>
              </button>
            </div>
          ) : (
            <SectionCallsGrid calls={visible} grouped={groupByUni} now={now} />
          )}
        </section>
      </div>
    </main>
  );
}
