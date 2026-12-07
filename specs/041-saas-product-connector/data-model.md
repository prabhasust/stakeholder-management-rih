# Data model: SaaS Product Connector (F-041)

**Status**: Proposal for G3. Labels as in `plan.md`. Every identifier below is spelled the same way in `plan.md`, `contracts/` and the tests named in `test-strategy.md`. Where the spec gives a spelling (the outcome results `processed`, `not found`, `rejected`, `superseded`), it is kept exactly, including the space in `not found`.

**No hub table and no schema change in the record store.** The hub keeps no copy of a SaaS record (FR-008, P20). Send requests, accepted webhook deliveries and webhook outcomes are held in memory in simulated mode through ports with in-memory adapters (§6, DEC-F041-06). The only schema change is to F-003's synthetic pack (§8, CR-F041-01).

## 1. SaaS record (hub terms) — `SaasRecord`

What `readChangedRecords` returns. Mapped from the product's fields in one place, `connectors/saas-product/mapping.ts` (FR-003, CF-02).

| Hub field | Type | Product field (contract `saas-product.openapi.yaml`) | Data class (`x-data-class`) | Rule |
|---|---|---|---|---|
| `productId` | string, 1–64 chars, `^[A-Za-z0-9._-]+$` | `id` | `general` | Required |
| `title` | string, 1–200 chars | `subject` | `general` | Required; text is data only (FR-004) |
| `date` | ISO 8601 date (`YYYY-MM-DD`) | `occursOn` | `general` | Required |
| `linkedStakeholderRef` | string, 1–64 chars | `contactRef` | `general-personal` (Proposal, OI-01) | Required on read; **never sent** (§3) |
| `changedAt` | ISO 8601 date-time, UTC | `modifiedAt` | `general` | Required |

A reply with an undeclared property, a missing required field or a wrong type fails the contract: `bad_data`, nothing passed on (FR-004, SAAS-09). Duplicates of the same `productId` inside one change read are returned once (Story 3 scenario 5); the latest `changedAt` wins.

## 2. Outbound record — `OutboundRecord`

What a send carries into the connector, in hub terms, before the filter (§3).

| Field | Type | Contract class | Notes |
|---|---|---|---|
| `title` | string, 1–200 | `general` | → `subject` |
| `date` | date | `general` | → `occursOn` |
| `linkedStakeholderRef` | string, 1–64, optional | `general-personal` | In the never-sent set (OI-01) |
| `source` | `{ itemRef: string ≤ 64; scope: string; sensitivity: "general" \| "sensitive" \| "restricted"; dataClass: DataClass }` | not sent | Used only to raise field classes (§3) |

`DataClass` = `public` \| `general` \| `general-personal` \| `opinion` \| `sensitive` \| `restricted` \| `security` \| `prohibited` (DC standard; the eight classes of Story 1 scenario 4).

## 3. Outbound filter — `connectors/saas-product/outbound-filter.ts`

Runs inside the connector on every send, and again at delivery (FR-010, FR-011, FR-013). Reuses F-002's `filterDataClasses` for the per-field step.

1. **Location (FR-011)**: the recorded location for the current mode must be `Australia`; otherwise refused `bad_data` / `location_not_approved`. Nothing is read or sent.
2. **Approved list (FR-010)**: the target's approved list is `SYS-017.data_classes` from the catalogue. Empty → refused `bad_data` / `no_class_approved` before anything else. A test-only list is passed only by a test through the factory's `testOnlyApprovedDataClasses` argument, which the factory refuses unless `mode === "simulated"` and `NODE_ENV === "test"` (DEC-F041-03).
3. **Effective class per field**: each field starts at its contract class (§2). If `source.scope` is in the access setting `access.ringFencedScopes` or `source.sensitivity` is `restricted`, every field becomes `restricted` (DC handling table: `restricted` covers a ring-fenced scope). Else if `source.dataClass` is anything but `public` or `general`, every field takes `source.dataClass`.
4. **Hard deny**: `prohibited`, `restricted` and `opinion` are removed from the approved list even when it names them (FR-010).
5. **Never-sent fields**: `linkedStakeholderRef` is dropped whatever its class (OI-01). The set is a constant in code, not a setting, so it cannot be loosened without a code change and review.
6. **Per field**: F-002 `filterDataClasses` keeps a field only if its effective class is on the approved list. Each dropped field writes one diagnostic `saas.field.dropped` with `fieldName` and `dataClass`, never the value (CF-09).
7. **Nothing left**: if no field passes, refused `bad_data` / `no_field_passes`; no call is made.

