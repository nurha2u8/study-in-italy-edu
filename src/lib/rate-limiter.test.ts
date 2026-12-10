import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  extractClientIp,
  checkRateLimit,
  validatePayloadSize,
  SECURITY_TIERS,
} from "./rate-limiter";

describe("DDoS Protection & Rate Limiting Engine", () => {
  describe("extractClientIp", () => {
    it("extracts cf-connecting-ip as highest priority", () => {
      const headers = {
        "cf-connecting-ip": "103.205.71.12",
        "x-forwarded-for": "192.168.1.1, 10.0.0.1",
        "x-real-ip": "172.16.0.5",
      };
      expect(extractClientIp(headers, "cloudflare")).toBe("103.205.71.12");
    });

    it("extracts first IP from x-forwarded-for when CF header is missing", () => {
      const headers = {
        "x-forwarded-for": "203.0.113.195, 70.41.3.18",
      };
      expect(extractClientIp(headers, "forwarded")).toBe("203.0.113.195");
    });

    it("falls back to x-real-ip", () => {
      const headers = {
        "x-real-ip": "198.51.100.4",
      };
      expect(extractClientIp(headers, "forwarded")).toBe("198.51.100.4");
    });

    it("handles Headers instance", () => {
      const headers = new Headers();
      headers.set("cf-connecting-ip", "192.0.2.1");
      expect(extractClientIp(headers, "cloudflare")).toBe("192.0.2.1");
    });

    it("returns fallback for missing headers", () => {
      expect(extractClientIp(null)).toBe("anonymous-client");
      expect(extractClientIp(undefined)).toBe("anonymous-client");
    });
  });

  describe("checkRateLimit", () => {
    const TEST_TIER = {
      maxRequests: 3,
      windowMs: 1000,
      tierName: "Test Tier",
    };

    it("permits requests up to maxRequests within the time window", () => {
      const ip = "test-ip-1";
      const res1 = checkRateLimit(ip, TEST_TIER);
      expect(res1.allowed).toBe(true);
      expect(res1.remaining).toBe(2);

      const res2 = checkRateLimit(ip, TEST_TIER);
      expect(res2.allowed).toBe(true);
      expect(res2.remaining).toBe(1);

      const res3 = checkRateLimit(ip, TEST_TIER);
      expect(res3.allowed).toBe(true);
      expect(res3.remaining).toBe(0);

      // 4th request exceeds limit
      const res4 = checkRateLimit(ip, TEST_TIER);
      expect(res4.allowed).toBe(false);
      expect(res4.remaining).toBe(0);
      expect(res4.retryAfterSeconds).toBeGreaterThan(0);
    });

    it("isolates rate limits between distinct client IPs", () => {
      const ipA = "client-alpha";
      const ipB = "client-beta";

      checkRateLimit(ipA, TEST_TIER);
      checkRateLimit(ipA, TEST_TIER);
      checkRateLimit(ipA, TEST_TIER);
      const resA = checkRateLimit(ipA, TEST_TIER);
      expect(resA.allowed).toBe(false);

      // Client B should still be allowed
      const resB = checkRateLimit(ipB, TEST_TIER);
      expect(resB.allowed).toBe(true);
      expect(resB.remaining).toBe(2);
    });
  });

  describe("validatePayloadSize", () => {
    it("accepts small string or object payloads", () => {
      expect(validatePayloadSize({ message: "Hello Italy" }, 1024)).toBe(true);
      expect(validatePayloadSize("test query", 1024)).toBe(true);
      expect(validatePayloadSize(null, 1024)).toBe(true);
    });

    it("rejects payloads that exceed maxBytes", () => {
      const hugeString = "A".repeat(20000);
      expect(validatePayloadSize(hugeString, 16384)).toBe(false);
      expect(validatePayloadSize({ data: hugeString }, 16384)).toBe(false);
    });
  });
});
