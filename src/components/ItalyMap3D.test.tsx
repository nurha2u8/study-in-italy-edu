import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { universities } from "@/data/universities";
import { ITALY_PATH, ITALY_VIEWBOX, projectLonLat } from "@/data/geo/italy-outline";
import { ItalyMap3D } from "./ItalyMap3D";

describe("ItalyMap3D (homepage signature map)", () => {
  it("places one marker per university city, from the coordinates in universities.json only", () => {
    const { container } = render(<ItalyMap3D />);
    const cities = new Set(universities.map((u) => u.city.trim().toLowerCase()));
    const markers = container.querySelectorAll(".italy-map__marker");
    expect(markers.length).toBe(cities.size);
    for (const m of markers) {
      const el = m as HTMLElement;
      const x = parseFloat(el.style.left);
      const y = parseFloat(el.style.top);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(100);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(100);
    }
  });

  it("is one labelled image for screen readers with nothing focusable inside", () => {
    const { getByRole, container } = render(<ItalyMap3D />);
    const img = getByRole("img");
    expect(img.getAttribute("aria-label")).toMatch(/Map of Italy marking the \d+ cities of the \d+ public universities/);
    expect(container.querySelectorAll("a, button, input, [tabindex]").length).toBe(0);
  });

  it("projects known places into the right part of the outline", () => {
    // Milan sits north of Rome, Rome north of Palermo; Venice east of Turin.
    const milan = projectLonLat(9.19, 45.46);
    const rome = projectLonLat(12.5, 41.9);
    const palermo = projectLonLat(13.36, 38.12);
    const turin = projectLonLat(7.69, 45.07);
    const venice = projectLonLat(12.33, 45.44);
    expect(milan.y).toBeLessThan(rome.y);
    expect(rome.y).toBeLessThan(palermo.y);
    expect(venice.x).toBeGreaterThan(turin.x);
    for (const p of [milan, rome, palermo, turin, venice]) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(ITALY_VIEWBOX.width);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(ITALY_VIEWBOX.height);
    }
    // Four land masses (mainland, Sicily, Sardinia, Elba), kept small.
    expect(ITALY_PATH.match(/M/g)?.length).toBe(4);
    expect(ITALY_PATH.length).toBeLessThan(12_000);
  });
});
