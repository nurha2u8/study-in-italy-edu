import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { guides } from "@/data/guides";
import {
  EXPLORE_GROUPS,
  MOBILE_TABS,
  PRIMARY_NAV,
  allNavDestinations,
  isActivePath,
} from "./navigation";

const routesDir = path.resolve(__dirname, "../routes");

function routeExists(to: string): boolean {
  const guide = to.match(/^\/guides\/([^/]+)$/);
  if (guide) return guides.some((g) => g.slug === guide[1]);
  const name = to.replace(/^\//, "").replace(/\//g, ".");
  return (
    existsSync(path.join(routesDir, `${name}.tsx`)) ||
    existsSync(path.join(routesDir, `${name}.index.tsx`))
  );
}

describe("global navigation config", () => {
  it("links only to routes and guides that exist", () => {
    const missing = allNavDestinations().filter((to) => !routeExists(to));
    expect(missing).toEqual([]);
  });

  it("keeps blog routes out of navigation", () => {
    expect(allNavDestinations().filter((to) => to.startsWith("/blog"))).toEqual([]);
  });

  it("keeps the desktop bar to four links and puts Universities first on desktop and mobile", () => {
    expect(PRIMARY_NAV).toHaveLength(4);
    expect(PRIMARY_NAV[0]?.to).toBe("/universities");
    expect(MOBILE_TABS[0]?.to).toBe("/universities");
  });

  it("has no duplicate destinations inside the Explore panel or the primary bar", () => {
    const explore = EXPLORE_GROUPS.flatMap((g) => g.items.map((i) => i.to));
    expect(new Set(explore).size).toBe(explore.length);
    const primary = PRIMARY_NAV.map((i) => i.to);
    expect(explore.filter((to) => primary.includes(to))).toEqual([]);
  });

  it("gives every Explore item a label and description", () => {
    for (const item of EXPLORE_GROUPS.flatMap((g) => g.items)) {
      expect(item.label.trim()).not.toBe("");
      expect(item.desc.trim()).not.toBe("");
    }
  });
});

describe("isActivePath", () => {
  it("matches the page and its children", () => {
    expect(isActivePath("/universities", "/universities")).toBe(true);
    expect(isActivePath("/universities/bologna", "/universities")).toBe(true);
    expect(isActivePath("/universities/", "/universities")).toBe(true);
  });

  it("does not match sibling paths that share a prefix", () => {
    expect(isActivePath("/guidesx", "/guides")).toBe(false);
    expect(isActivePath("/deadline", "/deadlines")).toBe(false);
  });

  it("only matches the home route exactly", () => {
    expect(isActivePath("/", "/")).toBe(true);
    expect(isActivePath("/universities", "/")).toBe(false);
  });
});
