import { bySlug } from "@/data/universities";
import { handleAdminCmsApiRequest } from "./admin-api";
import { isSyncAuthorized } from "./deadlines-api";
import { sanitizeStudentProfileData } from "./student-store";
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  createSessionCookie,
  clearSessionCookie,
  parseSessionCookie,
  handlePortalApiRequest,
  resolveSessionSecret,
  isDemoSeedingAllowed,
  resetPortalStateForTest,
} from "./portal-api";

describe("Portal Authentication & Cryptography", () => {
  it("hashes password with salt and verifies successfully", async () => {
    const rawPass = "MySecurePassword2026!";
    const hash = await hashPassword(rawPass);
    expect(hash).toContain(":");
    expect(await verifyPassword(rawPass, hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs and verifies HMAC session tokens with expiration", async () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const token = await signSessionToken({
      id: "test-user-1",
      email: "test@eurobangla.com",
      name: "Test User",
      role: "admin",
      exp,
    });

    expect(token).toContain(".");
    const verified = await verifySessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.id).toBe("test-user-1");
    expect(verified?.role).toBe("admin");

    // Expired token
    const expiredToken = await signSessionToken({
      id: "expired-user",
      email: "expired@eurobangla.com",
      name: "Expired",
      role: "student",
      exp: Math.floor(Date.now() / 1000) - 10,
    });
    expect(await verifySessionToken(expiredToken)).toBeNull();

    // Tampered token
    const tampered = token.slice(0, -4) + "abcd";
    expect(await verifySessionToken(tampered)).toBeNull();
  });

  it("creates, parses and clears session cookies properly", () => {
    const sampleToken = "payload.signature";
    const cookieHeader = createSessionCookie(sampleToken);
    expect(cookieHeader).toContain("eb_portal_session=payload.signature");
    expect(cookieHeader).toContain("HttpOnly");
    expect(cookieHeader).toContain("Secure");
    expect(cookieHeader).toContain("SameSite=Strict");

    const req = new Request("https://it.alii.uk/api/portal/me", {
      headers: { Cookie: `foo=bar; eb_portal_session=${sampleToken}; test=1` },
    });
    expect(parseSessionCookie(req)).toBe(sampleToken);

    const clearHeader = clearSessionCookie();
    expect(clearHeader).toContain("Max-Age=0");
  });
});

