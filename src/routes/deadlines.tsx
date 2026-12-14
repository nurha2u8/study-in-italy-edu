import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { z } from "zod";
import { callsQuery, callsSyncMetaQuery } from "@/lib/calls";
import { mergeDeadlineOverrides } from "@/lib/deadlines-merge";
import { cmsConfigQuery, DEFAULT_CMS_CONFIG } from "@/lib/cms-store";
import {
  callAnchorId,
  classifyDeadline,
  CLOSING_SOON_DAYS,
  DEADLINE_CATEGORIES,
  DEADLINE_CATEGORY_LABEL,
  daysLeft,
  daysLeftLabel,
  decodeHtmlEntities,
  formatDeadlineDate,
  isRomeEndOfDay,
  parseFee,
  resolveCanonicalUniversitySlug,
  sortCalls,
  type CallRow,
  type DeadlineCategory,
} from "@/lib/deadlines";
import { CallCard } from "@/components/CallCard";
import { useDeadlineCardTilt } from "@/components/deadline-card-tilt";
import { PageVideoHero } from "@/components/PageVideoHero";
import { CalendarStill3D } from "@/components/CalendarStill3D";
import { bySlug, universities } from "@/data/universities";
import { ArrowRight, ChevronDown, Filter, LayoutGrid, RotateCcw, Search, X } from "@/components/Icons";

type StatusFilter = DeadlineCategory | "all";
const STATUS_VALUES = ["all", ...DEADLINE_CATEGORIES] as const;

const searchSchema = z.object({
  status: z.enum(STATUS_VALUES).optional().catch(undefined),
});

export const Route = createFileRoute("/deadlines")({
  validateSearch: searchSchema,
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
  // The loader's result is serialised into the SSR payload, so the first client render
  // uses exactly the rows, sync status and instant the server rendered with.
  loader: async ({ context }) => {
    const [calls, syncMeta] = await Promise.all([
      context.queryClient.ensureQueryData(callsQuery),
      context.queryClient.ensureQueryData(callsSyncMetaQuery),
    ]);
    return { calls, syncMeta, renderedAt: Date.now() };
  },
  component: Page,
});

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const SECTION_DESCRIPTIONS: Record<DeadlineCategory, string> = {
  closing_soon: `Open rounds closing within ${CLOSING_SOON_DAYS} days.`,
  open: `Open rounds with more than ${CLOSING_SOON_DAYS} days left.`,
  opening_soon: "Published rounds that have not opened yet.",
  tba: "Rounds whose opening or closing dates are not published yet.",
  closed: "Rounds whose closing date has passed.",
};

const STATUS_DOT: Record<StatusFilter, string> = {
  all: "bg-[var(--foreground)]",
  closing_soon: "bg-[var(--status-soon)]",
  open: "bg-[var(--status-open)]",
  opening_soon: "bg-[var(--info)]",
  tba: "bg-[var(--status-closed)]",
  closed: "bg-[var(--border-strong)]",
};

const FEE_LABEL: Record<string, string> = { free: "Free (€0)", paid: "Published fee", unknown: "Fee not published" };
const DEGREE_LABEL: Record<string, string> = { bachelor: "Bachelor", master: "Master", phd: "PhD" };

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus-ring)]";

const fieldClass = `min-h-11 w-full appearance-none rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] pl-3.5 pr-9 text-sm text-[var(--foreground)] transition-colors hover:border-[var(--primary)] ${focusRing}`;

function roundOf(call: CallRow): string {
  const match = call.call_name.match(
    /(?:round|call|phase|intake|session)\s*(\d+)|\b(\d+)(?:st|nd|rd|th)\s*(?:round|call)/i
  );
  return match ? "Round " + (match[1] || match[2]) : "Unspecified";
}

function formatSyncTimestamp(value: string | null | undefined): string {
  if (!value || !Number.isFinite(Date.parse(value))) return "not recorded";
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
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--muted-foreground)]">
        {label}
      </label>
      <div className="relative">
        <select id={id} className={fieldClass} value={value} onChange={(event) => onChange(event.target.value)}>
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]"
        />
      </div>
    </div>
  );
}

