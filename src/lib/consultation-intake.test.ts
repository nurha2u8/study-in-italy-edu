import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CONSULTATION_NOT_RECORDED_ERROR,
  consultationFingerprint,
  DUPLICATE_WINDOW_MS,
  processConsultationRequest,
  resetConsultationMemory,
  type ConsultationRecord,
  type StoreOutcome,
} from "@/lib/consultation-intake";

const request: ConsultationRecord = { name: "Synthetic Student", phone: "+880 1712-345678", level: "Master's", cgpa: "3.4" };

function deps(outcome: StoreOutcome | Error, now = 1_000_000) {
  return {
    store: vi.fn(async () => {
      if (outcome instanceof Error) throw outcome;
      return outcome;
    }),
    now: () => now,
  };
}

beforeEach(() => resetConsultationMemory());

describe("processConsultationRequest", () => {
  it("reports success only when the row is saved", async () => {
    const d = deps("saved");
    expect(await processConsultationRequest(request, d)).toEqual({ success: true });
    expect(d.store).toHaveBeenCalledWith(request);
  });

  it("reports an honest failure when the database is missing, rejects the insert or throws", async () => {
    for (const outcome of ["unconfigured", "failed", new Error("connection reset")] as const) {
      resetConsultationMemory();
      expect(await processConsultationRequest(request, deps(outcome))).toEqual({
        success: false,
        error: CONSULTATION_NOT_RECORDED_ERROR,
      });
    }
  });

  it("does not insert the same request twice within the duplicate window", async () => {
    const first = deps("saved", 1_000_000);
    await processConsultationRequest(request, first);
    const again = deps("saved", 1_000_000 + 60_000);
    const sameButFormattedDifferently = { ...request, name: "  synthetic   student ", phone: "+8801712345678" };
    expect(await processConsultationRequest(sameButFormattedDifferently, again)).toEqual({ success: true, duplicate: true });
    expect(again.store).not.toHaveBeenCalled();
  });

  it("stores again after the window, or when the request differs", async () => {
    await processConsultationRequest(request, deps("saved", 0));
    const later = deps("saved", DUPLICATE_WINDOW_MS + 1);
    expect(await processConsultationRequest(request, later)).toEqual({ success: true });
    expect(later.store).toHaveBeenCalledTimes(1);
    const otherLevel = deps("saved", DUPLICATE_WINDOW_MS + 2);
    await processConsultationRequest({ ...request, level: "PhD" }, otherLevel);
    expect(otherLevel.store).toHaveBeenCalledTimes(1);
  });

  it("does not remember failed attempts, so a retry is stored", async () => {
    await processConsultationRequest(request, deps("failed"));
    const retry = deps("saved");
    expect(await processConsultationRequest(request, retry)).toEqual({ success: true });
    expect(retry.store).toHaveBeenCalledTimes(1);
  });

  it("builds the duplicate key without letters or spacing in the phone", () => {
    expect(consultationFingerprint(request)).toBe("synthetic student|8801712345678|Master's");
  });
});
