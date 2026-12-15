# TASK 09B.1 — CEnT-S Security & Data Reliability Acceptance Report

**Date:** 2026-12-10
**Branch:** `recovery/task-09-cents-security`
**Commit Audited:** `5e20019` (`fix(cents): redact unauthenticated hook-check diagnostics, remove 14-uni limit and unverified claims`)
**Predecessor Report:** `design-redesign/TASK-09B-CENTS-SECURITY-REPORT.md`
**Mode:** READ-ONLY Acceptance Review

---

## 1. `GET /api/seat-alerts/hook-check` Authorization

**Verdict: PASS (with one `NOT VERIFIED` runtime sub-item for student cookie)**

- **Implementation Inspected (`src/lib/seat-alerts-api.ts:32-66, 1070-1200, 1380-1455, 1715-1735`):**
  - `isSeatAlertsOperatorAuthorized(request, env)` accepts only:
    1. `CRON_SECRET` or `ADMIN_TOKEN` via `Authorization: Bearer ...`, `x-cron-secret`, or `x-admin-token` compared with `constantTimeEqual()`.
    2. Staff session cookie via `parseSessionCookie(request)` + `verifySessionToken(rawCookie, env)` where `session.role !== "student"`.
  - No secret is accepted via URL query parameters.
  - `ADMIN_TOKEN` and `CRON_SECRET` are never serialized into browser responses.
  - When `includeDiagnostics === false` (unauthenticated or `role === "student"`): Meta Graph API, WACRM `/api/v1/me`, and `messages` (`recentDeliveryLogs`) are **skipped completely**, and only `{ ok: true, authorized: false, checkedAt, cents }` is returned (`Cache-Control: no-store`).
- **Evidence:**
  - Unauthenticated request: `seat-alerts-api.test.ts` (`"redacts env, meta, wacrm, and recentDeliveryLogs on unauthenticated GET /api/seat-alerts/hook-check"`) **PASS** (`authorized: false`, `env`/`meta`/`wacrm`/`recentDeliveryLogs`/`metaConnected`/`wacrmHookConnected` all `undefined`, `fetchSpy` called `0` times).
  - Authorized operator (`Authorization: Bearer test-cron-secret`): `seat-alerts-api.test.ts` (`421`, `483`) **PASS**.
  - Student session cookie denial (`session.role !== "student"`): verified by code inspection at `isSeatAlertsOperatorAuthorized`; dedicated unit test with a signed student cookie is **NOT VERIFIED** in `seat-alerts-api.test.ts`.

---

## 2. Alert Registration Durability (`POST /api/seat-alerts/register`)

**Verdict: FAIL**

Trace of `src/lib/seat-alerts-api.ts:1760-1962` and `src/routes/cents-seat-tracker.tsx:316-407`:

| Scenario | Observed Server Behavior | Observed UI Behavior | Status |
|---|---|---|---|
| **A. D1 succeeds** | `upsertSubscriberInD1()` (`line 1936`) persists to `seat_alert_subscribers` and returns `200 { ok: true, ... }`. | Saves `eb_cents_subscriber` (`ACTIVE_ALERTS_ARMED`) and displays `"Your subscription is saved."` | **PASS** |
| **B. D1 fails, Supabase configured** | `if (env?.DB)` (`line 1935`) throws directly to outer `catch` → **`500 SERVER_ERROR`** (`seat-alerts-api.test.ts:576-598`). Does **not** fall back to Supabase when `env.DB` is bound. | Displays server error (`500`). | **PARTIALLY VERIFIED / FAIL** (no automatic D1→Supabase failover when `env.DB` throws) |
| **C. D1 & Supabase both unavailable** | When neither `env.DB` nor `SEAT_ALERTS_SUPABASE_URL`+`KEY` is configured (`lines 1948-1961`), writes to volatile in-memory `MEM_SUBSCRIBERS` `Map` and **returns HTTP `200 { ok: true, ... }`**. | UI treats `200 ok: true` as durable success, saves `ACTIVE_ALERTS_ARMED` to `localStorage`, and tells the student `"Your subscription is saved."` | **FAIL** (volatile in-memory fallback masquerades as durable persistence) |
| **D. Duplicate registration** | `upsertSubscriberInD1` / `upsertSubscriberInSupabase` upserts on `phone`, preserving/reactivating record (`seat-alerts-api.test.ts` **PASS**). | Updates saved subscription cleanly. | **PASS** |
| **E. Missing consent** | `parsedBody["consent"] !== true` (`line 1899`) → `400 CONSENT_REQUIRED` (`seat-alerts-api.test.ts` **PASS**). | Client also blocks submission (`cents-seat-tracker.tsx:321-324`). | **PASS** |
| **F. Invalid phone number** | `normalizeSeatAlertPhone` (`line 1862`) → `400 INVALID_PHONE` (`seat-alerts-api.test.ts` **PASS**). | Client blocks invalid phone before `fetch` (`lines 326-330`). | **PASS** |
| **G. Rate limit exceeded** | `checkProxyIpRateLimit(clientIp)` (`line 1821`) → `429` (`seat-alerts-api.test.ts` **PASS**). | Displays rate-limit error message. | **PASS** |

