import { parseSessionCookie, verifySessionToken, type SessionPayload } from "./portal-api";
import { createSupabaseServerClient } from "./supabase-server";

function canonicalAdminRole(role: unknown): "admin" | "co-admin" | null {
  if (typeof role !== "string") return null;
  const r = role.trim().toLowerCase();
  return r === "admin" || r === "super admin" ? "admin" : r === "co-admin" ? "co-admin" : null;
}

/** Reuse existing signed login, but recheck current D1 role and exact Supabase actor parity.
 * Login historically labels all non-consultant staff 'admin'; that label alone is insufficient.
 * Never accepts request-body IDs, email matching, generated shadow identities or in-memory fallback.
 */
export async function requireOutboxAdmin(
  request: Request,
  env?: Record<string, unknown>,
): Promise<{ ok: true; session: SessionPayload } | { ok: false; status: number }> {
  let session: SessionPayload | null;
  try {
    const cookie = parseSessionCookie(request);
    session = cookie ? await verifySessionToken(cookie, env) : null;
  } catch {
    session = null;
  }
  if (!session) return { ok: false, status: 401 };
  if (!["admin", "co-admin"].includes(session.role)) return { ok: false, status: 403 };
  const db = env?.["DB"] as
    | {
        prepare?: (sql: string) => {
          bind: (id: string) => {
            first: () => Promise<{ id?: unknown; role?: unknown; active?: unknown } | null>;
          };
        };
      }
    | undefined;
  if (typeof db?.prepare !== "function") return { ok: false, status: 503 };
  try {
    const staff = await db
      .prepare("SELECT id, role, active FROM portal_staff WHERE id = ?")
      .bind(session.id)
      .first();
    const role = canonicalAdminRole(staff?.role);
    if (!staff || staff.id !== session.id || staff.active !== 1 || !role)
      return { ok: false, status: 403 };
    const result = await createSupabaseServerClient(env)
      .from("portal_staff")
      .select("id,role,active")
      .eq("id", session.id)
      .maybeSingle();
    if (result.error) return { ok: false, status: 503 };
    if (
      !result.data ||
      result.data.id !== session.id ||
      result.data.active !== true ||
      result.data.role !== role
    )
      return { ok: false, status: 403 };
    return { ok: true, session };
  } catch {
    return { ok: false, status: 503 };
  }
}
