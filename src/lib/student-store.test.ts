import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  DEFAULT_DOCUMENT_CHECKLIST,
  StudentStore,
  normalizeStudentRecord,
} from "./student-store";

describe("StudentStore data integrity", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("initializes DEFAULT_DOCUMENT_CHECKLIST with Pending status and no fabricated filenames or dates", () => {
    expect(DEFAULT_DOCUMENT_CHECKLIST.length).toBeGreaterThan(0);
    for (const item of DEFAULT_DOCUMENT_CHECKLIST) {
      expect(item.status).toBe("Pending");
      expect(item.fileName).toBeUndefined();
      expect(item.submittedAt).toBeUndefined();
      expect(item.dataUrl).toBeUndefined();
    }
  });

  it("does not persist full student PII into localStorage on saveStudentSelf and returns error on failure", async () => {
    const setItemSpy = vi.fn();
    vi.stubGlobal("window", {
      localStorage: { getItem: vi.fn(() => null), setItem: setItemSpy },
      dispatchEvent: vi.fn(),
    });
    vi.stubGlobal("localStorage", { getItem: vi.fn(() => null), setItem: setItemSpy });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ ok: false, error: "Server rejected" }), { status: 400 }))
    );

    const sample = normalizeStudentRecord({
      id: "EB-TEST-1",
      name: "Fake Student",
      email: "fake@example.com",
      phone: "+8801700000000",
    });

    const result = await StudentStore.saveStudentSelf(sample);
    expect(result.ok).toBe(false);
    expect(setItemSpy).not.toHaveBeenCalled();
  });
});