describe("Portal API Endpoints (In-Memory Fallback)", () => {
  beforeAll(() => {
    resetPortalStateForTest();
    process.env["ENABLE_DEMO_PORTAL_SEED"] = "true";
    process.env["DEMO_ADMIN_PASSWORD"] = "Admin@EuroBangla2026";
    process.env["DEMO_STUDENT_PASSWORD"] = "Student@2026";
  });

  afterAll(() => {
    delete process.env["ENABLE_DEMO_PORTAL_SEED"];
    delete process.env["DEMO_ADMIN_PASSWORD"];
    delete process.env["DEMO_STUDENT_PASSWORD"];
    resetPortalStateForTest();
  });

  it("authenticates seeded Super Admin and sets session cookie", async () => {
    const loginReq = new Request("https://it.alii.uk/api/portal/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: "admin@eurobangla.com", password: "Admin@EuroBangla2026" }),
    });

    const res = await handlePortalApiRequest(loginReq, {}, {});
    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.ok).toBe(true);
    expect(data.redirectTo).toBe("/admin");

    const setCookie = res.headers.get("Set-Cookie");
    expect(setCookie).toContain("eb_portal_session=");
  });

  it("authenticates seeded Student and redirects to /student", async () => {
    const loginReq = new Request("https://it.alii.uk/api/portal/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: "EB-2026-001", password: "Student@2026" }),
    });

    const res = await handlePortalApiRequest(loginReq, {}, {});
    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.ok).toBe(true);
    expect(data.role).toBe("student");
    expect(data.redirectTo).toBe("/student");
  });

  it("rejects invalid login credentials with 401", async () => {
    const badLoginReq = new Request("https://it.alii.uk/api/portal/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: "admin@eurobangla.com", password: "WrongPassword" }),
    });

    const res = await handlePortalApiRequest(badLoginReq, {}, {});
    expect(res.status).toBe(401);
    const data = await res.json() as any;
    expect(data.ok).toBe(false);
  });

  it("enforces brute-force rate limit (429) after multiple failed attempts", async () => {
    const ip = "192.168.10.55";
    for (let i = 0; i < 5; i++) {
      await handlePortalApiRequest(
        new Request("https://it.alii.uk/api/portal/login", {
          method: "POST",
          headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip },
          body: JSON.stringify({ identifier: "admin@eurobangla.com", password: "BadPassword" }),
        }),
        {},
        {}
      );
    }

    const lockedReq = new Request("https://it.alii.uk/api/portal/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip },
      body: JSON.stringify({ identifier: "admin@eurobangla.com", password: "Admin@EuroBangla2026" }),
    });

    const res = await handlePortalApiRequest(lockedReq, {}, {});
    expect(res.status).toBe(429);
    const data = await res.json() as any;
    expect(data.ok).toBe(false);
    expect(data.error).toContain("Too many failed attempts");
  });

  it("retrieves current user via /api/portal/me when valid session cookie provided", async () => {
    const token = await signSessionToken({
      id: "staff-super-admin-1",
      email: "admin@eurobangla.com",
      name: "Euro-Bangla Super Admin",
      role: "admin",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    const req = new Request("https://it.alii.uk/api/portal/me", {
      headers: { Cookie: `eb_portal_session=${token}` },
    });

    const res = await handlePortalApiRequest(req, {}, {});
    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.ok).toBe(true);
    expect(data.user.email).toBe("admin@eurobangla.com");
  });

  it("rejects /api/portal/me with 401 when no session cookie is provided", async () => {
    const req = new Request("https://it.alii.uk/api/portal/me");
    const res = await handlePortalApiRequest(req, {}, {});
    expect(res.status).toBe(401);
  });

  it("allows staff to list, create, update, and delete students", async () => {
    const adminToken = await signSessionToken({
      id: "staff-super-admin-1",
      email: "admin@eurobangla.com",
      name: "Euro-Bangla Super Admin",
      role: "admin",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    // 1. Create student
    const createReq = new Request("https://it.alii.uk/api/portal/admin/students", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${adminToken}` },
      body: JSON.stringify({
        id: "EB-TEST-999",
        name: "Test Candidate",
        email: "test.candidate@eurobangla.com",
        phone: "+8801999999999",
        degreeLevel: "Master",
      }),
    });
    const createRes = await handlePortalApiRequest(createReq, {}, {});
    expect(createRes.status).toBe(201);

    // 2. List students
    const listReq = new Request("https://it.alii.uk/api/portal/admin/students", {
      headers: { Cookie: `eb_portal_session=${adminToken}` },
    });
    const listRes = await handlePortalApiRequest(listReq, {}, {});
    expect(listRes.status).toBe(200);
    const listData = await listRes.json() as any;
    expect(listData.students.some((s: any) => s.id === "EB-TEST-999")).toBe(true);

    // 3. Update student
    const updateReq = new Request("https://it.alii.uk/api/portal/admin/students/EB-TEST-999", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${adminToken}` },
      body: JSON.stringify({
        name: "Test Candidate Updated",
        degreeLevel: "Bachelor",
      }),
    });
    const updateRes = await handlePortalApiRequest(updateReq, {}, {});
    expect(updateRes.status).toBe(200);

    // 4. Delete student
    const deleteReq = new Request("https://it.alii.uk/api/portal/admin/students/EB-TEST-999", {
      method: "DELETE",
      headers: { Cookie: `eb_portal_session=${adminToken}` },
    });
    const deleteRes = await handlePortalApiRequest(deleteReq, {}, {});
    expect(deleteRes.status).toBe(200);
  });

  it("allows student to self-update allowed fields while locking financials against tampering", async () => {
    const studentToken = await signSessionToken({
      id: "EB-2026-001",
      email: "tanvir.student@eurobangla.com",
      name: "Tanvir Ahmed",
      role: "student",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    const updateReq = new Request("https://it.alii.uk/api/portal/student/update", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${studentToken}` },
      body: JSON.stringify({
        phone: "+8801799999999",
        visaChecklist: {
          cimeaDov: true,
          universitaly: true,
          bankSolvency: false,
          vfsAppointment: false,
          dsuScholarship: false,
          notes: "Waiting for VFS slot",
        },
        financials: {
          totalServiceFee: 10,
          totalPaid: 999999,
          totalDue: 0,
          currentDue: 0,
          paymentHistory: [
            {
              id: "pay-tampered",
              amount: 50000,
              date: "24 Nov 2026",
              method: "bKash",
              reference: "TRX123",
              status: "Verified",
            },
          ],
        },
      }),
    });

    const res = await handlePortalApiRequest(updateReq, {}, {});
    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.ok).toBe(true);
    expect(data.student.phone).toBe("+8801799999999");
    expect(data.student.visaChecklist.cimeaDov).toBe(true);
    // Financial totals must NOT have been overwritten by student's input
    expect(data.student.financials.totalServiceFee).not.toBe(10);
    // Newly submitted payment receipt must be forced to 'Pending Verification'
    const newPayment = data.student.financials.paymentHistory.find((p: any) => p.id === "pay-tampered");
    expect(newPayment).toBeDefined();
    expect(newPayment.status).toBe("Pending Verification");
  });

  it("handles student password change with validation and syncs to student record", async () => {
    const studentToken = await signSessionToken({
      id: "EB-2026-001",
      email: "tanvir.student@eurobangla.com",
      name: "Tanvir Ahmed",
      role: "student",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    // 1. Rejects wrong current password
    const wrongReq = new Request("https://it.alii.uk/api/portal/student/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${studentToken}` },
      body: JSON.stringify({
        currentPassword: "WrongPassword123!",
        newPassword: "BrandNewPass2026!",
        confirmPassword: "BrandNewPass2026!",
      }),
    });
    const wrongRes = await handlePortalApiRequest(wrongReq, {}, {});
    expect(wrongRes.status).toBe(400);

    // 2. Rejects password < 8 characters
    const shortReq = new Request("https://it.alii.uk/api/portal/student/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${studentToken}` },
      body: JSON.stringify({
        currentPassword: "Student@2026",
        newPassword: "short",
        confirmPassword: "short",
      }),
    });
    const shortRes = await handlePortalApiRequest(shortReq, {}, {});
    expect(shortRes.status).toBe(400);

    // 3. Succeeds with valid current password and matching new password
    const validReq = new Request("https://it.alii.uk/api/portal/student/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${studentToken}` },
      body: JSON.stringify({
        currentPassword: "Student@2026",
        newPassword: "NewSecurePassword2026!",
        confirmPassword: "NewSecurePassword2026!",
      }),
    });
    const validRes = await handlePortalApiRequest(validReq, {}, {});
    expect(validRes.status).toBe(200);
    const validData = await validRes.json() as any;
    expect(validData.ok).toBe(true);

    // 4. Verify login with new password succeeds
    const loginReq = new Request("https://it.alii.uk/api/portal/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: "EB-2026-001", password: "NewSecurePassword2026!" }),
    });
    const loginRes = await handlePortalApiRequest(loginReq, {}, {});
    expect(loginRes.status).toBe(200);
    const loginData = await loginRes.json() as any;
    expect(loginData.ok).toBe(true);
  });

  it("reads public CMS config and enforces admin-only updates to D1/memory", async () => {
    // 1. Public GET /api/cms/config returns defaults
    const pubRes = await handlePortalApiRequest(new Request("https://it.alii.uk/api/cms/config"), {}, {});
    expect(pubRes.status).toBe(200);
    const pubData = await pubRes.json() as any;
    expect(pubData.ok).toBe(true);
    expect(pubData.config.branding.eurToBdtRate).toBe(135);

    // 2. Unauthenticated PUT /api/portal/admin/cms is rejected (403)
    const unauthPut = new Request("https://it.alii.uk/api/portal/admin/cms", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pubData.config),
    });
    expect((await handlePortalApiRequest(unauthPut, {}, {})).status).toBe(403);

    // 3. Student session PUT /api/portal/admin/cms is rejected (403)
    const studentToken = await signSessionToken({
      id: "EB-2026-001",
      email: "student@example.com",
      name: "Student",
      role: "student",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    const studentPut = new Request("https://it.alii.uk/api/portal/admin/cms", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: `eb_portal_session=${studentToken}`,
      },
      body: JSON.stringify(pubData.config),
    });
    expect((await handlePortalApiRequest(studentPut, {}, {})).status).toBe(403);

    // 4. Admin login + PUT /api/portal/admin/cms updates config persistently
    const adminLoginRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "admin@eurobangla.com", password: "Admin@EuroBangla2026" }),
      }),
      {},
      {}
    );
    const adminCookie = (adminLoginRes.headers.get("Set-Cookie") || "").split(";")[0] ?? "";

    const updatedPayload = {
      ...pubData.config,
      branding: {
        ...pubData.config.branding,
        eurToBdtRate: 142,
      },
      customDeadlines: [
        {
          id: "cms-dl-test-1",
          university: "Sapienza University of Rome",
          programme: "MSc Artificial Intelligence",
          degreeLevel: "Master",
          intake: "A.Y. 2026/27",
          deadlineDate: "2026-04-30",
          applicationFee: "€30",
          region: "Lazio",
          status: "Open",
          featured: true,
          notes: "CMS test call",
        },
      ],
    };

    const adminPutRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/cms", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Cookie: adminCookie,
        },
        body: JSON.stringify(updatedPayload),
      }),
      {},
      {}
    );
    expect(adminPutRes.status).toBe(200);
    const adminPutData = await adminPutRes.json() as any;
    expect(adminPutData.ok).toBe(true);
    expect(adminPutData.config.branding.eurToBdtRate).toBe(142);

    const verifyPubRes = await handlePortalApiRequest(new Request("https://it.alii.uk/api/cms/config"), {}, {});
    const verifyPubData = await verifyPubRes.json() as any;
    expect(verifyPubData.config.branding.eurToBdtRate).toBe(142);
    expect(verifyPubData.config.customDeadlines).toHaveLength(1);
    expect(verifyPubData.config.customDeadlines[0].university).toBe("Sapienza University of Rome");
  });

  it("manages co-admin staff CRUD, enforces self/last-admin delete guards, and authenticates new counselor", async () => {
    const adminLoginRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "admin@eurobangla.com", password: "Admin@EuroBangla2026" }),
      }),
      {},
      {}
    );
    const adminCookie = (adminLoginRes.headers.get("Set-Cookie") || "").split(";")[0] ?? "";

    // 1. List existing staff
    const listRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/staff", {
        headers: { Cookie: adminCookie },
      }),
      {},
      {}
    );
    expect(listRes.status).toBe(200);
    const listData = await listRes.json() as any;
    expect(listData.ok).toBe(true);
    expect(Array.isArray(listData.staff)).toBe(true);
    const superAdmin = listData.staff.find((s: any) => s.email === "admin@eurobangla.com");
    expect(superAdmin).toBeDefined();

    // 2. Self-delete is blocked
    const selfDelRes = await handlePortalApiRequest(
      new Request(`https://it.alii.uk/api/portal/admin/staff/${superAdmin.id}`, {
        method: "DELETE",
        headers: { Cookie: adminCookie },
      }),
      {},
      {}
    );
    expect(selfDelRes.status).toBe(400);

    // 3. Create counselor in staff table
    const createRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/staff", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: adminCookie,
        },
        body: JSON.stringify({
          id: "staff-counselor-test-1",
          name: "Test Counselor",
          email: "counselor.test@eurobangla.com",
          password: "CounselorPass2026!",
          role: "counselor",
          active: true,
        }),
      }),
      {},
      {}
    );
    expect(createRes.status).toBe(201);
    const createData = await createRes.json() as any;
    expect(createData.ok).toBe(true);
    expect(createData.staff.email).toBe("counselor.test@eurobangla.com");

    // 4. Newly created counselor can log in via /api/portal/login
    const counselorLoginRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "counselor.test@eurobangla.com", password: "CounselorPass2026!" }),
      }),
      {},
      {}
    );
    expect(counselorLoginRes.status).toBe(200);
    const counselorLoginData = await counselorLoginRes.json() as any;
    expect(counselorLoginData.ok).toBe(true);
    expect(counselorLoginData.redirectTo).toBe("/admin");

    // 5. Update counselor password & role via PUT
    const updateRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/staff/staff-counselor-test-1", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Cookie: adminCookie,
        },
        body: JSON.stringify({
          name: "Test Counselor Updated",
          role: "verifier",
          password: "UpdatedCounselor2026!",
          active: true,
        }),
      }),
      {},
      {}
    );
    expect(updateRes.status).toBe(200);
    const updateData = await updateRes.json() as any;
    expect(updateData.staff.role).toBe("verifier");

    // Verify new password works
    const reloginRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "counselor.test@eurobangla.com", password: "UpdatedCounselor2026!" }),
      }),
      {},
      {}
    );
    expect(reloginRes.status).toBe(200);

    // 6. Delete non-self secondary counselor succeeds
    const delRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/staff/staff-counselor-test-1", {
        method: "DELETE",
        headers: { Cookie: adminCookie },
      }),
      {},
      {}
    );
    expect(delRes.status).toBe(200);
  });

  it("syncs admin-set student portalPassword to password_hash on create and update", async () => {
    const adminLoginRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "admin@eurobangla.com", password: "Admin@EuroBangla2026" }),
      }),
      {},
      {}
    );
    const adminCookie = (adminLoginRes.headers.get("Set-Cookie") || "").split(";")[0] ?? "";

    // 1. Admin registers new student with portalPassword
    const createStudentRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/students", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: adminCookie,
        },
        body: JSON.stringify({
          id: "EB-SYNC-101",
          fullName: "Sync Test Student",
          email: "sync.test@example.com",
          phone: "+8801700000101",
          portalPassword: "InitialSyncPass2026!",
          totalDue: 35000,
          totalPaid: 10000,
        }),
      }),
      {},
      {}
    );
    expect(createStudentRes.status).toBe(201);
    const createData = await createStudentRes.json() as any;
    expect(createData.ok).toBe(true);

    // Student can log in with InitialSyncPass2026!
    const firstLogin = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "EB-SYNC-101", password: "InitialSyncPass2026!" }),
      }),
      {},
      {}
    );
    expect(firstLogin.status).toBe(200);

    // 2. Admin updates portalPassword via PUT /api/portal/admin/students/EB-SYNC-101
    const updateStudentRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/students/EB-SYNC-101", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Cookie: adminCookie,
        },
        body: JSON.stringify({
          ...createData.student,
          portalPassword: "RotatedAdminPass2026!",
        }),
      }),
      {},
      {}
    );
    expect(updateStudentRes.status).toBe(200);
    const updateData = await updateStudentRes.json() as any;
    expect(updateData.student.portalPassword).toBeUndefined();
    expect(updateData.student.password).toBeUndefined();
    expect(updateData.student.passwordConfigured).toBe(true);
    expect(updateData.student.passwordUpdatedAt).toBeTruthy();

    // Old password fails; new password succeeds
    const oldLogin = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "EB-SYNC-101", password: "InitialSyncPass2026!" }),
      }),
      {},
      {}
    );
    expect(oldLogin.status).toBe(401);

    const newLogin = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "EB-SYNC-101", password: "RotatedAdminPass2026!" }),
      }),
      {},
      {}
    );
    expect(newLogin.status).toBe(200);
  });

  it("hashes passwords with PBKDF2-SHA256, creates student & consultant accounts via /api/admin/users, and enforces role 403s", async () => {
    const hash = await hashPassword("StrongPass#2026");
    expect(hash.startsWith("pbkdf2:100000:")).toBe(true);
    expect(await verifyPassword("StrongPass#2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPass#2026", hash)).toBe(false);

    const adminToken = await signSessionToken({
      id: "admin-1",
      email: "admin@eurobangla.com",
      name: "Super Admin",
      role: "admin",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    // 1. Admin creates a Consultant account
    const createConsultantRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${adminToken}` },
        body: JSON.stringify({
          role: "consultant",
          name: "Ayesha Rahman",
          email: "ayesha.consultant@eurobangla.com",
          phone: "+8801711223344",
          password: "ConsultantPass#2026",
        }),
      }),
      {},
      {}
    );
    expect(createConsultantRes.status).toBe(201);
    const consultantData = (await createConsultantRes.json()) as any;
    expect(consultantData.ok).toBe(true);
    const consultantId = consultantData.user.id;

    // 2. Consultant logs in via /api/auth/login and gets 'consultant' role
    const consultantLoginRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: "ayesha.consultant@eurobangla.com",
          password: "ConsultantPass#2026",
        }),
      }),
      {},
      {}
    );
    expect(consultantLoginRes.status).toBe(200);
    const consultantLoginJson = (await consultantLoginRes.json()) as any;
    expect(consultantLoginJson.role).toBe("consultant");

    const consultantToken = await signSessionToken({
      id: consultantId,
      email: "ayesha.consultant@eurobangla.com",
      name: "Ayesha Rahman",
      role: "consultant",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    // 3. Consultant gets 403 on Admin-only user management & CMS publish
    const forbiddenUsersRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/admin/users", {
        method: "GET",
        headers: { Cookie: `eb_portal_session=${consultantToken}` },
      }),
      {},
      {}
    );
    expect(forbiddenUsersRes.status).toBe(403);

    const forbiddenCmsRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${consultantToken}` },
        body: JSON.stringify({}),
      }),
      {},
      {}
    );
    expect(forbiddenCmsRes.status).toBe(403);

    // 4. Admin creates an assigned Student and an unassigned Student
    const assignedStudentRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${adminToken}` },
        body: JSON.stringify({
          role: "student",
          id: "EB-ASSIGNED-1",
          name: "Assigned Student",
          email: "assigned.student@eurobangla.com",
          password: "StudentPass#2026",
          assignedConsultantId: consultantId,
          assignedConsultantEmail: "ayesha.consultant@eurobangla.com",
        }),
      }),
      {},
      {}
    );
    expect(assignedStudentRes.status).toBe(201);

    const unassignedStudentRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${adminToken}` },
        body: JSON.stringify({
          role: "student",
          id: "EB-OTHER-1",
          name: "Unassigned Student",
          email: "other.student@eurobangla.com",
          password: "StudentPass#2026",
        }),
      }),
      {},
      {}
    );
    expect(unassignedStudentRes.status).toBe(201);

    // 5. Consultant can update assigned student's 7-section portal, gets 403 on unassigned student
    const okPortalUpdate = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/admin/students/EB-ASSIGNED-1/portal", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${consultantToken}` },
        body: JSON.stringify({
          status: "Offer Received",
          visaChecklist: { universitaly: true, dsuScholarship: true },
        }),
      }),
      {},
      {}
    );
    expect(okPortalUpdate.status).toBe(200);
    const okPortalJson = (await okPortalUpdate.json()) as any;
    expect(okPortalJson.student.status).toBe("Offer Received");
    expect(okPortalJson.student.visaChecklist.universitaly).toBe(true);

    const forbiddenPortalUpdate = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/admin/students/EB-OTHER-1/portal", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${consultantToken}` },
        body: JSON.stringify({ status: "Offer Received" }),
      }),
      {},
      {}
    );
    expect(forbiddenPortalUpdate.status).toBe(403);
  });

  it("persists multiple University Portal Credentials, nextStepMessage, currentStage, and customVisaItems to /api/portal/me", async () => {
    const adminLoginRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "admin@eurobangla.com", password: "Admin@EuroBangla2026" }),
      }),
      {},
      {}
    );
    const adminCookie = adminLoginRes.headers.get("Set-Cookie") || "";
    const adminToken = /eb_portal_session=([^;]+)/.exec(adminCookie)?.[1] || "";

    const createStudentRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${adminToken}` },
        body: JSON.stringify({
          role: "student",
          id: "EB-CRED-TEST-1",
          name: "Credentials Test Student",
          email: "cred.test@eurobangla.com",
          password: "CredTest#2026",
        }),
      }),
      {},
      {}
    );
    expect(createStudentRes.status).toBe(201);

    const updateRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/admin/students/EB-CRED-TEST-1/portal", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${adminToken}` },
        body: JSON.stringify({
          currentStage: "Universitaly & DSU",
          nextStepMessage: "Upload CIMEA Statement of Comparability before May 20.",
          customVisaItems: [
            { id: "cv-1", label: "Legalized Birth Certificate", status: "Done" },
          ],
          universityCredentials: [
            {
              id: "cred-unipd-1",
              universityName: "University of Padua",
              portalLink: "https://apply.unipd.it",
              userId: "padua.applicant@eurobangla.com",
              password: "PaduaSecret#2026",
              pinNotes: "PIN: 4481 / Backup email: student@gmail.com",
              status: "Submitted",
            },
            {
              id: "cred-polimi-2",
              universityName: "Politecnico di Milano",
              portalLink: "https://www.polimi.it/servizionline",
              userId: "10884422",
              password: "PolimiSecret#2026",
              pinNotes: "Codice Persona: 10884422",
              status: "Offer Received",
            },
          ],
        }),
      }),
      {},
      {}
    );
    expect(updateRes.status).toBe(200);

    const studentLoginRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "EB-CRED-TEST-1", password: "CredTest#2026" }),
      }),
      {},
      {}
    );
    expect(studentLoginRes.status).toBe(200);
    const studentCookie = studentLoginRes.headers.get("Set-Cookie") || "";
    const studentToken = /eb_portal_session=([^;]+)/.exec(studentCookie)?.[1] || "";

    const meRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/me", {
        method: "GET",
        headers: { Cookie: `eb_portal_session=${studentToken}` },
      }),
      {},
      {}
    );
    expect(meRes.status).toBe(200);
    const meJson = (await meRes.json()) as any;
    expect(meJson.data.currentStage).toBe("Universitaly & DSU");
    expect(meJson.data.nextStepMessage).toBe(
      "Upload CIMEA Statement of Comparability before May 20."
    );
    expect(meJson.data.customVisaItems).toHaveLength(1);
    expect(meJson.data.customVisaItems[0].label).toBe("Legalized Birth Certificate");
    expect(meJson.data.universityCredentials).toHaveLength(2);
    expect(meJson.data.universityCredentials[0]).toMatchObject({
      universityName: "University of Padua",
      portalLink: "https://apply.unipd.it",
      userId: "padua.applicant@eurobangla.com",
      password: "PaduaSecret#2026",
      pinNotes: "PIN: 4481 / Backup email: student@gmail.com",
    });
    expect(meJson.data.universityCredentials[1]).toMatchObject({
      universityName: "Politecnico di Milano",
      userId: "10884422",
      password: "PolimiSecret#2026",
      pinNotes: "Codice Persona: 10884422",
      status: "Offer Received",
    });
  });

  it("bootstraps D1 tables via db.batch(db.prepare(...)) without calling db.exec()", async () => {
    const batchedSql: string[] = [];
    const preparedCalls: string[] = [];
    const mockDb = {
      exec() {
        throw new Error("D1_EXEC_ERROR: db.exec must not be called");
      },
      prepare(sql: string) {
        preparedCalls.push(sql);
        const stmt = {
          sql,
          bind(..._args: unknown[]) {
            return stmt;
          },
          async first() {
            return { id: "seeded" };
          },
          async run() {
            return { success: true };
          },
          async all() {
            return { results: [] };
          },
        };
        return stmt;
      },
      async batch(stmts: Array<{ sql: string }>) {
        for (const s of stmts) batchedSql.push(s.sql);
        return [];
      },
    };

    const res = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/me"),
      { DB: mockDb },
      {}
    );
    expect(res.status).toBe(401);
    expect(batchedSql).toHaveLength(4);
    expect(batchedSql.some((s) => s.includes("CREATE TABLE IF NOT EXISTS portal_staff"))).toBe(true);
    expect(batchedSql.some((s) => s.includes("CREATE TABLE IF NOT EXISTS portal_students"))).toBe(true);
    expect(batchedSql.some((s) => s.includes("CREATE TABLE IF NOT EXISTS portal_rate_limits"))).toBe(true);
    expect(batchedSql.some((s) => s.includes("CREATE TABLE IF NOT EXISTS portal_cms"))).toBe(true);
  });
});

