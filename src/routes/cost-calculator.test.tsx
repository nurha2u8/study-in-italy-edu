import type { ComponentType, ReactNode } from "react";
import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DEFAULT_FULL_CMS_SNAPSHOT, fullCmsQuery } from "@/lib/admin-cms";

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

const { Route } = await import("./cost-calculator");

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(fullCmsQuery.queryKey, { ...DEFAULT_FULL_CMS_SNAPSHOT, pageConfigs: {} });
  const Page = (Route as unknown as { options: { component: ComponentType } }).options.component;
  render(
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>,
  );
}

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const text = (id: string) => screen.getByTestId(id).textContent;

describe("/cost-calculator page", () => {
  it("has one H1 from the page header and starts the tool at H2", () => {
    renderPage();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 2, name: "University and programme length" })).toBeTruthy();
  });

  it("shows an empty state until costs are entered, then live totals that match the engine", () => {
    renderPage();
    expect(screen.getByTestId("estimate-empty")).toBeTruthy();

    type("Tuition", "1200");
    type("Regional tax and stamp duty", "156");
    type("Health insurance / SSN", "700");
    type("Rent and utilities", "400");
    type("Food and groceries", "200");
    type("Local transport", "25");
    type("Phone, internet and essentials", "75");
    type("Application fee", "30");
    type("Visa and VFS fees", "95");
    type("Residence permit (permesso)", "118");
    type("Flight to Italy", "550");
    type("Translations, attestations, setup", "100");
    type("Housing deposit", "800");

    expect(screen.queryByTestId("estimate-empty")).toBeNull();
    expect(text("recurring-annual-total")).toBe("€10,456");
    expect(text("sticky-annual-total")).toBe("€10,456");
    expect(text("monthly-equivalent-total")).toBe("€871.33");
    expect(text("initial-cash-total")).toBe("€1,693");
    expect(text("programme-total")).toBe("€21,805");
    expect(screen.getByText(/= €4,800 a year\./)).toBeTruthy();

    fireEvent.click(screen.getByLabelText("3 years"));
    expect(text("programme-total")).toBe("€32,261");
    expect(text("recurring-annual-total")).toBe("€10,456");
  });

  it("keeps DSU references and confirmed grants out of the estimate", () => {
    renderPage();
    type("Rent and utilities", "400");
    type("Food and groceries", "200");
    type("Tuition", "1200");
    fireEvent.change(screen.getByLabelText("DSU category, for reference"), { target: { value: "fuori_sede" } });
    expect(text("mur-reference-card")).toContain("€7,171.11");
    type("Confirmed grant", "4000");
    expect(text("confirmed-award-cashflow-box")).toContain("€4,400");
    expect(text("recurring-annual-total")).toBe("€8,400");
    expect(text("visa-proof-reference")).toContain("€10,179.85");
  });

  it("rejects negative input and resets everything with Start over", () => {
    renderPage();
    type("Rent and utilities", "-300");
    expect(text("recurring-annual-total")).toBe("€0");

    type("Rent and utilities", "500");
    fireEvent.click(screen.getByLabelText("4 years"));
    fireEvent.click(screen.getByRole("button", { name: /Start over/ }));
    expect(text("recurring-annual-total")).toBe("€0");
    expect((screen.getByLabelText("Rent and utilities") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText("2 years") as HTMLInputElement).checked).toBe(true);
  });

  it("uses only shared design tokens, no private hex palette", () => {
    const src = readFileSync(resolve(import.meta.dirname, "cost-calculator.tsx"), "utf8");
    expect(src.match(/#[0-9A-Fa-f]{6}\b/g) ?? []).toEqual([]);
    expect(src).not.toMatch(/<h1[\s>]/);
  });
});
