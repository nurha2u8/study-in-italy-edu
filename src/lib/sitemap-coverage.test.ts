import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import universities from "@/data/universities.json";

const sitemap = fs.readFileSync(path.join(process.cwd(), "public", "sitemap.xml"), "utf8");
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1] ?? "");
const slugs = (universities as Array<{ slug: string }>).map((u) => u.slug);

describe("static sitemap stays in step with the university data", () => {
  it("lists every university page", () => {
    const missing = slugs.filter((slug) => !locs.includes(`https://it.alii.uk/universities/${slug}`));
    expect(missing).toEqual([]);
  });

  it("does not list university pages that no longer exist in the data", () => {
    const known = new Set(slugs);
    const stale = locs
      .filter((loc) => loc.includes("/universities/"))
      .map((loc) => loc.split("/universities/")[1])
      .filter((slug) => slug && !known.has(slug));
    expect(stale).toEqual([]);
  });

  it("uses absolute https URLs only", () => {
    const bad = locs.filter((loc) => !/^https:\/\/it\.alii\.uk\//.test(loc));
    expect(bad).toEqual([]);
  });
});
