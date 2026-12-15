import type { ComponentType, ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { reviewsQuery, type ReviewRow } from "@/lib/scholarships";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
  Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}));

const submitConsultationRequest = vi.fn();
const submitReview = vi.fn();
vi.mock("@/lib/submissions.functions", () => ({
  submitConsultationRequest: (...a: unknown[]) => submitConsultationRequest(...a),
  submitReview: (...a: unknown[]) => submitReview(...a),
}));

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  submitConsultationRequest.mockReset();
  submitReview.mockReset();
});

async function renderForm() {
  const { ConsultationForm } = await import("@/components/Consultation");
  render(<ConsultationForm />);
}

const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("ConsultationForm", () => {
  it("shows field-level errors, focuses the first one and sends nothing", async () => {
    await renderForm();
    type(/^Email/, "not-an-email");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send consultation request" }));
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    });
    const name = screen.getByLabelText(/^Full name/);
    expect(name.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Enter your name (at least 2 characters).")).toBeTruthy();
    expect(screen.getByText("Enter a phone or WhatsApp number we can reach you on.")).toBeTruthy();
    expect(screen.getByText("Enter a valid email address, or leave it empty.")).toBeTruthy();
    expect(document.activeElement).toBe(name);
    expect(submitConsultationRequest).not.toHaveBeenCalled();
  });

  it("sends the same payload as before and shows request, appointment and follow-up states truthfully", async () => {
    submitConsultationRequest.mockResolvedValue({ success: true });
    await renderForm();
    type(/^Full name/, "Test Student");
    type(/^Phone or WhatsApp/, "+880 1700 000000");
    type(/^CGPA/, "3.40 / 4.00");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send consultation request" }));
    });
    expect(submitConsultationRequest).toHaveBeenCalledWith({
      data: {
        name: "Test Student",
        phone: "+880 1700 000000",
        email: undefined,
        city: undefined,
        level: "Master's",
        last_degree: undefined,
        cgpa: "3.40 / 4.00",
        intake: undefined,
        message: undefined,
        hp_website: "",
      },
    });
    const sent = screen.getByTestId("consultation-sent");
    expect(within(sent).getByText(/Request sent\./)).toBeTruthy();
    expect(within(sent).getByText(/Appointment not booked yet\./)).toBeTruthy();
    expect(within(sent).getByText(/Follow-up pending\./)).toBeTruthy();
    expect(sent.textContent).not.toMatch(/saved|confirmed|free|within \d/i);
    const wa = within(sent).getByRole("link", { name: /WhatsApp/ }).getAttribute("href")!;
    expect(wa).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    expect(decodeURIComponent(wa)).not.toContain("Test Student");
    expect(decodeURIComponent(wa)).not.toContain("1700");
  });

  it("shows an error and keeps the form when the server rejects the request", async () => {
    submitConsultationRequest.mockResolvedValue({ success: false, error: "Submission limit reached." });
    await renderForm();
    type(/^Full name/, "Test Student");
    type(/^Phone or WhatsApp/, "+880 1700 000000");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send consultation request" }));
    });
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Submission limit reached.");
    const help = within(alert).getByRole("link", { name: /WhatsApp/ }).getAttribute("href")!;
    expect(help).toMatch(/^https:\/\/wa\.me\//);
    expect(decodeURIComponent(help)).not.toMatch(/I sent/);
    expect(screen.queryByTestId("consultation-sent")).toBeNull();
  });

  it("silently accepts bot submissions that fill the honeypot without calling the server", async () => {
    await renderForm();
    const honeypot = document.querySelector('input[name="hp_website"]') as HTMLInputElement;
    fireEvent.change(honeypot, { target: { value: "spam.example" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send consultation request" }));
    });
    expect(submitConsultationRequest).not.toHaveBeenCalled();
    expect(screen.getByTestId("consultation-sent")).toBeTruthy();
  });
});

async function renderReviews(rows: ReviewRow[]) {
  const { Route } = await import("@/routes/reviews");
  const Page = (Route as unknown as { options: { component: ComponentType } }).options.component;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(reviewsQuery.queryKey, rows);
  render(
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>,
  );
}

describe("/reviews", () => {
  it("shows an honest empty state instead of invented stories, ratings or counts", async () => {
    await renderReviews([]);
    expect(screen.getByTestId("reviews-empty").textContent).toMatch(/No student reviews are published here yet/);
    expect(document.body.textContent).not.toMatch(/★|\d+(\.\d)? \/ 5|verified student/i);
    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(0);
  });

  it("renders submitted reviews as the student's own words, newest first, with long text intact", async () => {
    const long = "The document checklist helped me a lot. ".repeat(20).trim();
    await renderReviews([
      { id: "a", name: "Synthetic A", country: "Bangladesh", rating: 4, comment: "Older review.", created_at: "2026-10-01T10:00:00Z" },
      { id: "b", name: "Synthetic B", country: null, rating: 5, comment: long, created_at: "2026-11-15T10:00:00Z" },
    ]);
    const items = within(screen.getByTestId("reviews-list")).getAllByRole("listitem");
    expect(items[0]!.textContent).toContain("Synthetic B");
    expect(items[0]!.querySelector("blockquote")!.textContent).toBe(`“${long}”`);
    expect(items[0]!.textContent).toContain("Rated 5 of 5");
    expect(items[1]!.textContent).toContain("Bangladesh");
    expect(screen.getAllByText(/In the student's own words — not independently verified/)).toHaveLength(2);
  });

  it("says a review was sent, not posted, and uses plain validation messages", async () => {
    submitReview.mockResolvedValue({ success: true });
    await renderReviews([]);
    const form = screen.getByTestId("review-form");
    fireEvent.change(within(form).getByLabelText(/Name shown with your review/), { target: { value: "Synthetic" } });
    fireEvent.change(within(form).getByLabelText(/Your review/), { target: { value: "ok" } });
    await act(async () => {
      fireEvent.submit(form);
    });
    expect(within(form).getByRole("alert").textContent).toBe("Write at least 5 characters in your review.");
    fireEvent.change(within(form).getByLabelText(/Your review/), { target: { value: "Clear and honest guidance." } });
    fireEvent.click(within(form).getByLabelText(/^3/));
    await act(async () => {
      fireEvent.submit(form);
    });
    expect(submitReview).toHaveBeenCalledWith({ data: { name: "Synthetic", country: undefined, rating: 3, comment: "Clear and honest guidance.", hp_website: "" } });
    expect(within(form).getByRole("status").textContent).toBe("Thank you. Your review has been sent. It will appear here only after a member of our team approves it.");
    expect(form.textContent).not.toMatch(/posted/i);
  });
});
