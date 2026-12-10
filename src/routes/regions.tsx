import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { EDITORIAL_IMAGES } from "@/data/editorial-assets";
import { universities } from "@/data/universities";
import { buildRegionDirectory, resolveUniversityRouteSlug } from "@/lib/cities-regions";
import { PRODUCTION_ORIGIN } from "@/lib/seo";
import { ArrowRight, Building2, Coins, ExternalLink, MapPin, Search } from "lucide-react";

export const Route = createFileRoute("/regions")({
  head: () => ({
    meta: [
      { title: "Italian Regions, Universities & DSU Agencies | Euro-Bangla" },
      {
        name: "description",
        content:
          "Compare Italian regions by public university count, university cities, and regional DSU student-welfare agencies with official agency links.",
      },
      { property: "og:title", content: "Italian Regions, Universities & DSU Agencies | Euro-Bangla" },
      {
        property: "og:description",
        content:
          "Explore all 18 Italian regions in our university directory, associated cities, and regional DSU agency links.",
      },
      { property: "og:url", content: `${PRODUCTION_ORIGIN}/regions` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RegionsPage,
});

function RegionsPage() {
  const allRegions = useMemo(() => buildRegionDirectory(), []);
  const maxUniversities = allRegions[0]?.universityCount ?? 1;
  const totalCities = useMemo(
    () => new Set(universities.map((u) => u.city)).size,
    [],
  );

  const [query, setQuery] = useState("");

  const filteredRegions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allRegions;
    return allRegions.filter(
      (entry) =>
        entry.region.toLowerCase().includes(q) ||
        entry.cities.some((c) => c.toLowerCase().includes(q)) ||
        entry.universities.some((u) => u.name.toLowerCase().includes(q)) ||
        entry.agencies.some((a) => a.agency.toLowerCase().includes(q)),
    );
  }, [allRegions, query]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#18181B] pb-24">
      {/* Editorial Hero */}
      <section className="border-b border-[#E6DFD3] bg-[#F4EFE6]/70">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B4532A]">
                Regional Directory &amp; DSU Agencies
              </p>
              <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-[#18181B] sm:text-5xl">
                Italian Regions
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#57534E]">
                Italian regions administer DSU student-welfare agencies with independent annual calls, ISEE thresholds, and merit rules. Compare {allRegions.length} regions across {universities.length} public universities and {totalCities} cities, and verify each agency&apos;s official bando directly.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD3] bg-white px-3.5 py-1.5 text-[#18181B]">
                  <MapPin className="h-3.5 w-3.5 text-[#B4532A]" />
                  {allRegions.length} regions · {totalCities} cities
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD3] bg-white px-3.5 py-1.5 text-[#18181B]">
                  <Building2 className="h-3.5 w-3.5 text-[#B4532A]" />
                  {universities.length} public universities
                </span>
                <Link
                  to="/cities"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#B4532A]/30 bg-[#B4532A]/10 px-3.5 py-1.5 text-[#B4532A] hover:bg-[#B4532A]/15 transition-colors motion-reduce:transition-none"
                >
                  Browse by city
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/scholarships"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD3] bg-white px-3.5 py-1.5 text-[#18181B] hover:border-[#B4532A]/40 transition-colors motion-reduce:transition-none"
                >
                  Regional DSU directory
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white shadow-sm">
                <img
                  src={EDITORIAL_IMAGES.italianTownSunset.src}
                  srcSet={EDITORIAL_IMAGES.italianTownSunset.srcSet}
                  sizes="(min-width: 1024px) 440px, 100vw"
                  width={EDITORIAL_IMAGES.italianTownSunset.width}
                  height={EDITORIAL_IMAGES.italianTownSunset.height}
                  alt={EDITORIAL_IMAGES.italianTownSunset.alt}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Policy Note */}
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search region, city, university, or DSU agency..."
                aria-label="Search Italian regions"
                className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] py-2.5 pl-10 pr-3.5 text-sm text-[#18181B] placeholder:text-[#78716C] focus:border-[#B4532A] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-3 text-xs text-[#57534E]">
              <span>
                Showing <strong className="text-[#18181B]">{filteredRegions.length}</strong> of{" "}
                <strong className="text-[#18181B]">{allRegions.length}</strong> regions
              </span>
              {query.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="font-semibold text-[#B4532A] hover:underline"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <p className="mt-3 border-t border-[#F0EAE0] pt-3 text-xs text-[#57534E]">
            Regional DSU benefit amounts, ISEE limits, and accommodation/meal rules vary by region and academic year—see{" "}
            <Link to="/scholarships" className="font-semibold text-[#B4532A] underline">
              Regional DSU Scholarships
            </Link>{" "}
            for agency provenance and call status.
          </p>
        </div>
      </section>

      {/* Regions List */}
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        {filteredRegions.length === 0 ? (
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-10 text-center">
            <h2 className="font-serif text-xl font-bold text-[#18181B]">No matching Italian regions</h2>
            <p className="mt-2 text-sm text-[#57534E]">
              Clear your search to browse all {allRegions.length} Italian regions.
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-4 inline-flex items-center rounded-xl bg-[#B4532A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9A4320] transition-colors motion-reduce:transition-none"
            >
              Reset search
            </button>
          </div>
        ) : (
          <div className="grid gap-5">
            {filteredRegions.map((entry) => (
              <article
                key={entry.region}
                className="rounded-2xl border border-[#E6DFD3] bg-white p-5 sm:p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl font-bold text-[#18181B]">{entry.region}</h2>
                    <p className="mt-1 text-xs text-[#57534E]">
                      Cities: {entry.cities.join(", ")}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#F4EFE6] px-3 py-1 text-xs font-bold text-[#B4532A]">
                    {entry.universityCount} {entry.universityCount === 1 ? "university" : "universities"} ·{" "}
                    {entry.cityCount} {entry.cityCount === 1 ? "city" : "cities"}
                  </span>
                </div>

                {/* Proportion bar */}
                <div className="mt-3.5 h-2 rounded-full bg-[#F0EAE0] overflow-hidden">
                  <div
                    className="h-2 rounded-full bg-[#B4532A]"
                    style={{ width: `${(entry.universityCount / maxUniversities) * 100}%` }}
                  />
                </div>

                {/* Regional DSU agencies */}
                {entry.agencies.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {entry.agencies.map((ag) => {
                      const isVerified =
                        ag.verificationStatus === "officially_verified" && Boolean(ag.officialUrl);
                      const statusLabel = isVerified
                        ? "Official call verified"
                        : ag.officialUrl
                          ? "Agency contact available · Call not confirmed"
                          : "Agency listed · Official details not yet verified";
                      return (
                        <div
                          key={ag.agency}
                          className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-1.5 text-xs"
                        >
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#18181B]">
                            <Coins className="h-3.5 w-3.5 text-[#B4532A]" />
                            {ag.agency}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              isVerified
                                ? "bg-[#065F46]/10 text-[#065F46]"
                                : "bg-[#78716C]/10 text-[#57534E]"
                            }`}
                          >
                            {statusLabel}
                          </span>
                          {ag.academicYear && (
                            <span className="text-[11px] text-[#57534E]">AY {ag.academicYear}</span>
                          )}
                          {ag.officialUrl && (
                            <a
                              href={ag.officialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 font-semibold text-[#B4532A] hover:underline"
                            >
                              Portal <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Universities */}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#F0EAE0] pt-4">
                  {entry.universities.map((u) => (
                    <Link
                      key={u.slug}
                      to="/universities/$slug"
                      params={{ slug: resolveUniversityRouteSlug(u.slug) }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#18181B] hover:border-[#B4532A]/50 hover:text-[#B4532A] transition-colors motion-reduce:transition-none"
                    >
                      <span>{u.name}</span>
                      <span className="text-[11px] font-normal text-[#78716C]">({u.city})</span>
                    </Link>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
