import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { universities } from "@/data/universities";
import { UNIVERSITY_IMAGES } from "@/data/university-images";
import { CampusVignette3D } from "./CampusVignette3D";

describe("CampusVignette3D (university detail illustration)", () => {
  it("hides the decorative 3D scene from assistive technology, with nothing focusable inside", () => {
    const { container } = render(<CampusVignette3D universityName="University of Padua" />);
    const frame = container.querySelector(".campus-vignette__frame");
    expect(frame).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll("a, button, input, select, textarea, [tabindex]")).toHaveLength(0);
  });

  it("says in visible text that it is an illustration and not a model of the university", () => {
    const { getByText } = render(<CampusVignette3D universityName="University of Padua" />);
    expect(getByText(/not a model of the University of Padua campus/)).toBeInTheDocument();
  });

  it("names only the university's own verified campus photo, never invented landmarks", () => {
    const padova = UNIVERSITY_IMAGES["padova"]!;
    const { container } = render(<CampusVignette3D universityName="University of Padua" photoCaption={padova.caption} />);
    expect(container.querySelector("figcaption")?.textContent).toContain(`shows ${padova.caption}.`);
    const { container: without } = render(<CampusVignette3D universityName="University of Pisa" />);
    expect(without.querySelector("figcaption")?.textContent).not.toMatch(/photo at the top/);
  });

  it("draws no words, crests or signs on the buildings themselves", () => {
    const { container } = render(<CampusVignette3D universityName="University of Padua" />);
    expect(container.querySelector(".campus-vignette__frame")?.textContent?.trim()).toBe("");
    expect(container.querySelectorAll(".campus-vignette__frame text, .campus-vignette__frame img")).toHaveLength(0);
  });

  it("has a verified campus photo caption for every one of the 47 universities", () => {
    expect(universities).toHaveLength(47);
    for (const u of universities) expect(UNIVERSITY_IMAGES[u.slug]?.caption, u.slug).toBeTruthy();
  });
});
