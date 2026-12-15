import { test } from "node:test";
import assert from "node:assert/strict";
import { assertStagingEnvironment, stagingFetch, stagingRequestBlocked, stagingResponse, STAGING_D1, STAGING_SUPABASE } from "../staging/policy.mjs";

test("denies every external provider before transport, including disguised origins", async () => {
  let calls = 0;
  const guarded = stagingFetch(async () => { calls++; return new Response(); });
  for (const url of [
    "https://graph.facebook.com/v22/messages", "https://wp.alii.uk/api/v1/messages",
    "https://gwazbigafcwvulorfgnm.supabase.co/rest/v1/messages",
    "https://khmmjhnwqgnvaqzngriy.supabase.co/rest/v1/reviews",
    "https://www.googleapis.com/upload/drive/v3/files", "https://example.com",
    "https://ajzjvsdeqhzbrjmlzexm.supabase.co.evil.example", "http://ajzjvsdeqhzbrjmlzexm.supabase.co",
    "https://user:password@ajzjvsdeqhzbrjmlzexm.supabase.co",
  ]) await assert.rejects(guarded(url), /denied/);
  assert.equal(calls, 0);
});
test("permits only exact Study staging and forbids redirect following", async () => {
  let options;
  const guarded = stagingFetch(async (_input, init) => { options = init; return new Response(); });
  assert.equal((await guarded(STAGING_SUPABASE + "/rest/v1/", { redirect: "follow" })).status, 200);
  assert.equal(options.redirect, "error");
});
test("rejects production binding identity and all provider credentials", () => {
  const env = { ENVIRONMENT: "staging", SUPABASE_URL: STAGING_SUPABASE, STAGING_D1_ID: STAGING_D1, DB: {}, STAGING_SOURCE_COMMIT: "a".repeat(40) };
  assert.doesNotThrow(() => assertStagingEnvironment(env));
  for (const change of [{ STAGING_D1_ID: "ccc0016a-b04b-4de5-a5b5-6866d690454b" }, { ENVIRONMENT: "production" }, { WACRM_API_KEY: "synthetic" }, { WHATSAPP_TOKEN: "synthetic" }, { GOOGLE_REFRESH_TOKEN: "synthetic" }]) {
    assert.throws(() => assertStagingEnvironment({ ...env, ...change }));
  }
});
test("blocks legacy CRM, Meta, OAuth and manual dispatch entry points", () => {
  for (const path of ["/api/seat-alerts/register", "/api/seat-alerts/cron", "/api/eligibility/lead", "/api/bot", "/api/portal/admin/notifications/outbox/dispatch", "/api/portal/admin/google-drive/oauth/start", "/api/deadlines/sync"]) assert.equal(stagingRequestBlocked(path), true);
  assert.equal(stagingRequestBlocked("/api/portal/me"), false);
  assert.equal(stagingRequestBlocked("/universities"), false);
});
test("tightens browser connections and prevents indexing", () => {
  const result = stagingResponse(new Response("ok", { headers: { "Content-Security-Policy": "default-src 'self'; connect-src 'self' https://wp.alii.uk https://*.supabase.co; form-action 'self' https://wa.me;" } }));
  assert.match(result.headers.get("X-Robots-Tag"), /noindex/);
  assert.doesNotMatch(result.headers.get("Content-Security-Policy"), /wp\.alii|wa\.me|\*\.supabase/);
  assert.match(result.headers.get("Content-Security-Policy"), /ajzjvsdeqhzbrjmlzexm/);
  const withoutSemicolon = stagingResponse(new Response("ok", { headers: { "Content-Security-Policy": "default-src 'self'; connect-src https://wp.alii.uk" } }));
  assert.doesNotMatch(withoutSemicolon.headers.get("Content-Security-Policy"), /wp\.alii/);
});
