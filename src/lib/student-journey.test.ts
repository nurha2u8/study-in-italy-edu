import { describe, expect, it } from "vitest";
import { DEFAULT_DOCUMENT_CHECKLIST, type StudentDocumentItem, type UniversityApplicationCredential } from "@/lib/student-store";
import {
  APPLICATION_STATUS_GUIDANCE,
  checklistStats,
  deriveJourney,
  deriveNextActions,
  formatFileSize,
} from "@/lib/student-journey";

const app = (status: UniversityApplicationCredential["status"], id: string = status): UniversityApplicationCredential => ({
  id,
  universityName: "Synthetic University",
  universitySlug: "padova",
  subjectName: "Data Science",
  portalLink: "",
  userId: "",
  password: "",
  status,
  updatedAt: "2026-12-13T00:00:00.000Z",
});

const docs = (n: number, doneCount: number): StudentDocumentItem[] =>
  DEFAULT_DOCUMENT_CHECKLIST.slice(0, n).map((d, i) => ({ ...d, status: i < doneCount ? "Verified" : "Pending", driveUrl: undefined }));

describe("student journey (derived only from stored fields)", () => {
  it("marks the first unfinished step as current and never invents progress", () => {
    const steps = deriveJourney({ universityCredentials: [] }, docs(4, 0));
    expect(steps.map((s) => s.state)).toEqual(["done", "current", "upcoming", "upcoming", "upcoming", "upcoming"]);
    expect(steps[2]!.detail).toBe("0 of 4 checklist items");
  });

  it("recognises submitted, offer and visa statuses from the existing status list", () => {
    const steps = deriveJourney(
      { universityCredentials: [app("Submitted", "a"), app("Offer Received", "b"), app("Visa In-Progress", "c")] },
      docs(2, 2),
    );
    const byId = Object.fromEntries(steps.map((s) => [s.id, s]));
    expect(byId["documents"]!.state).toBe("done");
    expect(byId["submitted"]!.detail).toBe("3 submitted");
    expect(byId["offer"]!.state).toBe("done");
    expect(byId["visa"]!.state).toBe("current");
    expect(byId["visa"]!.detail).toBe("Visa In-Progress");
  });

  it("counts a shared link or Submitted as done, matching the previous page's rule", () => {
    const items: StudentDocumentItem[] = [
      { ...DEFAULT_DOCUMENT_CHECKLIST[0]!, status: "Pending", driveUrl: "https://example.test/doc" },
      { ...DEFAULT_DOCUMENT_CHECKLIST[1]!, status: "Submitted" },
      { ...DEFAULT_DOCUMENT_CHECKLIST[2]!, status: "Pending", driveUrl: undefined },
    ];
    expect(checklistStats(items)).toEqual({ total: 3, done: 2, verified: 0, remaining: 1 });
  });
});

describe("next actions", () => {
  it("puts the adviser's message first, then re-uploads, then derived steps", () => {
    const actions = deriveNextActions(
      { universityCredentials: [app("Draft")], nextStepMessage: "Book your CIMEA appointment." },
      docs(3, 1),
      2,
    );
    expect(actions.map((a) => a.id)).toEqual(["adviser", "reupload", "docs", "drafts"]);
    expect(actions[0]!.detail).toBe("Book your CIMEA appointment.");
    expect(actions[1]!.title).toBe("Replace 2 documents");
  });

  it("asks for a first university when none is tracked, and is empty when nothing is pending", () => {
    expect(deriveNextActions({ universityCredentials: [], nextStepMessage: "" }, docs(1, 1))[0]!.id).toBe("add-app");
    expect(deriveNextActions({ universityCredentials: [app("Submitted")] }, docs(1, 1))).toEqual([]);
  });

  it("has guidance for every application status and formats sizes", () => {
    for (const s of ["Draft", "Pending", "Submitted", "Under Evaluation", "Pre-enrolled", "Admitted", "Offer Received", "Waitlisted", "Rejected", "Visa In-Progress", "Visa Approved"] as const) {
      expect(APPLICATION_STATUS_GUIDANCE[s].length).toBeGreaterThan(10);
    }
    expect(formatFileSize(512 * 1024)).toBe("512 KB");
    expect(formatFileSize(10 * 1024 * 1024)).toBe("10.0 MB");
  });
});
