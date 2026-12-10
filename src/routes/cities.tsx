import { createFileRoute, Link } from "@tanstack/react-router";
import { byCity, universities } from "@/data/universities";
import { MapPin, ArrowRight } from "@/components/Icons";
import { Tilt3DCard, Ambient3DBackdrop, DepthSection, ScrollReveal } from "@/components/motion";
import { UniversityRailGallery } from "@/components/ui/university-rail-gallery";

export const Route = createFileRoute("/cities")({
  head: () => ({
    meta: [
      { title: "Italian student cities & number of universities" },
      { name: "description", content: "How many universities each Italian city has, with links to every university." },
      { property: "og:title", content: "Italian student cities" },
      { property: "og:description", content: "Which city has how many universities." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  const cities = byCity();
  return (
    <div className="relative mx-auto max-w-6xl px-4 py-10 sm:py-12 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      <DepthSection className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D96B27]/10 border border-[#D96B27]/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#D96B27]">
          Student Cities Directory
        </span>
        <h1 className="mt-2.5 text-3xl sm:text-5xl font-black tracking-tight text-[#111827]">
          Italian University Cities
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#4B5563]">
          {cities.length} Italian student cities. Compare campuses or check our{" "}
          <Link to="/guides/$slug" params={{ slug: "accommodation" }} className="font-bold text-[#D96B27] underline">
            rent & accommodation guide
          </Link>{" "}
          for monthly living costs.
        </p>
      </DepthSection>

      {/* Featured Universities Rail Gallery */}
      <div className="mt-8">
        <UniversityRailGallery universities={universities.slice(0, 12)} title="Featured Universities" />
      </div>

      <ScrollReveal>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        {cities.map(([city, list]) => (
          <Tilt3DCard key={city} maxTilt={4.5} elevation="md" className="p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#4B5563]">
                    <MapPin className="h-3 w-3 text-[#D96B27]" />
                    {list[0]?.region}
                  </span>
                  <h2 className="mt-0.5 text-xl font-extrabold text-[#111827]">{city}</h2>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#D96B27]/10 font-display text-lg font-black text-[#D96B27]">
                  {list.length}
                </span>
              </div>

              <ul className="mt-3.5 space-y-1.5 border-t border-black/5 pt-3 text-sm">
                {list.map((u) => (
                  <li key={u.slug}>
                    <Link
                      to="/universities/$slug"
                      params={{ slug: u.slug }}
                      className="flex items-center justify-between text-xs sm:text-sm font-semibold text-[#111827] hover:text-[#D96B27] transition-colors"
                    >
                      <span className="truncate">{u.name}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </Tilt3DCard>
        ))}
      </div>
      </ScrollReveal>
    </div>
  );
}
