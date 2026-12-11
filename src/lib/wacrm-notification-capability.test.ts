// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  handleStaffNotification,
  STAFF_NOTIFICATION_SCOPE,
  type NotificationCapabilityDependencies,
} from "../../design-redesign/wacrm-contract-patch/staff-notification-capability";
const recipient = "10000000-0000-4000-8000-000000000001";
const requestId = "20000000-0000-4000-8000-000000000001";
const refs = {
  message_id: "30000000-0000-4000-8000-000000000001",
  whatsapp_message_id: "wamid.synthetic",
};
const request = (extra = {}) =>
  new Request("https://mock.test/api/v1/notifications/staff-document", {
    method: "POST",
    body: JSON.stringify({ recipient_id: recipient, request_id: requestId, ...extra }),
  });
function fixture() {
  // Synthetic atomic durable-store MODEL only; no real DB or provider.
  let state = "absent";
  const deps: NotificationCapabilityDependencies = {
    authorize: vi.fn(async () => ({ accountId: "synthetic-account" })),
    resolveRecipient: vi.fn(async () => ({ active: true, phone: "+447700900001" })),
    resolveTemplate: vi.fn(async () => ({
      name: "generic_alert",
      language: "en",
      status: "APPROVED",
      version: "a".repeat(64),
    })),
    lookup: vi.fn(async () => {
      if (state === "accepted") return { state: "accepted" as const, references: refs };
      if (state !== "absent") return { state: "in_flight" as const };
      return null;
    }),
    reserve: vi.fn(async () => {
      if (state === "accepted") return { state: "accepted" as const, references: refs };
      if (state !== "absent") return { state: "in_flight" as const };
      state = "in_flight";
      return { state: "reserved" as const };
    }),
    recordAccepted: vi.fn(async () => {
      state = "accepted";
      return true;
    }),
    recordAmbiguous: vi.fn(async () => {
      state = "ambiguous";
    }),
    sendOnce: vi.fn(async () => refs),
  };
  return deps;
}
describe("separate proposed notification-only WACRM patch", () => {
  it("uses dedicated scope, UUID mapping, fixed template, no CRM metadata and replayed acceptance", async () => {
    const d = fixture();
    expect((await handleStaffNotification(request(), d)).status).toBe(201);
    expect((await handleStaffNotification(request(), d)).status).toBe(201);
    expect(d.authorize).toHaveBeenCalledWith(expect.any(Request), STAFF_NOTIFICATION_SCOPE);
    expect(d.resolveRecipient).toHaveBeenCalledWith("synthetic-account", recipient);
    expect(d.sendOnce).toHaveBeenCalledExactlyOnceWith({
      to: "+447700900001",
      type: "template",
      template: { name: "generic_alert", language: "en" },
    });
  });
  it("replays accepted references when the current template is unavailable", async () => {
    const d = fixture();
    expect((await handleStaffNotification(request(), d)).status).toBe(201);
    d.resolveTemplate = vi.fn(async () => null);
    expect((await handleStaffNotification(request(), d)).status).toBe(201);
    expect(d.resolveTemplate).not.toHaveBeenCalled();
    expect(d.sendOnce).toHaveBeenCalledTimes(1);
    expect(d.reserve).toHaveBeenCalledWith(
      "synthetic-account",
      requestId,
      recipient,
      "a".repeat(64),
    );
  });
  it.each(["text", "name", "media_url", "filename", "to", "template", "student_id", "drive_url"])(
    "rejects caller-controlled %s",
    async (key) => {
      const d = fixture();
      expect((await handleStaffNotification(request({ [key]: "forbidden" }), d)).status).toBe(400);
      expect(d.reserve).not.toHaveBeenCalled();
      expect(d.sendOnce).not.toHaveBeenCalled();
    },
  );
  it("denies missing scope/auth before resolving recipients", async () => {
    const d = fixture();
    d.authorize = vi.fn(async () => {
      throw new Error();
    });
    expect((await handleStaffNotification(request(), d)).status).toBe(403);
    expect(d.resolveRecipient).not.toHaveBeenCalled();
  });
  it("fails missing/unapproved template and inactive recipient before reservation", async () => {
    const d = fixture();
    d.resolveTemplate = async () => null;
    expect((await handleStaffNotification(request(), d)).status).toBe(503);
    d.resolveRecipient = async () => ({ active: false, phone: "+447700900001" });
    expect((await handleStaffNotification(request(), d)).status).toBe(403);
    expect(d.sendOnce).not.toHaveBeenCalled();
  });
  it("does not resend ambiguous Meta acceptance or uncertain durable recording", async () => {
    const d = fixture();
    d.recordAccepted = async () => false;
    expect((await handleStaffNotification(request(), d)).status).toBe(409);
    expect((await handleStaffNotification(request(), d)).status).toBe(409);
    expect(d.sendOnce).toHaveBeenCalledTimes(1);
  });
  it("detaches the exact selected template snapshot before awaiting reservation", async () => {
    const d = fixture();
    const shared = {
      name: "generic_alert",
      language: "en",
      status: "APPROVED",
      version: "a".repeat(64),
    };
    d.resolveTemplate = async () => shared;
    let release!: () => void;
    d.reserve = vi.fn(async () => {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      return { state: "reserved" as const };
    });
    const pending = handleStaffNotification(request(), d);
    await vi.waitFor(() => expect(d.reserve).toHaveBeenCalledTimes(1));
    shared.name = "changed_template";
    shared.language = "fr";
    shared.version = "b".repeat(64);
    release();
    expect((await pending).status).toBe(201);
    expect(d.reserve).toHaveBeenCalledWith(
      "synthetic-account",
      requestId,
      recipient,
      "a".repeat(64),
    );
    expect(d.sendOnce).toHaveBeenCalledWith({
      to: "+447700900001",
      type: "template",
      template: { name: "generic_alert", language: "en" },
    });
  });
  it("rejects missing runtime provider references instead of coercing undefined", async () => {
    const d = fixture();
    d.sendOnce = async () => ({ message_id: refs.message_id }) as typeof refs;
    expect((await handleStaffNotification(request(), d)).status).toBe(409);
    expect(d.recordAccepted).not.toHaveBeenCalled();
    expect((await handleStaffNotification(request(), d)).status).toBe(409);
  });
  it("serializes duplicate in-flight requests in the synthetic reservation model", async () => {
    const d = fixture();
    let finish!: () => void;
    d.sendOnce = vi.fn(async () => {
      await new Promise<void>((resolve) => {
        finish = resolve;
      });
      return refs;
    });
    const first = handleStaffNotification(request(), d);
    await vi.waitFor(() => expect(d.sendOnce).toHaveBeenCalledTimes(1));
    expect((await handleStaffNotification(request(), d)).status).toBe(409);
    finish();
    expect((await first).status).toBe(201);
    expect(d.sendOnce).toHaveBeenCalledTimes(1);
  });
});
