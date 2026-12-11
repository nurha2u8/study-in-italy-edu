// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { parseRetryAfter, parseWacrmMessageResponse } from "./wacrm-message-contract";
import {
  resolveWacrmStaffNotificationConfig,
  sendStaffDocumentAlertViaWacrm,
} from "./wacrm-notifications";

const internal = "40000000-0000-4000-8000-000000000001";
const accepted = JSON.stringify({
  data: { message_id: internal, whatsapp_message_id: "wamid.synthetic" },
});
const config = {
  apiKey: "synthetic-key",
  baseUrl: "https://mock.test",
  staffPhones: ["+447700900001"],
  recipientPhones: { "10000000-0000-4000-8000-000000000001": "+447700900001" },
  templateName: "generic_staff_alert",
  templateLang: "en",
};

describe("confirmed messages-v1 contract", () => {
  it("uses server HTTPS and ignores a legacy Worker binding", async () => {
    const https = vi.fn(async (request: Request) => {
      expect(request.url).toBe("https://mock.test/api/v1/messages");
      expect(request.redirect).toBe("error");
      expect(request.headers.has("Idempotency-Key")).toBe(false);
      return new Response(accepted, { status: 201 });
    });
    const binding = { fetch: vi.fn() };
    vi.stubGlobal("fetch", https);
    try {
      expect(
        await sendStaffDocumentAlertViaWacrm({
          config,
          staffPhone: "+447700900001",
          env: { WACRM: binding },
        }),
      ).toMatchObject({ ok: true, internalMessageId: internal });
      expect(https).toHaveBeenCalledTimes(1);
      expect(binding.fetch).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("requires 201 and parses both distinct references", () => {
    expect(parseWacrmMessageResponse(201, accepted, null)).toEqual({
      ok: true,
      messageId: "wamid.synthetic",
      internalMessageId: internal,
    });
  });
  it.each([200, 202, 204, 301, 500, 503])("holds uncertain HTTP %i", (status) => {
    expect(parseWacrmMessageResponse(status, accepted, null)).toMatchObject({
      ok: false,
      permanent: true,
      ambiguous: true,
    });
  });
  it.each([
    "null",
    "[]",
    "{}",
    "not-json",
    '{"data":{"message_id":"bad","whatsapp_message_id":"x"}}',
    JSON.stringify({ data: { message_id: internal } }),
    JSON.stringify({ data: { message_id: internal, whatsapp_message_id: " " } }),
    JSON.stringify({ error: { code: "failure" }, data: JSON.parse(accepted).data }),
  ])("holds malformed success without assuming non-delivery %s", (body) => {
    expect(parseWacrmMessageResponse(201, body, null)).toMatchObject({
      ok: false,
      permanent: true,
      ambiguous: true,
    });
  });
  it.each([401, 403, 400])("closes authentication/scope/config failure %i", (status) => {
    expect(parseWacrmMessageResponse(status, '{"error":{"code":"forbidden"}}', null)).toMatchObject(
      { ok: false, permanent: true },
    );
  });
  it("handles meta_error envelope without retaining raw provider details", () => {
    expect(
      parseWacrmMessageResponse(502, '{"error":{"code":"meta_error","message":"sensitive"}}', null),
    ).toEqual({
      ok: false,
      permanent: true,
      ambiguous: true,
      errorCode: "wacrm_provider_rejected",
    });
  });
  it("respects Retry-After instead of truncating long delays to SQL backoff", () => {
    expect(parseWacrmMessageResponse(429, "{}", "30")).toMatchObject({
      permanent: false,
      retryAfterMs: 30000,
    });
    expect(parseWacrmMessageResponse(429, "{}", "3600")).toMatchObject({
      permanent: true,
      retryAfterMs: 3600000,
    });
    expect(parseWacrmMessageResponse(429, "{}", "bad")).toMatchObject({ permanent: true });
    expect(parseRetryAfter("Sat, 12 Dec 2026 00:02:00 GMT", Date.UTC(2026, 11, 12))).toBe(120000);
    expect(parseRetryAfter("99999999999999999999999999")).toBeNull();
    expect(parseRetryAfter("1.5")).toBeNull();
    expect(parseRetryAfter("Saturday, 12-Dec-26 00:00:30 GMT", Date.UTC(2026, 11, 12))).toBe(30000);
    expect(parseRetryAfter("Sat Dec 12 00:00:30 2026", Date.UTC(2026, 11, 12))).toBe(30000);
    expect(parseRetryAfter("Sun, 31 Feb 2026 00:00:30 GMT", Date.UTC(2026, 11, 12))).toBeNull();
    expect(parseRetryAfter("Sat, 12 Dec 2026 25:00:00 GMT", Date.UTC(2026, 11, 12))).toBeNull();
  });
  it.each(["", "bad\nkey"])("rejects absent or malformed bearer configuration", (key) => {
    expect(resolveWacrmStaffNotificationConfig({ WACRM_API_KEY: key }).ok).toBe(false);
  });
  it("requires a fixed server-configured template", () => {
    expect(
      resolveWacrmStaffNotificationConfig({
        WACRM_API_KEY: "synthetic-key",
        WACRM_STAFF_RECIPIENTS: JSON.stringify(config.recipientPhones),
      }).ok,
    ).toBe(false);
  });
  it("sends only the allowed generic template with bearer auth and never retries an ambiguous send", async () => {
    const requests: Request[] = [];
    const binding = {
      fetch: vi.fn(async (request: Request) => {
        requests.push(request);
        throw new Error("Synthetic network failure after possible acceptance");
      }),
    };
    expect(
      await sendStaffDocumentAlertViaWacrm({
        config,
        staffPhone: "+447700900001",
        fetcher: binding.fetch,
      }),
    ).toMatchObject({
      ok: false,
      permanent: true,
      ambiguous: true,
      errorCode: "wacrm_network_error",
    });
    expect(binding.fetch).toHaveBeenCalledTimes(1);
    expect(requests[0]!.url).toBe("https://mock.test/api/v1/messages");
    expect(requests[0]!.headers.get("Authorization")).toBe("Bearer synthetic-key");
    expect(await requests[0]!.json()).toEqual({
      to: "+447700900001",
      type: "template",
      template: { name: "generic_staff_alert", language: "en" },
    });
  });
});
