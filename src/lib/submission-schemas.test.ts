import { describe, expect, it } from "vitest";
import { reviewSubmissionSchema, reportSubmissionSchema, consultationSubmissionSchema } from "./submission-schemas";
describe("Validated public submissions", () => {
  const review = { name: "Student", rating: 5, comment: "Helpful study guidance" };
  const report = { slug: "padova", level: "masters", issue_type: "incorrect", details: "Please check this programme" };
  const consultation = { name: "Student", phone: "+8801700000000", level: "Master's" };
  it("rejects review text beyond 1000 characters without truncation", () => {
    expect(reviewSubmissionSchema.safeParse({ ...review, comment: "x".repeat(1000) }).success).toBe(true);
    expect(reviewSubmissionSchema.safeParse({ ...review, comment: "x".repeat(1001) }).success).toBe(false);
  });
  it("rejects report text beyond 2000 characters", () => {
    expect(reportSubmissionSchema.safeParse({ ...report, details: "x".repeat(2000) }).success).toBe(true);
    expect(reportSubmissionSchema.safeParse({ ...report, details: "x".repeat(2001) }).success).toBe(false);
  });
  it("rejects consultation text beyond 2000 characters", () => {
    expect(consultationSubmissionSchema.safeParse({ ...consultation, message: "x".repeat(2000) }).success).toBe(true);
    expect(consultationSubmissionSchema.safeParse({ ...consultation, message: "x".repeat(2001) }).success).toBe(false);
  });
  it("rejects administrative fields in public submissions", () => {
    expect(reportSubmissionSchema.safeParse({ ...report, status: "resolved" }).success).toBe(false);
    expect(consultationSubmissionSchema.safeParse({ ...consultation, status: "closed" }).success).toBe(false);
  });
  it("rejects invalid ratings, email addresses and phone numbers", () => {
    expect(reviewSubmissionSchema.safeParse({ ...review, rating: 6 }).success).toBe(false);
    expect(consultationSubmissionSchema.safeParse({ ...consultation, email: "invalid" }).success).toBe(false);
    expect(consultationSubmissionSchema.safeParse({ ...consultation, phone: "abcdef" }).success).toBe(false);
  });
});