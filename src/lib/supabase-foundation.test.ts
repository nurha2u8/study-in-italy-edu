// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  createSupabaseServerClient,
  resolveSupabaseServerConfig,
  SupabaseConfigError,
} from "./supabase-server";

const MIGRATION_1_PATH = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "supabase",
  "migrations",
  "20261211000001_existing_supabase_tables.sql",
);
const MIGRATION_2_PATH = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "supabase",
  "migrations",
  "20261211000002_unified_d1_foundation.sql",
);
const MIGRATION_3_PATH = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "supabase",
  "migrations",
  "20261211000003_student_documents_and_outbox.sql",
);
const MIGRATION_4_PATH = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "supabase",
  "migrations",
  "20261211000004_student_drive_folders.sql",
);
const MIGRATION_5_PATH = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "supabase",
  "migrations",
  "20261211000005_outbox_lease_and_requeue.sql",
);

const ALL_27_TABLES = [
  "user_roles",
  "application_calls",
  "regional_scholarships",
  "reviews",
  "program_verifications",
  "program_reports",
  "consultation_requests",
  "portal_staff",
  "portal_students",
  "portal_rate_limits",
  "portal_cms",
  "site_settings",
  "page_configs",
  "university_overrides",
  "deadline_overrides",
  "blog_posts",
  "university_deadlines",
  "deadline_sync_logs",
  "seat_alert_subscribers",
  "seat_alert_attempts",
  "cents_sessions_cache",
  "site_daily_stats",
  "site_daily_visitors",
  "site_page_daily_stats",
  "student_documents",
  "student_drive_folders",
  "notification_outbox",
] as const;

const ALL_8_RPCS = [
  "record_site_visit",
  "claim_seat_alert_attempt",
  "replace_university_deadlines",
  "register_student_document_with_outbox",
  "claim_notification_outbox",
  "settle_notification_outbox",
  "upsert_student_drive_folder",
  "requeue_notification_outbox",
] as const;

describe("Task 12F.1 Supabase SQL migrations (static validation)", () => {
  const sql1 = fs.readFileSync(MIGRATION_1_PATH, "utf8");
  const sql2 = fs.readFileSync(MIGRATION_2_PATH, "utf8");
  const sql3 = fs.readFileSync(MIGRATION_3_PATH, "utf8");
  const sql4 = fs.readFileSync(MIGRATION_4_PATH, "utf8");
  const sql5 = fs.readFileSync(MIGRATION_5_PATH, "utf8");
  const combinedSql = `${sql1}\n${sql2}\n${sql3}\n${sql4}\n${sql5}`;

  it("defines all 27 tables and enables Row-Level Security on every table", () => {
    for (const table of ALL_27_TABLES) {
      expect(combinedSql).toContain(`CREATE TABLE IF NOT EXISTS public.${table}`);
      expect(combinedSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
    }
  });

  it("restricts all 8 SECURITY DEFINER RPC functions to service_role with empty search_path", () => {
    expect(combinedSql).toContain(
      "ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;",
    );
    for (const fn of ALL_8_RPCS) {
      expect(combinedSql).toContain(`CREATE OR REPLACE FUNCTION public.${fn}`);
      expect(combinedSql).toContain(`REVOKE ALL ON FUNCTION public.${fn}`);
      expect(combinedSql).toContain("FROM PUBLIC, anon, authenticated;");
      expect(combinedSql).toContain(`GRANT EXECUTE ON FUNCTION public.${fn}`);
      expect(combinedSql).toContain("TO service_role;");
    }
    expect(combinedSql).toContain("SET search_path = ''");
    expect(combinedSql).not.toContain("SET search_path = public");
  });

  it("keeps student_documents free of file bytes, OAuth tokens, and public share links", () => {
    expect(sql3).not.toMatch(/\bBYTEA\b/i);
    expect(sql3).not.toMatch(/\baccess_token\b|\brefresh_token\b|\banyoneWithLink\b/i);
    expect(sql3).toContain("drive_file_id TEXT NOT NULL UNIQUE");
    expect(sql3).toContain("idempotency_key TEXT NOT NULL UNIQUE");
    expect(sql3).toContain("event_type TEXT NOT NULL CHECK (event_type IN ('student_document_uploaded'))");
  });
});

describe("Task 12F.1 server-only Supabase client factory", () => {
  it("fails closed when SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing or invalid", () => {
    expect(() => resolveSupabaseServerConfig({})).toThrow(SupabaseConfigError);
    expect(() =>
      resolveSupabaseServerConfig({
        SUPABASE_URL: "http://example.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test",
      }),
    ).toThrow(/HTTPS/i);
    expect(() =>
      resolveSupabaseServerConfig({
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "sb_publishable_wrong_key",
      }),
    ).toThrow(/publishable/i);
  });

  it("blocks browser execution even when env values are passed", () => {
    (globalThis as unknown as { window?: unknown }).window = {};
    try {
      expect(() =>
        resolveSupabaseServerConfig({
          SUPABASE_URL: "https://example.supabase.co",
          SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test",
        }),
      ).toThrow(/browser/i);
    } finally {
      delete (globalThis as unknown as { window?: unknown }).window;
    }
  });

  it("strips Authorization Bearer on sb_secret_ keys and calls RPCs with typed args", async () => {
    const fetchSpy = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
      return new Response(
        JSON.stringify([{ document_id: "doc-1", outbox_id: "out-1", deduplicated: false }]),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    const origFetch = globalThis.fetch;
    globalThis.fetch = fetchSpy as typeof fetch;

    try {
      const client = createSupabaseServerClient({
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "sb_secret_synthetic_key_for_test",
      });

      const { data, error } = await client.rpc("register_student_document_with_outbox", {
        p_student_id: "EB-SYN-1",
        p_document_category: "identity",
        p_drive_file_id: "drive-file-123",
        p_original_filename: "passport.pdf",
        p_mime_type: "application/pdf",
        p_file_size_bytes: 102400,
        p_sha256_checksum: "abc123",
        p_idempotency_key: "doc-upload:EB-SYN-1:drive-file-123",
      });

      expect(error).toBeNull();
      expect(data).toEqual([{ document_id: "doc-1", outbox_id: "out-1", deduplicated: false }]);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const sentHeaders = new Headers(fetchSpy.mock.calls[0]?.[1]?.headers);
      expect(sentHeaders.get("apikey")).toBe("sb_secret_synthetic_key_for_test");
      expect(sentHeaders.get("Authorization")).toBeNull();
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
