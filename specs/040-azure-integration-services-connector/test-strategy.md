# Test strategy (D07): Azure Integration Services Connector (F-040)

**Ready for review (G3).** Every test is written first and run to fail before its code (P10), in simulated mode, with synthetic data, offline. Tests that reach the messaging mock do so through the started system (`startSystem()`, F-013 `tests/helpers/started-system.ts`) or through the mock built by the same part, so they prove "served when started". Expected values come from the answer key (`createSys020AnswerKeyEntries`), the seed, or the contract, never from what the code returns. While OI-04 is open, every test that needs an approved data class passes `testOnlyApprovedClasses: ["general"]` to the factory (DEC-F040-06); no catalogue entry is changed. Test-only limits are those of `data-model.md` §8 (**Proposal**, OI-06).

Suites: **unit** `tests/unit/con-22-*.test.ts`, **contract** `tests/contract/con-22-*.test.ts`, **integration** `tests/integration/con-22-*.test.ts`, **security** `tests/security/con-22-*.test.ts`, **seed** `tests/unit/messaging-seed*.test.ts`. No load, soak or capacity run is part of this feature; the NFR-PERF-10 headroom measure is F-036's (Q7).

## Tests

| ID | Suite | What the caller observes (pass) | Fails when |
|---|---|---|---|
| T-OPS-01 | unit | `capabilities()` = exactly `publishToQueue`, `publishToTopic`, `receive`, `settle`, `listHeldAside`, `startWorkflow`, `health`, `capabilities` | any other or missing operation |
| T-ID-01 | security | Every mock request-log entry of a run shows the hub's service identity (`idtyp: app`, hub client id); the port has no token or user parameter | any call under another identity |
| T-PUB-01 | integration | Seeded queue message published → `published` with its `messageId`; one `receive` from `queue` returns it once with the same six fields | not received, received twice, a field differs |
| T-PUB-02 | integration | Seeded topic message published → one `receive` from `subscription` returns it once | as above |
| T-REC-01 | integration | All seeded messages received; each `messageId` appears in `messages` exactly once across the run (SC-001, answer key `received_once`) | any count ≠ 1 |
| T-REC-02 | integration | A message settled `done` is not returned by any later receive in the run (answer key `not_received_again_after_done`) | returned again |
| T-REC-03 | integration | Receive from an empty queue → success with empty `messages`, `duplicates`, `malformed`; one mock call | error, or more than one call |
| T-DUP-01 | integration | (a) Duplicate fixture and (b) the mock in `duplicate` mode → the message once in `messages`, its id in `duplicates`; (c) publish the same `messageId` twice → mock log second outcome `duplicate`, one copy received (SC-002, answer key) | given twice |
| T-MAL-01 | integration | Malformed fixture → listed in `malformed` with `heldAside: true`; `listHeldAside` shows it with `malformed` from `held_aside_queue`; the next queue message is in the same `ReceiveOutcome`. Unit with a stub client failing the forward → `heldAside: false`, original given back (Unlock), not deleted (SC-002) | lost, deleted, receive stops |
| T-HELD-01 | integration | Give `MSG-0002` back until its delivery count passes `MaxDeliveryCount` (10) → not delivered again; `listHeldAside` shows it `too_many_deliveries` from `queue` | delivered again, or not listed |
| T-HELD-02 | integration | `listHeldAside` twice → same items; mock log shows only Peek-Lock and Unlock, no Delete and no send | deleted or resent |
| T-FLT-01 | integration | `slow` mode, attempt limit 3,000 ms: publish ends `timeout` with reason `outcome_unknown` after 3 attempts, never `published` for a message the mock does not hold; after the fault is switched off, publishing again with the same `messageId` → mock holds exactly one copy (SC-003) | `published` without a copy; two copies |
| T-FLT-02 | integration + unit | `throttled` mode (Retry-After 30 s > 12,000 ms budget) → `throttled` at once, one mock call. Unit with a stub giving `Retry-After: 1` then 201 → second attempt ≥ 1,000 ms after the first, `published`, one copy; the HTTP-date form gives the same | retried sooner; retried when the wait exceeds the budget |
| T-FLT-03 | integration + unit | `down` mode → `unavailable` after 3 attempts; after 5 such operations the breaker opens: the next call → `unavailable` (`circuit_open`) with 0 mock calls; after the open period (test 1,000 ms) a success closes it. Unit: `bad_data`, `forbidden`, `not_found`, `conflict` results do not count toward opening | a call while open; non-retryable failures counted |
| T-FLT-04 | unit + integration | Mock answering 400 → `bad_data`, 403 → `forbidden`, each with exactly one mock call (Story 2 scenario 6); stub 404, 410, 413, 500, connection refused → one call each, no retry; stub 502, 503, 504 → retried to the cap | any retry of a non-retryable reply |
| T-FLT-05 | integration | `bad_data` mode on receive → that reply `bad_data`, reported; the receive goes on (Story 2 scenario 7) | crash or stop |
| T-FLT-06 | unit | After every fault test, a following unrelated publish produces exactly its own one mock call, and the connector's diagnostics expose no message content or id list; the connector module defines no message store (CF-04) | any extra send; any kept message |
| T-WFL-01 | integration | Known listed workflow → `WorkflowAccepted` with the mock's run reference, one run; listed but unknown to the mock → `not_found`, no run; not listed → `forbidden` (`workflow_not_enabled`), 0 mock calls; same `messageId` twice → `duplicate: true`, first run reference, one run | second run; call for an unlisted name |
| T-WFL-02 | unit | Every workflow name in a non-simulated environment profile is a row of ADR-F040-03; today the sandbox list is empty | an unlisted name enabled |
| T-DCF-01 | contract | Loading the contract: every property and parameter has `x-data-class`; a copy with one removed fails the load | a property without a class loads |
| T-DCF-02 | unit | `SYS020_APPROVED_DATA_CLASSES` equals SYS-020's `data_classes` in the catalogue (both `[]` today) | they differ |
| T-DCF-03 | integration + security | Catalogue as it stands: `publishToQueue`, `publishToTopic`, `startWorkflow` → `forbidden` (`no_approved_data_class: SYS-020`), mock request log empty (SC-004); `testOnlyApprovedClasses` with mode `sandbox` → factory refuses; the environment entry of `index.ts` never passes it | any call reaches the mock; override accepted outside simulated mode |
| T-DCF-04 | integration | With `["general"]` approved, a message carrying planted `restricted`, `opinion` and `prohibited` fields → the mock receives exactly the six message fields; the diagnostic names the dropped fields with no value; with a required field's class not approved → `forbidden` (`required_field_not_approved`), nothing sent | a planted field arrives; a value logged |
| T-MODE-01 | unit | `CON22_MODE=live` in every simulation environment → refused, connector stays in its mode (SC-005) | accepted |
| T-MODE-02 | unit | Sandbox settings with all conditions met → the same package builds a connector aimed at the sandbox addresses (no call made); only settings changed | code path differs |
| T-MODE-03 | unit | Sandbox refused, naming each missing condition, when `CON22_PROCESSING_LOCATION` is empty, `<Australian region>`, or not one of the four Australian regions; `CON22_PERMISSION_APPROVED` ≠ `true`; `CON22_LIMITS_APPROVED` ≠ `true` (SC-005) | enabled |
| T-TLS-01 | unit | An `http:` address or `CON22_MIN_TLS` below `TLSv1.2` → refused at build | accepted |
| T-LIM-01 | integration | 40 publishes in one burst with limit 20 per second → mock log never shows more than 20 in any one-second window; all 40 published | more than the limit reach the mock |
| T-MAP-01 | unit | Every `HubEventMessage` field maps to one service field and back with no loss; a field with no mapping fails the test | loss or unmapped field |
| T-SIZE-01 | unit | Message body over 1,024 bytes → `bad_data` (`message_too_large`), 0 calls | sent |
| T-KIND-01 | unit | An event kind outside §3 (e.g. `review_overdue`) → `bad_data` (`event_kind_not_allowed`), 0 calls | sent |
| T-CTR-01 | contract | Every mock reply in the suites validates against the contract (no undeclared property except in `BrokerPropertiesReceived`) | any invalid reply |
| T-CTR-02 | contract | A copy of the contract with `eventKind` renamed → the connector's contract test and the mock's start-up check both fail (Story 6 scenario 8) | either passes |
| T-RID-01 | integration | Every call of a run carries the caller's request id; the mock's request log holds the same id with every field name it received (SC-009) | missing or different id |
| T-OUT-01 | unit | The connector builds addresses only from the four entity settings and the enabled workflows; any other entity → `forbidden` (`entity_not_in_settings`); no operational technology, energy-market or customer address exists in code or settings (FR-017) | any other target |
| T-MCK-01 | integration | `startSystem()` (as `npm run start:local`) with no network → `messaging-mock` part ready, holding the seed, within 5 minutes (SC-008); the generic `mock-SYS-020` readiness part no longer exists | not ready, or both parts start |
| T-MCK-02 | security | No token, a real-issuer token, an expired token, a seeded user's token and a retail-side probe user's token → 401; the hub service token → accepted (SC-010) | any refused token accepted |
| T-MCK-03 | contract | `/_srih/description` states mock version, copied interface versions, rules MSG-01 to MSG-12, `MaxDeliveryCount` default 10, the left-out list | any missing |
| T-MCK-04 | integration | After publishes, receives, settles and held-aside moves, reset → state equals the seed | differs |
| T-MCK-05 | integration | Status view shows message ids, event kinds, entity, held-aside reasons, and the `SIMULATED DATA` marker on every opening; no scope, sensitivity or person field (SC-012) | marker missing |
| T-MCK-06 | integration | Each of the five fault modes, switched by the scenario engine, stays on until switched off | stops early or does not start |
| T-MCK-07 | integration | In `slow` mode a send the mock accepted is stored (no drop) | dropped |
| T-MCK-08 | unit | A seed of another pack version → mock refuses to start; a seed item outside Network General/Sensitive → refused | accepted |
| T-MCK-09 | security | Mock and connector in separate folders; product code never imports `mocks/` (dependency rule); the mock is not in the deployment inventory (F-011 templates) | any breach |
| T-SEED-01 | seed | `sys-020.json`: 95 to 105 messages; exactly one duplicate and one malformed fixture; 100% Network at General or Sensitive; 100% kinds of §3; ≥ 1 `commitment_overdue` (FR-025, SC-006) | any count outside |
| T-SEED-02 | seed | Every item's access fields equal its pack record's; no item holds a title, text, name, opinion, restricted or prohibited content (FR-026) | any mismatch or content |
| T-SEED-03 | seed | Every message is a pack item of kind `hub-event-message` about an existing pack record; real-interface form and mock-seed form hold the same content and expected result (SYN-CHK-16) | any orphan or difference |
| T-SEED-04 | seed + integration | Offsets re-based to the simulation's now when the mock starts | not re-based |
| T-SEED-05 | seed | All 25 seeds record pack `2.11.0` (or the minor above the base T001 reads), were re-derived by `npm run generate` (`npm run reconcile` clean), and every existing mock start-up test passes (SC-011) | any seed on the old version |
| T-SEED-06 | seed | The builder fails, naming the item, on a record outside the seed-only rule, a record not in the pack, or a person event kind | it builds |
| T-KEY-01 | seed | Every seed item has an answer-key entry naming `SYS-020`, its entity role and each test with its expected result; the two fixtures' entries say what Story 5 scenarios 2 and 3 say (SC-007) | missing or wrong |
| T-KEY-02 | security | Neither the hub's code nor the mock opens any file under `data/synthetic/answer-key/` (file-access guard, as F-019 T-KEY-03) | any read |
| T-OFF-01 | integration | The F-040 suites pass with outbound network blocked (NFR-003) | any network need |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-PUB-01, T-PUB-02, T-REC-01, T-REC-02 |
| SC-002 | T-DUP-01, T-MAL-01 |
| SC-003 | T-FLT-01 to T-FLT-06, T-MCK-07 |
| SC-004 | T-DCF-03, T-DCF-04 |
| SC-005 | T-MODE-01, T-MODE-03 |
| SC-006 | T-SEED-01, T-SEED-02 |
| SC-007 | T-KEY-01 |
| SC-008 | T-MCK-01 |
| SC-009 | T-RID-01 |
| SC-010 | T-MCK-02, T-ID-01 |
| SC-011 | T-SEED-05 |
| SC-012 | T-MCK-05 |

## By a person (sandbox; not evidence until run)

| ID | Who | What | Pass |
|---|---|---|---|
| T-SBX-00 | Person running the sandbox; security lead | Before the first sandbox run: region recorded (OI-03), permission approved (OI-02), OI-06 values set and `CON22_LIMITS_APPROVED` true, entities created with duplicate detection on and the held-aside queue's `MaxDeliveryCount` high, every [Confirm] fact checked (DEC-F040-09), each flag recorded with who set it | all recorded |
| T-SBX-01 | Person running the sandbox | The same contract tests in sandbox mode; any difference fixes the mock (CF-22) | same results |

## Sources used

As `plan.md`.
