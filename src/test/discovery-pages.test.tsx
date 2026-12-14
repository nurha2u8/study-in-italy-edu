import type { ComponentType, ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import fallbackCalls from "@/data/calls.json";
import { universities } from "@/data/universities";
import { buildCourseCatalogue, filterCourses, filterUniversities } from "@/lib/discovery";

// Minimal router: search params live in `currentSearch`; navigate() applies the page's updater to it.
let currentSearch: Record<string, unknown> = {};
const navigateSpy = vi.fn();
let rerenderPage: (() => void) | null = null;

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({ options, useSearch: () => currentSearch }),
  useNavigate: () => (opts: { search?: unknown }) => {
    navigateSpy(opts);
    if (typeof opts.search === "function") currentSearch = (opts.search as (p: unknown) => Record<string, unknown>)(currentSearch);
    else if (opts.search) currentSearch = opts.search as Record<string, unknown>;
    rerenderPage?.();
    return Promise.resolve();
  },
  useSearch: () => currentSearch,
  Link: ({ to, params, search, children, ...rest }: { to: string; params?: Record<string, string>; search?: Record<string, string>; children: ReactNode }) => {
    let href = Object.entries(params ?? {}).reduce((path, [k, v]) => path.replace(`$${k}`, v), to);
    const qs = new URLSearchParams(search ?? {}).toString();
    if (qs) href += `?${qs}`;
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

const store = new Map<string, string>();
beforeEach(() => {
  currentSearch = {};
  navigateSpy.mockClear();
  serverFn.mockReset();
  store.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});
afterEach(() => {
  rerenderPage = null;
  cleanup();
  vi.unstubAllGlobals();
});

async function renderRoute(path: string, search: Record<string, unknown> = {}) {
  currentSearch = search;
  const mod = await import(`../routes/${path}.tsx`);
  const Page = (mod.Route as { options: { component: ComponentType } }).options.component;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["calls"], fallbackCalls);
  const tree = () => (
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>
  );
  const utils = render(tree());
  rerenderPage = () => utils.rerender(tree());
  return utils;
}

const catalogue = buildCourseCatalogue();

describe("/finder", () => {
  it("shows a real result count, removable chips and URL-driven combined filters", async () => {
    await renderRoute("finder", { level: "master", area: "computer-science", region: "Lombardy" });
    const expected = filterCourses(catalogue, { level: "master", area: "computer-science", region: "Lombardy" });
    const heading = document.getElementById("course-results-heading")!;
    expect(heading.textContent).toContain(`${expected.length} courses`);
    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Remove filter: Lombardy" }));
    expect(currentSearch).toEqual({ level: "master", area: "computer-science" });
    const widened = filterCourses(catalogue, { level: "master", area: "computer-science" });
    expect(document.getElementById("course-results-heading")!.textContent).toContain(widened.length.toLocaleString("en-GB"));

    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(currentSearch).toEqual({});
  });

  it("shows an empty state with a reset when nothing matches", async () => {
    await renderRoute("finder", { q: "zzqx-nothing" });
    expect(screen.getByTestId("courses-empty")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Clear all filters" }));
    expect(currentSearch).toEqual({});
  });

  it("links each course to its university page and the official programme list", async () => {
    await renderRoute("finder", { q: "Computer Science", level: "master", region: "Veneto" });
    const first = within(screen.getByTestId("course-results")).getAllByRole("listitem")[0]!;
    const entry = filterCourses(catalogue, { q: "Computer Science", level: "master", region: "Veneto" }).sort(
      (a, b) => a.programme.localeCompare(b.programme) || a.university.localeCompare(b.university),
    )[0]!;
    expect(within(first).getByRole("link", { name: /University details/ }).getAttribute("href")).toBe(`/universities/${entry.slug}`);
    expect(within(first).getByRole("link", { name: /Official programme list/ }).getAttribute("href")).toBe(entry.officialUrl);
  });

  it("keeps the existing server matcher as a secondary tool", async () => {
    serverFn.mockResolvedValue({ matches: [], note: null, error: null });
    await renderRoute("finder");
    fireEvent.change(screen.getByLabelText("Your interests"), { target: { value: "renewable energy" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Suggest courses" }));
    });
    expect(serverFn).toHaveBeenCalledWith({ data: { interests: "renewable energy", level: "any", location: "" } });
  });
});

describe("/subjects", () => {
  it("lists study areas with counts computed from the data, and no scholarship or salary promises", async () => {
    await renderRoute("subjects");
    const areas = within(screen.getByTestId("subject-areas")).getAllByRole("link");
    expect(areas.length).toBe(16);
    expect(areas[0]!.getAttribute("href")).toBe("/subjects?area=computer-science");
    expect(document.body.textContent).not.toMatch(/100%|salar/i);
  });

  it("connects a programme title to Course Finder and its universities", async () => {
    await renderRoute("subjects", { area: "data-science" });
    const rows = within(screen.getByTestId("programme-titles")).getAllByRole("listitem");
    const link = within(rows[0]!).getByRole("link", { name: /Find matching courses/ });
    expect(link.getAttribute("href")).toMatch(/^\/finder\?q=.+&level=(bachelor|master|phd)$/);
    expect(screen.getByRole("link", { name: /Open in Course Finder/ }).getAttribute("href")).toBe("/finder?area=data-science");
    expect(screen.getByRole("link", { name: /on the map/ }).getAttribute("href")).toBe("/map?area=data-science");
  });
});

describe("/map", () => {
  it("lists the same universities the filters select, grouped by city, without invented scholarship claims", async () => {
    await renderRoute("map", { region: "Lombardy" });
    const expected = filterUniversities(universities, { region: "Lombardy" });
    const list = screen.getByTestId("map-list");
    expect(within(list).getAllByRole("button", { name: /Show on map/ })).toHaveLength(expected.length);
    expect(document.body.textContent).not.toMatch(/100% Tuition|€0 Tuition|Annual Grant/);
    expect(screen.queryByTestId("not-on-map")).toBeNull();
  });

  it("honours a list handed over from the directory and switches to the map on small screens", async () => {
    await renderRoute("map", { only: "padova,milan" });
    expect(within(screen.getByTestId("map-list")).getAllByRole("button", { name: /Show on map/ })).toHaveLength(2);
    fireEvent.click(within(screen.getByTestId("map-list")).getAllByRole("button", { name: /Show on map/ })[0]!);
    expect(currentSearch["view"]).toBe("map");
  });

  it("shows an empty state when nothing matches", async () => {
    await renderRoute("map", { q: "zzqx-nothing" });
    expect(screen.getByTestId("map-empty")).toBeTruthy();
  });

  it("filters by city with counts taken from the data", async () => {
    await renderRoute("map", { city: "Rome" });
    const rome = universities.filter((u) => u.city === "Rome");
    expect(screen.getByRole("option", { name: `Rome (${rome.length})` })).toBeTruthy();
    expect(within(screen.getByTestId("map-list")).getAllByRole("button", { name: /Show on map/ })).toHaveLength(rome.length);
    fireEvent.change(screen.getByLabelText("City"), { target: { value: "" } });
    expect(currentSearch["city"]).toBeUndefined();
  });
});

describe("/universities", () => {
  it("reads filters from the URL, shows chips and hands the same set to the map", async () => {
    await renderRoute("universities.index", { part: "north", area: "computer-science" });
    const expected = filterUniversities(universities, { part: "north", area: "computer-science" });
    const count = screen.getByText(`${expected.length} of ${universities.length} universities`);
    expect(count).toBeTruthy();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    // Role queries compute the accessible name of every candidate; across the page's ~47 university
    // cards that alone took over 4 s in jsdom. The map link and the filter chips live in the filter
    // section next to the result count, so the same queries are scoped to it.
    const filters = within(count.closest("section")!);
    expect(filters.getByRole("link", { name: /See on the map/ }).getAttribute("href")).toBe("/map?part=north&area=computer-science");
    fireEvent.click(filters.getByRole("button", { name: "Remove filter: North" }));
    expect(currentSearch).toEqual({ area: "computer-science" });
  });
});
