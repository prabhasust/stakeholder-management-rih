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
| `customFields` | `{ name: string ^[a-z][A-Za-z0-9]{0,39}$; value: string 1–200 }[]`, at most 20, optional | `public` (floor) | → `customFields` of the offer. A `name` may not repeat or be `title`, `date` or `linkedStakeholderRef` |
| `fieldClasses` | `{ <hub field name>: DataClass }`, optional | not sent | **Field-to-class map**: raises a field's class, never lowers it (§3 step 4) |
| `source` | `{ itemRef: string ≤ 64; scope: string; sensitivity: "general" \| "sensitive" \| "restricted"; dataClass: DataClass }` | not sent | Used only to raise field classes (§3) |

`DataClass` = `public` \| `general` \| `general-personal` \| `opinion` \| `sensitive` \| `restricted` \| `security` \| `prohibited` (DC standard; the eight classes of Story 1 scenario 4). **Order for "raise"** (**Proposal**, DEC-F041-16), lowest first: `public`, `general`, `general-personal`, `sensitive`, `security`, `opinion`, `restricted`, `prohibited`.

A custom field with no `fieldClasses` entry is `prohibited`: nobody has classed it, so it never leaves. The product `SourceRecordReader` of this build returns no record at all (DEC-F041-05), so custom fields exist only in tests until a later feature supplies records.

## 3. Outbound filter — `connectors/saas-product/outbound-filter.ts`

Runs inside the connector on every send, and again at delivery (FR-010, FR-011, FR-013). Reuses F-002's `filterDataClasses` for the per-field step. The domain reaches it only through the `OutboundGate` interface (§6). **This section is the one statement of the order of checks**: location, then approved list, then (for a send request) the source read, then the fields. Other documents refer here.

1. **Location (FR-011)**: the recorded location for the current mode must be `Australia`; otherwise refused `bad_data` / `location_not_approved`. Nothing is read or sent.
2. **Approved list (FR-010)**: the target's approved list is `SYS-017.data_classes` from the catalogue. Empty → refused `bad_data` / `no_class_approved`; no source record is read.
3. **Source read** (send request and delivery only): through `SourceRecordReader` as the requesting user (§4.2).
4. **Effective class per field**: the highest (§2 order) of (a) the contract class of the field, (b) its `fieldClasses` entry, if any (`prohibited` for a custom field with no entry), and (c) `restricted` if `source.scope` is in the access setting `access.ringFencedScopes` or `source.sensitivity` is `restricted` (DC handling table), else `source.dataClass` when that is above `general`. A `source.sensitivity` of `sensitive` raises every field to at least `sensitive`. When the ring-fenced scope setting cannot be read, or `source.sensitivity` is not a known value, every field is `restricted` (P7). An entry lower than the contract class changes nothing.
5. **Hard deny**: `prohibited`, `restricted`, `opinion` (FR-010) and `security` (DC handling table: "security monitoring tool only") are removed from the approved list even when it names them.
6. **Never-sent fields**: `linkedStakeholderRef` is dropped whatever its class (OI-01). The set is a constant in code, not a setting, so it cannot be loosened without a code change and review.
7. **Per field**: F-002 `filterDataClasses` keeps a field only if its effective class is on the approved list. Each dropped field writes one diagnostic `saas.field.dropped` with `fieldName` and `dataClass`, never the value (CF-09).
8. **Nothing left**: if no field passes, refused `bad_data` / `no_field_passes`; no call is made.

**What the mock receives**: `subject` and `occursOn` when `title` and `date` pass, plus one `customFields` entry `{ name, value }` for each custom field that passes. Nothing about classes, scope or the source is sent. Example (T-DCF-01): a record with `title`, `date`, `linkedStakeholderRef` and eight custom fields, one raised to each class. Under the test-only list `["general"]` the mock receives `subject`, `occursOn` and the `general` custom field only. Under a list naming all eight classes it receives `subject`, `occursOn` and the `public`, `general`, `general-personal` and `sensitive` custom fields only; never `security`, `opinion`, `restricted`, `prohibited` or `contactRef`.

**Current settings**: the approved list, the processing location and the ring-fenced scopes are read through functions called on every check, never cached. Tests change them through the harness (§7.1).

