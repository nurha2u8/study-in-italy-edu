# TASK 09B.2 — CEnT-S Durable Registration & Unsupported Claims Remediation Report

**Date:** 2026-12-10
**Branch:** `recovery/task-09-cents-security`
**Predecessor Commit:** `5e20019`
**Predecessor Acceptance Report:** `design-redesign/TASK-09B.1-CENTS-ACCEPTANCE-REPORT.md`

---

## 1. Original Persistence Defect

Previously, `POST /api/seat-alerts/register` in `src/lib/seat-alerts-api.ts` fell back to a volatile in-memory `MEM_SUBSCRIBERS` `Map` when neither `env.DB` nor Supabase credentials were configured, returning HTTP `200 { ok: true }` and causing `src/routes/cents-seat-tracker.tsx` to store `ACTIVE_ALERTS_ARMED` in `localStorage` and tell the user `"Your subscription is saved."` Additionally, when `env.DB` was present and threw, the handler jumped to `500 SERVER_ERROR` without attempting the Supabase fallback.

---

## 2. D1 / Supabase Fallback Behavior (Before & After)

- **Before:** `if (env?.DB) { await upsertSubscriberInD1(...) } else if (supabaseUrl && key) { await upsertSubscriberInSupabase(...) } else { MEM_SUBSCRIBERS.set(...) }` → `200 ok: true`.
- **After (`src/lib/seat-alerts-api.ts:1934-1972`):**
  1. Attempts `upsertSubscriberInD1()` when `env?.DB` is present; sets `persistenceStore = "d1"`.
  2. If `persistenceStore` is still `null` (either `env?.DB` was absent or D1 threw) and `SEAT_ALERTS_SUPABASE_URL` + `SEAT_ALERTS_SUPABASE_SERVICE_KEY` are configured, attempts `upsertSubscriberInSupabase()`; sets `persistenceStore = "supabase"`.
  3. If `persistenceStore` remains `null`, returns **HTTP `503`** (`code: "PERSISTENCE_UNAVAILABLE"`) and never triggers Meta/WACRM confirmation messages or returns `ok: true`.

---

## 3. Memory Fallback Behavior

- `MEM_SUBSCRIBERS` is no longer written to by public `POST /api/seat-alerts/register` and can never produce a `200 ok: true` registration response. Test helpers (`resetSeatAlertsMemoryForTest`, `getSeatAlertsMemorySubscribersForTest`) remain isolated for unit tests asserting `size === 0` on `503`.

---

## 4. Frontend Success / Error State Corrections (`src/routes/cents-seat-tracker.tsx`)

- Removed `name`, `phone`, and `email` persistence from `localStorage` (`eb_cents_subscriber` now stores only `{ subscribed: true, registeredAt, status: "ACTIVE_ALERTS_ARMED", whatsappSent, deliveryError, message }`).
- On `!res.ok || !data.ok` (including `503`), `setAlertSubmitted(false)` and `localStorage.removeItem("eb_cents_subscriber")` clear active state, display an explicit retry-later error message, and never show a success toast or auto-open WhatsApp.

---

## 5. Durable Persistence Test Matrix (`src/lib/seat-alerts-api.test.ts`)

| Scenario | Expected Result | Observed Result |
|---|---|---|
| D1 succeeds | `200`, `persistence: "d1"` | **PASS** |
| D1 fails, Supabase succeeds | `200`, `persistence: "supabase"` | **PASS** |
| D1 absent, Supabase succeeds | `200`, `persistence: "supabase"` | **PASS** |
| D1 and Supabase absent | `503 PERSISTENCE_UNAVAILABLE`, `MEM_SUBSCRIBERS.size === 0`, `0` fetch calls | **PASS** |
| D1 and Supabase both fail | `503 PERSISTENCE_UNAVAILABLE`, `0` Meta/WACRM calls | **PASS** |
| Duplicate durable registration | Upserts on normalized `phone`, `200` | **PASS** |
| Consent missing | `400 CONSENT_REQUIRED`, `0` DB writes | **PASS** |
| Invalid phone | `400 INVALID_PHONE`, `0` DB writes | **PASS** |
| Rate limit exceeded | `429` | **PASS** |

---

## 6. Unsupported Claims Removed

- **`src/routes/cents-seat-tracker.tsx`:** Removed `"100% Universal"`, `"Regolamento CISIA Art. 4 Mutual Recognition"`, `"Universal Portability Validator (60+ Public Universities)"`, `"transfers seamlessly to your target university"`, `"All Italian Public Unis"`, and `"universally valid for admission at any public Italian university"`. Replaced with accurate descriptions distinguishing CISIA score records, directory coverage (`47` universities), and per-programme *Bando* rules.
- **`src/components/MorePlatformTools.tsx:93-98`:** Replaced `"DSU Full-Ride Scholarships"`, `"ডিএসইউ স্কলারশিপ (১০০% ফ্রি + €৮,৫০০)"`, `"100% tuition waiver + €7,500–€8,500/year living stipend"`, and `"100% Funded"` with truthful `"Regional DSU Scholarships"` / `"Regional DSU"` copy.

---

## 7. `hook-check` Security Regression Results

- **Unauthenticated:** `authorized: false`, `env`/`meta`/`wacrm`/`recentDeliveryLogs` `undefined`, `0` outbound Meta/WACRM calls (**PASS**).
- **Student session cookie (`role: "student"`):** `authorized: false`, `env`/`meta`/`recentDeliveryLogs` `undefined`, `0` outbound calls (**PASS**).
- **Staff session cookie (`role: "admin"`) & `CRON_SECRET`:** `authorized: true` (**PASS**).

---

## 8. Notification Status Semantics

- Preserved exact distinctions: subscription saved ≠ provider accepted ≠ handset delivered (`"WhatsApp accepted the confirmation request; delivery is unconfirmed."`). Zero page-view-triggered messages; zero real WhatsApp messages sent.

---

## 9. Repeated Isolated Test Results (`src/lib/seat-alerts-api.test.ts`)

- **Run 1:** `36 / 36` passed (`376ms`), exit code `0`.
- **Run 2:** `36 / 36` passed (`355ms`), exit code `0`.

---

## 10. Full Suite, TypeScript, Lint & Build Results

- `npx tsc --noEmit`: **PASS** (exit code `0`).
- `npm run lint`: **PASS** (exit code `0`, `0` errors, `8` pre-existing warnings in unrelated files).
- `npm test`: **PASS** (`29` test files, **322 / 322** passed, `0` failures).
- `npm run build`: **PASS** (exit code `0`).

---

## 11. Remaining Content-Verification Backlog (Outside Task 09B.2 Scope)

- `src/components/MorePlatformTools.tsx:148`: `"100% Funded PhD in Italy"` (PhD funding copy).
- `src/components/Navigation.tsx:69`, `src/components/HomeExtras.tsx`, `src/routes/index.tsx:72`, `src/routes/cost-calculator.tsx`, `src/data/guides.ts`, `src/routes/blog.*`, `src/lib/checklist.functions.ts`, `src/lib/bot-knowledge.ts`: remaining DSU `€7,171`–`€8,500` / `"100% tuition waiver"` references outside `/scholarships` and `/cents-seat-tracker`.

---

## 12. Files Modified

- `src/lib/seat-alerts-api.ts`
- `src/lib/seat-alerts-api.test.ts`
- `src/routes/cents-seat-tracker.tsx`
- `src/components/MorePlatformTools.tsx`
- `design-redesign/TASK-09B.2-CENTS-REGISTRATION-RELIABILITY-REPORT.md`
