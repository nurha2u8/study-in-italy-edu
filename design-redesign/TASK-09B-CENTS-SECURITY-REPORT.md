# TASK 09B — CEnT-S Security Hotfix & Alert Reliability Report

**Date:** 2026-12-10
**Branch:** `recovery/task-09-cents-security` (branched from `recovery/task-09-cents-audit`, commit `2ac5a41`)
**Predecessor Audit:** `design-redesign/TASK-09A-CENTS-FORENSIC-AUDIT.md`

---

## 1. Git Preflight & Branch State

- Verified base branch `recovery/task-09-cents-audit` at commit `2ac5a41` with preserved untracked audit reports in `design-redesign/`.
- Created `recovery/task-09-cents-security` without modifying production data, Cloudflare settings, or unrelated pages.

---

## 2. `/api/seat-alerts/hook-check` Security Hotfix (`src/lib/seat-alerts-api.ts`)

- **Vulnerability Resolved:** Previously, `GET /api/seat-alerts/hook-check` was completely unauthenticated and exposed internal `env` (`phoneNumberId`, `wabaId`, `wacrmApiUrl`, `configuredConfirmTemplate`), `meta` (`phone`, `approvedTemplates`, `allTemplates`), `wacrm.account`, and `recentDeliveryLogs` (containing subscriber `phone` numbers from `messages`), while also triggering outbound Meta Graph API and WACRM `/api/v1/me` requests on every public hit.
- **Fix Implemented:**
  - Extracted `isSeatAlertsOperatorAuthorized(request, env)` supporting `CRON_SECRET`, `ADMIN_TOKEN` (via `Authorization: Bearer` / `x-cron-secret` / `x-admin-token` with `constantTimeEqual`), and verified staff session cookies (`parseSessionCookie` + `verifySessionToken` where `session.role !== "student"`).
  - Updated `handleHookCheck(env, corsHeaders, requestUrl, includeDiagnostics)` so unauthenticated requests skip all Meta Graph API, WACRM `/api/v1/me`, and `messages` DB queries and return only `{ ok: true, authorized: false, checkedAt, cents }` (`Cache-Control: no-store`).
  - Reused `isSeatAlertsOperatorAuthorized()` for `POST|GET /api/seat-alerts/cron`.
- **Related Public Endpoints Reviewed:**
  - `POST /api/seat-alerts/register`: enforces same-origin/Referer, `2KB` payload limit (`413`), IP rate limit (`429`), strict `consent === true` (`400 CONSENT_REQUIRED`), E.164 phone normalization (`400 INVALID_PHONE`), durable `upsertSubscriberInD1` / Supabase fallback / in-memory fallback, `unsubscribe`/`stop` clearing `active = 0` and `notified_sessions = '[]'`, and idempotent `seat_alert_attempts` claiming in `src/lib/seat-alert-delivery.ts`.

---

## 3. Hardcoded 14-University Restriction & Unsupported Claims Removed

- **`src/routes/cents-seat-tracker.tsx`:**
  - Removed the hardcoded 14-university `TARGET_UNIVERSITIES` array and unverified static `minScore` thresholds (`"18.00 / 40.00"` etc.).
  - Replaced `validatorUniversities` with `VALIDATOR_UNIVERSITIES` derived dynamically from all `47` universities in `src/data/universities.json` paired with `src/data/requirements.json` (`bachelor.tests` or `"Check official university call"`), linking directly to `/universities/$slug`.
  - Removed `"100% Recognized across all Italian public universities"`, `"100% Universally Portable CISIA Certificate"`, `"CEnT-S Taken with ANY Host is Accepted..."`, and `"legally mandated to accept"` claims without altering the page layout (full redesign deferred to Task 09C).
- **`src/components/engagement/LivePulseStrip.tsx`:**
  - Replaced `"DSU €7,000+ Grant"` with `"Regional DSU Aid"`.

---

## 4. Test Isolation & Date-Sensitive Fixture Fixes (`src/lib/seat-alerts-api.test.ts`)

- Updated the two `hook-check` diagnostic tests to supply `Authorization: Bearer test-cron-secret` + `CRON_SECRET`.
- Added regression test `"redacts env, meta, wacrm, and recentDeliveryLogs on unauthenticated GET /api/seat-alerts/hook-check"` proving zero outbound Meta/WACRM fetches and full field redaction for unauthenticated callers.
- Replaced hardcoded `10/12/2026` / `17/12/2026` CISIA calendar fixtures in the two scheduled/idempotency tests with relative future UTC dates (`formatFuture(5)` / `formatFuture(12)`), keeping all tests 100% isolated from live CISIA, Meta, and WACRM endpoints.

---

## 5. Verification Results

- `npx tsc --noEmit`: **PASS** (exit code `0`).
- `npm run lint`: **PASS** (exit code `0`, `0` errors, `8` pre-existing warnings in unrelated files).
- `npm test`: **PASS** (`29` test files, **317 / 317** tests passed, `0` failures; `src/lib/seat-alerts-api.test.ts` **31 / 31** passed).
- `npm run build`: **PASS** (exit code `0`, client + Nitro Worker build succeeded).

---

## 6. Next Step

STOP here for user approval before **Task 09C — CEnT-S Experience Redesign**.
