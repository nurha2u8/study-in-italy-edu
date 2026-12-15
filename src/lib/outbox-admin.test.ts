// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { requireOutboxAdmin } from "./outbox-admin";
import { signSessionToken, type SessionPayload } from "./portal-api";
afterEach(() => vi.unstubAllGlobals());
const env = {
  PORTAL_AUTH_SECRET: "synthetic-session-secret-at-least-32-bytes",
  SUPABASE_URL: "https://synthetic.supabase.invalid",
  SUPABASE_SERVICE_ROLE_KEY: "synthetic-key",
};
async function request(role: SessionPayload["role"] = "admin", id = "synthetic-admin") {
  const cookie = await signSessionToken(
    {
      id,
      role,
      email: "synthetic@example.invalid",
      name: "Synthetic",
      exp: Math.floor(Date.now() / 1000) + 300,
    },
    env,
  );
  return new Request("https://app.invalid/api/portal/admin/notifications/outbox", {
    headers: { Cookie: `eb_portal_session=${cookie}` },
  });
}
function fixture(
  d1: unknown = { id: "synthetic-admin", role: "admin", active: 1 },
  pg: unknown = { id: "synthetic-admin", role: "admin", active: true },
) {
  const bind = vi.fn(() => ({ first: async () => d1 }));
  const fetcher = vi.fn(async () => Response.json(pg));
  vi.stubGlobal("fetch", fetcher);
  return { binding: { ...env, DB: { prepare: () => ({ bind }) } }, bind, fetcher };
}
describe("outbox current admin parity", () => {
  it.each(["student", "consultant", "counselor"] as const)(
    "rejects signed %s without privileged access",
    async (role) => {
      const f = fixture();
      expect(await requireOutboxAdmin(await request(role), f.binding)).toEqual({
        ok: false,
        status: 403,
      });
      expect(f.bind).not.toHaveBeenCalled();
      expect(f.fetcher).not.toHaveBeenCalled();
    },
  );
  it.each([
    null,
    { id: "other", role: "admin", active: 1 },
    { id: "synthetic-admin", role: "consultant", active: 1 },
    { id: "synthetic-admin", role: "Senior Counselor", active: 1 },
    { id: "synthetic-admin", role: "admin", active: 0 },
  ])("rejects stale or overbroad login role %j", async (row) => {
    const f = fixture(row);
    expect((await requireOutboxAdmin(await request(), f.binding)).ok).toBe(false);
    expect(f.fetcher).not.toHaveBeenCalled();
  });
  it.each([
    null,
    { id: "other", role: "admin", active: true },
    { id: "synthetic-admin", role: "co-admin", active: true },
    { id: "synthetic-admin", role: "admin", active: false },
  ])("rejects database identity drift %j", async (row) => {
    const f = fixture(undefined, row);
    expect((await requireOutboxAdmin(await request(), f.binding)).ok).toBe(false);
  });
  it("accepts exact stable actor parity, including canonical D1 Super Admin", async () => {
    const f = fixture({ id: "synthetic-admin", role: "Super Admin", active: 1 });
    const result = await requireOutboxAdmin(await request(), f.binding);
    expect(result.ok && result.session.id).toBe("synthetic-admin");
    expect(f.bind).toHaveBeenCalledWith("synthetic-admin");
  });
  it("fails closed without D1, with database errors and with malformed cookies", async () => {
    expect(await requireOutboxAdmin(await request(), env)).toEqual({ ok: false, status: 503 });
    const f = fixture();
    f.fetcher.mockRejectedValue(new Error("private"));
    expect((await requireOutboxAdmin(await request(), f.binding)).ok).toBe(false);
    expect(
      await requireOutboxAdmin(
        new Request("https://app.invalid", { headers: { Cookie: "eb_portal_session=%invalid" } }),
        env,
      ),
    ).toEqual({ ok: false, status: 401 });
  });
});
