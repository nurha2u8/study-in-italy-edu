import type { ComponentType, ReactNode } from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const navigateSpy = vi.fn();
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
  useNavigate: () => navigateSpy,
  Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("@/components/VisitorReport", () => ({
  VisitorReport: (p: { title: string }) => <div data-testid="visitor-report">{p.title}</div>,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  navigateSpy.mockReset();
});

const src = (rel: string) => readFileSync(resolve(__dirname, rel), "utf8");

async function renderRoute(path: string) {
  const mod = await import(`../routes/${path}.tsx`);
  const Page = (mod.Route as { options: { component: ComponentType } }).options.component;
  return render(<Page />);
}

type FetchCall = { url: string; body?: string | undefined };
function stubFetch(loginResponse: { status: number; body: unknown }) {
  const calls: FetchCall[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, body: init?.body as string | undefined });
      if (url === "/api/portal/me") return new Response(JSON.stringify({ ok: false }), { status: 401 });
      return new Response(JSON.stringify(loginResponse.body), { status: loginResponse.status });
    }),
  );
  return calls;
}

async function renderLogin() {
  await renderRoute("login");
  await screen.findByLabelText("Portal ID, email or phone number");
}

describe("/login", () => {
  it("labels both fields, has no H1 of its own and makes no security marketing claims", async () => {
    stubFetch({ status: 401, body: { ok: false, error: "Invalid credentials" } });
    await renderLogin();
    expect(screen.getByLabelText("Password").getAttribute("autocomplete")).toBe("current-password");
    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(0);
    expect(document.body.textContent).not.toMatch(/256-Bit|Anti-DDoS|paid students/i);
  });

  it("shows field errors without calling the login API when fields are empty", async () => {
    const calls = stubFetch({ status: 401, body: { ok: false } });
    await renderLogin();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByText("Enter your portal ID, email or phone number.")).toBeTruthy();
    expect(screen.getByText("Enter your password.")).toBeTruthy();
    expect(calls.filter((c) => c.url === "/api/auth/login")).toHaveLength(0);
  });

  it("sends the same login payload, shows a generic error and clears the password after a failure", async () => {
    const calls = stubFetch({ status: 401, body: { ok: false, error: "Invalid credentials" } });
    await renderLogin();
    fireEvent.change(screen.getByLabelText("Portal ID, email or phone number"), { target: { value: "  synthetic.student@example.test " } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "not-the-password" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    });
    const login = calls.find((c) => c.url === "/api/auth/login")!;
    expect(JSON.parse(login.body!)).toEqual({ identifier: "synthetic.student@example.test", password: "not-the-password" });
    expect(screen.getByRole("alert").textContent).toMatch(/do not match an active account/);
    expect((screen.getByLabelText("Password") as HTMLInputElement).value).toBe("");
  });

  it("explains the per-connection lockout on 429", async () => {
    stubFetch({ status: 429, body: { ok: false, error: "Too many failed attempts. Account locked for 15 minutes." } });
    await renderLogin();
    fireEvent.change(screen.getByLabelText("Portal ID, email or phone number"), { target: { value: "x" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "y" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    });
    expect(screen.getByRole("alert").textContent).toMatch(/from this connection\. Please wait 15 minutes/);
  });

  it("toggles password visibility with an accessible control", async () => {
    stubFetch({ status: 401, body: { ok: false } });
    await renderLogin();
    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(toggle);
    expect((screen.getByLabelText("Password") as HTMLInputElement).type).toBe("text");
    expect(screen.getByRole("button", { name: "Hide password" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("confirms the destination after a successful sign-in", async () => {
    stubFetch({ status: 200, body: { ok: true, role: "student", redirectTo: "/student" } });
    await renderLogin();
    fireEvent.change(screen.getByLabelText("Portal ID, email or phone number"), { target: { value: "EB-SYNTH-001" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "synthetic-pass" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    });
    expect(screen.getByRole("status").textContent).toMatch(/Opening your student workspace/);
  });
});

describe("/visitors", () => {
  it("is labelled as a staff report and asks search engines not to index it", async () => {
    await renderRoute("visitors");
    expect(screen.getByText(/^Staff only\./)).toBeTruthy();
    const file = src("../routes/visitors.tsx");
    expect(file).toContain('"noindex, nofollow"');
    expect(file).not.toMatch(/Public daily visitor/);
  });

  it("stays protected at the edge for signed-out users and students", () => {
    const server = src("../server.ts");
    expect(server).toMatch(/url\.pathname === "\/visitors"[\s\S]{0,400}session\.role === "student"[\s\S]{0,200}"\/login"/);
  });
});

describe("legal pages", () => {
  it.each([
    ["privacy-policy", ["Information We Collect", "We do not sell or rent student data to third parties."], "December 14, 2026", 5],
    ["terms", ["No Guaranteed Admission or Visa", "does not guarantee admission, scholarship awards, or visa issuance."], "December 4, 2026", 4],
  ] as const)("%s keeps its text and links every section from the contents list", async (page, phrases, updated, sections) => {
    await renderRoute(page);
    for (const p of phrases) expect(document.body.textContent).toContain(p);
    expect(document.body.textContent).toContain(`Last updated: ${updated}`);
    const links = within(screen.getByRole("navigation", { name: "On this page" })).getAllByRole("link");
    expect(links).toHaveLength(sections);
    for (const a of links) expect(document.getElementById(a.getAttribute("href")!.slice(1))).not.toBeNull();
  });
});

describe("site-wide copy and links", () => {
  it("no longer promises free or booked consultations in shared labels", () => {
    for (const f of ["../routes/index.tsx", "../components/Navigation.tsx", "../lib/page-hero-defaults.ts"]) {
      expect(src(f)).not.toMatch(/Free consultation|Book Free Consultation|Book Document Review/);
    }
    expect(src("../routes/index.tsx")).not.toMatch(/Read reviews from students who navigated/);
  });

  it("points CIMEA references to the Diplome service", () => {
    expect(src("../components/Footer.tsx")).toContain('href="https://cimea-diplome.it/"');
    expect(src("../components/Footer.tsx")).not.toContain("https://www.cimea.it/");
    expect(src("../lib/bot-knowledge.ts")).toContain("https://cimea-diplome.it/");
  });
});
