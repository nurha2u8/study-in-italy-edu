import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import bundledCalls from "@/data/calls.json";
import type { CallRow } from "@/lib/deadlines";
import { DEADLINE_SOURCE_PAGE, databaseProvenance, liveSourceProvenance } from "@/lib/deadline-provenance";
import { DeadlineSourceNote } from "./DeadlineSourceNote";

const NOW = new Date("2026-12-15T06:00:00Z");
const rows = [{ id: "padova__1st-call__x" }];

function note() {
  return screen.getByRole("note", { name: "About this deadline data" });
}

describe("DeadlineSourceNote", () => {
  it("is quiet for current database data and names the aggregator, not an official source", () => {
    render(<DeadlineSourceNote provenance={databaseProvenance({ synced_at: "2026-12-15T04:00:00Z", status: "ok" }, null)} calls={rows} now={NOW} />);
    const el = note();
    expect(el.dataset["sourceMode"]).toBe("database");
    expect(el.dataset["tone"]).toBe("neutral");
    expect(el.textContent).toContain("Last successful database sync: 15 Dec 2026, 10:00 (Dhaka time).");
    expect(el.textContent).toContain("an external deadline aggregator, not official university data");
    const link = within(el).getByRole("link", { name: /AbroadWithShariar Italian university list/ });
    expect(link.getAttribute("href")).toBe(DEADLINE_SOURCE_PAGE);
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("warns when the page shows the bundled fallback, even without metadata", () => {
    render(<DeadlineSourceNote provenance={null} calls={bundledCalls as CallRow[]} now={NOW} />);
    const el = note();
    expect(el.dataset["sourceMode"]).toBe("bundled_fallback");
    expect(el.dataset["tone"]).toBe("warning");
    expect(el.textContent).toContain("Showing saved fallback data because the live source is unavailable.");
  });

  it("stays neutral for a live source read and says when metadata is missing", () => {
    const { unmount } = render(<DeadlineSourceNote provenance={liveSourceProvenance("2026-12-15T05:45:00Z")} calls={rows} now={NOW} />);
    expect(note().dataset["tone"]).toBe("neutral");
    expect(note().textContent).toContain("Read directly from the source on 15 Dec 2026, 11:45 (Dhaka time).");
    unmount();
    render(<DeadlineSourceNote provenance={null} calls={rows} now={NOW} />);
    expect(note().dataset["sourceMode"]).toBe("unknown");
    expect(note().textContent).toContain("could not be loaded");
  });
});
