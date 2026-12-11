# Proposed RPC contract changes — review required
All mutators SECURITY DEFINER, empty search_path, qualified relations, postgres-owned, REVOKE PUBLIC/anon/authenticated and GRANT EXECUTE service_role within same transaction. Return safe projections; no private references/tokens in status APIs.

- Registration: retain eight input types and document_id/outbox_id/deduplicated return shape; private canonical digest mapping, ownership validation, deterministic advisory lock ordering plus existing uniqueness. Return existing event on duplicate.
- Claim(limit): safe projection id,event type,generic JSON,lease token/expiry,cycle/lifetime counts; expire exhausted fifth atomically, append audit, SKIP LOCKED, new token each claim.
- Snapshot(event,lease,aliases[]): lock active parent, validate nonempty unique bounded aliases, establish once; subsequent different set rejected; return durable full outcomes.
- Record outcome(event,lease,alias,outcome,error_code,provider_id): check unexpired current lease and snapshot membership; acceptance monotonic; strict finite fields/lengths; immediate append audit. Stale token returns explicit ownership-lost result with no mutation.
- Settle(event,lease): derive sent/dead_letter/failed solely from complete persisted snapshot and budget; calculate capped backoff, clear lease, append audit. Remove old status-supplying overload.
- Requeue(event,actor,reason): server supplies signed-session actor, RPC validates actual active admin representation; eligible terminal/failed events only; append audit before new cycle, preserve lifetime/accepted states, explicitly reset unresolved permanent states. Remove old actor-less overload.

No compatible caller should use old RPCs after cutover; mixed old/new versions fail closed. Provider request remains to/type/template(name,language) only; no external idempotency header until contract support is proved. Status exposes aggregate progress and sanitized codes, never aliases, leases, student/document references or provider IDs.

## Cutover naming and compatibility
All proposed changed interfaces use explicit v2 function names (claim_notification_outbox_v2, initialize_notification_recipients_v2, record_notification_recipient_outcome_v2, settle_notification_outbox_v2, requeue_notification_outbox_v2). Registration retains its existing name/signature. Existing v1 claim/settle/requeue execution is revoked atomically while dispatch is quiesced; old signatures are removed only after dependency review in forward cleanup. No unsafe fallback. This supersedes earlier immediate-drop wording. See plan.md sequence.
