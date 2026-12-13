import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DEFAULT_FULL_CMS_SNAPSHOT, fullCmsQuery } from "@/lib/admin-cms";
import type { CentsLiveResult } from "@/lib/cents";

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

// The CEnT-S source is a server function that scrapes CISIA; tests must never reach it.
const liveResult: { current: CentsLiveResult | Error } = { current: new Error("unset") };
vi.mock("@/lib/cents", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/cents")>();
  const respond = async () => {
    if (liveResult.current instanceof Error) throw liveResult.current;
    return liveResult.current;
  };
  return { ...actual, fetchLiveCentsData: vi.fn(respond), refreshLiveCentsData: vi.fn(respond) };
});

const { Route } = await import("./cents-seat-tracker");
const { OFFICIAL_SESSIONS } = await import("@/lib/cents");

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

// Node's experimental global localStorage shadows jsdom's and is unavailable here; use an in-memory store.
function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => (data.has(k) ? data.get(k)! : null),
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  };
}

let fetchSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage());
  fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
    const body = JSON.parse(String((init as RequestInit)?.body ?? "{}"));
    const payload =
      body.action === "unsubscribe"
        ? { ok: true }
        : { ok: true, phone: "+8801711111111", whatsappSent: false, deliveryError: "mocked" };
    return new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } });
  });
});

afterEach(() => {
  cleanup();
  fetchSpy.mockRestore();
  vi.unstubAllGlobals();
});

describe("/cents-seat-tracker page", () => {
  it("renders one H1 and keeps seat-data status separate from alert status", async () => {
    liveResult.current = { sessions: OFFICIAL_SESSIONS, source: "cisia", fetchedAt: "2026-12-13T12:50:00.000Z" };
    renderPage();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    await waitFor(() => expect(screen.getByTestId("seat-data-status").textContent).toContain("Official CISIA calendar"));
    expect(screen.getByTestId("fetched-at").textContent).not.toMatch(/checking|not available/);
    expect(screen.getByTestId("alert-status").textContent).toContain("Not set up on this device");
    expect(screen.getByTestId("alert-status").textContent).toContain("not yet confirmed in production");
  });

  it("labels a cached copy and a baseline fallback honestly, without claiming a fresh fetch", async () => {
    liveResult.current = { sessions: OFFICIAL_SESSIONS, source: "cisia", fetchedAt: "2026-12-13T12:00:00.000Z", cached: true };
    renderPage();
    await waitFor(() => expect(screen.getByTestId("seat-data-status").textContent).toContain("Saved copy of the CISIA calendar"));
    cleanup();

    liveResult.current = { sessions: OFFICIAL_SESSIONS, source: "baseline", fetchedAt: "" };
    renderPage();
    await waitFor(() => expect(screen.getByTestId("seat-data-status").textContent).toContain("Saved baseline schedule"));
    expect(screen.getByTestId("fetched-at").textContent).toBe("not available");
    expect(screen.getAllByText(/could not be reached/).length).toBeGreaterThan(0);
  });

  it("validates consent and phone before calling the API", async () => {
    liveResult.current = { sessions: OFFICIAL_SESSIONS, source: "cisia", fetchedAt: "2026-12-13T12:50:00.000Z" };
    renderPage();
    const submit = screen.getByRole("button", { name: /Turn on free seat alerts/ });
    fireEvent.click(submit);
    expect((await screen.findByRole("alert")).textContent).toMatch(/agree to receive WhatsApp seat alerts/);

    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.change(screen.getByLabelText(/WhatsApp number/), { target: { value: "12" } });
    fireEvent.click(submit);
    expect((await screen.findByRole("alert")).textContent).toMatch(/Invalid WhatsApp number/);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("posts the existing registration contract, then unsubscribes with the existing action", async () => {
    liveResult.current = { sessions: OFFICIAL_SESSIONS, source: "cisia", fetchedAt: "2026-12-13T12:50:00.000Z" };
    renderPage();
    fireEvent.change(screen.getByLabelText(/WhatsApp number/), { target: { value: "01711111111" } });
    fireEvent.change(screen.getByLabelText(/Full name/), { target: { value: "Test Student" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /Turn on free seat alerts/ }));

    await screen.findByTestId("alert-success");
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe("/api/seat-alerts/register");
    expect(JSON.parse(String((init as RequestInit).body))).toEqual({
      full_name: "Test Student",
      name: "Test Student",
      phone: "+8801711111111",
      email: "",
      consent: true,
    });
    expect(screen.getByTestId("alert-status").textContent).toContain("Alerts on for this device");
    expect(JSON.parse(localStorage.getItem("eb_cents_subscriber")!).subscribed).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /Turn off alerts/ }));
    await waitFor(() => expect(screen.getByTestId("alert-status").textContent).toContain("Not set up on this device"));
    expect(JSON.parse(String((fetchSpy.mock.calls[1]![1] as RequestInit).body))).toEqual({
      phone: "+8801711111111",
      action: "unsubscribe",
    });
    expect(localStorage.getItem("eb_cents_subscriber")).toBeNull();
  });
});
