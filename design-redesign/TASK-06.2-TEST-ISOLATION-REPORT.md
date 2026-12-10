# TASK 06.2 — Seat Alert Test Isolation Report

- **Branch:** `recovery/task-06-university-detail`
- **Previous Commit:** `fff22a9`
- **Scope:** `src/lib/seat-alerts-api.test.ts` only (zero application code changes)

---

## 1. Original Root Cause

Two registration tests in `src/lib/seat-alerts-api.test.ts` spied on `globalThis.fetch` with only two `.mockResolvedValueOnce(...)` responses and no default fallback mock. When `handleSeatAlertsApiRequest` subsequently called `fetchVerifiedLiveCentsSessions(new Date())`, the 3rd `fetch` call fell through to real `globalThis.fetch` against CISIA. Whenever CISIA had live open `@CASA` sessions, `handleSeatAlertsApiRequest` dispatched extra real `fetch` requests to `graph.facebook.com` using `"mock-token"` (producing `401 Authentication Error (#190)` and causing `expect(metaCalls).toHaveLength(2)` to fail with `4` or `3`).

---

## 2. Exact Test-Only Changes

- Added a shared helper `mockEmptyCisiaFetch(input: RequestInfo | URL)` in `src/lib/seat-alerts-api.test.ts`:
  - Returns an empty `200` HTML table (`<html><body><table></table></body></html>`) for any CISIA URL (`url.includes("cisia")`).
  - Rejects with `new Error("Unexpected external fetch in unit test: ...")` for any other unanticipated URL.
- Chained `.mockImplementation(mockEmptyCisiaFetch)` before `.mockResolvedValueOnce(...)` in both affected test cases:
  1. `"sends Meta Cloud API Template Message using 8801XXXXXXXXX digits, falls back cleanly, and returns whatsappSent=true + wamid"`
  2. `"falls back to 24h session text if hello_world fails with #131058 on LIVE phone and succeeds"`
- Retained all existing assertions (`expect(metaCalls).toHaveLength(2)`, `expect(data.immediateSeatAlertSent).toBe(false)`, payload checks, and D1 logging checks).

---

## 3. How External Network Access Is Prevented

The first two Meta confirmation `fetch` calls are served by `.mockResolvedValueOnce(...)`. Any subsequent CISIA check receives the deterministic empty table from `mockEmptyCisiaFetch`, and any unanticipated external URL throws immediately—preventing any real `fetch` to CISIA or `graph.facebook.com`.

---

## 4. Repeated Isolated Test Results

- Run 1 (`npx vitest run src/lib/seat-alerts-api.test.ts`): **Exit 0 — 1 passed (1), 30 passed (30)** in `416ms` (total duration `4.25s`).
- Run 2 (`npx vitest run src/lib/seat-alerts-api.test.ts`): **Exit 0 — 1 passed (1), 30 passed (30)** in `305ms` (total duration `4.15s`).

---

## 5. Full Verification Results

- `npm test`: **Exit 0 — 28 test files passed (28), 309 tests passed (309)** (`55.99s`).
- `npx tsc --noEmit`: **Exit 0** (0 errors).
- `npm run lint`: **Exit 0** (0 errors, 8 pre-existing warnings in unrelated files).
- `npm run build`: **Exit 0** (Vite client + Nitro SSR + `scripts/prepare-deploy.mjs` succeeded).

---

## 6. Remaining Test Limitations

- Other tests in `src/lib/seat-alerts-api.test.ts` were not refactored because they already pass deterministically; if future code adds new `fetch` calls to those tests, adding a global `beforeEach` default `fetch` guard across the suite would prevent future fallthroughs.
