import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { EDITORIAL_IMAGES } from "@/data/editorial-assets";
import { universities } from "@/data/universities";
import {
  buildCityDirectory,
  filterCityDirectory,
  resolveUniversityRouteSlug,
  type CityDirectoryEntry,
} from "@/lib/cities-regions";
import { PRODUCTION_ORIGIN } from "@/lib/seo";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MapPin,
  Search,
  ShieldCheck,
  Train,
} from "lucide-react";

export const Route = createFileRoute("/cities")({
  head: () => ({
    meta: [
      { title: "Italian University Cities & Student Life | Euro-Bangla" },
      {
        name: "description",
        content:
          "Explore Italian university cities, compare public universities per city, and view official transit, Questura, and Agenzia delle Entrate contacts where available.",
      },
      { property: "og:title", content: "Italian University Cities & Student Life | Euro-Bangla" },
      {
        property: "og:description",
        content:
          "Browse all Italian university cities derived from our directory, with official city-life contacts where published.",
      },
      { property: "og:url", content: `${PRODUCTION_ORIGIN}/cities` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CitiesPage,
});

function CityProfilePanel({ entry }: { entry: CityDirectoryEntry }) {
  const [open, setOpen] = useState(false);
  const profile = entry.profile;

  if (!profile) {
    return (
      <div className="mt-4 rounded-xl border border-dashed border-[#D8CFC0] bg-[#FAF7F2]/80 px-3.5 py-2.5 text-xs text-[#57534E]">
        <span className="font-semibold text-[#1C1917]">City profile not yet covered</span> — official transit and public-office contacts for {entry.city} have not been added yet.
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-[#1C1917] hover:bg-[#F3ECE1]/60 transition-colors motion-reduce:transition-none rounded-xl"
      >
        <span className="inline-flex items-center gap-1.5 text-[#065F46]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          City-life profile available (official contacts)
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-[#57534E]" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-[#57534E]" />
        )}
      </button>

      {open && (
        <div className="border-t border-[#E6DFD3] px-3.5 py-3 space-y-3 text-xs text-[#44403C]">
          {profile.transit?.operator && (
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-[#1C1917]">
                <Train className="h-3.5 w-3.5 text-[#B4532A]" />
                <span>Public transit: {profile.transit.operator}</span>
              </div>
              {profile.transit.how_to_get && (
                <p className="mt-1 leading-relaxed">{profile.transit.how_to_get}</p>
              )}
              {profile.transit.student_pass && (
                <p className="mt-1 text-[11px] text-[#57534E]">
                  Listed pass reference: {profile.transit.student_pass} (verify current academic-year fares on the operator portal).
                </p>
              )}
              {profile.transit.operator_url && (
                <a
                  href={profile.transit.operator_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 font-semibold text-[#B4532A] hover:underline"
                >
                  Official transit operator
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}

          {(profile.agenzia_entrate?.office || profile.questura?.address) && (
            <div className="space-y-2 border-t border-[#E6DFD3]/70 pt-2.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#1C1917]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#B4532A]" />
                <span>Public administrative offices</span>
              </div>
              {profile.agenzia_entrate?.office && (
                <p>
                  <span className="font-semibold text-[#1C1917]">Agenzia delle Entrate:</span>{" "}
                  {profile.agenzia_entrate.office}{" "}
                  {profile.agenzia_entrate.url && (
                    <a
                      href={profile.agenzia_entrate.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold text-[#B4532A] hover:underline"
                    >
                      Official portal <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </p>
              )}
              {profile.questura?.address && (
                <p>
                  <span className="font-semibold text-[#1C1917]">Questura:</span>{" "}
                  {profile.questura.address}{" "}
                  {profile.questura.url && (
                    <a
                      href={profile.questura.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold text-[#B4532A] hover:underline"
                    >
                      Official portal <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </p>
              )}
            </div>
          )}

          {(profile.part_time_jobs?.legal_hours || profile.trc_permesso?.legal_deadline) && (
            <div className="space-y-1 border-t border-[#E6DFD3]/70 pt-2.5 text-[11px] text-[#57534E]">
              {profile.trc_permesso?.legal_deadline && (
                <p>
                  <span className="font-semibold text-[#1C1917]">Permesso di soggiorno:</span>{" "}
                  {profile.trc_permesso.legal_deadline}.
                </p>
              )}
              {profile.part_time_jobs?.legal_hours && (
                <p>
                  <span className="font-semibold text-[#1C1917]">Student work limit:</span>{" "}
                  {profile.part_time_jobs.legal_hours}.
                </p>
              )}
            </div>
          )}

          {profile.sources && profile.sources.length > 0 && (
            <div className="border-t border-[#E6DFD3]/70 pt-2 text-[11px] text-[#57534E]">
              <span className="font-semibold text-[#1C1917]">Listed official sources:</span>{" "}
              {profile.sources.map((src, idx) => (
                <span key={src}>
                  {idx > 0 && " · "}
                  <a
                    href={src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-[#B4532A] break-all"
                  >
                    {new URL(src).hostname}
                  </a>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CitiesPage() {
  const allCities = useMemo(() => buildCityDirectory(), []);
  const allRegions = useMemo(
    () => [...new Set(allCities.map((c) => c.region).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [allCities],
  );
  const coveredCount = useMemo(() => allCities.filter((c) => c.hasProfile).length, [allCities]);

  const [query, setQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("all");
  const [profileOnly, setProfileOnly] = useState(false);

  const filteredCities = useMemo(
    () =>
      filterCityDirectory(allCities, {
        query,
        region: selectedRegion,
        profileOnly,
      }),
    [allCities, query, selectedRegion, profileOnly],
  );

  const hasActiveFilters = query.trim().length > 0 || selectedRegion !== "all" || profileOnly;

  const resetFilters = () => {
    setQuery("");
    setSelectedRegion("all");
    setProfileOnly(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#18181B] pb-24">
      {/* Editorial Hero */}
      <section className="border-b border-[#E6DFD3] bg-[#F4EFE6]/70">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B4532A]">
                Italian Study Destinations · {allCities.length} Cities
              </p>
              <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-[#18181B] sm:text-5xl">
                Italian University Cities
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#57534E]">
                Browse all {allCities.length} Italian cities represented across our {universities.length}-university directory. Official transit, Questura, and Agenzia delle Entrate profiles are currently published for {coveredCount} major cities; remaining cities list their public universities with clear coverage status.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD3] bg-white px-3.5 py-1.5 text-[#18181B]">
                  <MapPin className="h-3.5 w-3.5 text-[#B4532A]" />
                  {allCities.length} university cities
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD3] bg-white px-3.5 py-1.5 text-[#18181B]">
                  <Building2 className="h-3.5 w-3.5 text-[#B4532A]" />
                  {universities.length} public universities
                </span>
                <Link
                  to="/regions"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#B4532A]/30 bg-[#B4532A]/10 px-3.5 py-1.5 text-[#B4532A] hover:bg-[#B4532A]/15 transition-colors motion-reduce:transition-none"
                >
                  Explore {allRegions.length} Italian regions
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white shadow-sm">
                <img
                  src={EDITORIAL_IMAGES.studentCityExploration.src}
                  srcSet={EDITORIAL_IMAGES.studentCityExploration.srcSet}
                  sizes="(min-width: 1024px) 440px, 100vw"
                  width={EDITORIAL_IMAGES.studentCityExploration.width}
                  height={EDITORIAL_IMAGES.studentCityExploration.height}
                  alt={EDITORIAL_IMAGES.studentCityExploration.alt}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Workspace */}
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4 sm:p-5 shadow-sm">
          <div className="grid gap-3 md:grid-cols-12 md:items-center">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search city, region, or university..."
                aria-label="Search Italian university cities"
                className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] py-2.5 pl-10 pr-3.5 text-sm text-[#18181B] placeholder:text-[#78716C] focus:border-[#B4532A] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                aria-label="Filter cities by region"
                className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-2.5 text-sm text-[#18181B] focus:border-[#B4532A] focus:outline-none"
              >
                <option value="all">All regions ({allRegions.length})</option>
                {allRegions.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setProfileOnly((prev) => !prev)}
                aria-pressed={profileOnly}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors motion-reduce:transition-none ${
                  profileOnly
                    ? "border-[#065F46] bg-[#065F46] text-white"
                    : "border-[#E6DFD3] bg-[#FAF7F2] text-[#18181B] hover:border-[#B4532A]/40"
                }`}
              >
                Profile available ({coveredCount})
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-[#B4532A] hover:underline"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EAE0] pt-3 text-xs text-[#57534E]">
            <span>
              Showing <strong className="text-[#18181B]">{filteredCities.length}</strong> of{" "}
              <strong className="text-[#18181B]">{allCities.length}</strong> cities
            </span>
            <span>
              Looking for accommodation guidance?{" "}
              <Link to="/guides/$slug" params={{ slug: "accommodation" }} className="font-semibold text-[#B4532A] underline">
                Read the student accommodation guide
              </Link>
            </span>
          </div>
        </div>
      </section>

      {/* Cities Grid */}
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        {filteredCities.length === 0 ? (
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-10 text-center">
            <h2 className="font-serif text-xl font-bold text-[#18181B]">No matching Italian cities</h2>
            <p className="mt-2 text-sm text-[#57534E]">
              Try clearing your search term or switching back to all {allRegions.length} regions.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center rounded-xl bg-[#B4532A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9A4320] transition-colors motion-reduce:transition-none"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCities.map((entry) => (
              <article
                key={entry.city}
                className="flex flex-col justify-between rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#57534E]">
                        <MapPin className="h-3 w-3 text-[#B4532A]" />
                        {entry.region}
                      </span>
                      <h2 className="mt-1 font-serif text-2xl font-bold text-[#18181B]">{entry.city}</h2>
                    </div>
                    <span
                      className="flex h-9 min-w-[2.25rem] shrink-0 items-center justify-center rounded-xl bg-[#F4EFE6] px-2 font-mono text-sm font-bold text-[#B4532A]"
                      title={`${entry.universityCount} public ${entry.universityCount === 1 ? "university" : "universities"}`}
                    >
                      {entry.universityCount}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-[#57534E]">
                    {entry.universityCount} public {entry.universityCount === 1 ? "university" : "universities"}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-[#F0EAE0] pt-3.5">
                    {entry.universities.map((u) => (
                      <li key={u.slug}>
                        <Link
                          to="/universities/$slug"
                          params={{ slug: resolveUniversityRouteSlug(u.slug) }}
                          className="group flex items-center justify-between gap-2 text-sm font-medium text-[#18181B] hover:text-[#B4532A] transition-colors motion-reduce:transition-none"
                        >
                          <span className="truncate">{u.name}</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#78716C] group-hover:text-[#B4532A]" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <CityProfilePanel entry={entry} />
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
