import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { JourneyStill3D } from "./JourneyStill3D";

describe("JourneyStill3D (/checklist student-journey still life)", () => {
  it("hides the decorative scene from assistive technology, with nothing focusable inside", () => {
    const { container } = render(<JourneyStill3D />);
    expect(container.querySelector(".journey-still__frame")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll("a, button, input, select, textarea, [tabindex]")).toHaveLength(0);
  });

  it("puts no words, numbers, codes or seals on any object", () => {
    const { container } = render(<JourneyStill3D />);
    const frame = container.querySelector(".journey-still__frame")!;
    expect(frame.textContent?.trim()).toBe("");
    expect(frame.querySelectorAll("text, img, canvas")).toHaveLength(0);
  });

  it("composes the four journey objects and names the journey in its caption", () => {
    const { container, getByText } = render(<JourneyStill3D />);
    for (const part of ["folder", "paper", "booklet", "pass", "tag"]) {
      expect(container.querySelectorAll(`.journey-still__${part}`), part).toHaveLength(1);
    }
    expect(getByText("Prepare · Apply · Get ready · Study in Italy")).toBeInTheDocument();
  });
});
