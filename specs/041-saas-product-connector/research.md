# Research (Phase 0): SaaS Product Connector (F-041)

No `NEEDS CLARIFICATION` remains: the spec's questions Q1 to Q7 are decided (SF-1) and Q8 has an applied default. Each item below is a design choice this plan makes, with the decision, the reason and what else was weighed. No vendor document is cited: no product is named (FS O19, SIM A7).

## R-01 Interface shape for a generic product (DEC-F041-01, ADR-F041-01)

- **Decision**: a two-operation REST slice: `GET /saas/records?changedSince=&pageSize=&cursor=` and `POST /saas/records` with `Idempotency-Key`; product field names `id`, `subject`, `occursOn`, `contactRef`, `modifiedAt`; API-key header `X-Api-Key`.
- **Rationale**: SIM §5.9 names exactly these two operations; product names that differ from hub names prove the mapping (CF-02, FR-003); cursor paging is IA-13's pattern; an idempotency key is the common way to make a retried create safe (FR-013, IA-08). An API key is the narrowest credential a generic product offers for a service identity (SAAS-07).
- **Alternatives**: OAuth client credentials (needs a token endpoint the mock would invent); offset paging (records shift between pages under change, IA-13); using hub names in the product slice (would not prove the mapping).

## R-02 Webhook signature (DEC-F041-04, ADR-F041-02)

- **Decision**: `SRIH-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256(secret, t + "." + raw body)>`; 300-second window each way; `crypto.timingSafeEqual`; body ≤ 4,096 bytes checked before the signature.
- **Rationale**: Q3 decided "a signature over the body and sending time" and 5 minutes. Binding the time into the signed bytes stops a replay with a new time. A constant-time compare stops timing attacks. The size limit stops large unauthenticated bodies being hashed.
- **Alternatives**: a shared secret in a header (no body integrity); asymmetric signatures (no product to hold a key pair; more moving parts).

## R-03 Where the webhook is served (ADR-F041-02)

- **Decision**: the backend-for-frontend serves `POST /webhooks/saas`, outside `/api` (no user token), before step 4.
- **Rationale**: the BFF is the hub's one outward HTTPS server on the start command (P10); the probe's webhook door expects one address.
- **Alternatives**: the background service (internal, not an outward door); a new webhook service (a process for one route).

## R-04 Queue and "processed separately, once" (DEC-F041-06, ADR-F041-03)

- **Decision**: in-memory ports in `packages/saas-domain`, shared by the BFF and the background service in the started system's single process; two F-012 jobs process them. Idempotency by `eventId` in the inbox and outcome store, and by F-012's `itemRef`.
- **Rationale**: Q6 decided F-012's held-aside mechanism; F-012's runner already gives `waiting` behind an open breaker, retries and `holdAside` with a support alert. **Observed**: F-008's security-event outbox uses the same shared in-memory pattern in `system-definition.ts`.
- **Alternatives**: a record-store table (schema change for in-memory needs; P20 risk); a queue in the connector (CF-04 forbids state); a BFF timer (a second scheduler).

## R-05 Out-of-order rule (DEC-F041-08)

- **Decision**: compare the delivery's `changedAt` with the latest **`processed`** outcome for the record; earlier or equal → `superseded`, no read-back. An outcome `not found`, `rejected` or `superseded` supersedes nothing.
- **Rationale**: Q4 and FR-008 decided "older than a change already **processed**". Equal times are ambiguous; treating them as not newer than a processed change avoids a second read-back.
- **Alternatives**: event sequence numbers (the generic body has none).

## R-06 Limits in simulated mode (DEC-F041-11)

- **Decision**: 2,000 ms per attempt, 9,000 ms total budget per call, 2 retries, 200 ms growing back-off with jitter, `throttled` when `Retry-After` does not fit the remaining budget, breaker 5 failures / 30,000 ms, 10 calls per second, page 50, at most 20 pages.
- **Rationale**: Q7: test-only values, time limit below the 10-second slow mode. F-002's `retryConnectorCall` takes `timeoutMilliseconds` as the whole budget, so the attempt limit is set separately (`attemptTimeoutMilliseconds`); three attempts and two waits need about 7,500 ms, inside 9,000. Breaker and back-off follow the values already used by CON-02/CON-03 and CON-05 (DEC-F007-08); 20 pages × 50 = at most 1,000 records per change read.
- **Alternatives**: no cap on pages (unbounded loop, threat D-03).

## R-07 What a send is made from (DEC-F041-05)

- **Decision**: a `SourceRecordReader` port; the product implementation in this build finds nothing; tests use a seed-backed reader.
- **Rationale**: FS O19 leaves open what SaaS data is for; inventing a source (for example commitments) would invent a requirement (A1 rule 5). With the empty list every send is refused before the reader is called, so nothing changes for users.
- **Alternatives**: the user posts the record's fields (self-declared scope and class could be wrong); reading commitments (a business choice nobody made).

## R-08 Pack version (DEC-F041-09)

- **Decision**: 2.10.0 → 2.11.0, re-read at the first implement task. **Observed** 2.10.0 at base `0978795`.

## R-09 Mock port (DEC-F041-14)

- **Decision**: 3448. **Observed** 3443 (records), 3444 (documents), 3445, 3446 (Outlook), 3447 (assistant) and 4443 (BFF) in use; 3448 is not used in `mocks/`, `scripts/` or `services/`.

## R-10 Retry limit for held sends (plan feedback 1, B2)

- **Decision**: the job-level limit is the connector's own `CON23_RETRY_LIMIT` (2), counted in job runs.
- **Rationale**: F-012 FR-005 holds aside "an item still failing after the connector's retry limit", so no new number is needed. **Observed**: F-012's runner has no limit of its own; `waiting` repeats for ever and `failed` holds aside at once, so the job decides from `WorkItem.attempts`.
- **Alternatives**: no limit (support is never told of a long outage, against FR-013 and Story 3 scenario 7); a separate, larger setting (a value no source gives).

## R-11 Observing the probe's webhook door (plan feedback 1, B5)

- **Decision**: `npm run probe -- --webhook-door <plan>` against a started system, as the record and assistant doors do; a test-only state route gives the inbox and outcome counts before and after each delivery (data-model §7.2).
- **Rationale**: **Observed**: `npm run probe` starts no backend, and no product route shows the inbox. A count read from the stores is independent of the delivery's reply.
- **Alternatives**: a product route showing the counts (a new surface for a test's sake); reading the security events only (shows a refusal, not that nothing changed).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/041-saas-product-connector/spec.md` | G2 + three G2 conditions | `4a54f5d4722f` |
| `specs/041-saas-product-connector/clarifications-pending.md` | 2026-12-08 | `90e4f62e0d7b` |
| `specs/041-saas-product-connector/review/plan-feedback-1.md` | 2026-12-08 | `550cc60b8746` |
| `specs/012-background-service-and-scheduled/spec.md` | F-012 | `c5c7fc6d6cfa` |
| `services/background/src/domain/job-runner.ts` | F-012 | `42ba24ce08b3` |
| `connectors/shared/retry.ts` | F-002 | `32e3f5ef86fb` |
| `mocks/ring-fence-probe/probe.ts` | F-043 | `3215a06e8bb0` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/saas-integration-standard.md` | 2.4.0 | `15442c41b388` |
| `scripts/local-system/system-definition.ts` | F-013 | `569add26322c` |