describe("Task 02 Security Hardening Regressions", () => {
  it("fails closed when PORTAL_AUTH_SECRET is missing in production", async () => {
    const prodEnv = { ENVIRONMENT: "production" };
    expect(resolveSessionSecret(prodEnv)).toBeNull();

    await expect(
      signSessionToken(
        {
          id: "staff-1",
          email: "staff@example.com",
          name: "Staff",
          role: "admin",
          exp: Math.floor(Date.now() / 1000) + 3600,
        },
        prodEnv
      )
    ).rejects.toThrow("PORTAL_AUTH_SECRET is required in production");

    const devToken = await signSessionToken({
      id: "staff-1",
      email: "staff@example.com",
      name: "Staff",
      role: "admin",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    expect(await verifySessionToken(devToken, prodEnv)).toBeNull();
  });

  it("resolves PORTAL_AUTH_SECRET lazily from request env rather than module load", async () => {
    const envA = { PORTAL_AUTH_SECRET: "runtime-secret-alpha-12345" };
    const envB = { PORTAL_AUTH_SECRET: "runtime-secret-beta-67890" };

    const tokenA = await signSessionToken(
      {
        id: "user-1",
        email: "user1@example.com",
        name: "User 1",
        role: "student",
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
      envA
    );

    expect(await verifySessionToken(tokenA, envA)).not.toBeNull();
    expect(await verifySessionToken(tokenA, envB)).toBeNull();
  });

  it("rejects tokens missing exp or with expired exp", async () => {
    const noExpToken = await signSessionToken({
      id: "user-no-exp",
      email: "noexp@example.com",
      name: "No Exp",
      role: "student",
      exp: 0,
    });
    expect(await verifySessionToken(noExpToken)).toBeNull();
  });

  it("invalidates session cookie on POST /api/portal/logout", async () => {
    const logoutRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/logout", { method: "POST" }),
      {},
      {}
    );
    expect(logoutRes.status).toBe(200);
    const setCookie = logoutRes.headers.get("Set-Cookie") || "";
    expect(setCookie).toContain("eb_portal_session=;");
    expect(setCookie).toContain("Max-Age=0");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Strict");

    const meRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/me", {
        headers: { Cookie: "eb_portal_session=" },
      }),
      {},
      {}
    );
    expect(meRes.status).toBe(401);
  });

  it("disables demo seeding by default and rejects it in production even if flagged", async () => {
    resetPortalStateForTest();
    expect(isDemoSeedingAllowed({})).toBe(false);
    expect(
      isDemoSeedingAllowed({ ENVIRONMENT: "production", ENABLE_DEMO_PORTAL_SEED: "true" })
    ).toBe(false);

    const prodSeedRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "admin@eurobangla.com", password: "TestOnlyPassword#1" }),
      }),
      {
        ENVIRONMENT: "production",
        PORTAL_AUTH_SECRET: "prod-secret-for-test-only-123",
        ENABLE_DEMO_PORTAL_SEED: "true",
        DEMO_ADMIN_PASSWORD: "TestOnlyPassword#1",
      },
      {}
    );
    expect(prodSeedRes.status).toBe(401);

    resetPortalStateForTest();
    expect(
      isDemoSeedingAllowed({
        ENABLE_DEMO_PORTAL_SEED: "true",
        DEMO_ADMIN_PASSWORD: "TestOnlyPassword#2",
      })
    ).toBe(true);
  });

  it("enforces consultant assignment on PUT and blocks consultant DELETE on student records", async () => {
    resetPortalStateForTest();
    const consultantToken = await signSessionToken({
      id: "staff-consultant-99",
      email: "consultant99@example.com",
      name: "Consultant 99",
      role: "consultant",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    const adminToken = await signSessionToken({
      id: "staff-admin-99",
      email: "admin99@example.com",
      name: "Admin 99",
      role: "admin",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    const createRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/students", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: `eb_portal_session=${adminToken}`,
        },
        body: JSON.stringify({
          id: "EB-TEST-99",
          name: "Isolated Student",
          email: "isolated99@example.com",
          assignedConsultantId: "other-consultant",
        }),
      }),
      {},
      {}
    );
    expect(createRes.status).toBe(201);

    const putRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/students/EB-TEST-99", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Cookie: `eb_portal_session=${consultantToken}`,
        },
        body: JSON.stringify({ name: "Tampered Name" }),
      }),
      {},
      {}
    );
    expect(putRes.status).toBe(403);

    const delRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/students/EB-TEST-99", {
        method: "DELETE",
        headers: { Cookie: `eb_portal_session=${consultantToken}` },
      }),
      {},
      {}
    );
    expect(delRes.status).toBe(403);
  });
});

