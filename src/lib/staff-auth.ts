import { parseSessionCookie, verifySessionToken, type SessionPayload } from "./portal-api";

export type StaffAccess =
  | { ok: true; session: SessionPayload }
  | { ok: false; status: 401 | 403; error: string };

/**
 * Server-side check for staff-only APIs: a valid portal session whose role is admin or consultant.
 * Students and anonymous callers are refused. Messages never echo session contents.
 */
export async function authorizeStaffRequest(request: Request, env: unknown): Promise<StaffAccess> {
  const raw = parseSessionCookie(request);
  if (!raw) return { ok: false, status: 401, error: "Sign in required" };
  const session = await verifySessionToken(raw, env && typeof env === "object" ? (env as Record<string, unknown>) : undefined);
  if (!session) return { ok: false, status: 401, error: "Sign in required" };
  if (session.role !== "admin" && session.role !== "consultant") return { ok: false, status: 403, error: "Not allowed" };
  return { ok: true, session };
}
