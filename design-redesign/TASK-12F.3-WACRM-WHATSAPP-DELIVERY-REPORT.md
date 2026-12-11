# TASK 12F.3 — WACRM WhatsApp Staff Notification Delivery

## Summary

- **Starting branch / commit:** `recovery/task-12-google-drive-security-acceptance` (`c8bffb9`)
- **Task branch:** `recovery/task-12-wacrm-whatsapp-notifications`
- **Staging Supabase project:** `ajzjvsdeqhzbrjmlzexm`
- **Production & Live WhatsApp status:** **No real WhatsApp messages were sent and production was not modified** (no production DB, Worker, secret, or Cron Trigger changes).

## 1. Existing WACRM Service Contract Discovered

- **Worker Service Binding (`scripts/prepare-deploy.mjs`, `src/lib/seat-alerts-api.ts`):**
  - Binding name: `WACRM` -> Cloudflare Worker service `whatsapp-automations-bot`
  - Transport helper: `wacrmFetch(env, baseUrl, path, init)` using `env.WACRM.fetch(new Request(targetUrl, init))`
  - Base URL: `WACRM_API_URL` || `WACRM_BASE_URL` || `https://wp.alii.uk`
  - Auth: `Authorization: Bearer ${WACRM_API_KEY}`
  - Send endpoint: `POST /api/v1/messages`
  - Template payload contract:
    ```json
    {
      "to": "<normalizedStaffPhone>",
      "type": "template",
      "template": {
        "name": "<WACRM_STAFF_DOC_TEMPLATE>",
        "language": "<WACRM_STAFF_DOC_TEMPLATE_LANG>"
      }
    }
    ```
  - Success response: `{ data?: { whatsapp_message_id?: string } }`

## 2. Outbox Schema, RPC Signatures & State Transitions

- **Table (`public.notification_outbox`):**
  - Columns: `id`, `event_type` (`'student_document_uploaded'`), `student_id`, `document_id`, `idempotency_key` (unique), `delivery_status` (`'pending' | 'processing' | 'sent' | 'failed' | 'dead_letter'`), `attempt_count`, `created_at`, `next_retry_at`, `last_attempt_at`, `provider_message_id`, `delivered_at`, `error_code`.
- **RPCs (`20261211000003_student_documents_and_outbox.sql` + `20261211000005_outbox_lease_and_requeue.sql`):**
  - `register_student_document_with_outbox(...)`: Atomically inserts `student_documents` and `notification_outbox` (`delivery_status = 'pending'`), returning `deduplicated = true` without creating a second outbox event on duplicate uploads.
  - `claim_notification_outbox(p_limit INTEGER DEFAULT 10)`: Uses `FOR UPDATE SKIP LOCKED` to claim due `'pending'`/`'failed'` rows (`next_retry_at <= now()`) OR stale `'processing'` rows whose 5-minute lease expired (`last_attempt_at <= now() - interval '5 minutes'`), transitioning them to `'processing'`.
  - `settle_notification_outbox(p_outbox_id, p_status, p_provider_message_id, p_error_code, p_next_retry_at)`: Transitions `'processing'` -> `'sent'`, `'failed'`, or `'dead_letter'`.
  - `requeue_notification_outbox(p_outbox_id)`: Transitions `'failed'` or `'dead_letter'` -> `'pending'` for authorized admin retries.

## 3. Privacy, Recipient Source & Template Rules

- **Payload Privacy:** `notification_outbox` stores no file bytes, Drive file IDs, Drive URLs, filenames, student names, phone numbers, or passport numbers. `wacrm-notifications.ts` sends only the generic template name/language and trusted staff recipient phone.
- **Staff Recipient Source:** Strictly `WACRM_STAFF_PHONES` from server-side Worker Secrets / `.dev.vars` (comma-separated, normalized via `normalizeSeatAlertPhone`). Never read from browser requests, query params, student profiles, or document metadata.
- **Template Requirements:** Requires an explicit approved WhatsApp template (`WACRM_STAFF_DOC_TEMPLATE`, optional `WACRM_STAFF_DOC_TEMPLATE_LANG`, default `en`). Never falls back to `hello_world` or unapproved free-form text. Missing `WACRM_API_KEY`, `WACRM_STAFF_PHONES`, or `WACRM_STAFF_DOC_TEMPLATE` causes the dispatcher to skip cleanly without claiming events.

