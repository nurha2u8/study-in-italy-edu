import { describe, expect, it, vi } from "vitest";
import {
  CONSULTATION_NOT_RECORDED_ERROR,
  consultationTags,
  processConsultationRequest,
  type ConsultationIntakeDeps,
  type ConsultationRecord,
} from "@/lib/consultation-intake";

const request: ConsultationRecord = { name: "Synthetic Student", phone: "01712345678", level: "Master's", cgpa: "3.4" };

function deps(store: Awaited<ReturnType<ConsultationIntakeDeps["store"]>> | Error, crm: Awaited<ReturnType<ConsultationIntakeDeps["syncCrm"]>> | Error) {
  return {
    store: vi.fn(async () => {
      if (store instanceof Error) throw store;
      return store;
    }),
    syncCrm: vi.fn(async () => {
      if (crm instanceof Error) throw crm;
      return crm;
    }),
  };
}

describe("processConsultationRequest", () => {
  it("reports success with both records when the row is saved and the CRM contact is created", async () => {
    const d = deps("saved", "synced");
    expect(await processConsultationRequest(request, d)).toEqual({ success: true, saved: true, crmSynced: true });
    expect(d.store).toHaveBeenCalledWith(request);
    expect(d.syncCrm).toHaveBeenCalledWith({ phone: "+8801712345678", name: "Synthetic Student", tags: ["web-consultation", "consultation-master"] });
  });

  it("still succeeds when only one of the two records is made", async () => {
    expect(await processConsultationRequest(request, deps("saved", "failed"))).toEqual({ success: true, saved: true, crmSynced: false });
    expect(await processConsultationRequest(request, deps("failed", "synced"))).toEqual({ success: true, saved: false, crmSynced: true });
    expect(await processConsultationRequest(request, deps("unconfigured", "synced"))).toEqual({ success: true, saved: false, crmSynced: true });
  });

  it("reports a failure when the request was recorded nowhere, instead of claiming success", async () => {
    for (const [store, crm] of [["failed", "failed"], ["unconfigured", "unconfigured"], ["failed", "unconfigured"]] as const) {
      expect(await processConsultationRequest(request, deps(store, crm))).toEqual({
        success: false,
        error: CONSULTATION_NOT_RECORDED_ERROR,
        saved: false,
        crmSynced: false,
      });
    }
  });

  it("treats thrown errors as failures", async () => {
    const result = await processConsultationRequest(request, deps(new Error("db down"), new Error("timeout")));
    expect(result.success).toBe(false);
  });

  it("skips the CRM when the phone number cannot be normalised, and relies on the saved row", async () => {
    const d = deps("saved", "synced");
    const result = await processConsultationRequest({ ...request, phone: "12345" }, d);
    expect(d.syncCrm).not.toHaveBeenCalled();
    expect(result).toEqual({ success: true, saved: true, crmSynced: false });
  });

  it("tags every level, with undecided as the fallback", () => {
    expect(consultationTags("Bachelor's")).toEqual(["web-consultation", "consultation-bachelor"]);
    expect(consultationTags("PhD")).toEqual(["web-consultation", "consultation-phd"]);
    expect(consultationTags("Not sure yet")).toEqual(["web-consultation", "consultation-undecided"]);
    expect(consultationTags("other")).toEqual(["web-consultation", "consultation-undecided"]);
  });
});