function CallsGrid({ calls, grouped, now }: { calls: CallRow[]; grouped: boolean; now: Date }) {
  if (!grouped) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {calls.map((call) => (
          <CallCard key={call.id} call={call} showUni now={now} dimensional />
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
    <div className="space-y-7">
      {[...byUniversity.entries()].map(([slug, group]) => (
        <div key={slug} className="space-y-3">
          <div className="flex items-center gap-3">
            <h3 className="font-display text-base font-extrabold text-[var(--foreground)] sm:text-lg">
              {decodeHtmlEntities(group.name)}
            </h3>
            <div aria-hidden="true" className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span className="text-xs font-bold tabular-nums text-[var(--muted-foreground)]">
              {group.calls.length} {group.calls.length === 1 ? "round" : "rounds"}
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group.calls.map((call) => (
              <CallCard key={call.id} call={call} showUni={false} now={now} dimensional />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Page() {
  const snapshot = Route.useLoaderData();
  const { status } = Route.useSearch();
  const navigate = useNavigate({ from: "/deadlines" });
  const category: StatusFilter = status ?? "all";
  // T23: one delegated pointer listener gives every dimensional card its depth (no per-card state).
  const resultsRef = useRef<HTMLDivElement>(null);
  useDeadlineCardTilt(resultsRef);

  // Seeded from the loader so server HTML and the first client render agree.
  const { data, isFetching, refetch: refreshCalls } = useQuery({
    ...callsQuery,
    initialData: snapshot.calls,
    initialDataUpdatedAt: snapshot.renderedAt,
  });
  const {
    data: syncMeta,
    isFetching: metaFetching,
    refetch: refreshMeta,
  } = useQuery({
    ...callsSyncMetaQuery,
    initialData: snapshot.syncMeta,
    initialDataUpdatedAt: snapshot.renderedAt,
  });
  const { data: cmsData } = useQuery(cmsConfigQuery);
  const cms = cmsData ?? DEFAULT_CMS_CONFIG;

  // Render with the server's instant, then follow the live clock once mounted.
  const [now, setNow] = useState(() => new Date(snapshot.renderedAt));
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const [search, setSearch] = useState("");
  const [degree, setDegree] = useState("all");
  const [university, setUniversity] = useState("all");
  const [region, setRegion] = useState("all");
  const [city, setCity] = useState("all");
  const [round, setRound] = useState("all");
  const [fee, setFee] = useState("all");
  const [groupByUni, setGroupByUni] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const setCategory = (next: StatusFilter) => {
    void navigate({ search: next === "all" ? {} : { status: next }, replace: true, resetScroll: false });
  };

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

  const listedCalls = useMemo(() => allCalls.filter((call) => !call.hidden), [allCalls]);

  const universityOptions = useMemo(
    () =>
      [
        ...new Map(
          listedCalls.map((call) => {
            const canonical = resolveCanonicalUniversitySlug(call.university_slug);
            return [canonical, bySlug(canonical)?.name || call.university_name || canonical] as const;
          })
        ).entries(),
      ].sort((a, b) => a[1].localeCompare(b[1])),
    [listedCalls]
  );

  const regions = useMemo(
    () =>
      [
        ...new Set(
          listedCalls
            .map((call) => bySlug(resolveCanonicalUniversitySlug(call.university_slug))?.region)
            .filter((value): value is string => Boolean(value))
        ),
      ].sort(),
    [listedCalls]
  );

  const cities = useMemo(
    () =>
      [
        ...new Set(
          listedCalls
            .map((call) => bySlug(resolveCanonicalUniversitySlug(call.university_slug)))
            .filter((uni) => uni && (region === "all" || uni.region === region))
            .map((uni) => uni!.city)
        ),
      ].sort(),
    [listedCalls, region]
  );

  const rounds = useMemo(
    () => [...new Set(listedCalls.map(roundOf))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [listedCalls]
  );

  const matchingCalls = useMemo(
    () =>
      listedCalls.filter((call) => {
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
    [listedCalls, search, university, region, city, round, degree, fee]
  );

  const byCategory = useMemo(() => {
    const map = {} as Record<DeadlineCategory, CallRow[]>;
    for (const key of DEADLINE_CATEGORIES) {
      map[key] = sortCalls(
        matchingCalls.filter((call) => classifyDeadline(call, now) === key),
        now
      );
    }
    return map;
  }, [matchingCalls, now]);

  // Header summary describes the whole feed, independent of the filters below it.
  const overall = useMemo(() => {
    const counts = Object.fromEntries(DEADLINE_CATEGORIES.map((key) => [key, 0])) as Record<DeadlineCategory, number>;
    for (const call of listedCalls) counts[classifyDeadline(call, now)] += 1;
    const next = sortCalls(
      listedCalls.filter((call) => classifyDeadline(call, now) === "closing_soon"),
      now
    )[0];
    return { counts, next };
  }, [listedCalls, now]);

  const attributeFilters = [
    degree !== "all" && { key: "degree", label: DEGREE_LABEL[degree] ?? degree, clear: () => setDegree("all") },
    university !== "all" && {
      key: "university",
      label: universityOptions.find(([slug]) => slug === university)?.[1] ?? university,
      clear: () => setUniversity("all"),
    },
    region !== "all" && {
      key: "region",
      label: region,
      clear: () => {
        setRegion("all");
        setCity("all");
      },
    },
    city !== "all" && { key: "city", label: city, clear: () => setCity("all") },
    round !== "all" && { key: "round", label: round, clear: () => setRound("all") },
    fee !== "all" && { key: "fee", label: FEE_LABEL[fee] ?? fee, clear: () => setFee("all") },
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  const hasQuery = attributeFilters.length > 0 || search.trim() !== "";
  const visibleCount = category === "all" ? matchingCalls.length : byCategory[category].length;

  const resetFilters = () => {
    setSearch("");
    setDegree("all");
    setUniversity("all");
    setRegion("all");
    setCity("all");
    setRound("all");
    setFee("all");
  };
  const resetAll = () => {
    resetFilters();
    setCategory("all");
  };

  const busy = isFetching || metaFetching;
  const sourceLabels: Record<string, string> = {
    d1: "Synced database",
    live: "Live intake registry",
    snapshot: "Verified bundled snapshot",
    legacy: "Registry or bundled snapshot",
  };
  const source = sourceLabels[syncMeta?.source || ""] || "Registry source";
  const syncWarning = syncMeta?.lastAttemptStatus === "error" ? syncMeta.lastAttemptError : null;

  const next = overall.next;
  const nextDays = next ? daysLeftLabel(daysLeft(next.close_date, now)) : null;
  const sections = category === "all" ? DEADLINE_CATEGORIES.filter((key) => byCategory[key].length > 0) : [category];

  const summary: { label: string; value: number; tone: string }[] = [
    { label: "Accepting applications", value: overall.counts.closing_soon + overall.counts.open, tone: "text-[var(--success)]" },
    { label: `Closing within ${CLOSING_SOON_DAYS} days`, value: overall.counts.closing_soon, tone: "text-[var(--warning)]" },
    { label: "Opening soon", value: overall.counts.opening_soon, tone: "text-[var(--info)]" },
    { label: "Universities tracked", value: universityOptions.length, tone: "text-[var(--foreground)]" },
  ];

  return (
    <div className="deadlines-page pb-24">
      <PageVideoHero routePath="/deadlines" compact headingAs="h1">
        <dl className="grid grid-cols-2 gap-y-4 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-4 sm:divide-x sm:divide-[var(--border-subtle)]">
          {summary.map((item, index) => (
            <div
              key={item.label}
              className={`flex min-w-0 flex-col-reverse ${index > 0 ? "sm:pl-5" : ""} ${index % 2 === 1 ? "pl-4 sm:pl-5" : ""}`}
            >
              <dt className="mt-1.5 text-xs font-semibold leading-snug text-[var(--muted-foreground)]">{item.label}</dt>
              <dd className={`font-display text-2xl font-extrabold tabular-nums leading-none sm:text-[1.75rem] ${item.tone}`}>
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
        {next && nextDays && (
          <p className="mt-4 text-sm leading-relaxed text-[var(--muted-foreground)]">
            <span className="font-bold text-[var(--foreground)]">Next to close:</span>{" "}
            <Link
              to="/deadlines"
              search={category === "all" ? {} : { status: "closing_soon" }}
              hash={callAnchorId(next.id)}
              className={`font-semibold text-[var(--primary-text)] underline-offset-4 hover:underline ${focusRing}`}
            >
              {decodeHtmlEntities(
                bySlug(resolveCanonicalUniversitySlug(next.university_slug))?.name || next.university_name || next.university_slug
              )}{" "}
              · {decodeHtmlEntities(next.call_name)}
            </Link>{" "}
            — {nextDays}, {formatDeadlineDate(next.close_date)}
            {isRomeEndOfDay(next.close_date) ? " at 23:59 Rome time" : ""}.
          </p>
        )}
      </PageVideoHero>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* FILTERS — directly under the header */}
        <section
          aria-label="Deadline filters"
          className="space-y-3.5 border-b border-[var(--border-subtle)] py-4 sm:py-5"
        >
          <div
            role="group"
            aria-label="Filter by application status"
            className="relative -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [scrollbar-width:none]"
          >
            {STATUS_VALUES.map((key) => {
              const active = category === key;
              const count = key === "all" ? matchingCalls.length : byCategory[key].length;
              const label = key === "all" ? "All rounds" : DEADLINE_CATEGORY_LABEL[key];
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(key)}
                  className={`inline-flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-full border px-4 text-sm font-bold transition-colors ${focusRing} ${
                    active
                      ? "border-[var(--foreground)] bg-[var(--foreground)] text-white"
                      : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--primary)]"
                  }`}
                >
                  <span aria-hidden="true" className={`h-2 w-2 rounded-full ${active && key === "all" ? "bg-white" : STATUS_DOT[key]}`} />
                  <span className="whitespace-nowrap">{label}</span>
                  <span
                    className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs tabular-nums ${
                      active ? "bg-white/20 text-white" : "bg-[var(--surface-subtle)] text-[var(--foreground)]"
                    }`}
                  >
                    {count}
                    <span className="sr-only"> {count === 1 ? "round" : "rounds"}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-stretch gap-2.5">
            <div className="relative min-w-0 flex-1">
              <label htmlFor="deadlines-search" className="sr-only">
                Search universities, programmes, cities or regions
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]"
              />
              <input
                id="deadlines-search"
                type="search"
                className={`min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] pl-10 pr-4 text-sm text-[var(--foreground)] placeholder:text-[var(--subtle-foreground)] transition-colors hover:border-[var(--primary)] ${focusRing}`}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search university, call, city or region"
              />
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              aria-expanded={filtersOpen}
              aria-controls="deadline-attribute-filters"
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-sm font-bold text-[var(--foreground)] hover:border-[var(--primary)] lg:hidden ${focusRing}`}
            >
              <Filter aria-hidden="true" className="h-4 w-4" />
              <span>Filters</span>
              {attributeFilters.length > 0 && (
                <span className="rounded-full bg-[var(--primary-text)] px-1.5 text-xs tabular-nums text-white">
                  {attributeFilters.length}
                </span>
              )}
            </button>
          </div>

          <div
            id="deadline-attribute-filters"
            className={`${filtersOpen ? "grid" : "hidden"} grid-cols-2 gap-3 sm:grid-cols-3 lg:grid lg:grid-cols-6`}
          >
            <SelectField label="Degree" value={degree} onChange={setDegree}>
              <option value="all">All degrees</option>
              <option value="bachelor">Bachelor</option>
              <option value="master">Master</option>
              <option value="phd">PhD</option>
            </SelectField>
            <SelectField label="University" value={university} onChange={setUniversity}>
              <option value="all">All ({universityOptions.length})</option>
              {universityOptions.map(([slug, name]) => (
                <option key={slug} value={slug}>
                  {decodeHtmlEntities(name)}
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
              <option value="all">All regions</option>
              {regions.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </SelectField>
            <SelectField label="City" value={city} onChange={setCity}>
              <option value="all">All cities</option>
              {cities.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </SelectField>
            <SelectField label="Round" value={round} onChange={setRound}>
              <option value="all">All rounds</option>
              {rounds.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </SelectField>
            <SelectField label="Application fee" value={fee} onChange={setFee}>
              <option value="all">Any fee</option>
              <option value="free">Free (€0)</option>
              <option value="paid">Published fee</option>
              <option value="unknown">Not published</option>
            </SelectField>
          </div>

          {(attributeFilters.length > 0 || search.trim()) && (
            <div className="flex flex-wrap items-center gap-2" aria-label="Active filters" role="group">
              {search.trim() && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--foreground)] hover:border-[var(--primary)] ${focusRing}`}
                >
                  “{search.trim()}”
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                  <span className="sr-only">Remove search</span>
                </button>
              )}
              {attributeFilters.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.clear}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--foreground)] hover:border-[var(--primary)] ${focusRing}`}
                >
                  {decodeHtmlEntities(item.label)}
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                  <span className="sr-only">Remove filter</span>
                </button>
              ))}
              <button
                type="button"
                onClick={resetFilters}
                className={`inline-flex min-h-9 items-center rounded-full px-2 text-xs font-bold text-[var(--primary-text)] underline-offset-4 hover:underline ${focusRing}`}
              >
                Clear all
              </button>
            </div>
          )}
        </section>

        {/* RESULTS TOOLBAR */}
        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[var(--muted-foreground)]" aria-live="polite">
            <span className="font-bold tabular-nums text-[var(--foreground)]">
              {visibleCount} {visibleCount === 1 ? "round" : "rounds"}
            </span>{" "}
            {category === "all" ? "sorted by urgency" : `· ${DEADLINE_CATEGORY_LABEL[category]}`}
            <span className="hidden sm:inline">
              {" "}
              · {source}, checked {formatSyncTimestamp(syncMeta?.fetchedAt)}
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setGroupByUni((prev) => !prev)}
              aria-pressed={groupByUni}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-bold transition-colors ${focusRing} ${
                groupByUni
                  ? "border-[var(--foreground)] bg-[var(--foreground)] text-white"
                  : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--primary)]"
              }`}
            >
              <LayoutGrid aria-hidden="true" className="h-3.5 w-3.5" />
              Group by university
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                void Promise.all([refreshCalls(), refreshMeta()]);
              }}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-xs font-bold text-[var(--foreground)] hover:border-[var(--primary)] disabled:cursor-wait disabled:opacity-60 ${focusRing}`}
            >
              <RotateCcw aria-hidden="true" className={`h-3.5 w-3.5 ${busy ? "motion-safe:animate-spin" : ""}`} />
              {busy ? "Updating…" : "Refresh"}
            </button>
          </div>
          <p className="text-xs text-[var(--muted-foreground)] sm:hidden">
            {source}, checked {formatSyncTimestamp(syncMeta?.fetchedAt)}
          </p>
        </div>

        {syncWarning && (
          <p role="note" className="mb-4 rounded-xl border border-[var(--status-warning-border)] bg-[var(--status-soon-soft)] px-4 py-3 text-xs font-semibold text-[#92400E]">
            The latest sync attempt reported a problem ({syncWarning}). Dates below are from the last successful check; confirm on the university portal.
          </p>
        )}

        {/* RESULTS */}
        <div ref={resultsRef} aria-label="Deadline results" role="region">
          {listedCalls.length === 0 ? (
            <EmptyState
              title="Deadline data is unavailable right now"
              body="We could not load any application rounds. Try refreshing, or check university pages directly in the meantime."
            >
              <button
                type="button"
                onClick={() => {
                  void Promise.all([refreshCalls(), refreshMeta()]);
                }}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--foreground)] px-5 text-sm font-bold text-white hover:bg-[var(--primary-hover)] ${focusRing}`}
              >
                <RotateCcw aria-hidden="true" className="h-4 w-4" />
                Try again
              </button>
              <Link
                to="/universities"
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border-strong)] px-5 text-sm font-bold text-[var(--foreground)] hover:border-[var(--primary)] ${focusRing}`}
              >
                Browse universities
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </EmptyState>
          ) : visibleCount === 0 ? (
            <EmptyState
              title={
                category === "all"
                  ? "No rounds match these filters"
                  : `No ${DEADLINE_CATEGORY_LABEL[category].toLowerCase()} rounds${hasQuery ? " match these filters" : " right now"}`
              }
              body={
                category !== "all" && matchingCalls.length > 0
                  ? `${matchingCalls.length} ${matchingCalls.length === 1 ? "round matches" : "rounds match"} in other statuses.`
                  : "Try a broader search or remove a filter."
              }
            >
              {category !== "all" && matchingCalls.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCategory("all")}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--foreground)] px-5 text-sm font-bold text-white hover:bg-[var(--primary-hover)] ${focusRing}`}
                >
                  Show all statuses
                </button>
              )}
              {hasQuery && (
                <button
                  type="button"
                  onClick={category !== "all" && matchingCalls.length > 0 ? resetFilters : resetAll}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border-strong)] px-5 text-sm font-bold text-[var(--foreground)] hover:border-[var(--primary)] ${focusRing}`}
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                  Clear filters
                </button>
              )}
            </EmptyState>
          ) : (
            <div className="space-y-10">
              {sections.map((key) => (
                <section key={key} aria-labelledby={`deadlines-${key}`}>
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h2
                      id={`deadlines-${key}`}
                      className="flex items-center gap-2.5 font-display text-lg font-extrabold text-[var(--foreground)] sm:text-xl"
                    >
                      <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[key]}`} />
                      {DEADLINE_CATEGORY_LABEL[key]}
                      <span className="text-sm font-bold tabular-nums text-[var(--muted-foreground)]">
                        {byCategory[key].length}
                      </span>
                    </h2>
                    <p className="text-sm text-[var(--muted-foreground)]">{SECTION_DESCRIPTIONS[key]}</p>
                  </div>
                  <CallsGrid calls={byCategory[key]} grouped={groupByUni} now={now} />
                </section>
              ))}
            </div>
          )}
        </div>

        {/* T21: closing planning band after the last deadline group. The calendar is decorative and carries no dates. */}
        <section
          aria-labelledby="deadlines-plan-ahead"
          className="mt-12 grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-5 sm:mt-14 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:gap-x-8 sm:gap-y-2 sm:px-6 sm:py-5 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]"
        >
          <CalendarStill3D className="w-full sm:row-span-3" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--primary-text)]">Plan ahead</p>
            <h2 id="deadlines-plan-ahead" className="mt-1 font-display text-lg font-extrabold leading-snug tracking-[-0.01em] text-[var(--foreground)] text-balance sm:mt-1.5 sm:text-xl">
              Get your documents ready before the next round
            </h2>
          </div>
          <p className="col-span-2 max-w-xl text-sm leading-relaxed text-[var(--muted-foreground)] sm:col-span-1 sm:col-start-2">
            See what each official stage asks for, in the order the process runs.
          </p>
          <div className="col-span-2 sm:col-span-1 sm:col-start-2 sm:mt-2">
            <Link
              to="/checklist"
              className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--foreground)] px-5 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-text)] ${focusRing}`}
            >
              Open the document checklist
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function EmptyState({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-12 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary-text)]">
        <Search aria-hidden="true" className="h-5 w-5" />
      </div>
      <h2 className="mt-4 font-display text-lg font-extrabold text-[var(--foreground)]">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted-foreground)]">{body}</p>
      {children && <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{children}</div>}
    </div>
  );
}
