import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { AcademicStill3D } from "./AcademicStill3D";

describe("AcademicStill3D (Scholarships page still life)", () => {
  it("is decorative only: hidden from assistive technology with nothing focusable inside", () => {
    const { container } = render(<AcademicStill3D />);
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute("aria-hidden", "true");
    expect(root.querySelectorAll("a, button, input, select, textarea, [tabindex]")).toHaveLength(0);
  });

  it("carries no words, figures or seals that could read as an official document or an amount", () => {
    const { container } = render(<AcademicStill3D />);
    expect(container.textContent?.trim()).toBe("");
    expect(container.querySelectorAll("svg text, img")).toHaveLength(0);
  });

  it("builds the three books, the rolled diploma and the medal as 3D parts", () => {
    const { container } = render(<AcademicStill3D />);
    expect(container.querySelectorAll(".academic-still__book")).toHaveLength(3);
    expect(container.querySelectorAll(".academic-still__scroll")).toHaveLength(1);
    expect(container.querySelectorAll(".academic-still__medal-face")).toHaveLength(1);
    expect(container.querySelectorAll(".academic-still__ribbon-tail")).toHaveLength(2);
  });
});
