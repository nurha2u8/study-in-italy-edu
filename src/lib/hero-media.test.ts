import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { guides } from "@/data/guides";
import { GUIDE_REUSE_NOTE, ROUTE_HERO_MEDIA, guideHeroMedia } from "./hero-media";

const publicFile = (p: string) => resolve(__dirname, "../../public", p.replace(/^\//, ""));

describe("route hero media map (T16)", () => {
  const entries = Object.entries(ROUTE_HERO_MEDIA);

  it("gives every top-level page its own photo or video", () => {
    const images = entries.map(([, m]) => m.image);
    expect(new Set(images).size).toBe(images.length);
  });

  it("uses both videos from design-reference-assets, each with a poster", () => {
    const videos = entries.filter(([, m]) => m.kind === "video");
    expect(videos.map(([route]) => route).sort()).toEqual(["/", "/universities"]);
    for (const [, m] of videos) {
      expect(m.video).toMatch(/\.mp4$/);
      expect(m.image).toMatch(/\.webp$/);
    }
  });

  it("serves every referenced file from public/, so no hero 404s", () => {
    const all = [...entries.map(([, m]) => m), ...guides.map((g) => guideHeroMedia(g.slug))];
    for (const m of all) {
      expect(existsSync(publicFile(m.image)), m.image).toBe(true);
      if (m.video) expect(existsSync(publicFile(m.video)), m.video).toBe(true);
      for (const part of (m.srcSet ?? "").split(",").filter(Boolean)) {
        const file = part.trim().split(" ")[0]!;
        expect(existsSync(publicFile(file)), file).toBe(true);
      }
    }
  });

  it("sets a focal point and a scrim for every asset", () => {
    for (const [, m] of entries) {
      expect(m.position).toMatch(/^\d+% \d+%$/);
      expect(["soft", "medium", "strong"]).toContain(m.scrim);
    }
  });

  it("covers every guide, and lists the ones that still share a top-level asset", () => {
    for (const g of guides) expect(guideHeroMedia(g.slug).image).toBeTruthy();
    const sharing = guides.filter((g) => entries.some(([, m]) => m.image === guideHeroMedia(g.slug).image));
    expect(sharing.map((g) => g.slug).sort()).toEqual([...GUIDE_REUSE_NOTE].sort());
  });
});
