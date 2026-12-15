import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Requirements } from "./Requirements";

describe("Requirements: IELTS band rule (admission)", () => {
  it("shows the published band rule as written, without repeating its prefix", () => {
    const { container } = render(<Requirements slug="padova" cgpa="" english="" />);
    expect(screen.getByText("No band less than 5.5")).toBeInTheDocument();
    expect(container.textContent).not.toContain("No band less than No band less than");
  });

  it("does not turn a 'no strict band requirement' rule into a minimum band", () => {
    const { container } = render(<Requirements slug="macerata" cgpa="" english="" />);
    expect(screen.getByText("No strict band requirement if MOI / Proficiency is provided")).toBeInTheDocument();
    expect(container.textContent).not.toContain("No band less than No strict");
  });

  it("says the rule is not published when the university has none", () => {
    const { container } = render(<Requirements slug="no-such-university" cgpa="" english="" />);
    expect(container.textContent).toContain("Not published");
  });
});