Refusal detail codes (in the connector's `ConnectorError.detail`, the BFF log and the send request; never in a reply body beyond the problem type): `no_class_approved`, `location_not_approved`, `no_field_passes`.

## 4. Send request — `SendRequest`

One request by a named user acting to send one record (FR-012, Q6). Held through F-012's work-item store as the item of job `saas-send` (§6).

| Field | Type | Class | Rule |
|---|---|---|---|
| `sendRequestId` | UUID v4 | `general` | Also the F-012 `itemRef` key (`saas-send:<sendRequestId>`) and the `Idempotency-Key` sent to the product, so a retry never creates a second record |
| `requestedBy` | `{ userId: string (the F-004 `oid`); displayName?: never stored }` | `general-personal` | Required; the user's identity only |
| `requestIdentifier` | string (the F-002 request id of the request that made it) | `general` | Required; travels to the mock's request log |
| `requestedAt` | date-time | `general` | |
| `filteredFields` | `{ title?: string; date?: string; customFields?: { name; value }[] }` | per §3 | **Only fields that passed the filter** (FR-013); never `linkedStakeholderRef` |
| `source` | `{ itemRef }`, plus `scope`, `sensitivity`, `dataClass` and `fieldClasses` once the record has been read | `general` | The classification at request time, compared at delivery (§4.2). Only `itemRef` on a request refused before the read |
| `state` | `SendRequestState` | `general` | §4.1 |
| `refusalDetail` | `no_class_approved` \| `location_not_approved` \| `no_field_passes` \| `source_missing` \| `source_changed` \| absent | `general` | The last two arise only at delivery |
| `productId` | string, absent until delivered | `general` | The product's id from the `201` reply |

### 4.1 `SendRequestState`

| State | Meaning | Next |
|---|---|---|
| `refused` | Refused when asked (§3 steps 1, 2 or 8). Nothing held, nothing sent. Recorded with the user and request id | final |
| `pending` | Held as an F-012 work item, waiting for a `saas-send` run, or waiting again after a retryable error within the retry limit | `delivered`, `not_sent`, `held_aside`, `pending` |
| `delivered` | The product answered `201` (or `200` for a repeated `Idempotency-Key`); recorded once | final |
| `not_sent` | At delivery a check of §4.2 no longer passed; one support alert naming the item ref (P7) | final |
| `held_aside` | A non-retryable error, or a retryable error at the retry limit: F-012 `holdAside`, one support alert naming the item ref | `pending` (send-back), `discarded` (discard) |
| `discarded` | A hub administrator discarded the held-aside item (F-012) | final |

A caller is never told `delivered` before the product's `201`/`200` (FR-013).

A source that cannot be read when asked (missing, or not visible to the user) answers `not_found` and makes no send request; the BFF's request log keeps the user and request identifier.

### 4.2 Delivery — `deliverPendingSend`

The call carries `SendRequest.requestIdentifier` as its request identifier, not the F-012 run's, so the mock's request log traces the send to the user's request.

1. §3 steps 1 and 2 on current settings. A refusal → `not_sent`.
2. The source is read again through `SourceRecordReader` as `requestedBy` (constitution P7). `not_sent` when it is missing or no longer visible to that user (`source_missing`), or when `scope`, `sensitivity`, `dataClass` or any `fieldClasses` entry differs from the stored `source`, or a held value differs from the current one (`source_changed`; the value rule is **Proposal**: the user asks again for the corrected record).
3. §3 steps 4 to 8 on the current record. Any held field that no longer passes → `not_sent` (nothing partial is sent).
4. `sendRecord` with the held fields and `Idempotency-Key` = `sendRequestId`.

### 4.3 Result of a delivery

**Retry limit**: `CON23_RETRY_LIMIT` (simulated value **2**, DEC-F041-11), counted here in job runs as well as inside one call. **Source** for using it: F-012 FR-005 ("An item still failing after the connector's retry limit MUST be held aside"). The value is a test-only value (Q7); 2 is also the F-012 test-only limit for CON-09 (`tests/fixtures/con-09-test-limits.json`, DEC-F012-01). The real value comes with a named product (SAAS-02). So an item gets one first run and two retry runs; the third failing run holds it aside. A run skipped because the breaker is open does not count (F-012 does not call the job). A send-back gives one more try before the item is held aside again, because F-012 keeps the attempt count.

| Connector or check result | F-012 `ItemOutcome` | `SendRequest.state` | Support alert |
|---|---|---|---|
| Success (`201`, or `200` repeat) | `done` | `delivered` | none |
| `no_class_approved`, `location_not_approved`, `no_field_passes`, `source_missing`, `source_changed` | `done` (result `not_sent`; final, no send-back) | `not_sent` | one, raised by the job: `failureCategory` `forbidden`, `itemRef` |
| `throttled`, `timeout`, `unavailable`, and `item.attempts` < `CON23_RETRY_LIMIT` | `waiting` | `pending` | none |
| `throttled`, `timeout`, `unavailable`, and `item.attempts` ≥ `CON23_RETRY_LIMIT` | `failed` (that category) | `held_aside` | one (F-012 `holdAside`), `itemRef` |
| `unauthorised`, `forbidden`, `not_found`, `conflict`, `duplicate`, `not_allowed`, `bad_data` / `reply_not_contract` (includes `400`, `413`) | `failed` (that category) | `held_aside` | one (F-012 `holdAside`), `itemRef` |
| Breaker open before the run reaches the item | (job not called) | `pending` | none |
| Hub administrator sends back a held-aside item | item `pending` | `pending` | none |
| Hub administrator discards it | item `discarded` | `discarded` | none |

**F-012 additions this needs** (CR-F041-04): `JobRunContext.runId`; optional `Job.alertNamesItem` (true for the two SaaS jobs), which makes `holdAside` put `itemRef` in the alert; optional `Job.onSentBack(item)` and `Job.onDiscarded(item)`, called by `HeldAsideActions` after its audit record and before any new run, which move `SendRequest.state`; `SupportAlert.itemRef` (optional, class `general`).

**Reviewer note (alert contents)**: F-012 FR-005 says a support alert holds only job, run, time and failure category. Plan feedback 1 (B2) requires the item ref. The plan adds it for the two SaaS jobs only; other jobs' alerts are unchanged. The item ref is an identifier, never content. Approving G3 accepts this change to the F-012 rule (DEC-F041-17).

**Reviewer note (long outages)**: with the limit, a product that is down for more than three runs holds its sends aside. They are not lost, but delivery after recovery then needs a hub administrator's send-back. Delivery with no person (IT-79, SC-005) holds for shorter outages.

### 4.4 The F-012 work item

| `WorkItem` field | `saas-send` | `saas-webhook-readback` |
|---|---|---|
| `itemRef` | `saas-send:<sendRequestId>` | `saas-webhook-readback:<eventId>` (F-012 requires the job id as the prefix) |
| `scope` | `source.scope` | `hub-wide` (a delivery names no scope; the widest value, as F-006 uses for unknown) |
| `sensitivity` | `source.sensitivity` | `general` (ids and a time only) |
| `dataClass` | the highest effective class of the held fields (never above `sensitive`, §3 step 5) | `general` |
| `content` | none: the held fields stay in `SaasSendRequestStore` | none |

## 5. Webhook delivery and outcome

### 5.1 `WebhookDelivery` (inbound body, `contracts/saas-webhook.openapi.yaml`)

| Field | Type | Class | Rule |
|---|---|---|---|
| `eventId` | string, `^[A-Za-z0-9:-]{1,64}$` | `general` | Dedupe key. Only F-012's item-ref characters; `evt_1` is refused `400` |
| `recordId` | string 1–64, `^[A-Za-z0-9._-]+$` | `general` | The product's record id (`productId`) |
| `changedAt` | date-time | `general` | Used for ordering |
| `eventType` | enum `record.changed` | `general` | Anything else: 400 `bad_request` |

Header `SRIH-Signature: t=<unix seconds>,v1=<64 lowercase hex>`. **Sending time** = `t`. Signature = HMAC-SHA256 with the webhook secret over the bytes `t + "." + rawBody` (DEC-F041-04). Checked with a constant-time compare. Body at most 4,096 bytes; no other property allowed.

### 5.2 Entry-point decisions — `WebhookRefusalReason` (log and security event only, never in the reply)

Checks run in this order: rate limit → content type → size → signature → body. **Every** refusal changes nothing, writes one `request.refused` log line (the BFF auth log) and is sent as an `access.denied` security event on F-008's path, never with the body (FR-009).

| `reason` (log line only, added to `LogReason`) | Reply |
|---|---|
| `throttled` | `429` |
| `unsupported_media_type` | `415` |
| `body_too_large` (over 4,096 bytes) | `413` |
| `signature_missing`, `signature_malformed`, `signature_mismatch`, `sending_time_outside_window` (\|hub clock − t\| > 300 s) | `401`, one body for all four |
| `bad_request` (signed, but the body does not match the contract) | `400` |
| `inbox_unavailable` | `503` (logged and sent the same way; the product sends again) |

**Values given to F-006's `buildAccessEvents`**: `logEntryId` = a new UUID per event; `partNumber` 1; `actingUser` `unknown`; `action` `read`; `outcome` `refused`; no `receipt` (so the event carries no reason); `recordCount` = the number of refusals the event stands for; `door` `webhook-entry-point`; `requestId` = the request identifier (of the first refusal counted); `target` `{ kind: "refused", table: "saas_webhook_delivery", id: logEntryId }`. The builder sets scope `hub-wide` and sensitivity `restricted`, and writes `door=…;requestId=…;rows=<count>`. No access log entry is written: there is no verified caller.

**Flood limit**: a refusal that passed the rate limit gets its own event (`rows=1`), so there are at most `SAAS_WEBHOOK_RATE_LIMIT` of those a minute per address. Of the `429` refusals, the first in a one-minute window per address is sent at once (`rows=1`); the identical ones after it are counted and sent as one event (`rows=<n>`) when the window ends, or when the server stops. No refusal is left out of the count, and each has its own log line with its own request identifier.

### 5.3 `AcceptedDelivery` (inbox item)

`{ eventId, recordId, changedAt, receivedAt, requestIdentifier }`. Kept in the `SaasWebhookInbox` keyed by `eventId`. Put once: a second accepted delivery with the same `eventId` is acknowledged (`202`) and not put again (FR-007). Processed by job `saas-webhook-readback` as F-012 item `saas-webhook-readback:<eventId>` (§4.4).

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
| `superseded` | A **`processed`** outcome already exists for `recordId` with a `changedAt` later than **or equal to** this one (tie rule, DEC-F041-08). No read-back. A `not found`, `rejected` or `superseded` outcome never supersedes |
| `processed` | Read-back (`readChangedRecords(changedSince = changedAt)`, inclusive) returned the record with this `productId` |
| `not found` | Read-back succeeded but did not contain `recordId` (A-04) |
| `rejected` | Read-back reply failed the contract (`bad_data`) |

A read-back that fails with `throttled`, `timeout` or `unavailable` records **no** outcome; the item returns `waiting` up to `CON23_RETRY_LIMIT` (§4.3), then is held aside with one support alert naming the item ref, so support is told (NFR-AVL-11). Any other connector error holds it aside at once. A send-back reads it again and records its one outcome. A discarded delivery records none: the F-012 audit record is its trace (DEC-F041-15, for the product owner at G3).

## 6. Ports and stores — `packages/saas-domain/` (new shared module)

| Port | Operations | Simulated adapter | Hosted adapter |
|---|---|---|---|
| `SaasSendRequestStore` | `put`, `get`, `listPending` | in memory | **Not built**: DEC-F041-06 |
| `SaasWebhookInbox` | `putOnce(delivery) → "stored" \| "already_stored"`, `listUnprocessed`, `count` | in memory | Not built |
| `SaasWebhookOutcomeStore` | `record(outcome) → "recorded" \| "already_recorded"`, `latestFor(recordId)` (**`processed` outcomes only**), `count` | in memory | Not built |
| `SourceRecordReader` | `read(caller, itemRef) → OutboundRecord \| not_found` | **Refusing reader** in product code (always `not_found`); seed-backed reader in tests only | DEC-F041-05 |
| `OutboundGate` | `checkTarget()` (§3 steps 1, 2), `filter(record)` (§3 steps 4 to 8) | implemented by CON-23's `outbound-filter.ts` | same |
| `SaasSender` | `sendRecord`, `readChangedRecords` | implemented by CON-23 | same |

The types of §1 and §2 and the interfaces above are declared in `packages/saas-domain`; the connector imports them and the domain imports no connector.

The BFF and the background service share one instance of each in-memory adapter inside the started system's single process, as F-008's security-event outbox already does (`createInMemorySecurityEventOutbox`, **Observed** in `scripts/local-system/system-definition.ts`).

## 7. Settings — `connectors/saas-product/settings.ts` and `services/bff/src/saas/settings.ts`

Client-neutral; no value in code (P16). Simulated defaults are **Proposal** (Q7: test-only values).

| Setting | Simulated default | Sandbox / live | Rule |
|---|---|---|---|
| `CON23_MODE` | `simulated` | `sandbox` refused while the location is not `Australia` (Story 6 s4); `live` refused in every simulation environment | F-002 `selectConnectorMode` |
| `CON23_BASE_URL` | `https://127.0.0.1:3448` | none recorded | Missing → disabled connector (`contracts/saas-ports.md`) |
| `CON23_PROCESSING_LOCATION` | `Australia` (mock hub, SIM-MCK-02) | catalogue `residency` (today `"<must be Australia>"` → not Australia) | FR-011 |
| `CON23_ATTEMPT_TIMEOUT_MILLISECONDS` (`attemptTimeoutMilliseconds`) | 2,000 (one attempt; < 10 s slow mode) | none | Required |
| `CON23_TOTAL_BUDGET_MILLISECONDS` (`timeoutMilliseconds` of F-002 `retryConnectorCall`) | 9,000 (the whole call with its retries and waits; < 10 s) | none | Required |
| `CON23_RETRY_LIMIT` | 2 (retries inside one call; also job runs, §4.3) | none | |
| `CON23_BACK_OFF_MILLISECONDS` | 200 (F-002 `calculateRetryDelay`: waits of 400 and 800 ms, `jitterRatio` 0.2) | none | |
| `CON23_BREAKER_FAILURES` / `CON23_BREAKER_OPEN_MILLISECONDS` | 5 / 30,000 | none | One failure = one call that ended `timeout` or `unavailable` after its retries |
| `CON23_RATE_LIMIT` | 10 requests per second (test-only) | none | CF-07 |
| `CON23_PAGE_SIZE` | 50 (max 100) | none | |
| `SAAS_WEBHOOK_WINDOW_SECONDS` | 300 | 300 | Q3; may be lowered, never raised (a higher value stops start-up) |
| `SAAS_WEBHOOK_RATE_LIMIT` | 60 per minute per client address | as set | 429 with `Retry-After` |
| Secret names | `saas-service-key`, `saas-webhook-secret` in `LocalVaultStandIn` | key vault (AZ-06) | Simulated values made up at start-up, ≥ 32 random bytes, never written to the repository. Rotated **every 90 days, or on the vendor's schedule if shorter** (DEC-F041-12, decided) |

**When `throttled` is returned** (`throttledWhenRetryAfterExceedsBudget: true`): at once, without waiting, when the product's `Retry-After` is as long as or longer than what is left of the total budget; otherwise after the last retry is also answered `429`. The same applies when the connector's own limiter has no free slot inside the budget: it waits only while one whole attempt would still fit, then returns `throttled` and makes no call. That refusal neither counts towards the circuit breaker nor clears its count. The total budget is therefore the only cap on `Retry-After`.

**Circuit state given to F-012**: `connectorCircuits["CON-23"]` reports `open` only while `CircuitBreaker.canPass()` is false, so an elapsed open period lets the next run through.

### 7.1 Test harness only

`startSystem({ saas: { approvedDataClasses?, processingLocation?, sourceReader?, stateDoor? } })` (F-013 helper). The values pass through `StartOptions` to the connector factory's `testOnlyApprovedDataClasses` and `testOnlyProcessingLocation` and to the domain's `SourceRecordReader`. The first two are **functions** read on every check, so a test narrows the list or moves the location between a request and its delivery. As with `assistantHarness`, `startLocalSystem` refuses these options without `SRIH_TEST_HARNESS=1`; the factory also refuses the two test-only values unless `mode === "simulated"` and `NODE_ENV === "test"` (DEC-F041-03). `stateDoor` mounts the test-only route of §7.2.

### 7.2 How the probe observes "nothing changed"

A test-only route `GET /api/test/saas/webhook-state` (`tests/stand-ins/saas-webhook-state-door.ts`, mounted through the backend's `testRoutes`) returns `{ accepted, outcomes }`: the `count()` of the inbox and of the outcome store. The probe reads it before and after each unsigned delivery; `changedState` is true when either number differs. It does not come from the delivery's reply or from anything the adapter sets about itself. If the state cannot be read, the attempt is not tested.

The probe gets what it needs from a plan file written by the test harness: the backend address, the certificate path, the webhook address and a hub administrator's token (a test route runs only after the token check). A call that fails makes the adapter answer "not tested"; the run does not crash.

## 8. SaaS seed — `data/synthetic/seeds/sys-017.json` (CR-F041-01)

**Observed** today (pack 2.10.0): 20 records `COM-001`–`COM-020` (`general`, `scope: network`, fields `title`, `madeIn`, `owner`), 4 filter plants `PLANT-FILTER-001`–`004` (2 `restricted`, 2 `opinion`), 2 fault fixtures `FAULT-SYS-017-DUPLICATE`, `FAULT-SYS-017-MALFORMED`; no linked stakeholder, no change time, no webhook event.

After F-041 (pack **2.11.0**, DEC-F041-09), profiled by `contracts/sys-017-seed.schema.json` (a profile of F-003's `mock-seed.schema.json`, not a fork):

| Item | Count (Local) | Added fields (`mockSeedForm` hub terms / `realInterfaceForm` product terms) |
|---|---|---|
| Records `COM-001`… | ≥ 20 (20 kept) | `productId`/`id` (`SAAS-REC-001`…), `title`/`subject`, `date`/`occursOn` (offset from T), `linkedStakeholderRef`/`contactRef` (an existing pack stakeholder id, `GOV-…`), `changedAt`/`modifiedAt` (offset from T) |
| Webhook events `SAAS-EVT-001`… | ≥ 4, ratio 40 : 200 records rounded up, ≥ 2 out of order | `eventId`, `recordId`, `changedAt` (offset), `deliveryOrder`, `outOfOrderPairOf` (for the older event of each pair) |
| Filter plants | 4 (kept) | as today, plus the same record fields |
| Fault fixtures | exactly 2 (kept, outside the counts) | unchanged content; the malformed one's `mockSeedForm` gains the marker |

Both forms of every record, event and plant carry `simulatedMarking: "SIMULATED DATA"` (FR-022). The mock removes the marker when it serves a record or sends an event, because the interface contracts allow no extra property. The malformed fixture's real-interface form stays empty: it has no well-formed interface shape.

Every item keeps `scope`, `sensitivity`, `responsiblePersonId`, `permittedViewers`, `dataClass`, `simulatedMarking`, `dateOffset`, `rebasingRuleId`, and the seed keeps `packVersion` and `marker: "SIMULATED DATA"` (SYN-SEED-02, SYN-SEED-04). Two builds from fixed seed `2026-12-01` and `data/synthetic/config/pack.json` are byte-identical (SIM-PRN-07).

## 9. Answer key — `data/synthetic/answer-key/answer-key.json` (CR-F041-01)

Each SYS-017 item gains `seededInto: ["SYS-017"]` and `saasTests: { "<testId>": expected }` with the test ids of `test-strategy.md` (`saasTests`, not `connectorTests`: commitment entries already hold a `connectorTests` list for the records seed):

| Item kind | Expected results recorded |
|---|---|
| Record | `T-SEND-01`: `refused no_class_approved`; `T-DCF-01`: fields that arrive (`title`, `date` under the test-only list `["general"]`) and fields dropped (`linkedStakeholderRef`); `T-READ-01`: read back once when changed after T1 (the eight custom fields of `T-DCF-01` are made by the test, not seeded) |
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
| `services/background/src/domain/job-runner.ts` | F-012 | `42ba24ce08b3` |
| `services/background/src/domain/held-aside.ts` | F-012 | `bbfa2dd355ab` |
| `specs/012-background-service-and-scheduled/spec.md` | F-012 | `c5c7fc6d6cfa` |
| `connectors/shared/retry.ts` | F-002 | `32e3f5ef86fb` |
| `services/bff/src/access/security-events.ts` | F-006 | `d65b1b7f375a` |
