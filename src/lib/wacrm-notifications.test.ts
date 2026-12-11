// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { signSessionToken } from "./portal-api";
import {
  dispatchNotificationOutbox,
  handleNotificationOutboxAdminRequest,
  resolveWacrmStaffNotificationConfig,
  sendStaffDocumentAlertViaWacrm,
  computeOutboxBackoffIso,
} from "./wacrm-notifications";
const A = "10000000-0000-4000-8000-000000000001";
const B = "10000000-0000-4000-8000-000000000002";
const E = "20000000-0000-4000-8000-000000000001";
const TOKEN = "30000000-0000-4000-8000-000000000001";
const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});
function env(extra: Record<string, unknown> = {}) {
  return {
    PORTAL_AUTH_SECRET: "test-portal-auth-secret-32-bytes-minimum",
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SERVICE_ROLE_KEY: "sb_secret_synthetic_key_for_test",
    WACRM_API_KEY: "synthetic-provider-key",
    WACRM_STAFF_RECIPIENTS: JSON.stringify({ [A]: "01711111111", [B]: "01822222222" }),
    WACRM_STAFF_DOC_TEMPLATE: "staff_document_alert_v1",
    WACRM_OUTBOX_CONTRACT: "messages-v1-reviewed",
    DB: {
      prepare: () => ({
        bind: () => ({ first: async () => ({ id: "admin-test", role: "admin", active: 1 }) }),
      }),
    },
    ...extra,
  };
}
const row = () => ({
  id: E,
  event_type: "student_document_uploaded",
  notification_payload: { kind: "student_document_uploaded" },
  lease_token: TOKEN,
  lease_expires_at: new Date(Date.now() + 300000).toISOString(),
  attempt_count: 1,
  retry_cycle: 0,
  cycle_attempt_count: 1,
});
function harness(
  options: {
    acceptedA?: boolean;
    recordFails?: boolean;
    stale?: boolean;
    malformed?: boolean;
    missingMap?: boolean;
    permanent?: boolean;
  } = {},
) {
  const calls: { name: string; args: Record<string, unknown> }[] = [];
  const sends: Record<string, unknown>[] = [];
  const binding = {
    fetch: vi.fn(async (request: Request) => {
      sends.push(await request.json());
      return options.permanent
        ? new Response('{"error":"rejected"}', { status: 400 })
        : new Response('{"data":{"whatsapp_message_id":"synthetic-message"}}');
    }),
  };
  globalThis.fetch = vi.fn(async (input, init) => {
    const request = new Request(input, init);
    const name = new URL(request.url).pathname.split("/").at(-1)!;
    const args = (await request.json()) as Record<string, unknown>;
    calls.push({ name, args });
    let data: unknown;
    if (name === "notification_active_recipient_registry_v2")
      data = [
        { recipient_id: A, active: true },
        { recipient_id: B, active: true },
      ];
    else if (name === "claim_notification_outbox_v2")
      data = [{ ...row(), ...(options.malformed ? { student_id: "private" } : {}) }];
    else if (name === "read_notification_recipients_v2")
      data = [
        { recipient_id: A, state: options.acceptedA ? "accepted" : "pending" },
        { recipient_id: B, state: "transient_failure" },
      ];
    else if (name === "authorize_notification_recipient_v2") data = !options.stale;
    else if (name === "record_notification_recipient_outcome_v2") data = !options.recordFails;
    else if (name === "settle_notification_outbox_v2")
      data = options.permanent ? "dead_letter" : "sent";
    else throw new Error("Unexpected RPC: " + name);
    return Response.json(data);
  });
  return {
    calls,
    sends,
    binding,
    run: () =>
      dispatchNotificationOutbox(
        env({
          WACRM: binding,
          ...(options.missingMap
            ? { WACRM_STAFF_RECIPIENTS: JSON.stringify({ [A]: "01711111111" }) }
            : {}),
        }),
        { transport: sendStaffDocumentAlertViaWacrm },
      ),
  };
}
describe("v2 fenced recipient dispatcher", () => {
  it("persists each outcome before sending next recipient and derives parent settlement", async () => {
    const h = harness();
    expect((await h.run()).sent).toBe(1);
    expect(h.calls.map((c) => c.name)).toEqual([
      "notification_active_recipient_registry_v2",
      "claim_notification_outbox_v2",
      "read_notification_recipients_v2",
      "authorize_notification_recipient_v2",
      "record_notification_recipient_outcome_v2",
      "authorize_notification_recipient_v2",
      "record_notification_recipient_outcome_v2",
      "settle_notification_outbox_v2",
    ]);
    expect(h.sends).toEqual(
      ["+8801711111111", "+8801822222222"].map((to) => ({
        to,
        type: "template",
        template: { name: "staff_document_alert_v1", language: "en" },
      })),
    );
    for (const c of h.calls.slice(2)) expect(c.args["p_lease_token"]).toBe(TOKEN);
    expect(h.calls.at(-1)!.args).toEqual({ p_outbox_id: E, p_lease_token: TOKEN });
  });
  it("never resends accepted recipient and retries only B", async () => {
    const h = harness({ acceptedA: true });
    await h.run();
    expect(h.sends).toHaveLength(1);
    expect(h.sends[0]!["to"]).toBe("+8801822222222");
  });
  it("registry drift fails before a claim consumes retry budget", async () => {
    const h = harness({ missingMap: true });
    expect((await h.run()).reason).toBe("recipient_registry_mismatch");
    expect(h.calls.map((c) => c.name)).toEqual(["notification_active_recipient_registry_v2"]);
    expect(h.sends).toHaveLength(0);
  });
  it.each([{ recordFails: true }, { stale: true }, { malformed: true }, { missingMap: true }])(
    "fails closed on uncertain persistence/ownership/config %j",
    async (options) => {
      const h = harness(options);
      const result = await h.run();
      expect(result.ok).toBe(false);
      expect(h.sends.length).toBe(options.recordFails ? 1 : 0);
      expect(h.calls.some((c) => c.name === "settle_notification_outbox_v2")).toBe(false);
    },
  );
  it("records permanent failures without provider IDs or raw errors", async () => {
    const h = harness({ permanent: true });
    expect((await h.run()).deadLettered).toBe(1);
    const recorded = h.calls.filter((c) => c.name === "record_notification_recipient_outcome_v2");
    expect(recorded.every((c) => c.args["p_outcome"] === "permanent_failure")).toBe(true);
    expect(JSON.stringify(recorded)).not.toContain("synthetic-message");
  });
  it("requires reviewed binding and never falls back to live public fetch", async () => {
    globalThis.fetch = vi.fn(() => {
      throw new Error("Network forbidden");
    });
    const result = await dispatchNotificationOutbox(env());
    expect(result.reason).toBe("wacrm_binding_unverified");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("a configuration marker cannot override missing actual Worker contract evidence", async () => {
    globalThis.fetch = vi.fn();
    const binding = { fetch: vi.fn() };
    const result = await dispatchNotificationOutbox(
      env({ WACRM: binding, WACRM_OUTBOX_CONTRACT: "messages-v1-reviewed", transport: "forged" }),
    );
    expect(result.reason).toBe("wacrm_binding_unverified");
    expect(fetch).not.toHaveBeenCalled();
    expect(binding.fetch).not.toHaveBeenCalled();
  });
  it("candidate adapter refuses public fallback and times out a mock binding", async () => {
    globalThis.fetch = vi.fn();
    const cfg = resolveWacrmStaffNotificationConfig(env());
    if (!cfg.ok) throw new Error();
    expect(
      await sendStaffDocumentAlertViaWacrm({ config: cfg.config, staffPhone: "+447700900001" }),
    ).toMatchObject({ ok: false, errorCode: "wacrm_binding_unverified" });
    expect(fetch).not.toHaveBeenCalled();
    vi.useFakeTimers();
    try {
      const result = sendStaffDocumentAlertViaWacrm({
        config: cfg.config,
        staffPhone: "+447700900001",
        env: {
          WACRM: {
            fetch: async (req: Request) =>
              new Promise<Response>((_, reject) =>
                req.signal.addEventListener("abort", () =>
                  reject(new DOMException("synthetic", "AbortError")),
                ),
              ),
          },
        },
      });
      await vi.advanceTimersByTimeAsync(8000);
      expect(await result).toMatchObject({ ok: false, errorCode: "wacrm_timeout" });
    } finally {
      vi.useRealTimers();
    }
  });
  it("bounds a binding that ignores AbortSignal", async () => {
    const cfg = resolveWacrmStaffNotificationConfig(env());
    if (!cfg.ok) throw new Error();
    vi.useFakeTimers();
    try {
      const result = sendStaffDocumentAlertViaWacrm({
        config: cfg.config,
        staffPhone: "+447700900001",
        env: { WACRM: { fetch: () => new Promise<Response>(() => {}) } },
      });
      await vi.advanceTimersByTimeAsync(8000);
      expect(await result).toMatchObject({ ok: false, errorCode: "wacrm_timeout" });
    } finally {
      vi.useRealTimers();
    }
  });
  it.each([
    "{}",
    "[]",
    "not-json",
    JSON.stringify({ [A]: "bad" }),
    JSON.stringify({ [A]: "01711111111", [B]: "01711111111" }),
  ])("rejects invalid private mapping %s", (mapping) => {
    expect(resolveWacrmStaffNotificationConfig(env({ WACRM_STAFF_RECIPIENTS: mapping })).ok).toBe(
      false,
    );
  });
  it("phone changes preserve configured UUID", () => {
    const result = resolveWacrmStaffNotificationConfig(
      env({ WACRM_STAFF_RECIPIENTS: JSON.stringify({ [A]: "01933333333" }) }),
    );
    expect(result.ok && Object.keys(result.config.recipientPhones)).toEqual([A]);
  });
  it.each([
    "{}",
    "[]",
    "null",
    "not-json",
    '{"success":false}',
    '{"data":{"whatsapp_message_id":""}}',
  ])("rejects malformed provider success %s", async (body) => {
    const config = resolveWacrmStaffNotificationConfig(env());
    if (!config.ok) throw new Error();
    const result = await sendStaffDocumentAlertViaWacrm({
      config: config.config,
      staffPhone: "+8801711111111",
      env: { WACRM: { fetch: async () => new Response(body) } },
    });
    expect(result.ok).toBe(false);
  });
  it("caps backoff", () => {
    expect(Date.parse(computeOutboxBackoffIso(100, 0))).toBe(3600000);
  });
});
async function cookie(role: "admin" | "consultant" | "student") {
  return (
    "eb_portal_session=" +
    (await signSessionToken(
      {
        id: "admin-test",
        name: "Synthetic",
        email: "synthetic@example.test",
        role,
        exp: Math.floor(Date.now() / 1000) + 600,
      },
      env(),
    ))
  );
}
describe("attributed admin retry", () => {
  it.each(["consultant", "student"] as const)("denies %s", async (role) => {
    globalThis.fetch = vi.fn();
    const response = await handleNotificationOutboxAdminRequest(
      new Request(`https://app.test/api/portal/admin/notifications/outbox/${E}/retry`, {
        method: "POST",
        headers: { Cookie: await cookie(role) },
      }),
      env(),
    );
    expect(response?.status).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each(["student", "consultant"] as const)(
    "denies %s dispatch without network",
    async (role) => {
      globalThis.fetch = vi.fn();
      const response = await handleNotificationOutboxAdminRequest(
        new Request("https://app.test/api/portal/admin/notifications/outbox/dispatch", {
          method: "POST",
          headers: { Cookie: await cookie(role) },
        }),
        env(),
      );
      expect(response?.status).toBe(403);
      expect(fetch).not.toHaveBeenCalled();
    },
  );
  it("denies anonymous dispatch", async () => {
    globalThis.fetch = vi.fn();
    const response = await handleNotificationOutboxAdminRequest(
      new Request("https://app.test/api/portal/admin/notifications/outbox/dispatch", {
        method: "POST",
      }),
      env(),
    );
    expect(response?.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("requires reason/expected cycle and passes session actor instead of body actor", async () => {
    let args: Record<string, unknown> = {};
    globalThis.fetch = vi.fn(async (input, init) => {
      if (new URL(String(input)).pathname.endsWith("/portal_staff"))
        return Response.json({ id: "admin-test", role: "admin", active: true });
      args = await new Request(input, init).json();
      return Response.json(2);
    });
    const headers = { Cookie: await cookie("admin"), "Content-Type": "application/json" };
    const url = `https://app.test/api/portal/admin/notifications/outbox/${E}/retry`;
    const invalid = await handleNotificationOutboxAdminRequest(
      new Request(url, { method: "POST", headers, body: "{}" }),
      env(),
    );
    expect(invalid?.status).toBe(400);
    const valid = await handleNotificationOutboxAdminRequest(
      new Request(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          reasonCode: "transient_recovery",
          expectedCycle: 1,
          requestId: B,
          actor: "forged",
        }),
      }),
      env(),
    );
    expect(valid?.status).toBe(200);
    expect(args).toEqual({
      p_outbox_id: E,
      p_actor_id: "admin-test",
      p_reason_code: "transient_recovery",
      p_expected_cycle: 1,
      p_request_id: B,
    });
  });
});

describe("quarantine review and safe status", () => {
  it("keeps assignment and retry authorization as distinct attributed operations", async () => {
    const calls: { name: string; args: Record<string, unknown> }[] = [];
    globalThis.fetch = vi.fn(async (input, init) => {
      if (new URL(String(input)).pathname.endsWith("/portal_staff"))
        return Response.json({ id: "admin-test", role: "admin", active: true });
      const req = new Request(input, init);
      calls.push({ name: new URL(req.url).pathname.split("/").at(-1)!, args: await req.json() });
      return Response.json(1);
    });
    const headers = { Cookie: await cookie("admin"), "Content-Type": "application/json" };
    const base = `https://app.test/api/portal/admin/notifications/outbox/${E}`;
    const review = await handleNotificationOutboxAdminRequest(
      new Request(base + "/review", {
        method: "POST",
        headers,
        body: JSON.stringify({
          expectedRevision: 0,
          recipients: [A, B],
          provenAccepted: [A],
          evidenceRef: TOKEN,
          actor: "forged",
        }),
      }),
      env(),
    );
    expect(review?.status).toBe(200);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.name).toBe("review_notification_quarantine_v2");
    expect(calls[0]?.args["p_actor_id"]).toBe("admin-test");
    const authorized = await handleNotificationOutboxAdminRequest(
      new Request(base + "/authorize-retry", {
        method: "POST",
        headers,
        body: JSON.stringify({
          expectedRevision: 1,
          expectedCycle: 0,
          requestId: B,
          reasonCode: "legacy_review",
        }),
      }),
      env(),
    );
    expect(authorized?.status).toBe(200);
    expect(calls[1]?.name).toBe("authorize_notification_quarantine_retry_v2");
  });
  it("does not expose accidental private status columns", async () => {
    globalThis.fetch = vi.fn(async (input) =>
      new URL(String(input)).pathname.endsWith("/portal_staff")
        ? Response.json({ id: "admin-test", role: "admin", active: true })
        : Response.json([
            {
              id: E,
              event_type: "student_document_uploaded",
              delivery_status: "dead_letter",
              attempt_count: 5,
              retry_cycle: 0,
              cycle_attempt_count: 5,
              review_revision: 0,
              error_code: null,
              created_at: new Date().toISOString(),
              last_attempt_at: null,
              next_retry_at: null,
              delivered_at: null,
              accepted_count: 1,
              required_count: 2,
              student_id: "private-student",
              recipient_id: A,
              lease_token: TOKEN,
              provider_message_id: "private-provider",
            },
          ]),
    );
    const res = await handleNotificationOutboxAdminRequest(
      new Request("https://app.test/api/portal/admin/notifications/outbox", {
        headers: { Cookie: await cookie("admin") },
      }),
      env(),
    );
    expect(res?.status).toBe(200);
    const text = await res!.text();
    for (const forbidden of [
      "private-student",
      A,
      TOKEN,
      "private-provider",
      "student_id",
      "recipient_id",
      "lease_token",
    ])
      expect(text).not.toContain(forbidden);
    expect(JSON.parse(text).events[0].accepted_count).toBe(1);
  });
});
