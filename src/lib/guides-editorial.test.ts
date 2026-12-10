import fs from "node:fs";
import path from "node:path";
import { guideBySlug, guideCategories, guides } from "@/data/guides";

describe("Task 11B.2A Student Guides Editorial & Data Regressions", () => {
  it("contains 23 guide records with unique slugs and valid categories", () => {
    expect(guides).toHaveLength(23);
    const slugs = new Set(guides.map((g) => g.slug));
    expect(slugs.size).toBe(23);
    for (const g of guides) {
      expect(guideBySlug(g.slug)).toBe(g);
      expect(guideCategories).toContain(g.category);
    }
    expect(guideBySlug("nonexistent-guide-slug-11b2a")).toBeUndefined();
  });

  it("preserves MAECI €10,179.85 (AY 2026-28), 12-month statements, and MUR €7,171.11 DSU minimums", () => {
    const visaGuide = guideBySlug("student-visa");
    expect(visaGuide).toBeDefined();
    const visaText = JSON.stringify(visaGuide);
    expect(visaText).toContain("€10,179.85");
    expect(visaText).toContain("2026–2027 and 2027–2028");
    expect(visaText).toContain("12 months");
    expect(visaText).toContain("STUDY-VISA-University-pre-enrolment_updated.pdf");

    const dsuGuide = guideBySlug("scholarship-dsu");
    expect(dsuGuide).toBeDefined();
    const dsuText = JSON.stringify(dsuGuide);
    expect(dsuText).toContain("€7,171.11");
    expect(dsuText).toContain("€4,190.71");
    expect(dsuText).toContain("€2,890.16");
    expect(dsuText).not.toContain("€8,500");
  });

  it("configures accurate canonical URLs and avoids legacy /blog/$slug links in guide routes", () => {
    const rootDir = path.resolve(import.meta.dirname, "..");
    const guidesIndexSrc = fs.readFileSync(path.join(rootDir, "routes", "guides.index.tsx"), "utf8");
    const guidesDetailSrc = fs.readFileSync(path.join(rootDir, "routes", "guides.$slug.tsx"), "utf8");

    expect(guidesIndexSrc).toContain("PRODUCTION_ORIGIN");
    expect(guidesIndexSrc).not.toContain("https://alii.uk");
    expect(guidesIndexSrc).not.toContain("https://it.alii.uk/blog");
    expect(guidesIndexSrc).not.toContain("22 verified");
    expect(guidesIndexSrc).not.toMatch(/to=["']\/blog\/\$slug["']/);

    expect(guidesDetailSrc).toContain("PRODUCTION_ORIGIN");
    expect(guidesDetailSrc).toContain("/guides/${g.slug}");
    expect(guidesDetailSrc).not.toContain("https://alii.uk");
    expect(guidesDetailSrc).not.toContain("Verified for Academic Year");
    expect(guidesDetailSrc).not.toMatch(/to=["']\/blog\/\$slug["']/);
  });
});