Refusal detail codes (in the connector's `ConnectorError.detail`, the BFF log and the send request; never in a reply body beyond the problem type): `no_class_approved`, `location_not_approved`, `no_field_passes`.

## 4. Send request — `SendRequest`

One request by a named user acting to send one record (FR-012, Q6). Held through F-012's work-item store as the item of job `saas-send` (§6).

| Field | Type | Class | Rule |
|---|---|---|---|
| `sendRequestId` | UUID v4 | `general` | Also the F-012 `itemRef` key (`saas-send:<sendRequestId>`) and the `Idempotency-Key` sent to the product, so a retry never creates a second record |
| `requestedBy` | `{ userId: string (the F-004 `oid`); displayName?: never stored }` | `general-personal` | Required; the user's identity only |
| `requestIdentifier` | string (the F-002 request id of the request that made it) | `general` | Required; travels to the mock's request log |
| `requestedAt` | date-time | `general` | |
| `filteredFields` | `{ title?: string; date?: string }` | per §3 | **Only fields that passed the filter** (FR-013); never `linkedStakeholderRef` |
| `source` | as §2 `source` | `general` | Kept so the filter can run again at delivery |
| `state` | `SendRequestState` | `general` | §4.1 |
| `refusalDetail` | `no_class_approved` \| `location_not_approved` \| `no_field_passes` \| absent | `general` | |
| `productId` | string, absent until delivered | `general` | The product's id from the `201` reply |

### 4.1 `SendRequestState`

| State | Meaning | Next |
|---|---|---|
| `refused` | Refused when asked (§3 steps 1, 2 or 7). Nothing held, nothing sent. Recorded with the user and request id | final |
| `pending` | Held as an F-012 work item (`pending`), waiting for the `saas-send` job run, or waiting again behind an open breaker or a retryable error | `delivered`, `not_sent`, `held_aside`, `pending` |
| `delivered` | The product answered `201` (or `200` for a repeated `Idempotency-Key`); recorded once | final |
| `not_sent` | At delivery the filter or location check (run again on current settings) no longer passed; recorded and reported (P7) | final |
| `held_aside` | A non-retryable error (`unauthorised`, `forbidden`, `not_allowed`, `bad_data`, `conflict`) or the job's attempt limit: F-012 `holdAside` with one support alert; a hub administrator may send it back or discard it (F-012) | `pending` (send-back), final (discard) |

A caller is never told `delivered` before the product's `201`/`200` (FR-013).

## 5. Webhook delivery and outcome

### 5.1 `WebhookDelivery` (inbound body, `contracts/saas-webhook.openapi.yaml`)

| Field | Type | Class | Rule |
|---|---|---|---|
| `eventId` | string 1–64, `^[A-Za-z0-9._-]+$` | `general` | Dedupe key |
| `recordId` | string 1–64, same pattern | `general` | The product's record id (`productId`) |
| `changedAt` | date-time | `general` | Used for ordering |
| `eventType` | enum `record.changed` | `general` | Anything else: 400 `bad_request` |

Header `SRIH-Signature: t=<unix seconds>,v1=<64 lowercase hex>`. **Sending time** = `t`. Signature = HMAC-SHA256 with the webhook secret over the bytes `t + "." + rawBody` (DEC-F041-04). Checked with a constant-time compare. Body at most 4,096 bytes; no other property allowed.

### 5.2 Entry-point decisions — `WebhookRefusalReason` (log and security event only, never in the reply)

`signature_missing`, `signature_malformed`, `signature_mismatch`, `sending_time_outside_window` (|hub clock − t| > 300 s). Each gives `401 not_signed_in`, changes nothing, writes one log line and sends one `request.refused` security event with the request identifier and never the body (FR-009).

### 5.3 `AcceptedDelivery` (inbox item)

`{ eventId, recordId, changedAt, receivedAt, requestIdentifier }`. Kept in the `SaasWebhookInbox` keyed by `eventId`. Put once: a second accepted delivery with the same `eventId` is acknowledged (`202`) and not put again (FR-007). Processed by job `saas-webhook-readback` as F-012 item `saas-webhook:<eventId>`.

### 5.4 `WebhookOutcome`

Exactly one per accepted, first-time delivery (FR-008, SC-004). No record content.

| Field | Type | Class |
|---|---|---|
| `eventId` | string | `general` |
| `recordId` | string | `general` |
| `changedAt` | date-time | `general` |
| `result` | `WebhookOutcomeResult` | `general` |
| `recordedAt` | date-time | `general` |

`WebhookOutcomeResult` = `processed` \| `not found` \| `rejected` \| `superseded`:

| Result | When |
|---|---|
| `superseded` | An outcome already exists for `recordId` with a `changedAt` later than **or equal to** this one (most restrictive tie rule, DEC-F041-08). No read-back |
| `processed` | Read-back (`readChangedRecords(changedSince = changedAt)`, inclusive) returned the record with this `productId` |
| `not found` | Read-back succeeded but did not contain `recordId` (A-04) |
| `rejected` | Read-back reply failed the contract (`bad_data`) |

A read-back that fails with `throttled`, `timeout` or `unavailable` records **no** outcome; the F-012 item waits and is tried again (nothing lost, NFR-INT-03).

## 6. Ports and stores — `packages/saas-domain/` (new shared module)

| Port | Operations | Simulated adapter | Hosted adapter |
|---|---|---|---|
| `SaasSendRequestStore` | `put`, `get`, `listPending` | in memory | **Not built**: DEC-F041-06 |
| `SaasWebhookInbox` | `putOnce(delivery) → "stored" \| "already_stored"`, `listUnprocessed` | in memory | Not built |
| `SaasWebhookOutcomeStore` | `record(outcome) → "recorded" \| "already_recorded"`, `latestFor(recordId)` | in memory | Not built |
| `SourceRecordReader` | `read(caller, itemRef) → OutboundRecord \| not_found` | **Refusing reader** in product code (always `not_found`); seed-backed reader in tests only | DEC-F041-05 |

The BFF and the background service share one instance of each in-memory adapter inside the started system's single process, as F-008's security-event outbox already does (`createInMemorySecurityEventOutbox`, **Observed** in `scripts/local-system/system-definition.ts`).

## 7. Settings — `connectors/saas-product/settings.ts` and `services/bff/src/saas/settings.ts`

Client-neutral; no value in code (P16). Simulated defaults are **Proposal** (Q7: test-only values).

| Setting | Simulated default | Sandbox / live | Rule |
|---|---|---|---|
| `CON23_MODE` | `simulated` | `sandbox` refused while the location is not `Australia` (Story 6 s4); `live` refused in every simulation environment | F-002 `selectConnectorMode` |
| `CON23_BASE_URL` | `https://127.0.0.1:3448` | none recorded | Missing → factory refuses |
| `CON23_PROCESSING_LOCATION` | `Australia` (mock hub, SIM-MCK-02) | catalogue `residency` (today `"<must be Australia>"` → not Australia) | FR-011 |
| `CON23_TIMEOUT_MILLISECONDS` | 2,000 (< 10 s slow mode) | none | Required |
| `CON23_RETRY_LIMIT` | 2 | none | |
| `CON23_BACK_OFF_MILLISECONDS` | 200 (growing, with random jitter, F-002 `calculateRetryDelay`) | none | |
| `CON23_RETRY_AFTER_CAP_MILLISECONDS` | 30,000 | none | A longer `Retry-After` → `throttled` returned, no wait |
| `CON23_BREAKER_FAILURES` / `CON23_BREAKER_OPEN_MILLISECONDS` | 5 / 30,000 | none | |
| `CON23_RATE_LIMIT` | 10 requests per second (test-only) | none | CF-07 |
| `CON23_PAGE_SIZE` | 50 (max 100) | none | |
| `SAAS_WEBHOOK_WINDOW_SECONDS` | 300 | 300 | Q3; may be lowered, never raised (a higher value stops start-up) |
| `SAAS_WEBHOOK_RATE_LIMIT` | 60 per minute per client address | as set | 429 with `Retry-After` |
| Secret names | `saas-service-key`, `saas-webhook-secret` in `LocalVaultStandIn` | key vault (AZ-06) | Simulated values made up at start-up, ≥ 32 random bytes, never written to the repository |

## 8. SaaS seed — `data/synthetic/seeds/sys-017.json` (CR-F041-01)

**Observed** today (pack 2.10.0): 20 records `COM-001`–`COM-020` (`general`, `scope: network`, fields `title`, `madeIn`, `owner`), 4 filter plants `PLANT-FILTER-001`–`004` (2 `restricted`, 2 `opinion`), 2 fault fixtures `FAULT-SYS-017-DUPLICATE`, `FAULT-SYS-017-MALFORMED`; no linked stakeholder, no change time, no webhook event.

After F-041 (pack **2.11.0**, DEC-F041-09), profiled by `contracts/sys-017-seed.schema.json` (a profile of F-003's `mock-seed.schema.json`, not a fork):

| Item | Count (Local) | Added fields (`mockSeedForm` hub terms / `realInterfaceForm` product terms) |
|---|---|---|
| Records `COM-001`… | ≥ 20 (20 kept) | `productId`/`id` (`SAAS-REC-001`…), `title`/`subject`, `date`/`occursOn` (offset from T), `linkedStakeholderRef`/`contactRef` (an existing pack stakeholder id, `GOV-…`), `changedAt`/`modifiedAt` (offset from T) |
| Webhook events `SAAS-EVT-001`… | ≥ 4, ratio 40 : 200 records rounded up, ≥ 2 out of order | `eventId`, `recordId`, `changedAt` (offset), `deliveryOrder`, `outOfOrderPairOf` (for the older event of each pair) |
| Filter plants | 4 (kept) | as today, plus the same record fields |
| Fault fixtures | exactly 2 (kept, outside the counts) | unchanged |

Every item keeps `scope`, `sensitivity`, `responsiblePersonId`, `permittedViewers`, `dataClass`, `simulatedMarking`, `dateOffset`, `rebasingRuleId`, and the seed keeps `packVersion` and `marker: "SIMULATED DATA"` (SYN-SEED-02, SYN-SEED-04). Two builds from fixed seed `2026-12-01` and `data/synthetic/config/pack.json` are byte-identical (SIM-PRN-07).

## 9. Answer key — `data/synthetic/answer-key/answer-key.json` (CR-F041-01)

Each SYS-017 item gains `seededInto: ["SYS-017"]` and `connectorTests: { "<testId>": expected }` with the test ids of `test-strategy.md`:

| Item kind | Expected results recorded |
|---|---|
| Record | `T-SEND-01`: `refused no_class_approved`; `T-DCF-01`: fields that arrive (`title`, `date` under the test-only list `["general"]`) and fields dropped (`linkedStakeholderRef`); `T-READ-01`: read back once when changed after T1 |
| Filter plant | `T-DCF-02`: `never_arrives` |
| Webhook event | `T-WH-01` signed: outcome `processed`; `T-WH-05` twice: one outcome, the second `202` with none; `T-WH-02`/`T-WH-03` unsigned or wrongly signed: `401`, no outcome; out-of-order pair (`T-WH-06`): `winner` = newer `eventId`, older `superseded` |
| Fault fixture | `T-FLT-04` malformed: `bad_data`; `T-FLT-05` duplicate: returned once |

The answer key is never loaded by the hub or the mock (SYN-KEY-04). The existing test `tests/unit/answer-key-isolation.test.ts` (**Observed**) enforces it; F-041 adds `mocks/saas-product/` and `packages/saas-domain/` to the folders it scans. `.dependency-cruiser.cjs` is human-owned and is not changed.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/041-saas-product-connector/spec.md` | G2 + three G2 conditions | `4a54f5d4722f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `data/synthetic/seeds/sys-017.json` | Pack 2.10.0 | `5ec1783ee74e` |
| `connectors/shared/data-class-filter.ts` | F-002 | `bd8f307b6951` |
| `services/background/src/domain/job.ts` | F-012 | `2a28744f97a6` |
