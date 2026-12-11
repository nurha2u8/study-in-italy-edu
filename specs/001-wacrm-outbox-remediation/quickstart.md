# Validation runbook (future execution; not run in planning)
1. Confirm approved spec/design/exact migration, rotated staging password and service-role key, approved alias secret and exact staging reference. Abort on mismatch.
2. Snapshot schema/ACL/history read-only, compare expected definitions; run synthetic transactions with mock WACRM adapter. Never invoke env.WACRM or external send endpoint.
3. Test concurrent claims, current token success, stale/reclaimed token denial, expiry during send, five abandoned claims and fifth exhaustion; manual cycles retain lifetime/audit.
4. Test A accepted/B failed then retry B only; permanent partial dead-letter; immutable empty/duplicate/changed alias sets rejected; parent cannot finish from subset outcomes.
5. Test concurrent duplicate registration, conflicting key ownership, generic JSON/key privacy, original document metadata/status unchanged, authorization matrix for status/retry/dispatch; private grants and RPC restrictions for all roles.
6. Model provider acceptance -> lost durable record -> lease expiry -> possible duplicate; bounded budget still holds. No exactly-once assertion.
7. After final edit: npx tsc --noEmit; npm run lint; npx vitest run src/lib/wacrm-notifications.test.ts; npm test; npm run build. Capture final exit codes, scan client/server artifacts and reports without printing secret values, inspect exact mock request fields.
8. Verify migration history/statements against committed SQL and clean only synthetic fixtures. If a gate fails, dispatch stays disabled and acceptance BLOCKED. No production action.
