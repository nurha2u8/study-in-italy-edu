# Clarification decision register
No owner decisions invented. Existing explicit instructions remain authoritative.

| Topic | Status | Proposal / consequence |
|---|---|---|
| Recipient identity | OPEN | HMAC aliases recommended; server-controlled registry alternative avoids alias-secret rotation but needs private registry lifecycle. Resolve before T004/T008. |
| Automatic budget | PROPOSED | Five claims per explicit manual cycle; lifetime count preserved. Owner review required. |
| Partial success | PROPOSED | Retry transient unresolved recipients; permanent unresolved -> dead_letter with aggregate partial progress. No new parent status needed. |
| Legacy events | PROPOSED | Sent stays terminal; uncertain partials quarantine; counts seeded conservatively; duplicate conflicts abort. Owner review required. |
| Legacy keys | PROPOSED | Opaque event identity plus separate private registration digest mapping; collision-safe rekey; retain deduplication semantics. |
| Acceptance semantics | CONFIRMED scope | Provider acceptance is not handset delivery; no exactly-once without proved provider idempotency. |
| Binding identity | UNVERIFIED | Inspect exact intended Worker source/config/deployment references; sibling name is insufficient; never call live endpoint. |
| Audit retention | OPEN | Independent pseudonymous event history recommended; erasure/retention policy must be decided before SQL. |
| Credentials | BLOCKED | Owner confirmation of password and service-role rotation required before any database write. |

The clarify stage identifies these gates for plan review. It does not silently resolve them. No implementation is authorized by this register.
