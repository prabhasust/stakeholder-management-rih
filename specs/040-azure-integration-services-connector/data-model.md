# Data model (Phase 1): Azure Integration Services Connector (F-040)

**Ready for review (G3).** Labels as `plan.md`. One spelling per identifier across `plan.md`, this file, `contracts/` and the code: states, reasons, operation names and settings below are written exactly as the code will write them. No hub table, column or schema is added (F-040 changes no Dataverse schema).

## 1. Outcomes and error categories

**Source**: SIM-CON-04, CF-08, FR-006. The connector uses F-002's `SharedErrorCategory` (`connectors/shared/types.ts:4`, **Observed**) and adds none: `unauthorised`, `forbidden`, `not_found`, `conflict`, `throttled`, `unavailable`, `timeout`, `bad_data`, `duplicate`. The spec's plain words map as: "not signed in" = `unauthorised`, "not allowed" = `forbidden`, "not found" = `not_found`, "conflict" = `conflict`, "throttled" = `throttled`, "unavailable" = `unavailable`, "timed out" = `timeout`, "bad data" = `bad_data`, "duplicate" = `duplicate`.

Reasons carried on a failure (`ConnectorError.reason`, a fixed list): `no_approved_data_class: SYS-020`, `required_field_not_approved: <field>`, `workflow_not_enabled: <name>`, `entity_not_in_settings`, `message_too_large`, `event_kind_not_allowed`, `circuit_open`, `lock_lost`, `outcome_unknown` (on every `timeout` of a publish, settle or workflow call).

Success outcomes: `published` (publish), `done` and `give_back` (settle), `WorkflowAccepted` with `duplicate` true or false (workflow), `ReceiveOutcome` (receive), `HeldAsideItem[]` (list).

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

No title, free text, name or opinion field exists (FR-008). Body size ≤ 1,024 bytes (`CON22_MAX_MESSAGE_BYTES`).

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
| `held_aside_queue` | `CON22_HELD_ASIDE_QUEUE` | `srih-held-aside` | malformed messages forwarded by the connector (reason `malformed`) |
| dead-letter sub-queues | (of `queue` and `subscription`) | `<name>/$DeadLetterQueue` | messages the service held aside after too many deliveries |

The connector calls no other entity (FR-017; reason `entity_not_in_settings`).

### 4.1 Message states (the service's, copied by the mock)

| State | Entered when | Left when |
|---|---|---|
| `available` | sent (201), or given back (Unlock), or lock expired | locked by a receive |
| `locked` | Peek-Lock (201); `DeliveryCount` + 1 | Delete → `removed`; Unlock → `available`; lock expires (60 s **[Confirm]**) → `available` |
| `removed` | Delete (settled `done`) | never returned again (FR-003) |
| `held_aside` | `DeliveryCount` would pass `MaxDeliveryCount` (default 10 **[Confirm]**) → dead-letter sub-queue, `DeadLetterReason: MaxDeliveryCountExceeded`; or forwarded by the connector to `held_aside_queue` with `srih-held-reason: malformed` | not left: listed by `listHeldAside`, never deleted or resent by the connector |

`HeldAsideReason` mapping: a dead-letter item with `DeadLetterReason: MaxDeliveryCountExceeded` → `too_many_deliveries`; an item read from the held-aside queue with `srih-held-reason: malformed` → `malformed`. An item with any other reason is not listed and is counted in the diagnostic as `unlisted_held_aside`, so the connector never invents a reason. **Assumption** (most restrictive).

## 5. Mapping (`connectors/azure-integration/mapping.ts`, the one place; FR-015, CF-03)

| Hub field | Service field (send) | Service field (receive) |
|---|---|---|
| `messageId` | `BrokerProperties.MessageId` | `BrokerProperties.MessageId` |
| `eventKind`, `recordId`, `eventTime`, `scope`, `sensitivity` | JSON body, same names | JSON body, same names, validated against `HubEventMessageBody` |
| — | `BrokerProperties.ContentType = application/json` | `LockToken`, `DeliveryCount` → `ReceivedMessage.lockToken`, `.deliveryCount` |
| workflow call: all six | JSON body (`HubEventMessageWithId`); `messageId` also in `x-ms-client-tracking-id` | `x-ms-workflow-run-id` → `runReference` |

The data-class map for the filter is built from the contract's `x-data-class` values when the contract loads (as `connectors/record-store/mapping.ts` and F-019 do); a contract property without `x-data-class` fails the load (T-DCF-01). Round trip hub → service → hub is lossless (T-MAP-01). No semantics mapping specification exists for SYS-020 in `governance/semantics/` (**Observed**); this table is the only written mapping (gap noted for the semantics owner, OI-F040-07).

## 6. Messaging seed (`data/synthetic/seeds/sys-020.json`)

**Source**: FR-023 to FR-027, FR-009, FR-025; SYN-SEED-01 to SYN-SEED-05; Q6. Schema: `contracts/messaging-seed.schema.json`.

### 6.1 Pack item kind `hub-event-message` (new in pack 2.11.0)

