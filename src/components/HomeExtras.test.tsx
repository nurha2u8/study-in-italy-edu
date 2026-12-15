import type { ReactNode } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { HOME_FAQ } from "@/data/faq";
import { HomeFaq, StudyLevels } from "./HomeExtras";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}));

describe("homepage FAQ", () => {
  it("shows every question that the FAQPage structured data declares, with the same answer", () => {
    const { container } = render(<HomeFaq />);
    for (const item of HOME_FAQ) {
      const summary = screen.getByText(item.question);
      const details = summary.closest("details");
      expect(details?.querySelector("p")?.textContent).toBe(item.answer);
    }
    // No question appears twice (the old visible list repeated IELTS with a conflicting answer).
    const questions = [...container.querySelectorAll("summary")].map((s) => s.textContent?.trim());
    expect(new Set(questions).size).toBe(questions.length);
    expect(questions.filter((q) => /IELTS/.test(q ?? ""))).toHaveLength(1);
  });
});

describe("study levels", () => {
  it("links each level to its existing destination and carries the PhD funding facts", () => {
    render(<StudyLevels />);
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["/finder", "/finder", "/guides/phd-in-italy"]);
    expect(screen.getByText("€1,200–€1,650, tax-free")).toBeTruthy();
    expect(screen.getByText("€1,624 per year")).toBeTruthy();
  });
});
