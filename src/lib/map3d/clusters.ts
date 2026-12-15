import type { Point } from "./view";

/**
 * T24 /map: grouping universities whose markers would overlap on screen.
 *
 * 1. City groups come from the data: universities sharing a city and region in universities.json.
 *    Five cities hold more than one university (Milan 3, Rome 3, Turin 2, Naples 2, Bari 2), 1-10 km
 *    apart, so they stay one marker unless zoomed in far enough to tell them apart (with today's data
 *    most stay grouped even at the closest zoom, and their list chooses each university).
 * 2. On screen, any markers closer than the threshold (neighbouring cities on a phone, say) merge into
 *    one numbered group, labelled with its real member cities, until zooming in separates them.
 *
 * A group marker is drawn at the mean of its members' screen positions. It never replaces or moves any
 * university's own coordinates: a university shown on its own is always at its stored latitude and
 * longitude.
 */

export interface MapPlace {
  slug: string;
  name: string;
  city: string;
  region: string;
  lat: number;
  lng: number;
}

export interface CityGroup<T extends MapPlace = MapPlace> {
  key: string;
  city: string;
  region: string;
  members: T[];
}

/** A marker standing for more than one university. */
export interface MarkerGroup<T extends MapPlace = MapPlace> {
  key: string;
  members: T[];
  /** Distinct cities of the members, in map order. */
  cities: string[];
  /** Distinct regions of the members, in map order. */
  regions: string[];
}

export type MarkerLayout<T extends MapPlace = MapPlace> =
  | { kind: "university"; key: string; place: T; at: Point }
  | { kind: "group"; key: string; group: MarkerGroup<T>; at: Point };

/** Minimum on-screen distance (px) between two markers before they are shown separately. */
export const SPLIT_DISTANCE = 30;

const byMapOrder = (a: MapPlace, b: MapPlace) => b.lat - a.lat || a.lng - b.lng;

export function cityGroups<T extends MapPlace>(places: T[]): CityGroup<T>[] {
  const map = new Map<string, CityGroup<T>>();
  for (const p of places) {
    const key = `${p.city}|${p.region}`;
    const g = map.get(key) ?? { key, city: p.city, region: p.region, members: [] };
    g.members.push(p);
    map.set(key, g);
  }
  for (const g of map.values()) g.members.sort(byMapOrder);
  return [...map.values()].sort((a, b) => byMapOrder(a.members[0]!, b.members[0]!));
}

/** True when every pair is at least `distance` apart on screen. */
export function isSeparated(points: Point[], distance = SPLIT_DISTANCE): boolean {
  for (let i = 0; i < points.length; i += 1)
    for (let j = i + 1; j < points.length; j += 1)
      if (Math.hypot(points[i]!.x - points[j]!.x, points[i]!.y - points[j]!.y) < distance) return false;
  return true;
}

function makeGroup<T extends MapPlace>(members: T[]): MarkerGroup<T> {
  const sorted = [...members].sort(byMapOrder);
  return {
    key: `g:${sorted.map((m) => m.slug).join("+")}`,
    members: sorted,
    cities: [...new Set(sorted.map((m) => m.city))],
    regions: [...new Set(sorted.map((m) => m.region))],
  };
}

/** Decide which markers to draw for the current view. `screenOf` gives a university's screen point. */
export function layoutMarkers<T extends MapPlace>(
  groups: CityGroup<T>[],
  screenOf: (place: T) => Point,
  distance = SPLIT_DISTANCE,
): MarkerLayout<T>[] {
  // step 1: a city stays one item while its universities overlap
  const items: { members: T[]; at: Point }[] = [];
  for (const g of groups) {
    const pts = g.members.map(screenOf);
    if (g.members.length === 1 || isSeparated(pts, distance)) g.members.forEach((m, i) => items.push({ members: [m], at: pts[i]! }));
    else items.push({ members: [...g.members], at: { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length } });
  }
  // step 2: merge items that would still overlap on screen (greedy, in map order)
  const merged: { members: T[]; at: Point }[] = [];
  for (const it of items) {
    const near = merged.find((c) => Math.hypot(c.at.x - it.at.x, c.at.y - it.at.y) < distance);
    if (near) {
      const n = near.members.length;
      const k = it.members.length;
      near.at = { x: (near.at.x * n + it.at.x * k) / (n + k), y: (near.at.y * n + it.at.y * k) / (n + k) };
      near.members.push(...it.members);
    } else merged.push({ members: [...it.members], at: { ...it.at } });
  }
  return merged.map((c) =>
    c.members.length === 1
      ? { kind: "university" as const, key: `u:${c.members[0]!.slug}`, place: c.members[0]!, at: c.at }
      : { kind: "group" as const, key: makeGroup(c.members).key, group: makeGroup(c.members), at: c.at },
  );
}

/** A stable signature of which markers are shown, so React re-renders only when that changes. */
export function layoutSignature(layout: MarkerLayout[]): string {
  return layout.map((m) => m.key).join(",");
}

/** A short, truthful label for a group: its cities, or the one city. */
export function groupLabel(group: MarkerGroup): string {
  if (group.cities.length === 1) return group.cities[0]!;
  if (group.cities.length === 2) return `${group.cities[0]} and ${group.cities[1]}`;
  return `${group.cities.slice(0, -1).join(", ")} and ${group.cities[group.cities.length - 1]}`;
}