Added by the new generator module `data/synthetic/messaging-events.ts`, routed to `sys-020` by `data/synthetic/config/seed-routing.json`. Fields: `itemId` (= `messageId`), `kind`, `eventKind`, `aboutItemId` (the pack record), `eventTimeOffsetMinutes`, `entityRole`, and the access fields copied from the record: `scope`, `sensitivity`, `responsiblePersonId`, `permittedViewers`.

### 6.2 Build rules (MSB; **Proposal**, DEC-F040-07)

| Rule | Statement |
|---|---|
| MSB-01 | Eligible records: pack items of kind `commitment`, `hub-commitment`, `position` (with its `position-version` items) and `risk`, with `scope: network` and `sensitivity` `general` or `sensitive` (FR-009 seed-only rule). Any other record offered to the builder fails the build naming the item. |
| MSB-02 | Commitment: `commitment_due_soon` at 7, 3 and 1 days before its due date, and `commitment_overdue` at 1, 7 and 14 days after it while not completed, each only if inside the pack timeline. |
| MSB-03 | Position: `position_submitted_for_approval` when a version is submitted; `position_approved` or `position_returned` when it is decided. |
| MSB-04 | Risk: `risk_escalated` at each rise of its escalation level on the timeline. |
| MSB-05 | Events are sorted by time, then record id; the first 100 are kept. Fewer than 95 → the build fails with the shortfall (R-10: Network commitments are then added to `local-generation-plan.json` in the same pack version). At least one `commitment_overdue` must be among them, or the build fails. |
| MSB-06 | `messageId` = `MSG-` + a zero-padded sequence (`MSG-0001` …); `entityRole` alternates `queue`, `topic` by sequence. |
| MSB-07 | Every item carries `scope`, `sensitivity`, `responsiblePersonId`, `permittedViewers` of its record (SYN-SEED-02); none holds a title, text, name or opinion (FR-008, FR-026). |
| MSB-08 | Fault fixtures: `FAULT-SYS-020-DUPLICATE` repeats `MSG-0001` (`duplicateOf`); `FAULT-SYS-020-MALFORMED` holds a body that is not valid JSON, with `messageId` `MSG-FAULT-MALFORMED`. Both keep the Network/General access fields they have today and gain real-interface forms (FR-027). They are left out of the 95-to-105 count. |
| MSB-09 | Event times are offsets from T in minutes; the mock re-bases them at start (`rebaseSeedDate`, F-002; SYN-SEED-03). |

Counts the seed test checks (T-SEED-01, FR-025): messages 95 to 105; fixtures exactly 1 duplicate and 1 malformed; 100% Network at General or Sensitive; 100% of kinds in §3; ≥ 1 `commitment_overdue`.

### 6.3 Seed-only rule while OI-05 is open

MSB-01's Network-only filter is one named constant, `SEED_ONLY_SCOPE_RULE` in `messaging-events.ts`, cited to FR-009 and OI-05, so the answer to OI-05 replaces one value and its test.

## 7. Answer-key entries (SYN-KEY-06; FR-028)

Schema: `contracts/messaging-answer-key.schema.json`. Produced by `createSys020AnswerKeyEntries` (new, in `data/synthetic/messaging-answer-key.ts`) and added to the generator's `answerKeyEntries` list beside F-008's SYS-010 entries (`generate-pack.ts:841`, **Observed**); fixtures added to `answer-key/faults.json`.

| Item | `expectedConnectorResults` |
|---|---|
| Ordinary message on the queue | `T-PUB-01`/`T-REC-01`: `received_once`; `T-REC-02`: `not_received_again_after_done` |
| Ordinary message on the topic | `T-PUB-02`/`T-REC-01`: `received_once` |
| `MSG-0002` (the given-back message) | `T-HELD-01`: `held_aside_too_many_deliveries` |
| `FAULT-SYS-020-DUPLICATE` | `T-DUP-01`: `given_once_second_reported_duplicate` |
| `FAULT-SYS-020-MALFORMED` | `T-MAL-01`: `rejected_bad_data_held_aside_malformed_connector_continues` |

## 8. Settings (`connectors/azure-integration/settings.ts` reads these and nothing else)

