# Data model (Phase 1): Azure Integration Services Connector (F-040)

**Ready for review (G3).** Labels as `plan.md`. One spelling per identifier across `plan.md`, this file, `contracts/` and the code: states, reasons, operation names and settings below are written exactly as the code will write them. No hub table, column or schema is added (F-040 changes no Dataverse schema).

## 1. Outcomes and error categories

**Source**: SIM-CON-04, CF-08, FR-006. The connector uses F-002's `SharedErrorCategory` (`connectors/shared/types.ts:4`, **Observed**) and adds none; F-006's `not_allowed` and `log_unavailable` in the same type are not used. It uses these nine: `unauthorised`, `forbidden`, `not_found`, `conflict`, `throttled`, `unavailable`, `timeout`, `bad_data`, `duplicate`. The spec's plain words map as: "not signed in" = `unauthorised`, "not allowed" = `forbidden`, "not found" = `not_found`, "conflict" = `conflict`, "throttled" = `throttled`, "unavailable" = `unavailable`, "timed out" = `timeout`, "bad data" = `bad_data`, "duplicate" = `duplicate`.

Reasons carried on a failure, in F-002's existing `ConnectorError.ruleId` field (**Observed** `connectors/shared/result.ts`; no new field), a fixed list: `no_approved_data_class: SYS-020`, `required_field_not_approved: <field>`, `record_scope_not_allowed`, `workflow_not_enabled: <name>`, `entity_not_in_settings`, `message_too_large`, `event_kind_not_allowed`, `circuit_open`, `lock_lost`, `outcome_unknown` (on every `timeout` of a publish, settle or workflow call). This document and the others call that value the "reason". Each port result is `ConnectorResult<T>` plus `requestId` (FR-012).

Success outcomes: `published` (publish), `done` and `give_back` (settle), `WorkflowAccepted` with `duplicate` true or false (workflow), `ReceiveOutcome` (receive), `HeldAsideListing` (list).

## 2. `HubEventMessage` (the hub message)

**Source**: Q2 (spec feedback 1), FR-008; classes from the spec's "Data and classification" table.

| Field | Type and limit | Data class | Basis |
|---|---|---|---|
| `messageId` | string, `^MSG-[A-Z0-9-]{1,60}$` | `general` | Decided (Q2) |
| `eventKind` | `EventKind` (§3) | `general` | Decided (Q2) |
| `recordId` | string, `^[A-Za-z0-9-]{1,64}$`; a commitment, position or risk, never a stakeholder or relationship | `general` | Decided (Q2), as F-005 classes record identifiers |
| `eventTime` | ISO 8601 date-time | `general` | Decided (Q2) |
| `scope` | `network` \| `retail-facing` \| `hub-wide` \| `network-and-retail-facing` (F-006 vocabulary, `packages/access-model/vocabulary.ts:18`, **Observed**) | `general` | F-005 |
| `sensitivity` | `general` \| `sensitive` \| `restricted` (`vocabulary.ts:23`) | `general` | F-005 |

No title, free text, name or opinion field exists (FR-008). Body size ≤ 1,024 bytes (`CON22_MAX_MESSAGE_BYTES`). **Record rule (FR-009, OI-05 (c))**: the connector publishes or starts a workflow only when `scope` is `hub-wide` and `sensitivity` is `general` or `sensitive`; otherwise `forbidden` (`record_scope_not_allowed`), 0 calls. The wider lists above are what a received body may say (F-006 vocabulary).

## 3. `EventKind`

**Source**: FS v1.5 §6.17; FR-008; A-06. Names are **Proposal** (R-02).

| `eventKind` | FS id | Record kind |
|---|---|---|
| `commitment_due_soon` | FS-NOT-01 | commitment |
| `commitment_overdue` | FS-NOT-01 | commitment |
| `position_submitted_for_approval` | FS-NOT-02 | position |
| `position_approved` | FS-NOT-03 | position |
| `position_returned` | FS-NOT-03 | position |
| `risk_escalated` | FS-NOT-04 | risk |

FS-NOT-05, FS-NOT-06 and FS-NOT-07 have no kind; a message naming any other kind is `bad_data` (`event_kind_not_allowed`).

## 4. Messaging entities

**Source**: SIM §5.17 ("a queue and a topic"); ADR-F040-02.

