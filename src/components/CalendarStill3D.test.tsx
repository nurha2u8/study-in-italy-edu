import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { CalendarStill3D } from "./CalendarStill3D";

describe("CalendarStill3D (/deadlines closing visual)", () => {
  it("is hidden from assistive technology, with nothing focusable inside", () => {
    const { container } = render(<CalendarStill3D />);
    const frame = container.firstElementChild as HTMLElement;
    expect(frame).toHaveAttribute("aria-hidden", "true");
    expect(frame.querySelectorAll("a, button, input, select, textarea, [tabindex]")).toHaveLength(0);
  });

  it("carries no dates: no numerals, month names or text of any kind", () => {
    const { container } = render(<CalendarStill3D />);
    expect(container.textContent?.trim()).toBe("");
    expect(container.querySelectorAll("text, img, canvas, time")).toHaveLength(0);
  });

  it("draws a blank five-week grid on the front page, stacked pages behind it and a binding", () => {
    const { container } = render(<CalendarStill3D />);
    expect(container.querySelectorAll(".calendar-still__grid b")).toHaveLength(35);
    expect(container.querySelectorAll(".calendar-still__page")).toHaveLength(4);
    expect(container.querySelectorAll(".calendar-still__rings b").length).toBeGreaterThan(0);
  });
});
