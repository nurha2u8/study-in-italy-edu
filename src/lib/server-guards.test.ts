import { describe, it, expect } from "vitest";
import server from "../server";
import { signSessionToken } from "./portal-api";

describe("Server Edge Route Guards for Portal Routes", () => {
  it("redirects unauthenticated /admin requests to /login with 302", async () => {
    const req = new Request("https://it.alii.uk/admin");
    const res = await server.fetch(req, {}, {});
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("https://it.alii.uk/login");
  });

  it("redirects student session requesting /admin to /login", async () => {
    const studentToken = await signSessionToken({
      id: "EB-2026-001",
      email: "tanvir.student@eurobangla.com",
      name: "Tanvir Ahmed",
      role: "student",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    const req = new Request("https://it.alii.uk/admin", {
      headers: { Cookie: `eb_portal_session=${studentToken}` },
    });
    const res = await server.fetch(req, {}, {});
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("https://it.alii.uk/login");
  });

  it("redirects unauthenticated /student requests to /login with 302", async () => {
    const req = new Request("https://it.alii.uk/student");
    const res = await server.fetch(req, {}, {});
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("https://it.alii.uk/login");
  });

  it("redirects already logged-in admin on /login to /admin with 302", async () => {
    const adminToken = await signSessionToken({
      id: "staff-1",
      email: "admin@eurobangla.com",
      name: "Admin User",
      role: "admin",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    const req = new Request("https://it.alii.uk/login", {
      headers: { Cookie: `eb_portal_session=${adminToken}` },
    });
    const res = await server.fetch(req, {}, {});
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("https://it.alii.uk/admin");
  });

  it("redirects already logged-in student on /login to /student with 302", async () => {
    const studentToken = await signSessionToken({
      id: "EB-2026-001",
      email: "student@eurobangla.com",
      name: "Student User",
      role: "student",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    const req = new Request("https://it.alii.uk/login", {
      headers: { Cookie: `eb_portal_session=${studentToken}` },
    });
    const res = await server.fetch(req, {}, {});
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("https://it.alii.uk/student");
  });

  it("fast-rejects scanner bot probes (/.git, /.env, /wp-login.php, /xmlrpc.php) with 404", async () => {
    for (const path of ["/.git/config", "/.env", "/.env.production", "/wp-login.php", "/xmlrpc.php"]) {
      const req = new Request(`https://it.alii.uk${path}`);
      const res = await server.fetch(req, {}, {});
      expect(res.status).toBe(404);
      expect(await res.text()).toBe("Not Found");
    }
  });
});