| Entity role | Setting | Simulated name | What it holds |
|---|---|---|---|
| `queue` | `CON22_QUEUE` | `srih-hub-events` | messages published to the queue |
| `topic` | `CON22_TOPIC` | `srih-hub-events-topic` | messages published to the topic |
| `subscription` | `CON22_SUBSCRIPTION` | `srih-hub-events-sub` (on the topic) | the topic's messages for the receiving side |
| `held_aside_queue` | `CON22_HELD_ASIDE_QUEUE` | `srih-held-aside` | malformed messages forwarded by the connector (reason `malformed`), only while `general` is approved |
| dead-letter sub-queues | (of `queue`, `subscription` and `held_aside_queue`) | `<name>/$DeadLetterQueue` | messages the service held aside after too many deliveries |

The connector calls no other entity (FR-017; reason `entity_not_in_settings`).

### 4.1 Message states (the service's, copied by the mock)

| State | Entered when | Left when |
|---|---|---|
| `available` | stored (201), or given back (Unlock) or lock expired below the maximum delivery count | locked by a receive, oldest `SequenceNumber` first |
| `locked` | Peek-Lock (201); `DeliveryCount` + 1 | Delete → `removed`; Unlock or lock expiry (60 s **[Confirm]**) → `available`, or `held_aside` when `DeliveryCount` has reached the entity's maximum |
| `removed` | Delete (settled `done`) | never returned again (FR-003) |
| `held_aside` | given back or expired at the maximum delivery count → the entity's dead-letter sub-queue, `DeadLetterReason: MaxDeliveryCountExceeded`; or forwarded by the connector to `held_aside_queue` with `srih-held-reason: malformed` | not left: listed by `listHeldAside`, never deleted or resent by the connector |

Maximum delivery count per entity (**[Confirm]**): `queue` 10, `subscription` 10, `held_aside_queue` 2,000 (so listing does not soon move an item). In the mock all three are **creation options** with those defaults (FR-004, Q5). A dead-letter sub-queue has no maximum: reading and unlocking there never moves a message again. An item that reaches the held-aside queue's maximum moves to that queue's dead-letter sub-queue, keeps its properties and is still listed.

`HeldAsideReason` mapping, first match: `srih-held-reason: malformed` (in the held-aside queue or its sub-queue) → `malformed`; `DeadLetterReason: MaxDeliveryCountExceeded` → `too_many_deliveries`. An item with any other reason is not listed and is counted in `HeldAsideListing.unlisted`, so the connector never invents a reason (DEC-F040-12, decided). A malformed message that was never forwarded (because it is not the case that `general` is approved) is therefore listed as `too_many_deliveries`.

### 4.2 Identifier of a forwarded malformed message (one rule)

The copy sent to `held_aside_queue` has `BrokerProperties.MessageId` = `HELD-Q-<SequenceNumber>` (from the queue) or `HELD-S-<SequenceNumber>` (from the subscription), taken from the original. It is the same on every retry, so duplicate detection keeps one copy, and two different malformed messages can never share it. The original `MessageId`, when it is 1 to 128 printable ASCII characters, travels in the custom property `srih-original-message-id`. Reports and `listHeldAside` show the original identifier when there is one, otherwise the `HELD-` identifier. Delete and Unlock use `MessageId`, or `SequenceNumber` when the message has none.

## 5. Mapping (`connectors/azure-integration/mapping.ts`, the one place; FR-015, CF-03)

| Hub field | Service field (send) | Service field (receive) |
|---|---|---|
| `messageId` | `BrokerProperties.MessageId` | `BrokerProperties.MessageId` |
| `eventKind`, `recordId`, `eventTime`, `scope`, `sensitivity` | JSON body, same names | JSON body, same names, validated against `HubEventMessageBody` |
| — | `BrokerProperties.ContentType = application/json` | `LockToken`, `LockedUntilUtc`, `SequenceNumber`, `DeliveryCount` → `ReceivedMessage.lockToken`, `.lockedUntil`, `.sequenceNumber`, `.deliveryCount` |
| workflow call: all six | JSON body (`HubEventMessageWithId`); `messageId` also in `x-ms-client-tracking-id` | `x-ms-workflow-run-id` → `runReference` |

The data-class map for the filter is built from the contract's `x-data-class` values when the contract loads (as `connectors/record-store/mapping.ts` and F-019 do); a contract property without `x-data-class` fails the load (T-DCF-01). Round trip hub → service → hub is lossless (T-MAP-01). No semantics mapping specification exists for SYS-020 in `governance/semantics/` (**Observed**); this table is the only written mapping (gap noted for the semantics owner, OI-F040-07).

