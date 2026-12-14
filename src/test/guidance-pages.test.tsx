import type { ComponentType, ReactNode } from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  APPLICATION_STAGES,
  isDeadlinePassed,
  OFFICIAL_CHECKLISTS,
  OFFICIAL_SOURCES,
  VISA_DEADLINES,
} from "@/data/student-guidance";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
  Link: ({ to, params, children, ...rest }: { to: string; params?: Record<string, string>; children: ReactNode }) => {
    const href = Object.entries(params ?? {}).reduce((path, [k, v]) => path.replace(`$${k}`, v), to);
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

const serverFn = vi.fn();
vi.mock("@tanstack/react-start", async (orig) => ({
  ...(await orig<object>()),
  useServerFn: () => serverFn,
}));

afterEach(() => {
  cleanup();
  serverFn.mockReset();
});

async function renderRoute(path: string) {
  const mod = await import(`../routes/${path}.tsx`);
  const Page = (mod.Route as { options: { component: ComponentType } }).options.component;
  return render(<Page />);
}

// The Embassy's IELTS 6.0 rule is now stated (embassy-language-policy.ts); what stays banned is calling it
// "mandatory" without the Universitaly exception, and offering other English tests as visa substitutes.
const UNSUPPORTED = [/mandatory IELTS/i, /(TOEFL|PTE|Duolingo)[^.]{0,30}(also accepted|accepted instead|equivalent)/i, /one year (old|before)/i, /accepted by all 47/i, /100% fully funded/i, /guaranteed/i];

describe("guidance data", () => {
  it("cites only https official sources and every cited source exists", () => {
    for (const s of Object.values(OFFICIAL_SOURCES)) expect(s.url).toMatch(/^https:\/\//);
    for (const stage of APPLICATION_STAGES) {
      for (const id of stage.sources) expect(OFFICIAL_SOURCES[id]).toBeDefined();
      for (const d of stage.documents) if (d.source) expect(OFFICIAL_SOURCES[d.source]).toBeDefined();
    }
    for (const id of OFFICIAL_CHECKLISTS) expect(OFFICIAL_SOURCES[id]).toBeDefined();
  });

  it("follows Universitaly's order of stages and labels the embassy decision", () => {
    expect(APPLICATION_STAGES.map((s) => s.id)).toEqual(["choose", "apply", "preenrol", "visa", "arrive"]);
    expect(APPLICATION_STAGES.find((s) => s.id === "visa")!.decider).toBe("embassy");
  });

  it("marks a visa deadline closed only after its day has ended", () => {
    const [first] = VISA_DEADLINES;
    expect(isDeadlinePassed(first.iso, new Date("2026-11-30T12:00:00+01:00"))).toBe(false);
    expect(isDeadlinePassed(first.iso, new Date("2026-12-13T09:00:00+01:00"))).toBe(true);
  });

  it("keeps unsupported claims out of the guidance sources and generators", () => {
    const files = [
      "../data/student-guidance.ts",
      "../lib/checklist.functions.ts",
      "../routes/checklist.tsx",
      "../routes/eligibility.tsx",
      "../routes/erasmus.tsx",
    ].map((f) => readFileSync(resolve(__dirname, f), "utf8"));
    for (const text of files) for (const re of UNSUPPORTED) expect(text).not.toMatch(re);
  });
});

describe("/checklist", () => {
  it("shows the five stages with required and conditional documents, and says ticks are not approvals", async () => {
    await renderRoute("checklist");
    expect(screen.getByTestId("stages").children).toHaveLength(5);
    expect(screen.getAllByText("Only in some cases").length).toBeGreaterThan(0);
    expect(document.body.textContent).toMatch(/Ticking an item records your own preparation only/);
    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(0);
    expect(within(screen.getByTestId("official-checklists")).getAllByRole("link")).toHaveLength(OFFICIAL_CHECKLISTS.length);
  });

  it("builds a personal checklist, tracks ticks locally and labels assistant output", async () => {
    serverFn.mockResolvedValue({
      university: "University of Padua",
      error: null,
      items: [
        { phase: "Assistant suggestion (not official guidance)", task: "Suggestion based on your note", detail: "Check your call.", sources: [] },
        { phase: "2. Qualification Recognition & Universitaly", task: "Submit Universitaly pre-enrolment application", detail: "…", sources: [{ title: "Universitaly", url: "https://www.universitaly.it/" }] },
      ],
    });
    await renderRoute("checklist");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Build my checklist" }));
    });
    const list = screen.getByTestId("personal-checklist");
    expect(within(list).getByText(/0 of 2/)).toBeTruthy();
    fireEvent.click(within(list).getByLabelText("Submit Universitaly pre-enrolment application"));
    expect(within(list).getByText(/1 of 2/)).toBeTruthy();
    expect(within(list).getByRole("progressbar").getAttribute("aria-valuenow")).toBe("50");
    expect(within(list).getByText(/Generated suggestion/)).toBeTruthy();
    expect(within(list).getByText(/not sent to anyone/)).toBeTruthy();
  });
});

describe("/eligibility", () => {
  it("separates who decides and covers every required section", async () => {
    await renderRoute("eligibility");
    const h2 = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    for (const t of ["Who decides what", "Academic qualifications", "Language requirements", "Programme requirements", "Application and pre-enrolment", "Only in some cases", "Next steps and official verification"]) {
      expect(h2).toContain(t);
    }
    expect(within(screen.getByTestId("who-decides")).getByText("Embassy decides")).toBeTruthy();
    expect(document.body.textContent).toMatch(/Nothing here is an admission, scholarship or visa\s*decision/);
  });

  it("shows comparison results as guidance with conservative labels", async () => {
    serverFn.mockResolvedValue({
      error: null,
      matches: [
        { slug: "padova", university: "University of Padua", city: "Padua", fit: "strong", explanation: "x", gaps: "y", published: { gpa: null, ielts: "6.5", other_english: null, tests: null }, sources: ["https://www.unipd.it/"] },
      ],
    });
    await renderRoute("eligibility");
    fireEvent.change(screen.getByLabelText(/GPA \/ CGPA/), { target: { value: "3.4" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Compare with published requirements" }));
    });
    const results = screen.getByTestId("compare-results");
    expect(within(results).getByText("No published minimum missed")).toBeTruthy();
    expect(within(results).getByText(/Guidance only\./)).toBeTruthy();
    expect(within(results).getAllByText("Not published")).toHaveLength(3);
  });
});

describe("/erasmus", () => {
  it("states that Erasmus+ is not a degree scholarship and links to European Commission sources", async () => {
    await renderRoute("erasmus");
    expect(screen.getByTestId("erasmus-key-point").textContent).toMatch(/not a scholarship for starting a degree in Italy/);
    const hrefs = within(screen.getByTestId("erasmus-sources")).getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(hrefs.filter((h) => h?.startsWith("https://erasmus-plus.ec.europa.eu/")).length).toBeGreaterThanOrEqual(4);
    expect(document.body.textContent).toContain("€1,400 a month");
    expect(document.body.textContent).toContain("€900 a month");
    expect(screen.getByTestId("erasmus-myths").textContent).toMatch(/Erasmus\+ will pay for my full degree/);
  });
});
