import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { universities, byRegion } from "@/data/universities";
import { getUniversityImage } from "@/data/university-images";
import { parseFee } from "@/lib/deadlines";
import scholarships from "@/data/scholarships.json";
import { ItalyMap } from "@/components/ItalyMap";
import { MapPin, Coins, ArrowRight, ExternalLink, Search } from "@/components/Icons";
import { Ambient3DBackdrop, DepthSection, ScrollReveal } from "@/components/motion";

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "Interactive Map of Italian Public Universities – Campus Explorer" },
      {
        name: "description",
        content:
          "Explore all 47 Italian public universities on an interactive map. Smooth mouse wheel and 2-finger touch zooming. Discover campus cities, regions, and degree programmes across Italy.",
      },
      { property: "og:title", content: "Interactive Map of Italian Universities" },
      { property: "og:description", content: "Find every university campus on the interactive map of Italy with full zoom and details." },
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
  university_slugs?: string[];
  portal_url: string;
  open_date: string;
  close_date: string;
}

function Page() {
  const [region, setRegion] = useState("");
  const [q, setQ] = useState("");

  const items = useMemo(() => {
    const query = q.trim().toLowerCase();
    return universities.filter((u) => {
      if (region && u.region !== region) return false;
      if (!query) return true;
      return (u.name + " " + u.city + " " + u.region).toLowerCase().includes(query);
    });
  }, [region, q]);

  const matchingAgencies = useMemo(() => {
    const list = scholarships as ScholarshipAgency[];
    if (!region) return list.slice(0, 4);
    return list.filter((s) => s.region.toLowerCase() === region.toLowerCase());
  }, [region]);

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-10 sm:py-12 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      <DepthSection className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D96B27]/10 border border-[#D96B27]/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#D96B27]">
          Interactive Campus & DSU Explorer
        </span>
        <h1 className="mt-2.5 text-3xl sm:text-5xl font-black tracking-tight text-[#111827]">
          Universities Across Italy
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed">
          Explore {universities.length} public universities across Italy. Filter by region or city, inspect regional DSU scholarship agencies (EDISU, ER.GO, DSU Toscana, DiSCo Lazio), and jump into any campus guide.
        </p>
      </DepthSection>

      {/* Frosted-Glass Filter Strip */}
      <ScrollReveal>
      <div className="luxury-glass-card mt-6 rounded-3xl p-4 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#D96B27]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter city or university…"
              className="w-full rounded-full border border-black/10 bg-white/95 pl-9 pr-4 py-2 text-xs sm:text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/40"
            />
          </div>

          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="rounded-full border border-black/10 bg-white/95 px-4 py-2 text-xs sm:text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/40"
          >
            <option value="">All Regions ({universities.length} Universities)</option>
            {byRegion().map(([r, l]) => (
              <option key={r} value={r}>
                {r} ({l.length} {l.length === 1 ? "university" : "universities"})
              </option>
            ))}
          </select>

          <span className="rounded-full bg-[#10B981]/10 border border-[#10B981]/25 px-3 py-1.5 text-xs font-extrabold text-[#065F46]">
            {items.length} {items.length === 1 ? "Campus" : "Campuses"}
          </span>
        </div>

        <div className="text-xs text-[#4B5563] font-medium">
          Scroll wheel or 2-finger pinch to zoom · Click any pin
        </div>
      </div>

      {/* Split Explorer: Map + Glossy Scrollable University & DSU Panel */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12 items-start">
        {/* Map Column */}
        <div className="lg:col-span-7 luxury-glass-card rounded-3xl p-2 overflow-hidden">
          <ItalyMap items={items} height={620} />
        </div>

        {/* Glossy Scrollable Details Panel */}
        <div className="lg:col-span-5 space-y-4">
          {/* Regional DSU Welfare Spotlight */}
          {matchingAgencies.length > 0 && (
            <div className="luxury-glass-card rounded-3xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#065F46]">
                  <Coins className="h-4 w-4 text-[#10B981]" />
                  <span>{region ? `${region} DSU Agency` : "Regional DSU Agencies"}</span>
                </span>
                <Link to="/scholarships" className="text-[11px] font-bold text-[#D96B27] hover:underline">
                  All Portals →
                </Link>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                {matchingAgencies.map((a) => (
                  <a
                    key={a.id}
                    href={a.portal_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-2xl border border-black/8 bg-white/85 px-3.5 py-2.5 text-xs hover:border-[#10B981]/50 transition"
                  >
                    <div>
                      <p className="font-extrabold text-[#111827]">
                        {a.agency} <span className="font-medium text-[#4B5563]">· {a.region}</span>
                      </p>
                      <p className="text-[11px] text-[#065F46] font-semibold">
                        100% Tuition Waiver + Annual Grant
                      </p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-[#4B5563] shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Scrollable University Cards */}
          <div className="max-h-[500px] overflow-y-auto space-y-3 pr-1">
            {items.map((u) => {
              const img = getUniversityImage(u.slug);
              const { isFree, label: feeLabel } = parseFee(u.fee);
              const totalProgs = (u.bachelors?.length || 0) + (u.masters?.length || 0);
              return (
                <Link
                  key={u.slug}
                  to="/universities/$slug"
                  params={{ slug: u.slug }}
                  className="luxury-glass-card group flex items-center gap-3.5 rounded-2xl p-3"
                >
                  <img
                    src={img.campusImage}
                    alt={img.alt}
                    loading="lazy"
                    className="h-20 w-24 shrink-0 rounded-xl object-cover bg-[#111827]"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/media/hero-poster.jpg";
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-bold text-[#111827]">
                        {u.region}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          isFree ? "bg-emerald-50 text-[#065F46]" : "bg-amber-50 text-amber-900"
                        }`}
                      >
                        {feeLabel}
                      </span>
                    </div>
                    <h2 className="mt-1 text-sm font-extrabold text-[#111827] group-hover:text-[#D96B27] transition-colors truncate">
                      {u.name}
                    </h2>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-[#4B5563]">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="h-3 w-3 text-[#D96B27] shrink-0" />
                        <span>{u.city} · {totalProgs} English degrees</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#D96B27] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
      </ScrollReveal>
    </div>
  );
}
