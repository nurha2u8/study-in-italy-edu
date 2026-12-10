import { createFileRoute, Link } from "@tanstack/react-router";
import { byRegion } from "@/data/universities";
import scholarships from "@/data/scholarships.json";
import { Coins } from "@/components/Icons";
import { Tilt3DCard, Ambient3DBackdrop, DepthSection, ScrollReveal } from "@/components/motion";

export const Route = createFileRoute("/regions")({
  head: () => ({
    meta: [
      { title: "Universities by Italian region / province" },
      { name: "description", content: "Italian regions ranked by number of universities for international students." },
      { property: "og:title", content: "Universities by region" },
      { property: "og:description", content: "Which region has how many universities." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  const regions = byRegion();
  const max = regions[0]?.[1].length ?? 1;

  return (
    <div className="relative mx-auto max-w-5xl px-4 py-10 sm:py-12 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      <DepthSection className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D96B27]/10 border border-[#D96B27]/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#D96B27]">
          Regional Breakdown & DSU Agencies
        </span>
        <h1 className="mt-2.5 text-3xl sm:text-5xl font-black tracking-tight text-[#111827]">
          Italian Regions
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#4B5563]">
          Italian regions administer DSU student-welfare agencies with their own annual calls, ISEE/merit eligibility rules, and benefit tiers—verify each agency&apos;s official bando.
        </p>
      </DepthSection>

      <ScrollReveal>
      <div className="mt-8 grid gap-4">
        {regions.map(([r, list]) => {
          const agency = (scholarships as { region?: string; agency?: string }[]).find(
            (s) => s.region?.toLowerCase() === r.toLowerCase()
          );
          return (
            <Tilt3DCard key={r} maxTilt={3.5} elevation="md" className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xl font-extrabold text-[#111827]">{r}</h2>
                  {agency?.agency && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/10 border border-[#10B981]/25 px-2.5 py-0.5 text-[11px] font-bold text-[#065F46]">
                      <Coins className="h-3 w-3 text-[#10B981]" />
                      <span>DSU: {agency.agency}</span>
                    </span>
                  )}
                </div>
                <span className="text-xs sm:text-sm font-bold text-[#D96B27]">
                  {list.length} {list.length === 1 ? "university" : "universities"} · {new Set(list.map((u) => u.city)).size} cities
                </span>
              </div>
              <div className="mt-3 h-2 rounded-full bg-black/5 overflow-hidden">
                <div
                  className="h-2 rounded-full bg-gradient-to-r from-[#D96B27] to-[#10B981]"
                  style={{ width: `${(list.length / max) * 100}%` }}
                />
              </div>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {list.map((u) => (
                  <Link
                    key={u.slug}
                    to="/universities/$slug"
                    params={{ slug: u.slug }}
                    className="rounded-full border border-black/8 bg-white/85 px-3 py-1 text-xs font-semibold text-[#111827] hover:border-[#D96B27]/40 hover:text-[#D96B27] transition"
                  >
                    {u.name}
                  </Link>
                ))}
              </div>
            </Tilt3DCard>
          );
        })}
      </div>
      </ScrollReveal>
    </div>
  );
}
