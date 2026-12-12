# TASK 06.1 — Seat Alert Test Failure Investigation Report

- **Branch:** `recovery/task-06-university-detail`
- **Current Commit:** `fff22a9`
- **Previous Baseline Commit:** `9b15d5a`
- **Classification:** **PRE-EXISTING FAILURE** & **TEST ENVIRONMENT ISSUE** (un-mocked live network dependency in existing test cases; **NOT** a Task 06 regression)

---

## 1. Exact Failing Tests

Both failures occur in `src/lib/seat-alerts-api.test.ts`:

1. `Seat Alerts Registration & Hook Check API > sends Meta Cloud API Template Message using 8801XXXXXXXXX digits, falls back cleanly, and returns whatsappSent=true + wamid`
   - Line `216`: `expect(metaCalls).toHaveLength(2)` — **expected `2`, received `4`**.
2. `Seat Alerts Registration & Hook Check API > falls back to 24h session text if hello_world fails with #131058 on LIVE phone and succeeds`
   - Line `274`: `expect(metaCalls).toHaveLength(2)` — **expected `2`, received `3`**.

---

## 2. Task 05 vs. Task 06 Diff (`git diff --stat 9b15d5a..fff22a9`)

```text
 design-redesign/TASK-06-UNIVERSITY-DETAIL-REPORT.md | 152 +++++
 src/routes/universities.$slug.tsx                   | 740 ++++++++++++++++++++-
 src/routes/universities.index.tsx                   |   2 +-
```

Task 06 made **zero** changes to `src/lib/seat-alerts-api.ts`, `src/lib/seat-alerts-api.test.ts`, WhatsApp integration, Meta API clients, shared `fetch` wrappers, test setup, or environment configuration.

---

## 3. Root Cause & External Network Calls

In `src/lib/seat-alerts-api.test.ts`:
- Test 1 (lines `180–193`) and Test 2 (lines `236–254`) spy on `globalThis.fetch` using **only two** `.mockResolvedValueOnce(...)` responses (for the two Meta confirmation calls), with no default `.mockResolvedValue(...)` or `.mockImplementation(...)` fallback.
- After `whatsappSent` becomes `true`, `handleSeatAlertsApiRequest` in `src/lib/seat-alerts-api.ts` (lines `2003–2040`) runs:
  ```ts
  if (env?.DB && whatsappSent && waToken && waPhoneId) {
    const liveCheck = await fetchVerifiedLiveCentsSessions(new Date());
    const realOpenSessions = liveCheck.source === "cisia-live" ? liveCheck.openSessions : [];
  ```
- Because the two `.mockResolvedValueOnce(...)` responses are already consumed, the 3rd `fetch` call inside `fetchVerifiedLiveCentsSessions(new Date())` **falls through to the real `globalThis.fetch`** and queries the live CISIA website.
- When CISIA currently has one or more live open `@CASA` sessions (`realOpenSessions.length > 0`), `handleSeatAlertsApiRequest` calls `sendMetaConfirmationWithFallback(...)` (line `2028`) using the test's `"mock-token"`, issuing **real external `fetch` requests** to `https://graph.facebook.com/v22.0/1529512376903567/messages`:
  - Meta responds with HTTP `401 Authentication Error (#190)` because `"mock-token"` is not a valid credential.
  - This adds `2` extra `graph.facebook.com` calls in Test 1 (`4` total) and `1` extra call in Test 2 (`3` total).
- Previously, when CISIA had `0` live open `@CASA` sessions, `realOpenSessions.length` was `0`, so line `2028` did not execute and both tests passed.

---

## 4. Reproduction & Baseline Comparison

- **Isolated run on current branch (`fff22a9`):**
  `npx vitest run src/lib/seat-alerts-api.test.ts` → **2 failed | 28 passed (30)** (reproduced consistently on lines `216` and `274`).
- **Isolated run on Task 05 baseline (`9b15d5a` in temporary detached worktree, cleaned up afterward):**
  `npx vitest run src/lib/seat-alerts-api.test.ts` → **2 failed | 28 passed (30)** (identical failures on lines `216` and `274`).

---

## 5. Relation to Task 06

**Unrelated to Task 06.** The failures are **PRE-EXISTING FAILURE** / **TEST ENVIRONMENT ISSUE** caused by un-mocked `fetch` fallthrough in `src/lib/seat-alerts-api.test.ts` interacting with live CISIA seat availability and real `graph.facebook.com`.

---

## 6. Recommended Next Action

In a dedicated test-isolation fix (outside this read-only investigation), mock or stub `fetchVerifiedLiveCentsSessions` (or provide a deterministic default `fetch` mock implementation for CISIA and CRM/Meta URLs) in `src/lib/seat-alerts-api.test.ts` lines `180–193` and `236–254` so those unit tests never fall through to real external `fetch` calls.