describe("Task 02.2 Credential Storage & Runtime Env Regressions", () => {
  it("never persists plaintext passwords in student profile JSON or exposes them in list/detail responses", async () => {
    resetPortalStateForTest();
    const persistedRows: Array<{ id: string; password_hash: string; data: string }> = [];
    const mockDb = {
      async batch() {
        return [];
      },
      prepare(sql: string) {
        let boundArgs: unknown[] = [];
        const stmt = {
          bind(...args: unknown[]) {
            boundArgs = args;
            return stmt;
          },
          async first() {
            if (sql.includes("FROM portal_students")) {
              const idOrEmail = String(boundArgs[0] ?? "").toLowerCase();
              const row = persistedRows.find(
                (r) => r.id.toLowerCase() === idOrEmail || idOrEmail === "noplain@example.com"
              );
              return row
                ? {
                    ...row,
                    full_name: "No Plaintext Student",
                    email: "noplain@example.com",
                    phone: "+8801700000001",
                    active: 1,
                    created_at: "2026-12-10T00:00:00.000Z",
                    updated_at: "2026-12-10T00:00:00.000Z",
                  }
                : null;
            }
            return null;
          },
          async all() {
            if (sql.includes("FROM portal_students")) {
              return {
                results: persistedRows.map((row) => ({
                  ...row,
                  full_name: "No Plaintext Student",
                  email: "noplain@example.com",
                  phone: "+8801700000001",
                  active: 1,
                  created_at: "2026-12-10T00:00:00.000Z",
                  updated_at: "2026-12-10T00:00:00.000Z",
                })),
              };
            }
            return { results: [] };
          },
          async run() {
            if (sql.includes("INSERT INTO portal_students")) {
              persistedRows.push({
                id: String(boundArgs[0]),
                password_hash: String(boundArgs[3]),
                data: String(boundArgs[7]),
              });
            }
            return { success: true };
          },
        };
        return stmt;
      },
    };

    const env = { DB: mockDb, PORTAL_AUTH_SECRET: "task022-secret-12345" };
    const adminToken = await signSessionToken(
      {
        id: "staff-admin-022",
        email: "admin022@example.com",
        name: "Admin 022",
        role: "admin",
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
      env
    );

    // 1. Create student without password -> temporaryPassword returned once, PBKDF2 stored, data JSON clean
    const createRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/students", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: `eb_portal_session=${adminToken}`,
        },
        body: JSON.stringify({
          id: "EB-022-1",
          name: "No Plaintext Student",
          email: "noplain@example.com",
          phone: "+8801700000001",
        }),
      }),
      env,
      {}
    );
    expect(createRes.status).toBe(201);
    const createdJson = (await createRes.json()) as any;
    expect(typeof createdJson.temporaryPassword).toBe("string");
    expect(createdJson.temporaryPassword.length).toBeGreaterThanOrEqual(24);
    expect(createdJson.student.portalPassword).toBeUndefined();
    expect(createdJson.student.password).toBeUndefined();
    expect(createdJson.student.passwordConfigured).toBe(true);

    // Verify stored row in D1 has PBKDF2 hash and zero plaintext password in data JSON
    expect(persistedRows).toHaveLength(1);
    expect(persistedRows[0]!.password_hash.startsWith("pbkdf2:100000:")).toBe(true);
    expect(persistedRows[0]!.data).not.toContain(createdJson.temporaryPassword);
    expect(persistedRows[0]!.data).not.toContain("portalPassword");

    // 2. Student list response (/api/portal/admin/students & /api/admin/users) omits credentials
    const listRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/students", {
        headers: { Cookie: `eb_portal_session=${adminToken}` },
      }),
      env,
      {}
    );
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as any;
    expect(listJson.students[0].portalPassword).toBeUndefined();
    expect(listJson.students[0].password).toBeUndefined();
    expect(JSON.stringify(listJson)).not.toContain(createdJson.temporaryPassword);

    // 3. Unauthorized caller cannot list or create students
    const unauthList = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/admin/students"),
      env,
      {}
    );
    expect(unauthList.status).toBe(403);

    // 4. Student can log in with generated temporaryPassword using stored PBKDF2 hash, and /api/portal/me omits password
    const loginRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: "EB-022-1",
          password: createdJson.temporaryPassword,
        }),
      }),
      env,
      {}
    );
    expect(loginRes.status).toBe(200);
    const studentCookie = (loginRes.headers.get("Set-Cookie") || "").split(";")[0]!;

    const meRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/me", {
        headers: { Cookie: studentCookie },
      }),
      env,
      {}
    );
    expect(meRes.status).toBe(200);
    const meJson = (await meRes.json()) as any;
    expect(meJson.data.portalPassword).toBeUndefined();
    expect(meJson.data.password).toBeUndefined();
    expect(JSON.stringify(meJson)).not.toContain(createdJson.temporaryPassword);

    // 5. Student profile update cannot inject credential fields
    const tamperRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/student/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: studentCookie,
        },
        body: JSON.stringify({
          portalPassword: "InjectedPassword!",
          password: "InjectedPassword!",
          password_hash: "forged",
          targetYear: "2027/28",
        }),
      }),
      env,
      {}
    );
    expect(tamperRes.status).toBe(200);
    const tamperJson = (await tamperRes.json()) as any;
    expect(tamperJson.student.portalPassword).toBeUndefined();
    expect(tamperJson.student.password).toBeUndefined();
  });

  it("forwards request runtime env explicitly to portal, admin, and deadlines session verification", async () => {
    resetPortalStateForTest();
    const staffDb = {
      async batch() { return []; },
      prepare(sql: string) {
        const stmt = {
          bind() { return stmt; },
          async first() {
            if (sql.includes("FROM portal_staff")) {
              return {
                id: "staff-env-1",
                name: "Env Admin",
                email: "envadmin@example.com",
                role: "admin",
                phone: "+8801700000009",
                active: 1,
              };
            }
            return null;
          },
          async all() { return { results: [] }; },
          async run() { return { success: true }; },
        };
        return stmt;
      },
    };
    const isolatedEnv = {
      ENVIRONMENT: "production",
      PORTAL_AUTH_SECRET: "explicit-forwarded-secret-999",
      DB: staffDb,
    };
    const wrongEnv = {
      ENVIRONMENT: "production",
      PORTAL_AUTH_SECRET: "different-forwarded-secret-000",
      DB: staffDb,
    };

    const adminToken = await signSessionToken(
      {
        id: "staff-env-1",
        email: "envadmin@example.com",
        name: "Env Admin",
        role: "admin",
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
      isolatedEnv
    );

    // /api/portal/me with explicit env
    const meOk = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/me", {
        headers: { Cookie: `eb_portal_session=${adminToken}` },
      }),
      isolatedEnv,
      {}
    );
    expect(meOk.status).toBe(200);

    const meWrong = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/me", {
        headers: { Cookie: `eb_portal_session=${adminToken}` },
      }),
      wrongEnv,
      {}
    );
    expect(meWrong.status).toBe(401);

    // admin-api getAdminAuthContext / handleAdminCmsApiRequest with explicit env
    // Use an unbound-DB env so we verify auth passes (503 D1 unavailable) vs fails (401)
    const adminOk = await handleAdminCmsApiRequest(
      new Request("https://it.alii.uk/api/admin/overview", {
        headers: { Cookie: `eb_portal_session=${adminToken}` },
      }),
      { ENVIRONMENT: "production", PORTAL_AUTH_SECRET: "explicit-forwarded-secret-999" }
    );
    expect(adminOk.status).toBe(503);

    const adminWrong = await handleAdminCmsApiRequest(
      new Request("https://it.alii.uk/api/admin/overview", {
        headers: { Cookie: `eb_portal_session=${adminToken}` },
      }),
      { ENVIRONMENT: "production", PORTAL_AUTH_SECRET: "different-forwarded-secret-000" }
    );
    expect(adminWrong.status).toBe(401);

    // deadlines-api isSyncAuthorized with explicit env
    expect(
      await isSyncAuthorized(
        new Request("https://it.alii.uk/api/deadlines/sync", {
          method: "POST",
          headers: { Cookie: `eb_portal_session=${adminToken}` },
        }),
        isolatedEnv
      )
    ).toBe(true);
    expect(
      await isSyncAuthorized(
        new Request("https://it.alii.uk/api/deadlines/sync", {
          method: "POST",
          headers: { Cookie: `eb_portal_session=${adminToken}` },
        }),
        wrongEnv
      )
    ).toBe(false);
  });
});

