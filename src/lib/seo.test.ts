import fs from "node:fs";
import path from "node:path";
import { guides } from "@/data/guides";
import { buildCanonicalUrl, PRODUCTION_ORIGIN } from "@/lib/seo";

describe("Task 11B.2A.2 Production Canonical Host Alignment", () => {
  const repoRoot = path.resolve(import.meta.dirname, "..", "..");
  const routesDir = path.join(repoRoot, "src", "routes");

  it("uses https://it.alii.uk as the production canonical origin", () => {
    expect(PRODUCTION_ORIGIN).toBe("https://it.alii.uk");
    expect(buildCanonicalUrl("/")).toBe("https://it.alii.uk/");
    expect(buildCanonicalUrl("/guides")).toBe("https://it.alii.uk/guides");
    expect(buildCanonicalUrl("/guides/student-visa/")).toBe("https://it.alii.uk/guides/student-visa");
    expect(buildCanonicalUrl("/cities?region=Lombardy#top")).toBe("https://it.alii.uk/cities");
    expect(buildCanonicalUrl("/universities/polimi")).toBe("https://it.alii.uk/universities/polimi");

    for (const guide of guides) {
      expect(buildCanonicalUrl(`/guides/${guide.slug}`)).toBe(`https://it.alii.uk/guides/${guide.slug}`);
    }
  });

  it("emits canonical only from __root.tsx and never uses apex https://alii.uk in route SEO metadata", () => {
    const routeFiles = fs.readdirSync(routesDir).filter((f) => f.endsWith(".tsx"));
    const apexRegex = /https:\/\/alii\.uk(?:\/|["'`]|$)/;

    for (const file of routeFiles) {
      const content = fs.readFileSync(path.join(routesDir, file), "utf8");
      expect(content).not.toMatch(apexRegex);
      if (file === "__root.tsx") {
        expect(content).toContain("buildCanonicalUrl");
        expect(content).toContain('rel: "canonical"');
      } else {
        expect(content).not.toContain('rel: "canonical"');
      }
    }
  });

  it("uses https://it.alii.uk in sitemap.xml and robots.txt without apex https://alii.uk", () => {
    const sitemap = fs.readFileSync(path.join(repoRoot, "public", "sitemap.xml"), "utf8");
    const robots = fs.readFileSync(path.join(repoRoot, "public", "robots.txt"), "utf8");

    expect(sitemap).toContain("<loc>https://it.alii.uk/</loc>");
    expect(sitemap).toContain("<loc>https://it.alii.uk/guides</loc>");
    expect(sitemap).not.toMatch(/https:\/\/alii\.uk(?:\/|<)/);

    expect(robots).toContain("Sitemap: https://it.alii.uk/sitemap.xml");
    expect(robots).not.toMatch(/https:\/\/alii\.uk(?:\/|\s|$)/);
  });
});
