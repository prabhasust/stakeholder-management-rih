# Test strategy (D07): Azure Integration Services Connector (F-040)

**Ready for review (G3).** Every test is written first and run to fail before its code (P10), in simulated mode, with synthetic data, offline. Tests that reach the messaging mock do so through the started system (`startSystem()`, F-013 `tests/helpers/started-system.ts`) or through the mock built by the same part, so they prove "served when started". Expected values come from the answer key (`createSys020AnswerKeyEntries`), the seed, or the contract, never from what the code returns. Until the catalogue records a class, every test that needs one passes `testOnlyApprovedClasses: ["general"]` to the factory (DEC-F040-06); no catalogue entry is changed. Test-only limits are those of `data-model.md` §8 (DEC-F040-04). "Mock log" means the mock's own per-run log (MSG-09); "forced reply", "empty run" are the test controls of `data-model.md` §9.

Suites: **unit** `tests/unit/con-22-*.test.ts`, **contract** `tests/contract/con-22-*.test.ts`, **integration** `tests/integration/con-22-*.test.ts`, **security** `tests/security/con-22-*.test.ts`, **seed** `tests/unit/messaging-seed*.test.ts`. No load, soak or capacity run is part of this feature; the NFR-PERF-10 headroom measure is F-036's (Q7).

## Tests

