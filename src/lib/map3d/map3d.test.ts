import { describe, expect, it } from "vitest";
import { universities } from "@/data/universities";
import { projectLonLat } from "@/data/geo/italy-outline";
import { cityGroups, groupLabel, layoutMarkers, isSeparated, type MapPlace } from "./clusters";
import { DEFAULT_VIEW, LIMITS, centreOn, clampPan, fitPoints, lerpView, normaliseView, toScreen, zoomAt } from "./view";

const stage = { width: 800, height: 640 };
const places: MapPlace[] = universities.map((u) => ({ slug: u.slug, name: u.name, city: u.city, region: u.region, lat: u.lat, lng: u.lng }));

/** A stand-in for the browser projector: the same outline projection, scaled to a given screen size. */
const flatScreen = (scale: number) => (p: MapPlace) => {
  const q = projectLonLat(p.lng, p.lat);
  return { x: q.x * scale, y: q.y * scale };
};

/** Every university exactly once across a layout. */
function slugsOf(layout: ReturnType<typeof layoutMarkers>) {
  return layout.flatMap((m) => (m.kind === "university" ? [m.place.slug] : m.group.members.map((u) => u.slug)));
}

describe("map3d clusters (T24 /map)", () => {
  it("groups the 47 universities into their 40 real cities, five with more than one university", () => {
    const groups = cityGroups(places);
    expect(groups).toHaveLength(40);
    const multi = groups.filter((g) => g.members.length > 1).map((g) => `${g.city}:${g.members.length}`).sort();
    expect(multi).toEqual(["Bari:2", "Milan:3", "Naples:2", "Rome:3", "Turin:2"]);
  });

  it("represents every university exactly once at country scale and when zoomed right in", () => {
    for (const scale of [0.35, 0.6, 3, 40]) {
      const layout = layoutMarkers(cityGroups(places), flatScreen(scale));
      const slugs = slugsOf(layout);
      expect(slugs).toHaveLength(47);
      expect(new Set(slugs).size).toBe(47);
    }
  });

  it("keeps a university's own position when it is shown on its own", () => {
    const screen = flatScreen(40);
    const layout = layoutMarkers(cityGroups(places), screen);
    const padua = layout.find((m) => m.kind === "university" && m.place.slug === "padova");
    expect(padua && padua.kind === "university" ? padua.at : null).toEqual(screen(places.find((p) => p.slug === "padova")!));
  });

  it("groups overlapping markers at small scale and separates them when there is room", () => {
    const small = layoutMarkers(cityGroups(places), flatScreen(0.35));
    const large = layoutMarkers(cityGroups(places), flatScreen(40));
    expect(small.length).toBeLessThan(large.length);
    expect(large.filter((m) => m.kind === "university").length).toBeGreaterThan(small.filter((m) => m.kind === "university").length);
    // a group only ever holds universities whose markers would overlap
    for (const m of small) if (m.kind === "group") expect(isSeparated(m.group.members.map(flatScreen(0.35)))).toBe(false);
  });

  it("labels a group with its real cities", () => {
    const g = layoutMarkers(cityGroups(places.filter((p) => p.city === "Milan")), flatScreen(0.35));
    expect(g).toHaveLength(1);
    expect(g[0]!.kind).toBe("group");
    if (g[0]!.kind === "group") {
      expect(groupLabel(g[0]!.group)).toBe("Milan");
      expect(g[0]!.group.members.map((u) => u.slug).sort()).toEqual(["milan", "milano-bicocca", "polimi"]);
    }
    const two = layoutMarkers(cityGroups(places.filter((p) => p.city === "Padua" || p.city === "Venice")), flatScreen(0.35));
    if (two[0]!.kind === "group") expect(groupLabel(two[0]!.group)).toMatch(/^(Venice and Padua|Padua and Venice)$/);
  });
});

describe("map3d camera maths (T24 /map)", () => {
  it("zooms around the pointer: the point under it stays put", () => {
    const base = { x: 520, y: 260 };
    const before = toScreen(base, DEFAULT_VIEW, stage);
    const zoomed = zoomAt(DEFAULT_VIEW, stage, before, 2.5);
    const after = toScreen(base, zoomed, stage);
    expect(after.x).toBeCloseTo(before.x, 6);
    expect(after.y).toBeCloseTo(before.y, 6);
  });

  it("centres a point and keeps zoom, tilt and bearing inside their limits", () => {
    const v = centreOn(DEFAULT_VIEW, stage, { x: 600, y: 500 }, 3);
    const s = toScreen({ x: 600, y: 500 }, v, stage);
    expect(s.x).toBeCloseTo(stage.width / 2, 6);
    expect(s.y).toBeCloseTo(stage.height / 2, 6);
    const n = normaliseView({ zoom: 99, panX: 0, panY: 0, bearing: 400, pitch: 90 });
    expect(n.zoom).toBe(LIMITS.maxZoom);
    expect(n.pitch).toBe(LIMITS.maxPitch);
    expect(n.bearing).toBe(40);
  });

  it("fits a set of points inside the frame with padding", () => {
    const pts = [
      { x: 300, y: 200 },
      { x: 420, y: 330 },
    ];
    const v = fitPoints(DEFAULT_VIEW, stage, pts, 64, 5);
    for (const p of pts) {
      const s = toScreen(p, v, stage);
      expect(s.x).toBeGreaterThanOrEqual(63);
      expect(s.x).toBeLessThanOrEqual(stage.width - 63);
      expect(s.y).toBeGreaterThanOrEqual(63);
      expect(s.y).toBeLessThanOrEqual(stage.height - 63);
    }
  });

  it("keeps part of the map in view and eases the short way round", () => {
    const far = clampPan({ ...DEFAULT_VIEW, panX: 10_000, panY: -10_000 }, stage);
    expect(Math.abs(far.panX)).toBeLessThanOrEqual(stage.width);
    expect(Math.abs(far.panY)).toBeLessThanOrEqual(stage.height);
    const mid = lerpView({ ...DEFAULT_VIEW, bearing: 170 }, { ...DEFAULT_VIEW, bearing: -170 }, 0.5);
    expect(Math.abs(mid.bearing)).toBeCloseTo(180, 6);
  });
});