| Variable | Default (simulated) | Sandbox rule | Source |
|---|---|---|---|
| `CON22_MODE` | `simulated` | `live` refused everywhere (`selectConnectorMode`) | FR-010 |
| `CON22_SIMULATED_URL` | `https://127.0.0.1:3448` | not used | DEC-F040-08 |
| `CON22_SANDBOX_MESSAGING_URL`, `CON22_SANDBOX_WORKFLOW_URL` | none | required, https only | R-01 |
| `CON22_PROCESSING_LOCATION` | not read (simulated passes `Australia`) | one of `australiaeast`, `australiasoutheast`, `australiacentral`, `australiacentral2`; anything else, empty or `<…>` refuses sandbox | FR-011, Q8, OI-03 |
| `CON22_PERMISSION_APPROVED` | not read | must be `true` (security lead, OI-02) | FR-002 |
| `CON22_LIMITS_APPROVED` | not read | must be `true` (tech lead answered OI-06 and the values below are set from that answer) | Q7, DEC-F040-04 |
| `CON22_QUEUE`, `CON22_TOPIC`, `CON22_SUBSCRIPTION`, `CON22_HELD_ASIDE_QUEUE` | §4 names | required; `^[a-z0-9][a-z0-9-]{0,49}$` | FR-017 |
| `CON22_ENABLED_WORKFLOWS` | `srih-sim-event-relay` | only names approved in ADR-F040-03; empty until then | OI-01 |
| `CON22_ATTEMPT_TIMEOUT_MS` | 3,000 (**Proposal**, test-only) | from OI-06 | FR-005 |
| `CON22_ATTEMPT_CAP` | 3 (**Proposal**) | from OI-06 | FR-005 |
| `CON22_BACKOFF_MS` | 200, doubling, jitter ±20% (**Proposal**) | from OI-06 | IA-09 |
| `CON22_CALL_BUDGET_MS` | 12,000 (**Proposal**) | from OI-06 | FR-005 |
| `CON22_BREAKER_THRESHOLD`, `CON22_BREAKER_OPEN_MS` | 5, 30,000 (**Proposal**) | from OI-06 | IA-10 |
| `CON22_REQUEST_LIMIT` | 20 per second (**Proposal**, test-only) | from OI-06 and the service's limits (NFR-PERF-10 headroom at F-036) | CF-07, NFR-002 |
| `CON22_MAX_MESSAGE_BYTES` | 1,024 | ≤ the tier's limit **[Confirm]** | R-06 |
| `CON22_MIN_TLS` | `TLSv1.2` | `TLSv1.2` or `TLSv1.3`; any `http:` address refused | NFR-001 |

Not settings (constants in code): `SYS020_APPROVED_DATA_CLASSES = []` (must equal the catalogue, T-DCF-02); the six event kinds. `testOnlyApprovedClasses` is a factory option accepted only in simulated mode (DEC-F040-06).

## 9. Messaging mock state and rules (`mocks/azure-integration/`)

State per run (in memory, F-002 run manager): entities of §4 with their messages and states; the duplicate-detection record per entity (`MessageId` → first send time, window 10 minutes of simulated time **[Confirm]**); accepted workflow tracking ids → run reference; the known workflow names (`srih-sim-event-relay`); `MaxDeliveryCount` (default 10). Reset returns all of it to the seed (SIM-MCK-06).

| Rule | Statement |
|---|---|
| MSG-01 | Accepts only the hub's service token from the identity mock (`idtyp: app`, the hub's client id); no token, a real token, an expired token, a user token or a probe user's token → 401 (Q4, FR-021). |
| MSG-02 | Duplicate detection by `MessageId` per entity within the window: a repeat send → 201, not stored again, request log outcome `duplicate`. |
| MSG-03 | Peek-Lock locks one `available` message, raises `DeliveryCount`, returns a new `LockToken`; empty → 204. |
| MSG-04 | Unlock → `available`; a receive that would raise `DeliveryCount` past `MaxDeliveryCount` moves the message to the dead-letter sub-queue with `MaxDeliveryCountExceeded` instead. |
| MSG-05 | Delete or Unlock with an unknown or expired lock → 410. |
| MSG-06 | Body over 256 KB → 413; unknown entity → 404. The mock never parses a message body (the real service does not). |
| MSG-07 | Topic send copies the message to the subscription. |
| MSG-08 | Workflow trigger: known name → 202 with a new run reference; unknown → 404 `WorkflowNotFound`; repeated `x-ms-client-tracking-id` → 202 with the first run reference and `x-srih-duplicate: true`, no second run. |
| MSG-09 | Request log entry per call: request id (`x-ms-client-request-id`), operation id, entity, field names with their classes from the contract, outcome; never a body value (FR-012, SIM-MCK-10). |
| MSG-10 | At load, refuses a seed of another pack version (SYN-SEED-04) and any item outside the seed-only rule (FR-009). |
| MSG-11 | Slow mode delays every reply 10 s and then completes the operation (a send is stored): no mock-only drop (FR-018, CF-13). |
| MSG-12 | Status view (F-002 `createMockRunStatus` plus `statusView(runId)`): message ids, event kinds, entity, held-aside reasons, counts; marker `SIMULATED DATA`; no scope, sensitivity or person field shown (P-01 of the mock). |

Fault modes (F-002 `FaultMode`, switched by the scenario engine through `PUT /v1/mock-runs/{runId}/fault`): `down` → 503 on every operation; `slow` → MSG-11; `throttled` → 429 with `Retry-After: 30` (F-002 default, **Observed** `mocks/shared/fault-modes.ts`); `bad_data` → a Peek-Lock reply whose `BrokerProperties` header is not valid JSON, and a workflow reply without a run reference; `duplicate` → the next Peek-Lock returns the previously returned message again with the same `MessageId` and a new lock.

## 10. Diagnostic (payload-free, CF-11)

Per operation: target `SYS-020`, operation, outcome or category, reason, duration, retry count, request id, counts (received, duplicates, malformed, held-aside listed, fields dropped by name). Never a body value, a token or a lock token.

## Sources used

As `plan.md`.
