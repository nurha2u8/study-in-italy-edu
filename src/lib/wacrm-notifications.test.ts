// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { signSessionToken } from "./portal-api";
import { handleStudentDocumentsApiRequest } from "./student-documents-api";
import {
  resolveWacrmStaffNotificationConfig,
  sendStaffDocumentAlertViaWacrm,
  computeOutboxBackoffIso,
  dispatchNotificationOutbox,
  handleNotificationOutboxAdminRequest,
} from "./wacrm-notifications";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

function makeBaseEnv(overrides: Record<string, unknown> = {}) {
  return {
    PORTAL_AUTH_SECRET: "test-portal-auth-secret-32-bytes-minimum",
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SERVICE_ROLE_KEY: "sb_secret_synthetic_key_for_test",
    WACRM_API_KEY: "wacrm_synthetic_key",
    WACRM_API_URL: "https://wp.alii.uk",
    WACRM_STAFF_PHONES: "01711111111,01822222222",
    WACRM_STAFF_DOC_TEMPLATE: "staff_document_alert_v1",
    WACRM_STAFF_DOC_TEMPLATE_LANG: "en",
    ...overrides,
  };
}

async function makeCookie(role: "student" | "admin" | "consultant", id = "USR-1") {
  const token = await signSessionToken(
    {
      id,
      name: `${role} ${id}`,
      email: `${id.toLowerCase()}@example.test`,
      role,
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    makeBaseEnv(),
  );
  return `eb_portal_session=${token}`;
}

describe("Task 12F.3 WACRM Staff Document Notification Outbox", () => {
  it("1 & 14 & 18. claims pending event, sends generic template only to configured staff via WACRM binding, and settles as sent", async () => {
    const wacrmCalls: Array<{ url: string; body: string; auth: string | null }> = [];
    const settledCalls: Array<Record<string, unknown>> = [];

    const mockWacrm = {
      fetch: vi.fn(async (req: Request) => {
        wacrmCalls.push({
          url: req.url,
          body: await req.text(),
          auth: req.headers.get("Authorization"),
        });
        return new Response(
          JSON.stringify({ data: { whatsapp_message_id: "wamid.staff.123" } }),
          { status: 200 },
        );
      }),
    };

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/rest/v1/rpc/claim_notification_outbox")) {
        return new Response(
          JSON.stringify([
            {
              id: "outbox-1",
              event_type: "student_document_uploaded",
              student_id: "EB-STU-SECRET-NAME",
              document_id: "doc-1",
              idempotency_key: "doc-upload:EB-STU-1:identity:abc",
              delivery_status: "processing",
              attempt_count: 1,
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/rest/v1/rpc/settle_notification_outbox")) {
        settledCalls.push(JSON.parse(String(init?.body ?? "{}")));
        return new Response("true", { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("{}", { status: 404 });
    }) as typeof fetch;

    const summary = await dispatchNotificationOutbox(makeBaseEnv({ WACRM: mockWacrm }));
    expect(summary).toEqual({
      ok: true,
      skipped: false,
      claimed: 1,
      sent: 1,
      failed: 0,
      deadLettered: 0,
      settlementFailed: 0,
    });

    expect(wacrmCalls).toHaveLength(2);
    expect(wacrmCalls[0]!.url).toBe("https://wp.alii.uk/api/v1/messages");
    expect(wacrmCalls[0]!.auth).toBe("Bearer wacrm_synthetic_key");
    const parsed0 = JSON.parse(wacrmCalls[0]!.body);
    const parsed1 = JSON.parse(wacrmCalls[1]!.body);
    expect(parsed0).toEqual({
      to: "+8801711111111",
      type: "template",
      template: { name: "staff_document_alert_v1", language: "en" },
    });
    expect(parsed1.to).toBe("+8801822222222");

    // Verify zero PII, Drive IDs, or filenames forwarded to WACRM
    const combinedWacrmBody = wacrmCalls.map((c) => c.body).join(" ");
    expect(combinedWacrmBody).not.toContain("EB-STU");
    expect(combinedWacrmBody).not.toContain("drive.google.com");
    expect(combinedWacrmBody).not.toContain("doc-1");
    expect(combinedWacrmBody).not.toContain("passport");

    expect(settledCalls).toEqual([
      {
        p_outbox_id: "outbox-1",
        p_status: "sent",
        p_provider_message_id: "wamid.staff.123,wamid.staff.123",
        p_error_code: null,
      },
    ]);
  });

  it("2. handles WACRM transient failure (503) with failed retry state and bounded exponential backoff", async () => {
    const settledCalls: Array<Record<string, unknown>> = [];
    const mockWacrm = {
      fetch: vi.fn(async () => new Response("Service Unavailable", { status: 503 })),
    };

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/rest/v1/rpc/claim_notification_outbox")) {
        return new Response(
          JSON.stringify([
            {
              id: "outbox-2",
              event_type: "student_document_uploaded",
              idempotency_key: "idem-2",
              attempt_count: 2,
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/rest/v1/rpc/settle_notification_outbox")) {
        settledCalls.push(JSON.parse(String(init?.body ?? "{}")));
        return new Response("true", { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("{}", { status: 404 });
    }) as typeof fetch;

    const summary = await dispatchNotificationOutbox(makeBaseEnv({ WACRM: mockWacrm }));
    expect(summary.failed).toBe(1);
    expect(summary.sent).toBe(0);
    expect(settledCalls[0]!["p_status"]).toBe("failed");
    expect(settledCalls[0]!["p_error_code"]).toBe("wacrm_transient_503");
    expect(typeof settledCalls[0]!["p_next_retry_at"]).toBe("string");

    const now = 1_700_000_000_000;
    expect(computeOutboxBackoffIso(1, now)).toBe(new Date(now + 60_000).toISOString());
    expect(computeOutboxBackoffIso(2, now)).toBe(new Date(now + 120_000).toISOString());
    expect(computeOutboxBackoffIso(10, now)).toBe(new Date(now + 3_600_000).toISOString());
  });

  it("3 & 6b. handles WACRM permanent/unapproved template failure as dead_letter", async () => {
    const settledCalls: Array<Record<string, unknown>> = [];
    const mockWacrm = {
      fetch: vi.fn(async () =>
        new Response(JSON.stringify({ error: { code: 132001, message: "Template name does not exist" } }), {
          status: 400,
        }),
      ),
    };

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/rest/v1/rpc/claim_notification_outbox")) {
        return new Response(
          JSON.stringify([
            {
              id: "outbox-3",
              event_type: "student_document_uploaded",
              idempotency_key: "idem-3",
              attempt_count: 1,
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/rest/v1/rpc/settle_notification_outbox")) {
        settledCalls.push(JSON.parse(String(init?.body ?? "{}")));
        return new Response("true", { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("{}", { status: 404 });
    }) as typeof fetch;

    const summary = await dispatchNotificationOutbox(makeBaseEnv({ WACRM: mockWacrm }));
    expect(summary.deadLettered).toBe(1);
    expect(settledCalls[0]!["p_status"]).toBe("dead_letter");
    expect(settledCalls[0]!["p_error_code"]).toBe("wacrm_template_rejected_400");
  });

  it("4, 5, 6a. fails closed and leaves events pending when WACRM, staff phone, or template config is missing", async () => {
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as typeof fetch;

    const noKey = await dispatchNotificationOutbox(makeBaseEnv({ WACRM_API_KEY: "" }));
    expect(noKey).toMatchObject({ ok: false, skipped: true, reason: "wacrm_not_configured", claimed: 0 });

    const noStaff = await dispatchNotificationOutbox(makeBaseEnv({ WACRM_STAFF_PHONES: "invalid" }));
    expect(noStaff).toMatchObject({ ok: false, skipped: true, reason: "staff_recipient_not_configured", claimed: 0 });

    const noTpl = await dispatchNotificationOutbox(makeBaseEnv({ WACRM_STAFF_DOC_TEMPLATE: "" }));
    expect(noTpl).toMatchObject({ ok: false, skipped: true, reason: "template_not_configured", claimed: 0 });

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("7 & 8. dead-letters unexpected event types and malformed outbox rows without calling WACRM", async () => {
    const settledCalls: Array<Record<string, unknown>> = [];
    const wacrmSpy = vi.fn();
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/rest/v1/rpc/claim_notification_outbox")) {
        return new Response(
          JSON.stringify([
            { id: "bad-type", event_type: "unexpected_event", idempotency_key: "k1", attempt_count: 1 },
            { id: "bad-payload", event_type: "student_document_uploaded", idempotency_key: "", attempt_count: 1 },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/rest/v1/rpc/settle_notification_outbox")) {
        settledCalls.push(JSON.parse(String(init?.body ?? "{}")));
        return new Response("true", { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("{}", { status: 404 });
    }) as typeof fetch;

    const summary = await dispatchNotificationOutbox(makeBaseEnv({ WACRM: { fetch: wacrmSpy } }));
    expect(summary.deadLettered).toBe(2);
    expect(wacrmSpy).not.toHaveBeenCalled();
    expect(settledCalls.every((c) => c["p_status"] === "dead_letter")).toBe(true);
  });

  it("9 & 10. duplicate/concurrent dispatch attempts do not send twice when claim returns empty on second call", async () => {
    let claimCount = 0;
    const wacrmSpy = vi.fn(
      async () => new Response(JSON.stringify({ data: { whatsapp_message_id: "wamid.once" } }), { status: 200 }),
    );
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/rest/v1/rpc/claim_notification_outbox")) {
        claimCount++;
        if (claimCount === 1) {
          return new Response(
            JSON.stringify([
              { id: "outbox-once", event_type: "student_document_uploaded", idempotency_key: "k", attempt_count: 1 },
            ]),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url.includes("/rest/v1/rpc/settle_notification_outbox")) {
        return new Response("true", { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("{}", { status: 404 });
    }) as typeof fetch;

    const [r1, r2] = await Promise.all([
      dispatchNotificationOutbox(makeBaseEnv({ WACRM: { fetch: wacrmSpy }, WACRM_STAFF_PHONES: "01711111111" })),
      dispatchNotificationOutbox(makeBaseEnv({ WACRM: { fetch: wacrmSpy }, WACRM_STAFF_PHONES: "01711111111" })),
    ]);
    expect(r1.sent + r2.sent).toBe(1);
    expect(wacrmSpy).toHaveBeenCalledTimes(1);
  });

  it("12. records settlement failure honestly after provider success without marking sent", async () => {
    const mockWacrm = {
      fetch: vi.fn(async () => new Response(JSON.stringify({ data: { whatsapp_message_id: "wamid.ok" } }), { status: 200 })),
    };
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/rest/v1/rpc/claim_notification_outbox")) {
        return new Response(
          JSON.stringify([
            { id: "outbox-settle-fail", event_type: "student_document_uploaded", idempotency_key: "k", attempt_count: 1 },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/rest/v1/rpc/settle_notification_outbox")) {
        return new Response(JSON.stringify({ message: "DB timeout" }), { status: 500 });
      }
      return new Response("{}", { status: 404 });
    }) as typeof fetch;

    const summary = await dispatchNotificationOutbox(makeBaseEnv({ WACRM: mockWacrm }));
    expect(summary.ok).toBe(false);
    expect(summary.sent).toBe(0);
    expect(summary.settlementFailed).toBe(1);
  });

  it("11 & 13. SQL migrations enforce lease recovery and exclude PII/Drive metadata from notification_outbox", () => {
    const m3 = fs.readFileSync(
      path.resolve(import.meta.dirname, "..", "..", "supabase", "migrations", "20261211000003_student_documents_and_outbox.sql"),
      "utf8",
    );
    const m5 = fs.readFileSync(
      path.resolve(import.meta.dirname, "..", "..", "supabase", "migrations", "20261211000005_outbox_lease_and_requeue.sql"),
      "utf8",
    );
    const outboxTableMatch = m3.match(/CREATE TABLE IF NOT EXISTS public\.notification_outbox[\s\S]*?\);/);
    expect(outboxTableMatch?.[0]).toBeTruthy();
    expect(outboxTableMatch![0]).not.toContain("drive_file_id");
    expect(outboxTableMatch![0]).not.toContain("original_filename");
    expect(outboxTableMatch![0]).not.toContain("phone");
    expect(m5).toContain("delivery_status = 'processing'");
    expect(m5).toContain("interval '5 minutes'");
  });

  it("15, 16, 17. page load, failed upload, and duplicate upload never trigger WACRM", async () => {
    const wacrmSpy = vi.fn();
    const studentCookie = await makeCookie("student", "EB-STU-PAGE");
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("wp.alii.uk")) {
        wacrmSpy();
        return new Response("{}", { status: 200 });
      }
      if (url.includes("/rest/v1/student_documents") && url.includes("sha256_checksum")) {
        return new Response(
          JSON.stringify({ id: "existing-doc", document_category: "identity", original_filename: "p.pdf" }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/rest/v1/student_documents")) {
        return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("{}", { status: 404 });
    }) as typeof fetch;

    // 15. Student document list load
    const listRes = await handleStudentDocumentsApiRequest(
      new Request("https://it.alii.uk/api/portal/documents", { headers: { cookie: studentCookie } }),
      makeBaseEnv({ WACRM: { fetch: wacrmSpy } }),
    );
    expect(listRes?.status).toBe(200);

    // 16. Failed validation upload
    const badForm = new FormData();
    badForm.set("category", "identity");
    badForm.set("file", new File([new Uint8Array([0x00, 0x01])], "bad.exe", { type: "application/octet-stream" }));
    const badRes = await handleStudentDocumentsApiRequest(
      new Request("https://it.alii.uk/api/portal/documents/upload", {
        method: "POST",
        headers: { cookie: studentCookie },
        body: badForm,
      }),
      makeBaseEnv({ WACRM: { fetch: wacrmSpy } }),
    );
    expect(badRes?.status).toBe(415);

    // 17. Duplicate upload (already exists by sha256)
    const dupForm = new FormData();
    dupForm.set("category", "identity");
    dupForm.set("file", new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31])], "p.pdf", { type: "application/pdf" }));
    const dupRes = await handleStudentDocumentsApiRequest(
      new Request("https://it.alii.uk/api/portal/documents/upload", {
        method: "POST",
        headers: { cookie: studentCookie },
        body: dupForm,
      }),
      makeBaseEnv({
        WACRM: { fetch: wacrmSpy },
        GOOGLE_CLIENT_ID: "synthetic-client-id",
        GOOGLE_CLIENT_SECRET: "synthetic-client-secret",
        GOOGLE_REFRESH_TOKEN: "1//synthetic-refresh-token",
        GOOGLE_DRIVE_ROOT_FOLDER_ID: "root-folder-123",
      }),
    );
    expect(dupRes?.status).toBe(200);
    expect(wacrmSpy).not.toHaveBeenCalled();
  });

  it("19 & 20. enforces authentication and admin/staff authorization on outbox inspection, dispatch, and retry", async () => {
    const studentCookie = await makeCookie("student", "EB-STU-AUTH");
    const consultantCookie = await makeCookie("consultant", "CON-1");
    const adminCookie = await makeCookie("admin", "ADM-1");
    const env = makeBaseEnv();

    // Unauthenticated
    const unauthDispatch = await handleNotificationOutboxAdminRequest(
      new Request("https://it.alii.uk/api/portal/admin/notifications/outbox/dispatch", { method: "POST" }),
      env,
    );
    expect(unauthDispatch?.status).toBe(401);

    const unauthGet = await handleNotificationOutboxAdminRequest(
      new Request("https://it.alii.uk/api/portal/admin/notifications/outbox"),
      env,
    );
    expect(unauthGet?.status).toBe(401);

    // Student denied everywhere
    const stuGet = await handleNotificationOutboxAdminRequest(
      new Request("https://it.alii.uk/api/portal/admin/notifications/outbox", {
        headers: { cookie: studentCookie },
      }),
      env,
    );
    expect(stuGet?.status).toBe(403);

    // Consultant cannot trigger dispatch or retry
    const conDispatch = await handleNotificationOutboxAdminRequest(
      new Request("https://it.alii.uk/api/portal/admin/notifications/outbox/dispatch", {
        method: "POST",
        headers: { cookie: consultantCookie },
      }),
      env,
    );
    expect(conDispatch?.status).toBe(403);

    const conRetry = await handleNotificationOutboxAdminRequest(
      new Request("https://it.alii.uk/api/portal/admin/notifications/outbox/out-1/retry", {
        method: "POST",
        headers: { cookie: consultantCookie },
      }),
      env,
    );
    expect(conRetry?.status).toBe(403);

    // Authorized admin can inspect and requeue
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/rest/v1/notification_outbox")) {
        return new Response(
          JSON.stringify([
            {
              id: "out-1",
              event_type: "student_document_uploaded",
              delivery_status: "dead_letter",
              attempt_count: 5,
              error_code: "wacrm_transient_503",
              created_at: "2026-12-11T16:00:00Z",
              last_attempt_at: "2026-12-11T16:05:00Z",
              next_retry_at: "2026-12-11T17:00:00Z",
              delivered_at: null,
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/rest/v1/rpc/requeue_notification_outbox")) {
        return new Response("true", { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("{}", { status: 404 });
    }) as typeof fetch;

    const admGet = await handleNotificationOutboxAdminRequest(
      new Request("https://it.alii.uk/api/portal/admin/notifications/outbox", {
        headers: { cookie: adminCookie },
      }),
      env,
    );
    expect(admGet?.status).toBe(200);
    const admBody = await admGet?.json();
    expect(admBody.counts.dead_letter).toBe(1);
    expect(JSON.stringify(admBody)).not.toContain("01711111111");
    expect(JSON.stringify(admBody)).not.toContain("wacrm_synthetic_key");

    const admRetry = await handleNotificationOutboxAdminRequest(
      new Request("https://it.alii.uk/api/portal/admin/notifications/outbox/out-1/retry", {
        method: "POST",
        headers: { cookie: adminCookie },
      }),
      env,
    );
    expect(admRetry?.status).toBe(200);
  });
});


describe("notification acceptance response validation", () => {
  it.each(["not json", "{}", '{"ok":false}', '{"error":{"message":"synthetic private detail"}}'])("rejects ambiguous or failed HTTP success: %s", async (body) => {
    const resolved = resolveWacrmStaffNotificationConfig(makeBaseEnv());
    if (!resolved.ok) throw new Error("invalid fixture");
    const result = await sendStaffDocumentAlertViaWacrm({
      env: { WACRM: { fetch: async () => new Response(body, { status: 200 }) } },
      config: resolved.config,
      staffPhone: resolved.config.staffPhones[0]!,
    });
    expect(result).toEqual({ ok: false, permanent: body === "not json" || body === "{}" ? false : true, errorCode: body === "not json" ? "wacrm_invalid_response" : body === "{}" ? "wacrm_missing_message_id" : "wacrm_provider_rejected" });
    expect(JSON.stringify(result)).not.toContain("synthetic private detail");
  });
  it.each([
    { WACRM_STAFF_DOC_TEMPLATE: "invalid name" },
    { WACRM_STAFF_DOC_TEMPLATE_LANG: "../../bad" },
  ])("rejects malformed template configuration", (config) => {
    expect(resolveWacrmStaffNotificationConfig(makeBaseEnv(config))).toEqual({ ok: false, reason: "template_not_configured" });
  });
});
