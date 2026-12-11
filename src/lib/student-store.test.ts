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

  it("never writes full student datasets to localStorage in Admin StudentStore and scrubs legacy cache keys", () => {
    const setItemSpy = vi.fn();
    const removeItemSpy = vi.fn();
    vi.stubGlobal("window", {
      localStorage: { getItem: vi.fn(() => null), setItem: setItemSpy, removeItem: removeItemSpy },
      dispatchEvent: vi.fn(),
    });
    vi.stubGlobal("localStorage", {
      getItem: vi.fn(() => null),
      setItem: setItemSpy,
      removeItem: removeItemSpy,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ ok: true, students: [] }), { status: 200 }))
    );

    const list = StudentStore.getStudents();
    expect(Array.isArray(list)).toBe(true);
    StudentStore.saveStudent(
      normalizeStudentRecord({ id: "EB-ADM-1", name: "Synthetic Admin Student", email: "adm@example.test" })
    );

    expect(setItemSpy).not.toHaveBeenCalled();
    expect(removeItemSpy).toHaveBeenCalledWith("eb_paid_students_v1");
  });
});