---

## 3. 47-University Validator (`src/routes/cents-seat-tracker.tsx`)

**Verdict: FAIL (misleading copy conflates directory existence with CEnT-S support)**

- `VALIDATOR_UNIVERSITIES` (`src/routes/cents-seat-tracker.tsx:68-75`) derives all `47` universities from `src/data/universities.json` and pairs each with `requirements.json` (`bachelor.tests ?? "Check official university call"`), linking to `/universities/$slug`.
- **Defect:** Surrounding UI copy at `lines 996-1004` still reads:
  - `"Regolamento CISIA Art. 4 Mutual Recognition"` (`line 996`)
  - `"Universal Portability Validator (60+ Public Universities)"` (`line 1000` — dataset has `47`, not `60+`)
  - `"transfers seamlessly to your target university under CISIA mutual recognition bylaws"` (`line 1003`)
  This implies all `47` (or `60+`) directory universities accept CEnT-S, whereas having a directory/requirements entry does not prove a university offers a CEnT-S programme or has an active `@CASA` session.

---

## 4. Notification Status & Deduplication

**Verdict: PASS**

- **Acceptance vs. Delivery:** `src/lib/seat-alert-delivery.ts:1` explicitly defines provider responses as acceptance (`"pending" | "accepted" | "failed" | "unknown"`), and `cents-seat-tracker.tsx:373-375` states `"WhatsApp accepted the confirmation request; delivery is unconfirmed."`
- **Deduplication:** `syncCisiaSeatsAndNotify` (`src/lib/seat-alerts-api.ts:1585-1597`) checks both `notified_sessions` JSON array and atomic `claimSeatAlertAttempt(env.DB, norm.phone, session.id, now)` (`ON CONFLICT ... WHERE status = 'failed' AND attempts < 3 AND updated_at <= now - 60000`).
- **Consent & Multi-Subscriber Isolation:** `consent === true` enforced server-side; `seat-alerts-api.test.ts:600-665` verifies per-subscriber `notified_sessions` isolation (`46/46` tests passing across `seat-alerts-api.test.ts`, `cents.test.ts`, `seat-alert-delivery.test.ts`).

---

## 5. Remaining Unsupported Claims

**Verdict: FAIL**

The following unsupported claims remain in `src/routes/cents-seat-tracker.tsx` and its directly rendered child `src/components/MorePlatformTools.tsx`:
- `src/routes/cents-seat-tracker.tsx:954`: `"100% Universal"`
- `src/routes/cents-seat-tracker.tsx:996, 1000, 1003`: `"Regolamento CISIA Art. 4 Mutual Recognition"`, `"Universal Portability Validator (60+ Public Universities)"`, `"transfers seamlessly to your target university"`
- `src/routes/cents-seat-tracker.tsx:1152`: `"All Italian Public Unis"`
- `src/routes/cents-seat-tracker.tsx:1256, 1270`: `"universally valid for admission at any public Italian university"`
- `src/components/MorePlatformTools.tsx:95`: `"100% tuition waiver + €7,500–€8,500/year living stipend."` (rendered at `cents-seat-tracker.tsx:1338`).

---

## 6. Final Regression State (`5e20019`)

**Verdict: PASS**

- `git show --stat 5e20019` confirms only the 5 intended files changed (`seat-alerts-api.ts`, `seat-alerts-api.test.ts`, `cents-seat-tracker.tsx`, `LivePulseStrip.tsx`, `TASK-09B-CENTS-SECURITY-REPORT.md`), with no secrets or real subscriber data committed.
- `npx vitest run src/lib/seat-alerts-api.test.ts src/lib/cents.test.ts src/lib/seat-alert-delivery.test.ts` passed **46 / 46** (`31/31`, `11/11`, `4/4`) on `5e20019` with full fetch mocking (zero live CISIA, Meta, or WACRM calls).
- Task 09B reported `317 / 317` full-suite pass, `tsc --noEmit` `0`, `eslint` `0` errors, and `npm run build` `0` on `5e20019`.

---

## 7. Final Acceptance Verdict

**FAIL (Conditional — Security hotfix PASS, Reliability & Copy GAPS remain for Task 09C)**

1. **PASS:** `/api/seat-alerts/hook-check` unauthenticated metadata/subscriber-log exposure is fixed.
2. **FAIL:** `POST /api/seat-alerts/register` must fail closed (`503`) when no durable database (D1 or Supabase) is available instead of returning `200 ok: true` from volatile `MEM_SUBSCRIBERS`, and must not claim permanent registration in the UI without durable persistence.
3. **FAIL:** Remaining universal-recognition (`"60+ Public Universities"`, `"100% Universal"`, `"All Italian Public Unis"`) and `MorePlatformTools.tsx:95` (`"€7,500–€8,500/year"`) claims must be removed in Task 09C.
