import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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

const { Route } = await import("./student");

// Synthetic record only — no real student data.
const student = {
  id: "EB-TEST-001",
  name: "Test Student",
  email: "test.student@example.test",
  phone: "+8801700000000",
  degreeLevel: "Master",
  targetYear: "2027/28",
  currentStage: "Documents",
  nextStepMessage: "Upload your passport scan.",
  academicBackground: {
    resultType: "BSc",
    resultGpa: "CGPA 3.40 / 4.00",
    passingYear: "2025",
    institution: "Example University",
    ieltsOverall: "6.5",
    ieltsNblt: { listening: "", reading: "", writing: "", speaking: "" },
  },
  financials: { totalServiceFee: 0, totalPaid: 0, totalDue: 0, currentDue: 0, currency: "BDT", paymentHistory: [] },
  applicationEmail: "",
  applicationEmailPassword: "",
  selectedUniversities: [],
  universityCredentials: [
    {
      id: "app-1",
      universityName: "University of Padua",
      universitySlug: "padova",
      subjectName: "Data Science",
      portalLink: "",
      userId: "synthetic-user-id",
      password: "synthetic-secret",
      status: "Draft",
      updatedAt: "2026-12-13T00:00:00.000Z",
    },
  ],
  activityLogs: [],
  profile: { notes: "" },
};

let updateStatus = 200;
let fetchSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  updateStatus = 200;
  window.history.replaceState(null, "", "/student");
  fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    const reply = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
    if (url.includes("/api/portal/me")) return reply({ ok: true, role: "student", data: student });
    if (url.includes("/api/portal/documents")) return reply({ ok: false, error: "Document storage service is not configured." }, 503);
    if (url.includes("/api/portal/student/update")) {
      if (updateStatus === 401) return reply({ ok: false, error: "Session expired or invalid" }, 401);
      return reply({ ok: true, student: JSON.parse(String((init as RequestInit).body)) });
    }
    if (url.includes("/api/deadlines")) return reply({ calls: [] });
    return reply({ ok: false }, 404);
  });
});

afterEach(() => {
  cleanup();
  fetchSpy.mockRestore();
});

function renderPortal() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(fullCmsQuery.queryKey, { ...DEFAULT_FULL_CMS_SNAPSHOT, pageConfigs: {} });
  const Page = (Route as unknown as { options: { component: ComponentType } }).options.component;
  render(
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>,
  );
}

describe("/student portal", () => {
  it("greets the student in the single H1 and leads with the adviser's next step", async () => {
    renderPortal();
    expect(await screen.findByRole("heading", { level: 1, name: "Welcome, Test" })).toBeTruthy();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByTestId("next-step").textContent).toBe("Upload your passport scan.");
    expect(screen.getByTestId("staff-stage").textContent).toBe("Documents");
    expect(document.querySelectorAll("main")).toHaveLength(0);
  });

  it("never renders stored portal credentials", async () => {
    window.history.replaceState(null, "", "/student#applications");
    renderPortal();
    await screen.findByText(/University portal login is on file/);
    expect(document.body.textContent).not.toContain("synthetic-user-id");
    expect(document.body.textContent).not.toContain("synthetic-secret");
  });

  it("sends the old #saved link to Applications, where the shortlist now lives", async () => {
    window.history.replaceState(null, "", "/student#saved");
    renderPortal();
    expect(await screen.findByRole("heading", { level: 2, name: "Your shortlist" })).toBeTruthy();
  });

  it("says when secure uploads are unavailable instead of offering a broken upload", async () => {
    window.history.replaceState(null, "", "/student#documents");
    renderPortal();
    expect(await screen.findByTestId("upload-unavailable")).toBeTruthy();
  });

  it("shows a sign-in prompt and restores the record when the session has expired", async () => {
    window.history.replaceState(null, "", "/student#applications");
    renderPortal();
    const status = await screen.findByLabelText(/Status/);
    updateStatus = 401;
    await act(async () => {
      fireEvent.change(status, { target: { value: "Submitted" } });
    });
    await waitFor(() => expect(screen.getByTestId("session-expired")).toBeTruthy());
    expect((screen.getByLabelText(/Status/) as HTMLSelectElement).value).toBe("Draft");
  });
});
