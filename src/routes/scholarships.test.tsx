import type { ComponentType, ReactNode } from "react";
import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DEFAULT_FULL_CMS_SNAPSHOT, fullCmsQuery } from "@/lib/admin-cms";
import { getNormalizedFallbackScholarships, scholarshipsFeedQuery } from "@/lib/scholarships";
import { MUR_DSU_REFERENCE_MINIMUMS } from "@/lib/cost-calculator";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
  Link: ({
    to,
    params,
    children,
    ...rest
  }: {
    to: string;
    params?: Record<string, string>;
    children: ReactNode;
  }) => {
    const href = Object.entries(params ?? {}).reduce((path, [k, v]) => path.replace(`$${k}`, v), to);
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

const { Route } = await import("./scholarships");

function renderPage() {
  const rows = getNormalizedFallbackScholarships();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(fullCmsQuery.queryKey, { ...DEFAULT_FULL_CMS_SNAPSHOT, pageConfigs: {} });
  client.setQueryData(scholarshipsFeedQuery.queryKey, {
    rows,
    sourceKind: "fallback",
    supabaseConfigured: false,
  });
  const Page = (Route as unknown as { options: { component: ComponentType } }).options.component;
  render(
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>,
  );
  return rows;
}

describe("/scholarships page", () => {
  it("has a single H1 from the page header and numbered H2 chapters", () => {
    renderPage();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const h2s = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(h2s).toHaveLength(7);
    expect(h2s).toContain("Find the agency for your university.");
  });

  it("shows facts computed from the feed, not hard-coded counts", () => {
    const rows = renderPage();
    const facts = screen.getByText("Regional agencies listed").closest("dl")!;
    const regions = new Set(rows.map((r) => r.region)).size;
    const unis = new Set(rows.flatMap((r) => r.university_slugs)).size;
    const values = [...facts.querySelectorAll("dd")].map((d) => d.textContent);
    expect(values).toEqual([String(rows.length), String(regions), String(unis), "0"]);
  });

  it("only shows the sourced MUR national minimums, never unsourced grant caps or ISEE thresholds", () => {
    renderPage();
    const table = screen.getByRole("table");
    expect(within(table).getByText("€7,171.11")).toBeTruthy();
    expect(within(table).getByText("€4,190.71")).toBeTruthy();
    expect(within(table).getByText("€2,890.16")).toBeTruthy();
    expect(document.body.textContent).toContain(MUR_DSU_REFERENCE_MINIMUMS.decree);
    for (const unsourced of ["8,500", "7,800", "25,000", "27,000", "100%"]) {
      expect(document.body.textContent).not.toContain(unsourced);
    }
  });

  it("lists every agency once the visitor asks, and finds agencies by university slug or name", () => {
    const rows = renderPage();
    expect(screen.getAllByRole("article")).toHaveLength(9);
    fireEvent.click(screen.getByRole("button", { name: /Show all \d+ agencies/ }));
    expect(screen.getAllByRole("article")).toHaveLength(rows.length);

    const search = screen.getByLabelText("University, region or agency");
    fireEvent.change(search, { target: { value: "padova" } });
    const names = screen.getAllByRole("article").map((a) => a.querySelector("h3")?.textContent);
    expect(names).toContain("ESU");

    fireEvent.change(search, { target: { value: "zzzz" } });
    expect(screen.getByText("No regional agency matches")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reset all filters" }));
    expect(screen.getAllByRole("article")).toHaveLength(rows.length);
  });

  it("keeps the existing next-step destinations", () => {
    renderPage();
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    for (const href of ["/guides/scholarship-dsu", "/cost-calculator", "/deadlines", "/consultation"]) {
      expect(hrefs).toContain(href);
    }
  });
});