describe("Task 02.4 Legacy Credential Write-Path Sanitization", () => {
  it("sanitizeStudentProfileData strips sensitive credential fields and preserves non-secret fields", () => {
    const cleaned = sanitizeStudentProfileData({
      id: "EB-LEG-1",
      targetYear: "2026/27",
      password: "legacy-plain-password",
      portalPassword: "legacy-portal-password",
      password_hash: "legacy-hash",
      passwordHash: "legacy-hash-camel",
      passwordConfigured: true,
      passwordUpdatedAt: "2026-12-01T00:00:00.000Z",
    });

    expect(cleaned["password"]).toBeUndefined();
    expect(cleaned["portalPassword"]).toBeUndefined();
    expect(cleaned["password_hash"]).toBeUndefined();
    expect(cleaned["passwordHash"]).toBeUndefined();
    expect(cleaned["id"]).toBe("EB-LEG-1");
    expect(cleaned["targetYear"]).toBe("2026/27");
    expect(cleaned["passwordConfigured"]).toBe(true);
    expect(cleaned["passwordUpdatedAt"]).toBe("2026-12-01T00:00:00.000Z");
  });

  it("scrubs legacy portalPassword, password, and password_hash on POST /api/portal/student/update and PATCH /api/admin/users", async () => {
    resetPortalStateForTest();
    const initialHash = await hashPassword("LegacyValidPass#2026");
    let persistedRow = {
      id: "EB-LEGACY-1",
      full_name: "Legacy Student",
      email: "legacy@example.com",
      password_hash: initialHash,
      phone: "+8801700000088",
      active: 1,
      created_at: "2026-10-01T00:00:00.000Z",
      updated_at: "2026-10-01T00:00:00.000Z",
      data: JSON.stringify({
        degreeLevel: "Master",
        targetYear: "2026/27",
        portalPassword: "OldPlaintextValue",
        password: "OldPlaintextPassword",
        password_hash: "leaked-json-hash",
        passwordConfigured: true,
        passwordUpdatedAt: "2026-10-01T00:00:00.000Z",
      }),
    };

    const mockDb = {
      async batch() {
        return [];
      },
      prepare(sql: string) {
        let boundArgs: unknown[] = [];
        const stmt = {
          bind(...args: unknown[]) {
            boundArgs = args;
            return stmt;
          },
          async first() {
            if (sql.includes("FROM portal_students")) {
              return persistedRow;
            }
            return null;
          },
          async all() {
            return { results: [] };
          },
          async run() {
            if (sql.includes("UPDATE portal_students") && sql.includes("SET full_name = ?, phone = ?, updated_at = ?, data = ?")) {
              persistedRow = {
                ...persistedRow,
                full_name: String(boundArgs[0]),
                phone: String(boundArgs[1]),
                updated_at: String(boundArgs[2]),
                data: String(boundArgs[3]),
              };
            } else if (sql.includes("UPDATE portal_students SET full_name = ?, phone = ?, active = ?, password_hash = ?, updated_at = ?, data = ?")) {
              persistedRow = {
                ...persistedRow,
                full_name: String(boundArgs[0]),
                phone: String(boundArgs[1]),
                active: Number(boundArgs[2]),
                password_hash: String(boundArgs[3]),
                updated_at: String(boundArgs[4]),
                data: String(boundArgs[5]),
              };
            }
            return { success: true };
          },
        };
        return stmt;
      },
    };

    const env = { DB: mockDb, PORTAL_AUTH_SECRET: "task024-secret-12345" };
    const studentToken = await signSessionToken(
      {
        id: "EB-LEGACY-1",
        email: "legacy@example.com",
        name: "Legacy Student",
        role: "student",
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
      env
    );
    const adminToken = await signSessionToken(
      {
        id: "staff-admin-024",
        email: "admin024@example.com",
        name: "Admin 024",
        role: "admin",
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
      env
    );

    // 1. Student self-update scrubs all legacy credential fields from persisted data JSON
    const studentUpdateRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/student/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: `eb_portal_session=${studentToken}`,
        },
        body: JSON.stringify({ targetYear: "2027/28" }),
      }),
      env,
      {}
    );
    expect(studentUpdateRes.status).toBe(200);
    const afterStudentJson = JSON.parse(persistedRow.data);
    expect(afterStudentJson.portalPassword).toBeUndefined();
    expect(afterStudentJson.password).toBeUndefined();
    expect(afterStudentJson.password_hash).toBeUndefined();
    expect(afterStudentJson.targetYear).toBe("2027/28");
    expect(afterStudentJson.degreeLevel).toBe("Master");
    expect(afterStudentJson.passwordConfigured).toBe(true);
    expect(afterStudentJson.passwordUpdatedAt).toBe("2026-10-01T00:00:00.000Z");

    // Re-inject legacy fields into mock row to independently test PATCH /api/admin/users
    persistedRow.data = JSON.stringify({
      ...afterStudentJson,
      portalPassword: "LegacyAdminPatchPlain",
      password: "LegacyAdminPatchPassword",
      password_hash: "leaked-admin-json-hash",
    });

    // 2. PATCH /api/admin/users scrubs all legacy credential fields & keeps PBKDF2 password_hash working
    const adminPatchRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/admin/users", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: `eb_portal_session=${adminToken}`,
        },
        body: JSON.stringify({
          id: "EB-LEGACY-1",
          accountType: "student",
          assignedConsultantId: "staff-consultant-7",
        }),
      }),
      env,
      {}
    );
    expect(adminPatchRes.status).toBe(200);
    const afterAdminJson = JSON.parse(persistedRow.data);
    expect(afterAdminJson.portalPassword).toBeUndefined();
    expect(afterAdminJson.password).toBeUndefined();
    expect(afterAdminJson.password_hash).toBeUndefined();
    expect(afterAdminJson.assignedConsultantId).toBe("staff-consultant-7");
    expect(afterAdminJson.targetYear).toBe("2027/28");
    expect(afterAdminJson.passwordConfigured).toBe(true);

    // 3. Dedicated PBKDF2 password_hash column still authenticates the student
    const loginRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: "EB-LEGACY-1",
          password: "LegacyValidPass#2026",
        }),
      }),
      env,
      {}
    );
    expect(loginRes.status).toBe(200);
  });

  it("persists validated universityCredentials via POST /api/portal/student/update and rejects invalid slugs/statuses/self-verified docs", async () => {
    const stuARow: any = {
      id: "EB-APP-A",
      email: "appa@example.com",
      phone: "+8801700000101",
      full_name: "Student A",
      active: 1,
      password_hash: "pbkdf2$100000$salt$hash",
      data: JSON.stringify({
        degreeLevel: "Master",
        targetYear: "2027/28",
        selectedUniversities: [],
        universityCredentials: [],
        documentsChecklist: [
          {
            id: "doc-passport",
            title: "Valid International Passport",
            description: "Scan",
            category: "identity",
            requiredFor: "Bachelor & Master",
            status: "Pending",
          },
        ],
      }),
    };
    const stuBRow: any = {
      id: "EB-APP-B",
      email: "appb@example.com",
      phone: "+8801700000102",
      full_name: "Student B",
      active: 1,
      password_hash: "pbkdf2$100000$salt$hash",
      data: JSON.stringify({
        selectedUniversities: [{ slug: "bologna", universityName: "University of Bologna", subjectName: "AI" }],
        universityCredentials: [],
      }),
    };

    const mockDb = {
      prepare(sql: string) {
        return {
          bind(...args: any[]) {
            return {
              async first() {
                if (sql.includes("FROM portal_students WHERE id = ?")) {
                  if (args[0] === "EB-APP-A") return stuARow;
                  if (args[0] === "EB-APP-B") return stuBRow;
                }
                return null;
              },
              async run() {
                if (sql.includes("UPDATE portal_students")) {
                  const targetId = args[4];
                  const row = targetId === "EB-APP-A" ? stuARow : targetId === "EB-APP-B" ? stuBRow : null;
                  if (row) {
                    row.full_name = args[0];
                    row.phone = args[1];
                    row.updated_at = args[2];
                    row.data = args[3];
                  }
                }
                return { meta: { changes: 1 } };
              },
            };
          },
        };
      },
    };

    const env = { DB: mockDb, PORTAL_AUTH_SECRET: "test-portal-secret-32-chars-minimum!" };
    const tokenA = await signSessionToken(
      { id: "EB-APP-A", email: "appa@example.com", name: "Student A", role: "student", exp: Math.floor(Date.now() / 1000) + 3600 },
      env
    );

    // 1. Reject invalid universitySlug in universityCredentials
    const invalidSlugRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/student/update", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${tokenA}` },
        body: JSON.stringify({
          universityCredentials: [
            { id: "c1", universitySlug: "non-existent-uni", subjectName: "CS", status: "Submitted" },
          ],
        }),
      }),
      env,
      {}
    );
    expect(invalidSlugRes.status).toBe(400);

    // 2. Reject invalid application status
    const invalidStatusRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/student/update", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${tokenA}` },
        body: JSON.stringify({
          universityCredentials: [
            { id: "c1", universitySlug: "sapienza", subjectName: "CS", status: "AutoAdmitted" },
          ],
        }),
      }),
      env,
      {}
    );
    expect(invalidStatusRes.status).toBe(400);

    // 3. Persist valid selectedUniversities + universityCredentials + strip injected props + strip new dataUrl + downgrade self-Verified
    const validSaveRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/student/update", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: `eb_portal_session=${tokenA}` },
        body: JSON.stringify({
          id: "EB-APP-B", // Attempt to spoof student B id
          selectedUniversities: [{ slug: "sapienza", universityName: "Ignored", subjectName: "Applied Computer Science" }],
          universityCredentials: [
            {
              id: "cred-1",
              universitySlug: "sapienza",
              subjectName: "Applied Computer Science",
              status: "Submitted",
              injectedAdminFlag: true,
            },
          ],
          documentsChecklist: [
            {
              id: "doc-passport",
              title: "Valid International Passport",
              status: "Verified",
              driveUrl: "https://drive.google.com/file/d/test",
              dataUrl: "data:application/pdf;base64,FAKEBASE64",
            },
          ],
        }),
      }),
      env,
      {}
    );
    expect(validSaveRes.status).toBe(200);

    // Student B untouched
    expect(JSON.parse(stuBRow.data).selectedUniversities[0].slug).toBe("bologna");

    // 4. Reload via GET /api/portal/me confirms universityCredentials survived & dangerous fields were stripped
    const meRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/me", {
        headers: { Cookie: `eb_portal_session=${tokenA}` },
      }),
      env,
      {}
    );
    expect(meRes.status).toBe(200);
    const meData = (await meRes.json()) as any;
    expect(meData.data.universityCredentials).toHaveLength(1);
    expect(meData.data.universityCredentials[0].universitySlug).toBe("sapienza");
    expect(meData.data.universityCredentials[0].status).toBe("Submitted");
    expect(meData.data.universityCredentials[0].injectedAdminFlag).toBeUndefined();
    expect(meData.data.documentsChecklist[0].status).toBe("Submitted"); // Self-Verified blocked
    expect(meData.data.documentsChecklist[0].dataUrl).toBeUndefined(); // Base64 blocked
  });
});

