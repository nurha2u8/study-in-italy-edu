import type { ReactNode } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { CallCard } from "./CallCard";
import type { CallRow } from "@/lib/deadlines";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to: _to, params: _params, ...rest }: { to: string; params?: unknown; children: ReactNode }) => (
    <a href="#" {...rest}>
      {children}
    </a>
  ),
}));

const messina: CallRow = {
  id: "messina-1st",
  university_slug: "messina",
  university_name: "University of Messina",
  call_name: "1st Call",
  level: "All",
  open_date: "2026-12-01",
  close_date: "2026-12-20",
  fee: "€40",
  portal_url: "https://international.unime.it/",
  notes: null,
};

describe("CallCard", () => {
  it("shows one canonical day figure for a closing-soon round, even after midnight in Dhaka", () => {
    const lateNight = new Date("2026-12-13T19:00:00Z");
    const { container } = render(<CallCard call={messina} now={lateNight} />);
    const text = container.textContent ?? "";
    expect(screen.getByText("6 days left")).toBeTruthy();
    expect(text).toContain("until 23:59 Rome time");
    // No second, time-based day count (previously "7d · 03h · 59m").
    expect(text).not.toMatch(/\d+d\s*·/);
    expect(text).not.toContain("7 days");
  });

  it("puts the decisive date top-right and does not repeat it in the detail row", () => {
    const { container } = render(<CallCard call={messina} now={new Date("2026-12-13T12:00:00Z")} />);
    const terms = [...container.querySelectorAll("dt")].map((dt) => dt.textContent);
    expect(terms).toEqual(["Opens", "Fee", "Level"]);
    expect(screen.getByText("20 Dec 2026")).toBeTruthy();
    expect(screen.getByText("Closing Soon")).toBeTruthy();
    expect(container.querySelector("article")?.getAttribute("data-status")).toBe("closing_soon");
  });

  it("counts down to opening for an opening-soon round", () => {
    const upcoming: CallRow = { ...messina, id: "messina-2nd", open_date: "2027-02-02", close_date: "2027-03-19" };
    const { container } = render(<CallCard call={upcoming} now={new Date("2027-01-28T08:00:00Z")} />);
    expect(screen.getByText("Opens in 5 days")).toBeTruthy();
    expect([...container.querySelectorAll("dt")].map((dt) => dt.textContent)).toEqual(["Closes", "Fee", "Level"]);
  });
});
