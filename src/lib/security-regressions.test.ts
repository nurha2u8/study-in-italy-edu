// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readLimitedBody, isAllowedRequestOrigin } from "./request-security";
import { safeChatLink } from "./safe-links";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.doUnmock("@tanstack/react-start/server");
  vi.restoreAllMocks();
});

describe("request boundary", () => {
  it("rejects chunked oversized bodies with no Content-Length", async () => {
    const response = new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array(100));
          controller.enqueue(new Uint8Array(100));
          controller.close();
        },
      }),
    );
    await expect(readLimitedBody(response, 150)).rejects.toMatchObject({ status: 413 });
  });

  it("rejects dishonest lengths using actual streamed bytes", async () => {
    const response = new Response("X".repeat(200), { headers: { "Content-Length": "1" } });
    await expect(readLimitedBody(response, 150)).rejects.toMatchObject({ status: 413 });
  });

  it("rejects malformed Content-Length", async () => {
    await expect(
      readLimitedBody(new Response("x", { headers: { "Content-Length": "-1" } }), 100),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("counts Unicode input in UTF-8 bytes", async () => {
    await expect(
      readLimitedBody(
        new Response(String.fromCharCode(0x09ac, 0x09be, 0x0982, 0x09b2, 0x09be).repeat(50)),
        200,
      ),
    ).rejects.toMatchObject({ status: 413 });
  });

  it("stops a body that never completes", async () => {
    vi.useFakeTimers();
    const result = readLimitedBody(new Response(new ReadableStream({ start() {} })), 100);
    const assertion = expect(result).rejects.toMatchObject({ status: 408 });
    await vi.advanceTimersByTimeAsync(5001);
    await assertion;
  });

  it("bounds memory and work for an endless stream of empty chunks", async () => {
    const response = new Response(
      new ReadableStream({
        pull(controller) {
          controller.enqueue(new Uint8Array(0));
        },
      }),
    );
    await expect(readLimitedBody(response, 100)).rejects.toMatchObject({ status: 413 });
  });

  it("accepts an exact byte boundary and rebuilds a consumed request", async () => {
    const original = new Request("https://example.com/api/bot", { method: "POST", body: "abc" });
    const bytes = await readLimitedBody(original, 3);
    const rebuilt = new Request(original.url, { method: original.method, headers: original.headers, body: bytes });
    expect(await rebuilt.text()).toBe("abc");
  });

  it("blocks foreign origins, null origins and cross-site fetches", () => {
    const url = "https://example.com/api/bot";
    expect(
      isAllowedRequestOrigin(new Request(url, { headers: { Origin: "https://evil.example" } })),
    ).toBe(false);
    expect(isAllowedRequestOrigin(new Request(url, { headers: { Origin: "null" } }))).toBe(false);
    expect(
      isAllowedRequestOrigin(new Request(url, { headers: { "Sec-Fetch-Site": "cross-site" } })),
    ).toBe(false);
    expect(
      isAllowedRequestOrigin(new Request(url, { headers: { Origin: "https://example.com" } })),
    ).toBe(true);
  });
});

describe("rate limit security", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-12T00:00:00Z"));
    vi.resetModules();
  });

  it("retains a ten-minute form ban when a one-minute endpoint triggers cleanup", async () => {
    const { checkRateLimit, SECURITY_TIERS } = await import("./rate-limiter");
    for (let i = 0; i < 6; i++)
      expect(checkRateLimit("form-client", SECURITY_TIERS.FORM_SUBMISSION).allowed).toBe(true);
    vi.advanceTimersByTime(360000);
    checkRateLimit("bot-client", SECURITY_TIERS.AI_BOT);
    expect(checkRateLimit("form-client", SECURITY_TIERS.FORM_SUBMISSION).allowed).toBe(false);
    vi.advanceTimersByTime(240001);
    expect(checkRateLimit("form-client", SECURITY_TIERS.FORM_SUBMISSION).allowed).toBe(true);
  });

  it("ignores spoofed proxy headers unless a trusted ingress is configured", async () => {
    const { extractClientIp } = await import("./rate-limiter");
    const headers = new Headers({
      "cf-connecting-ip": "203.0.113.1",
      "x-forwarded-for": "198.51.100.1",
    });
    expect(extractClientIp(headers, "none")).toBe("default-edge-client");
    expect(extractClientIp(headers, "cloudflare")).toBe("203.0.113.1");
    expect(
      extractClientIp(
        new Headers({ "cf-connecting-ip": "not-an-ip", "x-forwarded-for": "198.51.100.1" }),
        "cloudflare",
      ),
    ).toBe("default-edge-client");
  });

  it("uses the configured ingress identity instead of the proxy socket address", async () => {
    vi.stubEnv("TRUSTED_PROXY_HEADERS", "cloudflare");
    vi.doMock("@tanstack/react-start/server", () => ({
      getRequestIP: () => "10.0.0.1",
      getRequestHeaders: () => new Headers({ "cf-connecting-ip": "203.0.113.8" }),
    }));
    const { getClientIpFromContext } = await import("./rate-limiter");
    expect(await getClientIpFromContext()).toBe("203.0.113.8");
  });

  it("keeps missing or invalid trusted identities in the fallback bucket", async () => {
    vi.stubEnv("TRUSTED_PROXY_HEADERS", "cloudflare");
    vi.doMock("@tanstack/react-start/server", () => ({
      getRequestIP: () => "10.0.0.1",
      getRequestHeaders: () => new Headers({ "cf-connecting-ip": "invalid" }),
    }));
    const { getClientIpFromContext } = await import("./rate-limiter");
    expect(await getClientIpFromContext()).toBe("default-edge-client");
  });

  it("uses the direct socket identity and ignores untrusted forwarded headers", async () => {
    vi.stubEnv("TRUSTED_PROXY_HEADERS", "none");
    const getRequestIP = vi.fn(() => "198.51.100.5");
    vi.doMock("@tanstack/react-start/server", () => ({
      getRequestIP,
      getRequestHeaders: () => new Headers({ "cf-connecting-ip": "203.0.113.8" }),
    }));
    const { getClientIpFromContext } = await import("./rate-limiter");
    expect(await getClientIpFromContext()).toBe("198.51.100.5");
    expect(getRequestIP).toHaveBeenCalledWith({ xForwardedFor: false });
  });

  it("rejects new identities at capacity without evicting an active ban", async () => {
    const { checkRateLimit } = await import("./rate-limiter");
    const tier = { maxRequests: 1, windowMs: 60000, tierName: "capacity" };
    for (let i = 0; i < 10000; i++) expect(checkRateLimit(String(i), tier).allowed).toBe(true);
    expect(checkRateLimit("extra", tier).allowed).toBe(false);
    expect(checkRateLimit("0", tier).allowed).toBe(false);
    vi.advanceTimersByTime(60001);
    expect(checkRateLimit("extra", tier).allowed).toBe(true);
  }, 25000);

  it("measures serialized Unicode payloads in bytes", async () => {
    const { validatePayloadSize } = await import("./rate-limiter");
    expect(
      validatePayloadSize(
        String.fromCharCode(0x09ac, 0x09be, 0x0982, 0x09b2, 0x09be).repeat(20),
        100,
      ),
    ).toBe(false);
    expect(
      validatePayloadSize(
        { text: String.fromCharCode(0x09ac, 0x09be, 0x0982, 0x09b2, 0x09be).repeat(20) },
        100,
      ),
    ).toBe(false);
    expect(validatePayloadSize("abc", 3)).toBe(true);
  });
});

describe("chatbot links", () => {
  it.each([
    "javascript:alert%281%29",
    "data:text/html,bad",
    "//evil.example",
    "/\\evil.example",
    "https://user:pass@evil.example",
    "java\tscript:alert",
  ])("rejects unsafe link %s", (url) => expect(safeChatLink(url)).toBeNull());
  it("permits local pages and ordinary HTTP links", () => {
    expect(safeChatLink("/blog/padova")).toEqual({ href: "/blog/padova", internal: true });
    expect(safeChatLink("https://www.unipd.it/")).toEqual({
      href: "https://www.unipd.it/",
      internal: false,
    });
  });
});