| ID | Suite | What the caller observes (pass) | Fails when |
|---|---|---|---|
| T-OPS-01 | unit | `capabilities()` = exactly `publishToQueue`, `publishToTopic`, `receive`, `settle`, `listHeldAside`, `startWorkflow`, `health`, `capabilities` | any other or missing operation |
| T-ID-01 | security | Every mock-log entry of a run shows CON-22's client id and the route's audience; the port has no token or user parameter | any call under another identity or audience |
| T-ID-02 | security | Identity mock: CON-22's client gets an app token for each of its two audiences with no `roles` and no `scp`; another scope → 400 `invalid_scope`; a wrong credential → 401; CON-01's client still gets only its Graph token; the Graph routes answer 403 to CON-22's token | any extra role, audience or access |
| T-PUB-01 | integration | **Empty run**: each seeded queue message published → `published`, mock log `stored` and the queue count rises by one; `receive` returns each once with the same six fields | nothing stored by the publish, received twice, a field differs |
| T-PUB-02 | integration | **Empty run**: each seeded topic message published → mock log `stored`; `receive` from `subscription` returns each once | as above |
| T-REC-01 | integration | All seeded messages received; each `messageId` appears in `messages` exactly once across the run (SC-001, answer key `received_once`) | any count ≠ 1 |
| T-REC-02 | integration | A message settled `done` is not returned by any later receive in the run (answer key `not_received_again_after_done`) | returned again |
| T-REC-03 | integration | Receive from an empty queue → success with empty lists, `invalidReplies: 0`; one mock call | error, or more than one call |
| T-REC-04 | integration | **Fault on the second call**: forced 503 on `peekLockFromQueue` with `skip: 1` for the whole retry cap → success with the first message and its lock token and `interruptedBy: unavailable`; `settle(done)` on it succeeds. Same with 503 on the first call → a failure result. Forced 503 on the duplicate's delete → `removed: false`, the first copy still returned | lock tokens or reports lost; success claimed with nothing |
| T-RET-01 | unit | Delete: first attempt gets no reply, retry 410 before `lockedUntil` → `done`; after `lockedUntil` → `timeout` (`outcome_unknown`); 410 on a first attempt or after 503 → `conflict` (`lock_lost`). Same for Unlock | `conflict` after an own success; success claimed without proof |
| T-DUP-01 | integration | (a) Duplicate fixture and (b) the mock in `duplicate` mode → the message once in `messages`, the copy (another `sequenceNumber`) in `duplicates` with `removed: true`; (c) publish the same `messageId` twice → mock log second outcome `duplicate`, one copy received (SC-002, answer key) | given twice |
| T-DUP-02 | integration | After a duplicate was removed, `settle(done)` on the first copy → success, and nothing with that id is ever received again | first copy gone or lock dead |
| T-DUP-03 | integration | After a duplicate was removed, `settle(give_back)` on the first copy → success, and the next receive returns it (same `sequenceNumber`) | the message is lost |
| T-DUP-04 | integration | Receive two, finish one, give the other back, receive with `alreadyReceived` = [finished id] → the given-back message is delivered again, not reported as duplicate | deleted or reported duplicate |
| T-DUP-05 | integration + unit | With `inHand` = [(id, n)]: a copy with another `sequenceNumber` is removed and reported; a redelivery with `n` (lock expired) is returned in `messages` and not deleted; one `messageId` published to both the queue and the topic is received once from each source, with each source's own lists | redelivery deleted, or copy given |
| T-MAL-01 | integration + unit | Test-only class: malformed fixture → `malformed` with `heldAside: true`; mock log shows a send of `HELD-Q-<n>` with the original id, then the delete; `listHeldAside` shows `MSG-FAULT-MALFORMED`, `malformed`, `held_aside_queue`; `MSG-0003` is in the same `ReceiveOutcome`. Stub failing the forward → `heldAside: false`, original unlocked after the loop, not deleted. Two malformed messages with one foreign id → two stored held-aside copies; one with no id → reported as `HELD-…`; a valid body under a `MessageId` that is not a hub identifier → `malformed`, not in `messages` (SC-002) | lost, deleted, receive stops |
| T-MAL-02 | integration | **Catalogue as it stands**: malformed fixture → `heldAside: false`; mock log shows no send of any kind; in the first call `MSG-0003` is in the same outcome; it is delivered no more than once in any one call; after the tenth receive call it is listed `too_many_deliveries` from `queue` | anything sent; received twice in one call; lost |
| T-HELD-01 | integration | Give `MSG-0003` back ten times → not delivered again; `listHeldAside` shows it `too_many_deliveries` from `queue` | delivered again, or not listed |
| T-HELD-02 | integration | **Three** held-aside items from different sources, two of them in one source → `listHeldAside` returns all three; listed **twelve** times, the same three each time; mock log shows every Peek-Lock before the first Unlock, no Delete, no send. With the held-aside maximum set to 3 at creation, the item moves to that queue's sub-queue and is still listed `malformed`. `maxItems: 2` → two items, `truncated: true` | an item hidden, lost, deleted or resent |
| T-FLT-01 | integration | `slow` mode, attempt limit 3,000 ms: publish ends `timeout` with reason `outcome_unknown` after 3 attempts, never `published` for a message the mock does not hold; after the fault is switched off, publishing again with the same `messageId` → mock holds exactly one copy (SC-003) | `published` without a copy; two copies |
| T-FLT-02 | integration + unit | `throttled` mode (Retry-After 30 s > 12,000 ms budget) → `throttled` at once, one mock call. Unit with a stub giving `Retry-After: 1` then 201 → second attempt ≥ 1,000 ms after the first, `published`, one copy; the HTTP-date form gives the same | retried sooner; retried when the wait exceeds the budget |
| T-FLT-03 | integration + unit | `down` mode → `unavailable` after 3 attempts; after 5 such operations the breaker opens: the next call → `unavailable` (`circuit_open`) with 0 mock calls; after the open period (test 1,000 ms) a success closes it. Unit: five receives that each end with `interruptedBy: unavailable` also open it; `bad_data`, `forbidden`, `not_found`, `conflict` results do not count toward opening | a call while open; non-retryable failures counted |
| T-FLT-04 | unit + integration | Forced reply 400 to a valid publish → `bad_data`; 403 → `forbidden`; each with exactly one mock-log entry (Story 2 scenario 6). Stub 404, 410, 413, 500, an undeclared status, connection refused → one call each, no retry; 502, 503, 504 → retried to the cap with waits of 400 and 800 ms (±20%) | any retry of a non-retryable reply; other waits |
| T-FLT-05 | integration | `bad_data` mode on receive with `maxMessages: 3` → success, `invalidReplies: 3`, no message lost; mode off → messages received (Story 2 scenario 7) | crash or stop |
| T-FLT-06 | unit | After every fault test, a following unrelated publish produces exactly its own one mock call, and the connector's diagnostics expose no message content or id list; the connector module defines no message store (CF-04) | any extra send; any kept message |
| T-WFL-01 | integration | Known listed workflow → `WorkflowAccepted` with the mock's run reference, one run; listed but unknown to the mock → `not_found`, no run; not listed → `forbidden` (`workflow_not_enabled`), 0 mock calls; same `messageId` twice → `duplicate: true`, first run reference, one run | second run; call for an unlisted name |
| T-WFL-02 | unit | Every workflow name in a non-simulated environment profile is a row of ADR-F040-03; today the sandbox list is empty | an unlisted name enabled |
| T-DCF-01 | contract | Loading the contract: every property and parameter has `x-data-class`; a copy with one removed fails the load | a property without a class loads |
| T-DCF-02 | unit | `SYS020_APPROVED_DATA_CLASSES` equals SYS-020's `data_classes` in the catalogue (both `[]` today) | they differ |
| T-DCF-03 | integration + security | Catalogue as it stands: `publishToQueue`, `publishToTopic`, `startWorkflow` → `forbidden` (`no_approved_data_class: SYS-020`), mock request log empty (SC-004); `testOnlyApprovedClasses` with mode `sandbox` → factory refuses; the environment entry of `index.ts` never passes it | any call reaches the mock; override accepted outside simulated mode |
| T-DCF-04 | integration | With `["general"]` approved, a message carrying planted `restricted`, `opinion` and `prohibited` fields → the mock receives exactly the six message fields; the diagnostic names the dropped fields with no value; with a required field's class not approved → `forbidden` (`required_field_not_approved`), nothing sent | a planted field arrives; a value logged |
| T-MODE-01 | unit | `CON22_MODE=live` in every simulation environment → refused, connector stays in its mode (SC-005) | accepted |
| T-MODE-02 | unit | Sandbox settings with all conditions met and a stub `tokenSource` → the same package builds a connector aimed at the sandbox addresses (no call made) | code path differs |
| T-MODE-03 | unit | Sandbox refused, naming each missing condition, when `CON22_PROCESSING_LOCATION` is empty, `<Australian region>`, or not one of the four Australian regions; `CON22_PERMISSION_APPROVED` ≠ `true`; `CON22_LIMITS_APPROVED` ≠ `true`; no `tokenSource`; a sandbox host without the required suffix. **Simulated** refused when `CON22_SIMULATED_URL` or `CON22_TOKEN_URL` is not loopback (`https://example.invalid`, `https://127.0.0.1.example.invalid`) (SC-005) | enabled |
| T-TLS-01 | unit | An `http:` address or `CON22_MIN_TLS` below `TLSv1.2` → refused at build | accepted |
| T-LIM-01 | unit + integration | Fixed window as built, with injected `now` and `wait` and a stub client: of 40 publishes in a burst at limit 20/s, 20 calls are made before the clock reaches 1,000 ms and 20 after; no window of the limiter holds more than 20; a wait longer than the budget → `throttled` with no call. Integration: all 40 (fresh ids) published, 40 `stored` entries. No claim is made about a sliding window | more than 20 in one limiter window |
| T-LIM-02 | unit | `createRequestRateLimiter({requests: 20, unit: "second"})` builds with no data classes and refuses 0 or an unknown unit; `createTargetRateLimiter` with `approvedDataClasses: []` still throws; the CON-22 factory builds with the catalogue as it stands | factory fails, or a class list is invented |
| T-MAP-01 | unit | Every `HubEventMessage` field maps to one service field and back with no loss; a field with no mapping fails the test | loss or unmapped field |
| T-SIZE-01 | unit | Message body over 1,024 bytes → `bad_data` (`message_too_large`), 0 calls | sent |
| T-KIND-01 | unit | An event kind outside §3 (e.g. `review_overdue`) → `bad_data` (`event_kind_not_allowed`), 0 calls | sent |
| T-SCOPE-01 | security | Publish and workflow call with `scope` `network`, `retail-facing` or `network-and-retail-facing`, or `sensitivity: restricted` → `forbidden` (`record_scope_not_allowed`), 0 calls, even with the test-only class (FR-009) | sent |
| T-CTR-01 | contract | Every mock reply in the suites validates against the contract (no undeclared property except in `BrokerPropertiesReceived`) | any invalid reply |
| T-CTR-02 | contract | A copy of the contract with `eventKind` renamed → the connector's contract test and the mock's start-up check both fail (Story 6 scenario 8) | either passes |
| T-PAR-01 | contract | The same suite, through the eight port operations only, against the mocks (simulated) or a person's sandbox: publish and receive once with the same six fields, done not returned, repeat received once, give back then held aside, planted field dropped, workflow accepted, unlisted and ring-fenced refused, request id echoed. The output states the target; a missing precondition fails its cases by name | a case fails or is skipped; the target is not stated; a sandbox run falls back to the mocks |
| T-RID-01 | integration | Every call of a run carries the caller's request id; the mock log holds the same id with every field name it received and no body value or token (SC-009) | missing or different id; a value logged |
| T-OUT-01 | unit | The connector builds addresses only from the four entity settings and the enabled workflows; any other entity → `forbidden` (`entity_not_in_settings`); no operational technology, energy-market or customer address exists in code or settings (FR-017) | any other target |
| T-MCK-01 | integration | `startSystem()` (as `npm run start:local`) with no network → `messaging-mock` part ready, holding the seed, within 5 minutes (SC-008); the generic `mock-SYS-020` readiness part no longer exists | not ready, or both parts start |
| T-MCK-02 | security | No token, a real-issuer token, an expired token, a seeded user's token, a retail-side probe user's token, **CON-01's directory token** and CON-22's token for the **wrong audience** (messaging token on the workflow route and the reverse) → 401; the right CON-22 token → accepted (SC-010) | any refused token accepted |
| T-MCK-03 | contract | `/_srih/description` states mock version, copied interface versions, rules MSG-01 to MSG-12, the maximum delivery count per entity, the left-out list | any missing |
| T-MCK-04 | integration | After publishes, receives, settles and held-aside moves, reset → state equals the seed | differs |
| T-MCK-05 | integration | Status view shows message ids, event kinds, entity, held-aside reasons, and the `SIMULATED DATA` marker on every opening; no scope, sensitivity or person field (SC-012) | marker missing |
| T-MCK-06 | integration | Each of the five fault modes, switched by the scenario engine, stays on until switched off | stops early or does not start |
| T-MCK-07 | integration | In `slow` mode a send the mock accepted is stored (no drop) | dropped |
| T-MCK-08 | unit | A seed of another pack version, a seed item not hub-wide General or Sensitive, and today's two-fixture `sys-020.json` → mock refuses to start | accepted |
| T-MCK-09 | security | Mock and connector in separate folders; product code never imports `mocks/` (dependency rule); the mock is not in the deployment inventory (F-011 templates) | any breach |
| T-SEED-01 | seed | `sys-020.json`: exactly 18 messages (6, 6, 2, 1, 1, 2 by kind in §3 order, so commitments, positions and risks all present); exactly one duplicate and one malformed fixture; 100% hub-wide General or Sensitive; offsets from −1,051,200 to 0 (FR-025, SC-006) | any count differs |
| T-SEED-07 | seed | The SYN §9 volumes and every other seed's records equal those before the change (`npm run reconcile` clean; record-by-record comparison apart from `packVersion`); no `hub-event-record` appears in the records seed or any answer about it | an existing record or count changes |
| T-SEED-02 | seed | Every item's access fields equal its pack record's; no item holds a title, text, name, opinion, restricted or prohibited content (FR-026) | any mismatch or content |
| T-SEED-03 | seed | Every message is a pack item of kind `hub-event-message` about an existing pack record; real-interface form and mock-seed form hold the same content and expected result (SYN-CHK-16) | any orphan or difference |
| T-SEED-04 | seed + integration | Minute offsets re-based with `rebaseSeedDates` to the run's start; no event time is later than it | not re-based, or a future time |
| T-SEED-05 | seed | All 25 seeds record the version in `config/pack.json`; re-derived by `npm run generate`; every existing mock start-up test passes (SC-011). That the version is above the base branch's at merge is checked by the reviewer at G5 from the version-raise commit, as a test cannot see the base branch | any seed on another version |
| T-SEED-06 | seed | The builder fails, naming the item, on a record outside the seed-only rule, a record not in the pack, or a person event kind | it builds |
| T-KEY-01 | seed | Every seed item has an answer-key entry naming `SYS-020`, its entity role and each test with its expected result; the two fixtures' entries say what Story 5 scenarios 2 and 3 say (SC-007) | missing or wrong |
| T-KEY-02 | security | Neither the hub's code nor the mock opens any file under `data/synthetic/answer-key/` (file-access guard, as F-019 T-KEY-03) | any read |
| T-OFF-01 | integration | The F-040 suites pass with outbound network blocked (NFR-003) | any network need |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-PUB-01, T-PUB-02, T-REC-01, T-REC-02 |
| SC-002 | T-DUP-01 to T-DUP-05, T-MAL-01, T-MAL-02 |
| SC-003 | T-FLT-01 to T-FLT-06, T-REC-04, T-RET-01, T-MCK-07 |
| SC-004 | T-DCF-03, T-DCF-04, T-MAL-02 |
| SC-005 | T-MODE-01, T-MODE-03 |
| SC-006 | T-SEED-01, T-SEED-02, T-SEED-07 |
| SC-007 | T-KEY-01 |
| SC-008 | T-MCK-01 |
| SC-009 | T-RID-01 |
| SC-010 | T-MCK-02, T-ID-01, T-ID-02 |
| SC-011 | T-SEED-05 |
| SC-012 | T-MCK-05 |

## By a person (sandbox; not evidence until run)

| ID | Who | What | Pass |
|---|---|---|---|
| T-SBX-00 | Person running the sandbox; security lead | Before the first sandbox run: region recorded (OI-03), permission approved (OI-02), OI-06 values set and `CON22_LIMITS_APPROVED` true, entities created with duplicate detection on and the held-aside queue's `MaxDeliveryCount` at 2,000, the catalogue recording `general` for SYS-020 (OI-04) if anything is to be sent, every [Confirm] fact checked (DEC-F040-09), each flag recorded with who set it | all recorded |
| T-SBX-01 | Person running the sandbox | The same contract tests in sandbox mode (T-PAR-01, `tests/contract/con-22-parity.test.ts`); any difference fixes the mock (CF-22) | same results |

## Sources used

As `plan.md`.
