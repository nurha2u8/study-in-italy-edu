import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { ArrowRight, ExternalLink, List, Map as MapIcon, MapPin } from "lucide-react";
import { byRegion, universities, type University } from "@/data/universities";
import scholarships from "@/data/scholarships.json";
import {
  compactSearch,
  filterUniversities,
  hasMapLocation,
  isItalyPart,
  isSubjectArea,
  ITALY_PARTS,
  SUBJECT_AREAS,
  subjectAreaLabel,
} from "@/lib/discovery";
import { ActiveFilters, DiscoveryNav, SearchField, SelectField, type ActiveFilter } from "@/components/discovery/DiscoveryShell";

const ItalyMap = lazy(() => import("@/components/ItalyMap").then((m) => ({ default: m.ItalyMap })));

const searchSchema = z.object({
  q: z.string().optional().catch(undefined),
  region: z.string().optional().catch(undefined),
  area: z.string().optional().catch(undefined),
  part: z.string().optional().catch(undefined),
  city: z.string().optional().catch(undefined),
  /** Comma-separated slugs handed over from the directory when it uses filters the map does not have. */
  only: z.string().optional().catch(undefined),
  view: z.enum(["list", "map"]).optional().catch(undefined),
});

export const Route = createFileRoute("/map")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Map of Italian Public Universities – Cities and Regions" },
      {
        name: "description",
        content:
          "See where Italy's public universities are, city by city. Filter by region or study area, and open each university's details from the map or the list.",
      },
      { property: "og:title", content: "Map of Italian public universities" },
      { property: "og:description", content: "Italian public universities by city and region, on a map and in a list." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

interface ScholarshipAgency {
  id: string;
  agency: string;
  region: string;
  portal_url: string;
}

const REGIONS = byRegion()
  .map(([r]) => r)
  .sort((a, b) => a.localeCompare(b));
const MAP_HEIGHT = 640;

function groupByCity(list: University[]): { city: string; region: string; unis: University[] }[] {
  const map = new Map<string, { city: string; region: string; unis: University[] }>();
  for (const u of list) {
    const key = `${u.city}|${u.region}`;
    const row = map.get(key) ?? { city: u.city, region: u.region, unis: [] };
    row.unis.push(u);
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.unis.length - a.unis.length || a.city.localeCompare(b.city));
}

function Page() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/map" });
  const region = REGIONS.includes(search.region ?? "") ? (search.region as string) : "";
  const area = isSubjectArea(search.area) ? search.area : "";
  const part = isItalyPart(search.part) ? search.part : "";
  const city = universities.some((u) => u.city === search.city) ? (search.city as string) : "";
  const only = useMemo(() => {
    const slugs = (search.only ?? "").split(",").filter((s) => universities.some((u) => u.slug === s));
    return slugs.length ? new Set(slugs) : null;
  }, [search.only]);
  const view = search.view === "map" ? "map" : "list";

  const [q, setQ] = useState(search.q ?? "");
  useEffect(() => setQ(search.q ?? ""), [search.q]);
  useEffect(() => {
    if ((search.q ?? "") === q) return;
    const t = setTimeout(() => update({ q }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const deferredQ = useDeferredValue(q);

  function update(patch: Partial<{ q: string; region: string; area: string; part: string; city: string; only: string; view: "list" | "map" | undefined }>) {
    void navigate({
      search: (prev) => compactSearch({ ...prev, ...patch }) as z.infer<typeof searchSchema>,
      replace: true,
      resetScroll: false,
    });
  }
  function clearAll() {
    setQ("");
    void navigate({ search: compactSearch({ view: search.view }), replace: true, resetScroll: false });
  }

  const items = useMemo(
    () => filterUniversities(universities, { q: deferredQ, region, area, part, city }).filter((u) => !only || only.has(u.slug)),
    [deferredQ, region, area, part, city, only],
  );
  const located = useMemo(() => items.filter(hasMapLocation), [items]);
  const unlocated = useMemo(() => items.filter((u) => !hasMapLocation(u)), [items]);
  const cities = useMemo(() => groupByCity(located), [located]);

  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    if (selected && !located.some((u) => u.slug === selected)) setSelected(null);
  }, [located, selected]);

  // Map only renders on the client and, on small screens, only once the student asks for it.
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const showMap = isDesktop || view === "map";
  const showList = isDesktop || view === "list";

  const agencies = useMemo(
    () => (region ? (scholarships as ScholarshipAgency[]).filter((s) => s.region.toLowerCase() === region.toLowerCase()) : []),
    [region],
  );

  const active: ActiveFilter[] = [];
  if (q.trim()) active.push({ id: "q", label: `“${q.trim()}”`, onRemove: () => { setQ(""); update({ q: "" }); } });
  if (region) active.push({ id: "region", label: region, onRemove: () => update({ region: "" }) });
  if (area) active.push({ id: "area", label: subjectAreaLabel(area), onRemove: () => update({ area: "" }) });
  if (part) active.push({ id: "part", label: ITALY_PARTS.find((p) => p.id === part)?.label ?? part, onRemove: () => update({ part: "" }) });
  if (city) active.push({ id: "city", label: city, onRemove: () => update({ city: "" }) });
  if (only) active.push({ id: "only", label: `${only.size} from your directory filters`, onRemove: () => update({ only: "" }) });

  function showOnMap(slug: string) {
    setSelected(slug);
    if (!isDesktop) update({ view: "map" });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <DiscoveryNav current="map" />

      <section aria-labelledby="map-heading" className="mt-6">
        <h2 id="map-heading" className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)] sm:text-3xl">
          Where the universities are
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--muted-foreground)]">
          {universities.length} public universities in {new Set(universities.map((u) => u.city)).size} cities. Pins use the coordinates
          stored for each university.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-end">
          <SearchField id="map-search" label="Search universities, cities or programmes" value={q} onChange={setQ} placeholder="University, city or programme" />
          <SelectField id="map-region" label="Region" value={region} onChange={(e) => update({ region: e.target.value })}>
            <option value="">All regions</option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </SelectField>
          <SelectField id="map-area" label="Offers programmes in" value={area} onChange={(e) => update({ area: e.target.value })}>
            <option value="">Any subject area</option>
            {SUBJECT_AREAS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </SelectField>
        </div>
      </section>

      <div className="mt-5 flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-3">
          <p className="text-base font-bold text-[var(--foreground)]" aria-live="polite">
            {items.length === 0
              ? "No universities match"
              : `${items.length} ${items.length === 1 ? "university" : "universities"} in ${cities.length} ${cities.length === 1 ? "city" : "cities"}`}
          </p>
          <ActiveFilters filters={active} onClearAll={clearAll} />
        </div>
        <div role="group" aria-label="View" className="inline-flex self-start rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] p-1 lg:hidden">
          {(["list", "map"] as const).map((v) => {
            const Icon = v === "list" ? List : MapIcon;
            const on = view === v;
            return (
              <button
                key={v}
                type="button"
                aria-pressed={on}
                onClick={() => update({ view: v === "list" ? undefined : "map" })}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ${on ? "bg-[var(--foreground)] text-white" : "text-[var(--muted-foreground)]"}`}
              >
                <Icon aria-hidden="true" className="h-4 w-4" />
                {v === "list" ? "List" : "Map"}
              </button>
            );
          })}
        </div>
      </div>

      {agencies.length > 0 && (
        <p className="mt-4 text-sm text-[var(--muted-foreground)]">
          Student-support {agencies.length === 1 ? "agency" : "agencies"} for {region}:{" "}
          {agencies.map((a, i) => (
            <span key={a.id}>
              {i > 0 && ", "}
              <a href={a.portal_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[var(--foreground)] underline-offset-4 hover:underline">
                {a.agency} <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </span>
          ))}
          .{" "}
          <Link to="/scholarships" className="font-semibold text-[var(--primary-text)] underline-offset-4 hover:underline">
            How regional scholarships work
          </Link>
        </p>
      )}

      {items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6" data-testid="map-empty">
          <p className="font-display text-lg font-extrabold text-[var(--foreground)]">No university matches these filters</p>
          <p className="mt-2 max-w-lg text-sm text-[var(--muted-foreground)]">Remove a filter above or clear them all to see every university again.</p>
          <button type="button" onClick={clearAll} className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[var(--primary)] px-5 text-sm font-bold text-white hover:bg-[var(--primary-hover)]">
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {showList && (
            <section aria-label="Universities by city" className="min-w-0 lg:max-h-[640px] lg:overflow-y-auto lg:pr-2" data-testid="map-list">
              <ol className="space-y-5">
                {cities.map((c) => (
                  <li key={`${c.city}|${c.region}`}>
                    <h3 className="flex items-baseline gap-2 text-sm font-bold text-[var(--foreground)]">
                      <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 translate-y-0.5 text-[var(--primary)]" />
                      <span>{c.city}</span>
                      <span className="font-normal text-[var(--muted-foreground)]">{c.region}</span>
                    </h3>
                    <ul className="mt-2 space-y-2">
                      {c.unis.map((u) => {
                        const on = u.slug === selected;
                        return (
                          <li
                            key={u.slug}
                            className={`rounded-xl border p-3 transition-colors ${on ? "border-[var(--foreground)] bg-[var(--surface)]" : "border-[var(--border-subtle)] bg-[var(--surface)]"}`}
                          >
                            <p className="text-sm font-bold leading-snug text-[var(--foreground)]">{u.name}</p>
                            <p className="mt-0.5 text-xs text-[var(--muted-foreground)] tabular-nums">
                              {(u.bachelors?.length ?? 0) + (u.masters?.length ?? 0)} Bachelor&apos;s/Master&apos;s listed
                              {u.phd?.length ? ` · ${u.phd.length} PhD` : ""}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                              <button
                                type="button"
                                aria-pressed={on}
                                onClick={() => showOnMap(u.slug)}
                                className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-[var(--foreground)] underline-offset-4 hover:underline"
                              >
                                <MapIcon aria-hidden="true" className="h-4 w-4 text-[var(--primary)]" />
                                {on ? "Shown on map" : "Show on map"}
                              </button>
                              <Link
                                to="/universities/$slug"
                                params={{ slug: u.slug }}
                                className="inline-flex min-h-10 items-center gap-1 text-sm font-bold text-[var(--primary-text)] underline-offset-4 hover:underline"
                              >
                                University details <ArrowRight aria-hidden="true" className="h-4 w-4" />
                              </Link>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                ))}
              </ol>
              {unlocated.length > 0 && (
                <div className="mt-6 rounded-xl border border-dashed border-[var(--border-strong)] p-4" data-testid="not-on-map">
                  <h3 className="text-sm font-bold text-[var(--foreground)]">Not on the map</h3>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">We have no verified location for these universities, so they have no pin.</p>
                  <ul className="mt-2 space-y-1">
                    {unlocated.map((u) => (
                      <li key={u.slug}>
                        <Link to="/universities/$slug" params={{ slug: u.slug }} className="text-sm font-semibold text-[var(--foreground)] underline-offset-4 hover:underline">
                          {u.name}
                        </Link>
                        <span className="text-xs text-[var(--muted-foreground)]"> · {u.city}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {showMap && (
            <section aria-label="Map" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
              <Suspense fallback={<div className="rounded-2xl bg-[var(--surface-subtle)]" style={{ height: MAP_HEIGHT }} />}>
                <ItalyMap items={located} height={isDesktop ? MAP_HEIGHT : 480} selectedSlug={selected} onSelect={setSelected} />
              </Suspense>
              {!isDesktop && (
                <p className="mt-3 text-xs text-[var(--muted-foreground)]">Tap a pin for the university, or switch to List to see them by city.</p>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
