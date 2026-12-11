// @vitest-environment node
// Disposable PGlite only; source application RPC dispatcher + actual SQL + mock WACRM.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import {
  dispatchNotificationOutbox,
  purgeNotificationHistory,
  sendStaffDocumentAlertViaWacrm,
} from "./wacrm-notifications";

const runtime = process.env["OUTBOX_PGLITE_RUNTIME"];
type TestDb = {
  exec: (sql: string) => Promise<unknown>;
  query: (sql: string, args?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
  close: () => Promise<void>;
};
describe.skipIf(!runtime)("actual SQL and application synthetic workflow", () => {
  let db: TestDb;
  const A = crypto.randomUUID(),
    B = crypto.randomUUID();
  const env = {
    SUPABASE_URL: "https://synthetic.supabase.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "synthetic-only-key",
    WACRM_API_KEY: "synthetic-only-key",
    WACRM_STAFF_DOC_TEMPLATE: "synthetic_generic_alert",
    WACRM_STAFF_RECIPIENTS: JSON.stringify({ [A]: "+447700900001", [B]: "+447700900002" }),
  };
  beforeAll(async () => {
    const module = await import(/* @vite-ignore */ pathToFileURL(runtime!).href);
    db = new module.PGlite() as TestDb;
    await db.exec(
      "CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;",
    );
    const foundation = await readFile(
      "supabase/migrations/20261211000002_unified_d1_foundation.sql",
      "utf8",
    );
    for (const table of ["portal_students", "portal_staff"]) {
      const start = foundation.indexOf(`CREATE TABLE IF NOT EXISTS public.${table} (`);
      const end = foundation.indexOf("\n);", start);
      expect(start).toBeGreaterThanOrEqual(0);
      await db.exec(foundation.slice(start, end + 4));
    }
    for (const name of [
      "20261211000003_student_documents_and_outbox.sql",
      "20261211000005_outbox_lease_and_requeue.sql",
      "20261212000001_outbox_reliability_v2.sql",
      "20261212000002_outbox_registry_readiness.sql",
    ])
      await db.exec(await readFile("supabase/migrations/" + name, "utf8"));
    await db.exec(
      await readFile(
        "specs/001-wacrm-outbox-remediation/operational-staging-verification.sql",
        "utf8",
      ),
    );
  }, 60000);
  afterAll(async () => {
    vi.unstubAllGlobals();
    if (db) await db.close();
  });
  it("persists partial acceptance, retries B only, quarantines uncertainty and scopes deletion/expiry", async () => {
    await db.query("INSERT INTO public.notification_recipient_registry(id) VALUES($1),($2)", [
      A,
      B,
    ]);
    await db.exec(
      "INSERT INTO public.portal_students(id,active) VALUES('synthetic-student',true),('unrelated-student',true)",
    );
    const register = async (student: string, key: string) =>
      (
        await db.query(
          "SELECT * FROM public.register_student_document_with_outbox($1,'academic',$2,'synthetic.pdf','application/pdf',10,NULL,$3)",
          [student, "synthetic-private-drive-" + key, key],
        )
      ).rows[0]!;
    const event = await register("synthetic-student", "synthetic-document");
    const other = await register("unrelated-student", "unrelated-document");
    await db.query(
      "UPDATE public.notification_outbox SET next_retry_at=now()+interval '1 day' WHERE id=$1",
      [other["outbox_id"]],
    );
    const safeArgs: Record<string, string[]> = {
      notification_active_recipient_registry_v2: [],
      claim_notification_outbox_v2: ["p_limit"],
      read_notification_recipients_v2: ["p_outbox_id", "p_lease_token"],
      authorize_notification_recipient_v2: ["p_outbox_id", "p_lease_token", "p_recipient_id"],
      record_notification_recipient_outcome_v2: [
        "p_outbox_id",
        "p_lease_token",
        "p_recipient_id",
        "p_outcome",
        "p_error_code",
      ],
      settle_notification_outbox_v2: ["p_outbox_id", "p_lease_token"],
      purge_expired_notification_history_v2: ["p_limit"],
    };
    const rpcBodies: unknown[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const req = new Request(input, init);
        const url = new URL(req.url);
        if (url.origin !== env.SUPABASE_URL || !url.pathname.startsWith("/rest/v1/rpc/"))
          throw new Error("Live network forbidden");
        const name = url.pathname.split("/").at(-1)!;
        const keys = safeArgs[name];
        if (!keys) throw new Error("Unapproved synthetic RPC");
        const args = (await req.json()) as Record<string, unknown>;
        rpcBodies.push(args);
        const sql = `SELECT * FROM public.${name}(${keys.map((key, i) => `${key} => $${i + 1}`).join(",")})`;
        try {
          const result = await db.query(
            sql,
            keys.map((key) => args[key]),
          );
          return Response.json(
            [
              "notification_active_recipient_registry_v2",
              "claim_notification_outbox_v2",
              "read_notification_recipients_v2",
            ].includes(name)
              ? result.rows
              : result.rows[0]?.[name],
          );
        } catch {
          return Response.json({ code: "synthetic_rpc_rejected" }, { status: 409 });
        }
      }),
    );
    let round = 1;
    const requests: Record<string, unknown>[] = [];
    const binding = {
      fetch: vi.fn(async (req: Request) => {
        const payload = (await req.json()) as Record<string, unknown>;
        requests.push(payload);
        return payload["to"] === "+447700900002" && round === 1
          ? Response.json(
              { error: { code: "rate_limited" } },
              { status: 429, headers: { "Retry-After": "1" } },
            )
          : Response.json(
              {
                data: {
                  message_id: "40000000-0000-4000-8000-000000000001",
                  whatsapp_message_id: "synthetic-accepted",
                },
              },
              { status: 201 },
            );
      }),
    };
    const run = () =>
      dispatchNotificationOutbox(
        { ...env, WACRM: binding },
        {
          transport: (params) =>
            sendStaffDocumentAlertViaWacrm({ ...params, fetcher: binding.fetch }),
        },
      );
    expect((await run()).failed).toBe(1);
    const state = (
      await db.query("SELECT delivery_status FROM public.notification_outbox WHERE id=$1", [
        event["outbox_id"],
      ])
    ).rows[0];
    expect(state?.["delivery_status"]).toBe("failed");
    expect(
      (
        await db.query(
          "SELECT state FROM public.notification_recipients WHERE event_id=$1 AND recipient_id=$2",
          [event["outbox_id"], A],
        )
      ).rows[0]?.["state"],
    ).toBe("accepted");
    round = 2;
    await db.query(
      "UPDATE public.notification_outbox SET next_retry_at=now()-interval '1 second' WHERE id=$1",
      [event["outbox_id"]],
    );
    expect((await run()).sent).toBe(1);
    expect(
      requests
        .slice(0, 2)
        .map((r) => r["to"])
        .sort(),
    ).toEqual(["+447700900001", "+447700900002"]);
    expect(requests).toHaveLength(3);
    expect(requests[2]?.["to"]).toBe("+447700900002");
    for (const req of requests)
      expect(req).toEqual({
        to: req["to"],
        type: "template",
        template: { name: "synthetic_generic_alert", language: "en" },
      });
    const persisted = JSON.stringify(
      (await db.query("SELECT * FROM public.notification_attempt_history")).rows,
    );
    for (const forbidden of [
      "+447700",
      "synthetic-private-drive",
      "synthetic.pdf",
      "synthetic-accepted",
    ])
      expect(persisted).not.toContain(forbidden);
    const legacy = crypto.randomUUID();
    await db.query(
      "INSERT INTO public.notification_outbox(id,event_type,student_id,idempotency_key,delivery_status) VALUES($1,'student_document_uploaded','synthetic-student',$2,'quarantined')",
      [legacy, "notification:" + crypto.randomUUID()],
    );
    expect((await run()).claimed).toBe(0);
    expect(requests).toHaveLength(3);
    await db.exec("DELETE FROM public.portal_students WHERE id='synthetic-student'");
    const cancelled = (
      await db.query(
        "SELECT delivery_status,student_id,document_id,lease_token FROM public.notification_outbox WHERE id=$1",
        [event["outbox_id"]],
      )
    ).rows[0];
    expect(cancelled).toEqual({
      delivery_status: "cancelled",
      student_id: null,
      document_id: null,
      lease_token: null,
    });
    expect(await purgeNotificationHistory(env)).toBe(true);
    expect(
      (await db.query("SELECT count(*)::integer n FROM public.notification_outbox")).rows[0]?.["n"],
    ).toBe(3);
    await db.query(
      "UPDATE public.notification_outbox SET retention_expires_at=now()-interval '1 second' WHERE id IN($1,$2)",
      [event["outbox_id"], legacy],
    );
    expect(await purgeNotificationHistory(env)).toBe(true);
    expect(await purgeNotificationHistory(env)).toBe(true);
    expect((await db.query("SELECT id FROM public.notification_outbox")).rows).toEqual([
      { id: other["outbox_id"] },
    ]);
    expect(
      (
        await db.query(
          "SELECT count(*)::integer n FROM public.notification_attempt_history WHERE event_id=$1",
          [event["outbox_id"]],
        )
      ).rows[0]?.["n"],
    ).toBe(0);
    expect(JSON.stringify(rpcBodies)).not.toContain("+447700");
  }, 60000);
  it("actual SQL never reopens uncertainty holds through ordinary manual requeue", async () => {
    await db.exec("BEGIN");
    try {
      await db.exec(
        "INSERT INTO public.portal_staff(id,role,active) VALUES('synthetic-hold-admin','admin',true); INSERT INTO public.portal_students(id,active) VALUES('synthetic-hold-student',true)",
      );
      const event = (
        await db.query(
          "SELECT * FROM public.register_student_document_with_outbox('synthetic-hold-student','academic','synthetic-hold-drive','synthetic.pdf','application/pdf',10,NULL,'synthetic-hold-key')",
        )
      ).rows[0]!;
      const id = event["outbox_id"];
      const claim = (await db.query("SELECT * FROM public.claim_notification_outbox_v2(1)"))
        .rows[0]!;
      expect(claim["id"]).toBe(id);
      const token = claim["lease_token"];
      await db.query("SELECT public.authorize_notification_recipient_v2($1,$2,$3)", [id, token, A]);
      await db.query(
        "SELECT public.record_notification_recipient_outcome_v2($1,$2,$3,'permanent_failure','wacrm_timeout')",
        [id, token, A],
      );
      await db.query("SELECT public.settle_notification_outbox_v2($1,$2)", [id, token]);
      // B is still eligible, so a new cycle is allowed; A must remain held.
      await db.query(
        "SELECT public.requeue_notification_outbox_v2($1,'synthetic-hold-admin','transient_recovery',0,$2)",
        [id, crypto.randomUUID()],
      );
      expect(
        (
          await db.query(
            "SELECT state,error_code FROM public.notification_recipients WHERE event_id=$1 AND recipient_id=$2",
            [id, A],
          )
        ).rows[0],
      ).toEqual({ state: "permanent_failure", error_code: "wacrm_timeout" });
      const retry = (await db.query("SELECT * FROM public.claim_notification_outbox_v2(1)"))
        .rows[0]!;
      expect(
        (
          await db.query("SELECT public.authorize_notification_recipient_v2($1,$2,$3) allowed", [
            id,
            retry["lease_token"],
            A,
          ])
        ).rows[0]?.["allowed"],
      ).toBe(false);
      await db.query("SELECT public.authorize_notification_recipient_v2($1,$2,$3)", [
        id,
        retry["lease_token"],
        B,
      ]);
      await db.query(
        "SELECT public.record_notification_recipient_outcome_v2($1,$2,$3,'permanent_failure','wacrm_network_error')",
        [id, retry["lease_token"], B],
      );
      await db.query("SELECT public.settle_notification_outbox_v2($1,$2)", [
        id,
        retry["lease_token"],
      ]);
      await expect(
        db.query(
          "SELECT public.requeue_notification_outbox_v2($1,'synthetic-hold-admin','transient_recovery',1,$2)",
          [id, crypto.randomUUID()],
        ),
      ).rejects.toThrow();
    } finally {
      await db.exec("ROLLBACK");
    }
  });
});