## 6. Messaging seed (`data/synthetic/seeds/sys-020.json`)

**Source**: FR-023 to FR-027, FR-009, FR-025; SYN-SEED-01 to SYN-SEED-05; plan feedback 1. Schema: `contracts/messaging-seed.schema.json`.

### 6.1 Two new pack item kinds

Added by `data/synthetic/messaging-events.ts`, appended **last** (after F-028's suggested-questions row), so no earlier answer-key position or writing-run number moves; the existing test `syn_seed_01` in `tests/unit/framework-pack-items.test.ts`, which names the last three items, is updated for this. **Both** kinds are routed to `SYS-020` only, by a new rule R12 in `seed-routing.json` (which also gains `CON-22: SYS-020`), because the pack integrity rule `item-routing` refuses an item with no seed target (**Observed** `data/synthetic/local-interactions.ts`). Only `hub-event-message` items become seed records (§6.3). No existing item, count or other seed's content changes, so the SYN §9 volumes are unchanged.

Every item has the ordinary `PackItem` fields. `dateOffsetDays` is the event's day offset on a message and 0 on a record; a message's seed `dateOffset` and `eventTimeOffsetMinutes` are `dateOffsetDays` × 1,440. Neither kind sets `hubRecord`. The writing-run log records both as structured fields with no written text, as it does a flow run.

| Kind | Fields |
|---|---|
| `hub-event-record` (6 items) | the source record: `recordKind` (`commitment`, `position`, `risk`), `recordId`, `scope: hub-wide`, `sensitivity`, `responsiblePersonId`, `permittedViewers`, and its dated facts: `dueOffsetDays` (commitment, never completed); `submittedOffsetDays`, `decidedOffsetDays`, `decision` `approved` or `returned` (position); `escalatedOffsetDays` (risk). No title or text. Its forms hold `recordKind` and `recordId` only and carry no `@srih.entitySet`, so no record-store reader takes it for a row |
| `hub-event-message` (18 items) | `itemId` (= `messageId`), `eventKind`, `aboutItemId` (the `hub-event-record`), `eventTimeOffsetMinutes`, `entityRole`, and the access fields copied from that record |

- **`recordId`**: the record's own hub identifier, made by F-005's `hubRowId(recordKind, n)` (`data/synthetic/hub-records.ts`) with `n` from 9001, a range no existing row uses.
- **`responsiblePersonId`**: the seeded hub user `recordOwnerOfBothScopes(seededHubUsers)`, who already owns the pack's hub-wide risks.
- **`permittedViewers`**: the two mock personas, as every ordinary hub record has.
- These records are **not** loaded into the record store (SYS-006) and appear on no screen, list, report or assistant answer (DEC-F040-13).

The six records (`T` offsets in days):

| Record | Sensitivity | Facts | Messages |
|---|---|---|---|
| commitment 1 | general | due −60 | due soon −67, −63, −61; overdue −59, −53, −46 |
| commitment 2 | sensitive | due −20 | due soon −27, −23, −21; overdue −19, −13, −6 |
| position 1 | general | submitted −50, approved −45 | submitted; approved |
| position 2 | sensitive | submitted −40, returned −35 | submitted; returned |
| risk 1 | general | escalated −25 | escalated |
| risk 2 | sensitive | escalated −10 | escalated |

### 6.2 Build rules (MSB; **Proposal**, DEC-F040-07)

| Rule | Statement |
|---|---|
| MSB-01 | A message may be about a record only if the record is outside every ring-fenced scope (`scope: hub-wide`) and `sensitivity` is `general` or `sensitive` (FR-009, OI-05 (c)). The builder takes its records from the `hub-event-record` items only; any other record, or one that breaks the rule, fails the build naming the item. |
| MSB-02 | Commitment: `commitment_due_soon` at 7, 3 and 1 days before its due date, and `commitment_overdue` at 1, 7 and 14 days after it. |
| MSB-03 | Position: `position_submitted_for_approval` at the submit date; `position_approved` or `position_returned` at the decision date. |
| MSB-04 | Risk: `risk_escalated` at the escalation date. |
| MSB-05 | Time window: an event is kept only from T−730 days to T inclusive (`eventTimeOffsetMinutes` −1,051,200 to 0). No message is dated in the future. Events are sorted by time, then `recordId`. The build fails unless the result is exactly 18 messages with the per-kind counts of FR-025. |
| MSB-06 | `messageId` = `MSG-` + a zero-padded sequence in sorted order (`MSG-0001` …); `entityRole` is `queue` for odd and `topic` for even numbers (9 and 9). |
| MSB-07 | Every item carries `scope`, `sensitivity`, `responsiblePersonId`, `permittedViewers` of its record (SYN-SEED-02); none holds a title, text, name or opinion (FR-008, FR-026). |
| MSB-08 | Fault fixtures, made for SYS-020 by `createMessagingFaultFixtures`: `FAULT-SYS-020-DUPLICATE` repeats `MSG-0001` (`duplicateOf`) with its access fields; `FAULT-SYS-020-MALFORMED` holds a body that is not valid JSON, `messageId` `MSG-FAULT-MALFORMED`, hub-wide General with the same responsible person. Both have real-interface forms (FR-027) and are left out of the count of 18. |
| MSB-09 | A message item's `dateOffset` is in **minutes** from T and equals `body.eventTimeOffsetMinutes`; the mock re-bases with `rebaseSeedDates` (`mocks/shared/seed-rebase.ts`; SYN-SEED-03). |

Counts the seed test checks (T-SEED-01, FR-025): exactly 18 messages: 6 `commitment_due_soon`, 6 `commitment_overdue`, 2 `position_submitted_for_approval`, 1 `position_approved`, 1 `position_returned`, 2 `risk_escalated` (so 12 commitment, 4 position, 2 risk); exactly 1 duplicate and 1 malformed fixture; 100% hub-wide at General or Sensitive; offsets within MSB-05's window.

### 6.3 The SYS-020 derivation path

F-003's generic `deriveSeedItem` and `createFaultFixtures` are not used for this seed (they would set a mock persona as responsible person, add `dataClass` and omit `kind`). `data/synthetic/messaging-seed.ts` gives `deriveMessagingSeedRecords(items)` and `createMessagingFaultFixtures(records)`; `deriveMockSeed` and `reconcileSeedWithPack` take a `SYS-020` branch that calls them, as they already do for the mail and calendar seeds: the seed holds one record for each routed `hub-event-message` and none for a `hub-event-record`, and reconcile compares the seed with that derivation, not with the routed item count. `createAnswerKey` lists both new kinds in `keptApart`: a message's entry is §7's, and a record item has none of its own (it is in no seed).

Also changed, each with a SYS-020 branch that compares only the routed `hub-event-message` items (18), not every routed item (24), with the seed's records: `data/synthetic/reconcile-seeds.ts` and `tests/contract/seed-routing.test.ts`. F-003's `mock-seed.schema.json` is unchanged and refuses the `kind` field, so `seed-routing.test.ts` checks SYS-020 against `contracts/messaging-seed.schema.json` instead.

## 7. Answer-key entries (SYN-KEY-06; FR-028)

Schema: `contracts/messaging-answer-key.schema.json`. Produced by `createSys020AnswerKeyEntries` (new, in `data/synthetic/messaging-answer-key.ts`) and added to the generator's `answerKeyEntries` list beside F-008's SYS-010 entries (`generate-pack.ts:841`, **Observed**); fixtures added to `answer-key/faults.json`.

| Item | `expectedConnectorResults` |
|---|---|
| Ordinary message on the queue | `T-PUB-01`, `T-REC-01`: `received_once`; `T-REC-02`: `not_received_again_after_done` |
| Ordinary message on the topic | `T-PUB-02`, `T-REC-01`: `received_once` |
| `MSG-0003` (the given-back message, on the queue) | `T-HELD-01`: `held_aside_too_many_deliveries` |
| `FAULT-SYS-020-DUPLICATE` | `T-DUP-01`: `given_once_second_reported_duplicate`; `T-SBX-01` (sandbox, duplicate detection on): `received_once` |
| `FAULT-SYS-020-MALFORMED` | `T-MAL-01` (test-only class): `rejected_bad_data_held_aside_malformed_connector_continues`; `T-MAL-02` (catalogue as it stands): `rejected_bad_data_given_back_not_moved` |

## 8. Settings (`connectors/azure-integration/settings.ts` reads these and nothing else)

| Variable | Default (simulated) | Sandbox rule | Source |
|---|---|---|---|
| `CON22_MODE` | `simulated` | `live` refused everywhere (`selectConnectorMode`) | FR-010 |
| `CON22_SIMULATED_URL` | `https://127.0.0.1:3448`; **loopback only** (`127.0.0.1`, `localhost`, `[::1]`), any other host refused | not used | DEC-F040-08, as CON-09 |
| `CON22_TOKEN_URL` | the identity mock's token endpoint, given by the start path; **loopback only** | not used (managed identity) | ADR-F040-04 |
| `CON22_CLIENT_ID`, `CON22_CREDENTIAL_NAME` | `srih-sim-messaging`, `con-22-client-credential` (the value comes from the secret store, never from a setting) | not used | ADR-F040-04 |
| `CON22_SANDBOX_MESSAGING_URL`, `CON22_SANDBOX_WORKFLOW_URL` | none | required, https only; host must end `.servicebus.windows.net` (messaging) or `.azurewebsites.net` (workflow) **[Confirm]** | R-01 |
| `CON22_PROCESSING_LOCATION` | not read (simulated passes `Australia`) | one of `australiaeast`, `australiasoutheast`, `australiacentral`, `australiacentral2`; anything else, empty or `<…>` refuses sandbox | FR-011, Q8, OI-03 |
| `CON22_PERMISSION_APPROVED` | not read | must be `true` (security lead, OI-02) | FR-002 |
| `CON22_LIMITS_APPROVED` | not read | must be `true` (tech lead answered OI-06 and the values below are set from that answer) | Q7, DEC-F040-04 |
| `CON22_QUEUE`, `CON22_TOPIC`, `CON22_SUBSCRIPTION`, `CON22_HELD_ASIDE_QUEUE` | §4 names | required; `^[a-z0-9][a-z0-9-]{0,49}$` | FR-017 |
| `CON22_ENABLED_WORKFLOWS` | `srih-sim-event-relay` | only names approved in ADR-F040-03; empty until then | OI-01 |
| `CON22_ATTEMPT_TIMEOUT_MS` | 3,000 (**Proposal**, test-only) | from OI-06 | FR-005 |
| `CON22_ATTEMPT_CAP` | 3 (**Proposal**) | from OI-06 | FR-005 |
| `CON22_BACKOFF_MS` | 200 as the base of F-002's `calculateRetryDelay` (base × 2^attempt), so the waits are **400 and 800 ms**, jitter ±20% (test-only) | from OI-06 | IA-09 |
| `CON22_CALL_BUDGET_MS` | 12,000 (test-only): the budget of **one vendor call** with its retries; `receive` and `listHeldAside` also take no new lock after this long | from OI-06 | FR-005 |
| `CON22_BREAKER_THRESHOLD`, `CON22_BREAKER_OPEN_MS` | 5, 30,000 (**Proposal**) | from OI-06 | IA-10 |
| `CON22_REQUEST_LIMIT` | 20 per second (**Proposal**, test-only) | from OI-06 and the service's limits (NFR-PERF-10 headroom at F-036) | CF-07, NFR-002 |
| `CON22_MAX_MESSAGE_BYTES` | 1,024 | ≤ the tier's limit **[Confirm]** | R-06 |
| `CON22_MIN_TLS` | `TLSv1.2` | `TLSv1.2` or `TLSv1.3`; any `http:` address refused | NFR-001 |

Not settings (constants in code): `SYS020_APPROVED_DATA_CLASSES = []` (must equal the catalogue, T-DCF-02); the six event kinds; the record rule of §2. Factory options, never read from the environment: `testOnlyApprovedClasses` (simulated mode only, DEC-F040-06), `tokenSource(audience)` (required in sandbox mode, DEC-F040-14), `secrets`, `now` and `wait`; and, for the host or a test, `trustedCertificatePem` (the mock's certificate, so certificate checking stays on), `contractPath` and `onDiagnostic` (where §10's line goes; nothing is written without it).

The test-only values were accepted by the product owner on 8 December 2026 (DEC-F040-04); they are not values for SYS-020.

## 9. Messaging mock state and rules (`mocks/azure-integration/`)

State per run (in memory, F-002 run manager): entities of §4 with their messages (each with its own `SequenceNumber`) and states; the duplicate-detection record per queue, topic and held-aside queue (`MessageId` → first send time, window 10 minutes **[Confirm]**); accepted workflow tracking ids → run reference; the known workflow names (`srih-sim-event-relay`); the maximum delivery counts of §4.1; the request log (MSG-09). Reset returns all of it to the seed (SIM-MCK-06).

**Seed load** (not a send): messages go to the queue or the topic (and so the subscription) by `entityRole` in `messageId` order, and their ids **are** entered in the duplicate-detection record, as if just sent. The queue then reads `MSG-0001`, the malformed fixture, `MSG-0003` …, and last the duplicate fixture: a second stored copy of `MSG-0001` with its own `SequenceNumber`, placed **bypassing** duplicate detection (a send could not store it, in the mock or in the real service). In a sandbox with detection on, a person's second send keeps one copy; the expected result there is `received_once`.

**Test controls** (functions on the mock object, for tests only; no HTTP route, no setting): `emptyRun(runId)` (no messages and no detection record); `forceReply(runId, { operationId, status, skip, times })` (answers the named operation with 400, 403, 404, 410, 500, 502, 503 or 504 without acting; `skip` lets earlier calls through); `requestLog(runId)`; the maximum delivery counts of the queue, the subscription and the held-aside queue, as creation options (defaults 10, 10 and 2,000).

| Rule | Statement |
|---|---|
| MSG-01 | Accepts only a token of the identity mock with `idtyp: app`, `appid` = CON-22's client id and the route's audience (`https://servicebus.azure.net` on messaging routes, `https://logic.azure.com` on the workflow route). No token, a real token, an expired token, a user's or probe user's token, **CON-01's directory token** and a **wrong audience** → 401 (Q4, FR-021, ADR-F040-04). |
| MSG-02 | Duplicate detection by `MessageId` per entity within the window: a repeat send → 201, not stored again, request log outcome `duplicate`. |
| MSG-03 | Peek-Lock locks the oldest `available` message, raises `DeliveryCount`, returns a new `LockToken` and `LockedUntilUtc`; a locked message is never given to a second receive; empty → 204. |
| MSG-04 | Unlock (or lock expiry) → `available`, except that a message whose `DeliveryCount` has reached its entity's maximum moves at once to the dead-letter sub-queue with `MaxDeliveryCountExceeded` (§4.1) **[Confirm]**. |
| MSG-05 | Delete or Unlock with an unknown or expired lock → 410. |
| MSG-06 | Body over 256 KB → 413; unknown entity → 404. The mock never parses a message body (the real service does not). |
| MSG-07 | Topic send copies the message to the subscription. |
| MSG-08 | Workflow trigger: known name → 202 with a new run reference; unknown → 404 `WorkflowNotFound`; repeated `x-ms-client-tracking-id` → 202 with the first run reference and `x-srih-duplicate: true`, no second run. |
| MSG-09 | The mock keeps its **own** request log for each run, with no entry cap: time, request id (`x-ms-client-request-id`), caller client id and audience, operation id, entity, message id, field names with their classes from the contract, outcome (`stored`, `duplicate`, `delivered`, `removed`, `unlocked`, `accepted`, `empty`, or the refusing status). Never a body value or a token (FR-012, SIM-MCK-10). F-002's 100-entry log still receives its payload-free entry for the shared status view. |
| MSG-10 | At load, refuses a seed that does not fit `messaging-seed.schema.json`, is of another pack version (SYN-SEED-04), or holds an item that is not hub-wide at General or Sensitive (FR-009). |
| MSG-11 | Slow mode acts at once (a send is stored when it arrives) and delays the reply 10 s: no mock-only drop (FR-018, CF-13). |
| MSG-12 | Status view (F-002 `createMockRunStatus` plus `statusView(runId)`): message ids, event kinds, entity, held-aside reasons, counts; marker `SIMULATED DATA`; no scope, sensitivity or person field shown (P-01 of the mock). |

Fault modes (F-002 `FaultMode`, switched by the scenario engine through `PUT /v1/mock-runs/{runId}/fault`): `down` → 503 on every operation; `slow` → MSG-11; `throttled` → 429 with `Retry-After: 30` (F-002 default, **Observed** `mocks/shared/fault-modes.ts`); `bad_data` → a Peek-Lock reply whose `BrokerProperties` header is not valid JSON (nothing is locked), and a workflow reply without a run reference; `duplicate` → each message delivered by a Peek-Lock while the mode is on gets one **second stored copy** at the end of the same entity, with the same `MessageId` and body and its own `SequenceNumber` (a copy is not copied again).

## 10. Diagnostic (payload-free, CF-11)

Per operation: target `SYS-020`, operation, outcome or category, reason, duration, retry count, request id, counts (received, duplicates, malformed, invalid replies, held-aside listed and unlisted), and the names of fields dropped. Never a body value, a token, a lock token or a message identifier.

## Sources used

As `plan.md`.
