import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { HeroCard } from "./HeroCard";
import { ITALY_HERO_VIDEO } from "@/lib/hero-media";

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? reduce : false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("HeroCard (full-bleed photocard)", () => {
  it("plays a muted, looping, inline video over its poster when motion is allowed", async () => {
    mockReducedMotion(false);
    let container!: HTMLElement;
    await act(async () => {
      ({ container } = render(
        <HeroCard media={ITALY_HERO_VIDEO}>
          <h1>Title</h1>
        </HeroCard>,
      ));
    });
    const video = container.querySelector("video")!;
    expect(video).toBeTruthy();
    expect(video.muted).toBe(true);
    expect(video.loop).toBe(true);
    expect(video.hasAttribute("playsinline")).toBe(true);
    expect(video.getAttribute("preload")).toBe("metadata");
    expect(video.getAttribute("poster")).toBe(ITALY_HERO_VIDEO.image);
    expect(container.querySelector(".hero-card__media img")?.getAttribute("src")).toBe(ITALY_HERO_VIDEO.image);
  });

  it("keeps only the poster under prefers-reduced-motion", async () => {
    mockReducedMotion(true);
    let container!: HTMLElement;
    await act(async () => {
      ({ container } = render(
        <HeroCard media={ITALY_HERO_VIDEO}>
          <h1>Title</h1>
        </HeroCard>,
      ));
    });
    expect(container.querySelector("video")).toBeNull();
    expect(container.querySelector(".hero-card__media img")).toBeTruthy();
  });

  it("layers the content above the media and the scrim inside one card", () => {
    mockReducedMotion(true);
    const { container } = render(
      <HeroCard media={ITALY_HERO_VIDEO}>
        <h1>Title</h1>
      </HeroCard>,
    );
    const card = container.querySelector(".hero-card")!;
    const [media, scrim, content] = Array.from(card.children);
    expect(media!.className).toContain("hero-card__media");
    expect(scrim!.className).toContain("hero-scrim");
    expect(content!.className).toContain("z-10");
    expect(content!.querySelector("h1")?.textContent).toBe("Title");
  });
});