describe("Task 10B.3 Demo Seed Canonical Slugs & Checklist Persistence Regressions", () => {
  it("seeds EB-2026-001 with canonical university slugs and supports full update + reload persistence", async () => {
    resetPortalStateForTest();
    const env = {
      ENABLE_DEMO_PORTAL_SEED: "true",
      DEMO_STUDENT_PASSWORD: "TestDemoStudent#2026",
      PORTAL_AUTH_SECRET: "test-10b3-secret-key",
    };

    // Login as seeded demo student
    const loginRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "EB-2026-001", password: "TestDemoStudent#2026" }),
      }),
      env,
      {}
    );
    expect(loginRes.status).toBe(200);
    const setCookie = loginRes.headers.get("Set-Cookie") || "";
    const cookiePair = setCookie.split(";")[0] || "";

    // Verify seeded slugs resolve in canonical universities.json
    const meBefore = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/me", { headers: { Cookie: cookiePair } }),
      env,
      {}
    );
    expect(meBefore.status).toBe(200);
    const beforeData = ((await meBefore.json()) as any).data;
    expect(beforeData.selectedUniversities.length).toBeGreaterThan(0);
    for (const s of beforeData.selectedUniversities) {
      expect(bySlug(s.slug)).toBeDefined();
    }
    for (const c of beforeData.universityCredentials) {
      expect(bySlug(c.universitySlug)).toBeDefined();
    }

    // Update documentsChecklist with external driveUrl keeping status Pending + add application
    const nextDocs = beforeData.documentsChecklist.map((d: any) =>
      d.id === "doc-passport"
        ? {
            ...d,
            driveUrl: "https://drive.google.com/file/d/10b3-test/view",
            notes: "Shared with counselor",
            submittedAt: "11 Dec 2026",
            status: "Pending",
          }
        : d
    );
    const nextCreds = [
      ...beforeData.universityCredentials,
      {
        id: "cred-bologna-10b3",
        universityName: "University of Bologna",
        universitySlug: "bologna",
        subjectName: "Artificial Intelligence",
        portalLink: "https://www.unibo.it",
        userId: "",
        password: "",
        status: "Draft",
        updatedAt: "2026-12-11T00:00:00.000Z",
      },
    ];

    const saveRes = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/student/update", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePair },
        body: JSON.stringify({
          ...beforeData,
          universityCredentials: nextCreds,
          documentsChecklist: nextDocs,
          documents: [{ id: "injected", status: "Verified" }], // Must be ignored
        }),
      }),
      env,
      {}
    );
    expect(saveRes.status).toBe(200);

    // Reload /api/portal/me and verify persistence
    const meAfter = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/me", { headers: { Cookie: cookiePair } }),
      env,
      {}
    );
    expect(meAfter.status).toBe(200);
    const afterData = ((await meAfter.json()) as any).data;
    expect(afterData.universityCredentials.some((c: any) => c.id === "cred-bologna-10b3")).toBe(true);
    const passportDoc = afterData.documentsChecklist.find((d: any) => d.id === "doc-passport");
    expect(passportDoc.driveUrl).toBe("https://drive.google.com/file/d/10b3-test/view");
    expect(passportDoc.status).toBe("Pending"); // External URL never auto-promoted
    expect(afterData.documents).toBeUndefined(); // Legacy unvalidated key not persisted

    // Reject malformed documentsChecklist payloads
    const badChecklistType = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/student/update", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePair },
        body: JSON.stringify({ documentsChecklist: "not-an-array" }),
      }),
      env,
      {}
    );
    expect(badChecklistType.status).toBe(400);

    const missingDocId = await handlePortalApiRequest(
      new Request("https://it.alii.uk/api/portal/student/update", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePair },
        body: JSON.stringify({ documentsChecklist: [{ title: "No ID" }] }),
      }),
      env,
      {}
    );
    expect(missingDocId.status).toBe(400);
  });
});