## 4. Dispatcher, Scheduling & Delivery Semantics

- **Retry & Backoff:** Transient failures (`408`, `429`, `5xx`, network/8s timeout) settle as `'failed'` with bounded exponential backoff `min(60 * 2^(attempt_count - 1), 3600)` seconds up to `MAX_OUTBOX_ATTEMPTS = 5`. Permanent/template/auth errors (`400`, `401`, `403`, `404`, `422`, `#132001`, `#132012`, `#131058`) or `attempt_count >= 5` settle as `'dead_letter'`. Unexpected `event_type` or malformed outbox rows are immediately dead-lettered without calling WACRM.
- **Delivery Guarantee (Bounded At-Least-Once):** Because WACRM `/api/v1/messages` has no confirmed provider-level idempotency key, a process crash or `settle_notification_outbox` failure after a successful WACRM send leaves the row in `'processing'` until the 5-minute lease expires, which can cause a bounded retry duplicate. `settlementFailed` is explicitly surfaced by `dispatchNotificationOutbox`.
- **Scheduling (`src/server.ts`):** Reuses the existing `*/15 * * * *` Cron Trigger (`DEADLINES_SYNC_CRON_15MIN`) gated behind `OUTBOX_DISPATCH_ENABLED === "true"` (disabled by default in production pending owner approval; zero new Cron Triggers added).
- **Staff Visibility & Recovery:** Added `GET /api/portal/admin/notifications/outbox` (staff/admin read-only counts & sanitized event rows), `POST /api/portal/admin/notifications/outbox/dispatch` (admin-only), `POST /api/portal/admin/notifications/outbox/:id/retry` (admin-only), and the minimal `AdminOutboxStatusCard` in `AdminAccountsAndPortalModule.tsx`.

## 5. Staging Verification (`ajzjvsdeqhzbrjmlzexm`)

- Applied `20261211000005_outbox_lease_and_requeue.sql` to staging (`--dry-run` + `--yes`).
- Verified `anon` and `authenticated` have `false` for all `notification_outbox` table and RPC privileges (`claim_notification_outbox`, `settle_notification_outbox`, `requeue_notification_outbox`), while `service_role` has `true`.
- Direct staging PostgREST probes: `anon` `notification_outbox` and `requeue_notification_outbox` returned `HTTP 401`; concurrent `claim_notification_outbox` calls returned `1+0` (no double-claim); `settle_notification_outbox` -> `requeue_notification_outbox` -> reclaim -> `sent` succeeded; synthetic test records were deleted (`HTTP 204`).

## 6. Verification Results (Post-Final Edit)

| Check | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | Passed (0 errors) |
| ESLint | `npm run lint` | Passed (0 errors, 7 pre-existing warnings) |
| Focused Outbox Tests | `npx vitest run src/lib/wacrm-notifications.test.ts` | Passed (`10/10` tests) |
| Full Test Suite | `npm test` | Passed (`40/40` files, `379/379` tests, `TEST_EXIT=0`) |
| Production Build | `npm run build` | Passed (`BUILD_EXIT=0`) |
| Secret & Metadata Scan | `Select-String` on `.output/public/assets/*.js`, `src/routes/`, `src/components/`, `src/lib/wacrm-notifications.ts` | Clean (`BUNDLE_HITS=0`, `UI_HITS=0`, `WACRM_DRIVE_METADATA_HITS=0`) |

## 7. Owner-Only Configuration Required Before Live Activation

1. Provision `WACRM_API_KEY`, `WACRM_STAFF_PHONES`, `WACRM_STAFF_DOC_TEMPLATE`, and `WACRM_STAFF_DOC_TEMPLATE_LANG` via `wrangler secret put` (after confirming WhatsApp template approval in Meta/WACRM).
2. Set `OUTBOX_DISPATCH_ENABLED="true"` when ready to activate 15-minute scheduled outbox dispatch.
