import { describe, it, expect } from "vitest";
import {
  validateAndFilterReview,
  validateAndFilterReport,
  validateAndFilterConsultation,
} from "./submissions.functions";

describe("Form Submissions Security & Anti-Spam", () => {
  describe("validateAndFilterReview", () => {
    it("silently drops bot submissions that fill the honeypot field", () => {
      const res = validateAndFilterReview({
        name: "Spam Bot",
        comment: "Buy cheap products now",
        rating: 5,
        hp_website: "http://spam-link.ru",
      });
      expect(res.allowed).toBe(false);
      expect(res.silentSuccess).toBe(true);
    });

    it("rejects comments containing external links or phishing URLs", () => {
      const res = validateAndFilterReview({
        name: "Attacker",
        comment: "Check out this free hack https://t.me/fake_channel",
        rating: 5,
      });
      expect(res.allowed).toBe(false);
      expect(res.error).toContain("Links and external URLs are not permitted");
    });

    it("allows valid student review", () => {
      const res = validateAndFilterReview({
        name: "Rahim Ahmed",
        country: "Bangladesh",
        comment: "Euro-Bangla helped me understand the DSU scholarship and pre-enrollment process perfectly!",
        rating: 5,
      });
      expect(res.allowed).toBe(true);
    });
  });

  describe("validateAndFilterReport", () => {
    it("silently drops bot reports that fill honeypot field", () => {
      const res = validateAndFilterReport({
        slug: "bologna",
        level: "masters",
        issue_type: "incorrect",
        details: "Fake bug report",
        hp_website: "http://botnet.com",
      });
      expect(res.allowed).toBe(false);
      expect(res.silentSuccess).toBe(true);
    });

    it("allows genuine student issue report", () => {
      const res = validateAndFilterReport({
        slug: "padova",
        level: "masters",
        issue_type: "missing",
        programme: "Data Science MSc",
        details: "The new intake deadline for Padova data science is now May 2nd.",
      });
      expect(res.allowed).toBe(true);
    });
  });

  describe("validateAndFilterConsultation", () => {
    it("silently drops automated bot requests with honeypot field", () => {
      const res = validateAndFilterConsultation({
        name: "Spam Bot",
        phone: "+8801700000000",
        level: "Master's",
        hp_website: "http://malicious.com",
      });
      expect(res.allowed).toBe(false);
      expect(res.silentSuccess).toBe(true);
    });

    it("rejects invalid/too short names", () => {
      const res = validateAndFilterConsultation({
        name: "A",
        phone: "+8801700000000",
        level: "Master's",
      });
      expect(res.allowed).toBe(false);
      expect(res.error).toContain("full name");
    });

    it("rejects invalid/too short phone numbers", () => {
      const res = validateAndFilterConsultation({
        name: "Tariqul Islam",
        phone: "12",
        level: "Master's",
      });
      expect(res.allowed).toBe(false);
      expect(res.error).toContain("valid phone");
    });

    it("accepts authentic consultation submission", () => {
      const res = validateAndFilterConsultation({
        name: "Tariqul Islam",
        phone: "+880 1711-223344",
        email: "tariqul@example.com",
        city: "Dhaka",
        level: "Master's",
        last_degree: "BSc in EEE",
        cgpa: "3.45 / 4.00",
        english_test: "IELTS 6.5",
        message: "Interested in engineering programmes at PoliMi and PoliTo with DSU scholarship.",
      });
      expect(res.allowed).toBe(true);
    });
  });
});
