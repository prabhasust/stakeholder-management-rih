# Test strategy (D07): Public Feeds and Consultation Portal Connectors (F-037)

**Rules**: every test is written and seen to fail before its code (P10), and the failing run is recorded as Observed in `implementation-notes.md`. Synthetic data only. Tests assert what a caller observes: a value, a refusal or a log entry. Suites: `tests/unit/`, `tests/contract/`, `tests/integration/`, `tests/security/`; the mocks are reached through `startLocalSuite` (the one start command's helper) in at least T-STR-01, T-ACC-01, T-LDG-03, T-ENG-04 and T-RFP-01 (P10 served-when-started). Fault and wait tests use fake timers or the mocks' delay options where waits exceed 2 s. Expected results come from the answer key (FR-026). "Mock log" means the new mock's own per-run log (mock specifications), never F-002's capped log.

## Tests

| ID | Level | Requirement / scenario | What the caller observes (pass) |
|---|---|---|---|
| T-CTR-00 | contract | FR-019, P5 | Both OpenAPI files and both JSON schemas parse and compile with the pinned `yaml` and `ajv`; the seed schema accepts one good record of each kind and refuses each with an added field |
| T-CTR-01 | contract | FR-019, FR-022, US4-2 | Every mock reply in every test validates against the contract (a `bad_data` fault reply is asserted to fail it); connector and mock load the same file path |
| T-OPS-01 | unit | FR-006, FR-007, US3-3 | `capabilities()` equals the exact lists in the ports contract; the port objects have no other function |
| T-MAP-01 | unit | FR-019 | `mapping.ts` maps each contract field to the hub value and back with no loss |
| T-DIR-01 | integration | FR-001, US1-1, SC-001 | A people read for one organisation from a position returns exactly the answer-key changes after it, none before, with every field and a `nextPosition` |
| T-DIR-02 | integration | FR-001, FR-024, US1-2 | The seed's changes include each of the six kinds; a `role_change` at −5 days is returned as `role_change` |
| T-DIR-03 | integration | FR-007, US1-3, SC-003 | Every request the connector makes (recorded at its transport) goes to the source's address; the records mock's log, reset before the reads and holding under 100 entries after, has none from the connector |
| T-DIR-04 | integration | edge cases | Unknown organisation → empty page; departure with empty title returned as is; acting start and end of one person in one window, in time order |
| T-DIR-05 | integration | FR-004, US1-4 | With a `MOCK-TEST-PERSONA` credential the mode is set to `person_not_in_hub`: the extra change is returned unchanged; in `normal` mode it is not |
| T-DIR-06 | integration | FR-004, US1-5 | In `contradicts_confirmed_record` mode the change whose title differs from a verified records-seed person is returned unchanged |
| T-POL-01 | integration | FR-002, US2-1 | A policy read from between −60 and −20 days returns the −20 item and not the −60 item, with `nextPosition` |
| T-POL-02 | integration | FR-007, US2-5 | As T-DIR-03 for the policy and consultation reads |
| T-CNS-01 | integration | FR-003, US2-2 | Open read returns only consultations open at now; one closing at exactly now is not returned; each has questions and a paper reference with `fileType` `application/pdf` and no body |
| T-CNS-02 | integration | FR-003, FR-024, US2-3 | At T the B4 consultation is open (opens −243, closes +21); a policy read from before −243 returns it as `itemKind: consultation` with the same `itemId` |
| T-RCP-01 | integration | FR-005, US3-1 | Reading a seeded receipt returns `receiptId`, `lodgedAt`, `status`, `consultationItemId`, `consultationTitle` as in the answer key |
| T-RCP-02 | integration | FR-005, US3-2 | An unknown well-formed receipt → `not_found`; a malformed one → `bad_data` with no request in the mock log |
| T-LDG-01 | security | FR-006, US3-4 | A lodging with the CON-16 identity's token, and one with a `MOCK-TEST-PERSONA` token → 403 `hub_identity_lodging_refused`, each with a log entry holding the persona and 403; no submission is added |
| T-LDG-02 | integration | FR-020, US3-5 | A seeded hub user, with a credential issued on the run, lodges by hand → 201 with a new receipt, status `received`; CON-16 then reads it. The same `Idempotency-Key` again → the same receipt |
| T-LDG-03 | integration (start path) | FR-006, US3-7, SC-003 | One started system: play the three samples, lodge by hand, try a lodging as the CON-16 identity, read with CON-16. Across every portal run's log: accepted lodgings equal the submissions added (nothing dropped), each with origin `seeded_user` or `scenario_engine`; every lodging of origin `service_identity` is 403 |
| T-ENG-01 | integration | FR-021, US1-6 | Play `directory-change` in the local profile; CON-15, with the engine run's grant, returns the change when the run's time is at or after the step and not before. A `person` and item that differ, and a person outside the mapping → step `target-refused`, nothing added. The start command's run does not show the change |
| T-ENG-02 | integration | FR-021, US2-4 | Play `policy-publish`; CON-15 with the grant returns `PACK-ITEM-730003` from its step time with that `closesAt`; with the run's clock set after `closesAt` it leaves the open list |
| T-ENG-03 | integration | FR-021, US3-6 | Play `user-action`; the step is `played` for `sim.engager01`; CON-16 with the grant reads the new receipt. A cast person outside the mapping, and `MOCK-TEST-PERSONA` as actor → refused. The grant's credential appears in no run log or report, and another run's credential gets 401 or does not see the receipt |
| T-ENG-04 | integration (start path) | FR-021, US4-16, SC-008 | The three samples, played in the local profile as `npm run scenario:samples` plays them: each result is `pass`, 0 steps "target not present" |
| T-ENG-05 | integration | FR-021, US4-16, plan feedback 2 B5 | A step naming each new engine item (`PACK-ITEM-718001`, `730003`, `740003`) passes `validateScenario`; played in the local profile its outcome is `played` (not `target-error` or `target-refused`); the run log entry and the report event hold exactly that identifier in `itemIds`, and so does the run's engine-event receipt. A step naming the cast's placeholder `PACK-ITEM-020` against the feeds mock is `target-refused`. Fail: `schema-violation`, `unknown-item`, status 400, or an empty `itemIds` |
| T-STR-01 | integration (start path) | FR-022, US4-1, SC-005 | `npm run start:local` with no network: `public-feeds-mock` and `consultation-portal-mock` ready within 300,000 ms with seeds loaded |
| T-SEED-01 | unit | FR-025, US4-3, SC-006 | Each seed validates against `public-sources-seed.schema.json`; pack version recorded; every item has scope, sensitivity, responsible person, one viewer; a copy with one extra personal field (for example `homePhone`) in either form is refused |
| T-SEED-02 | integration | FR-025, US4-4 | A seed with another pack version is refused at run creation |
| T-SEED-03 | unit | FR-025, US4-5 | Every seed item is a pack item of the four kinds, plus exactly 2 fault fixtures; counts match the pack |
| T-SEED-04 | unit | FR-025, US4-6 | After rebasing, the B4 consultation closes 21 days after the run's T and is open at T |
| T-SEED-05 | unit | FR-025, US4-11 | For every item, `realInterfaceForm` and `mockSeedForm` hold the same content and expected result |
| T-SEED-06 | unit | FR-027, NFR-004, US4-14 | Pack version is the base minor + 1; every seed in `data/synthetic/seeds/` records it; two runs of `npm run generate` give identical hashes; every existing mock starts on its re-derived seed |
| T-SEED-07 | unit | FR-024, US4-12, SC-006 | Counts of `servedFrom: seed` items meet every minimum in data-model §4; a seed one short fails the test |
| T-SEED-08 | unit | FR-027, US4-13 | Every new item passes F-003's safety checks: screened cast people only, `gov-sim.example` / `evo-sim.example`, no identifier patterns, "SIMULATED DATA", paper and submission footer text; every text is from the template file |
| T-SEED-09 | unit | data-model §2, plan feedback 2 B5 | Every F-037 pack item's `itemId` is in `PACK-ITEM-71nnnn` to `74nnnn` for its kind; no simulation-cast item and no other pack item is in `PACK-ITEM-700000` to `799999` |
| T-KEY-01 | unit | FR-026, US5-1 to US5-4 | Every seed item has an answer-key entry with `seededBackends` and the tests that use it; directory entries name the reads that must and must not return them; consultations name `closesAt` and the open-read result; fixtures name the fault |
| T-KEY-02 | unit | SYN-KEY-01 | The generator writes each new item's answer-key entry before the item (order check on the generation log) |
| T-KEY-03 | security | FR-026, US5-5 | Dependency rule: nothing in `mocks/`, `connectors/`, `services/`, `apps/` imports the answer key; a planted import fails the rule |
| T-ACC-01 | security (start path) | FR-023, US4-7 | On both mocks: the reading service persona gets items; a hub user, `MOCK-RETAIL-PROBE-SERVICE` and the other connector's persona, each with a credential **issued on that run**, get 403 with no item; a run's own control credential, a token of another seed's run, a token with a real issuer shape and no token get 401 |
| T-MCK-01 | integration | FR-022, US4-9 | After 150 requests the mock log holds 150 entries, each with request id, path, parameter, header and body field names, persona, status and origin, including refused and faulted ones; an added unknown header and body field appear by name; no value and no `RCPT-` text is in the log; reset returns to seed and empties the log; `/status` shows counts, fault mode and feed mode |
| T-MCK-02 | unit | FR-022, US4-10 | Each mock's description states version 1.0.0, "copies SIM v1.5 section 5.4" (or 5.5), and that it is reviewed when a real source is approved |
| T-MCK-03 | security | E-02 | The service persona gets 403 on `PUT /directory/feed-mode`, `PUT /gov/submissions/{receiptId}/status` and `GET /status`; `MOCK-TEST-PERSONA` gets 204 / 200 |
| T-FLT-01 | integration | FR-012, FR-017, US6-1 | Throttled: waits ≥ `Retry-After`; success after the mode is cleared returns each item once; retries out → `throttled`, position unchanged, next read returns the items once; `Retry-After` 60 → `throttled` with the wait after one request |
| T-FLT-02 | integration | FR-015, US6-2 | Duplicate: on each of the three reads, from a position that includes the named item, it is returned once and listed in `report.duplicates` |
| T-FLT-03 | integration | FR-016, US6-3 | Bad data: the reply parses; good items returned; `report.rejected` has index 1; a page whose only element is bad → `bad_data` `no_progress`; a reply that is not JSON or is above 1 MiB → `bad_data` |
| T-FLT-04 | integration | FR-017, US6-4 | Slow (10 s) with a 5,000 ms limit → `timeout` after 3 tries, within the 45,000 ms budget, no partial page |
| T-FLT-05 | integration | FR-012, FR-017, US6-5 | Down: `unavailable`; after 3 failed reads the breaker opens (no request in the log for 30,000 ms); after recovery a read from the unchanged position returns every missed item once |
| T-FLT-06 | integration | FR-012, US6-6 | The five modes on the portal: as T-FLT-01 to T-FLT-05 for one receipt read; duplicate gives exactly one receipt, and a lodging in duplicate mode adds one submission |
| T-FLT-07 | unit | FR-012, CF-10 | With a fixed random source the waits are 1,000 ms and 2,000 ms (±20 % at the ends); the whole call never passes 45,000 ms |
| T-POS-01 | unit | FR-013 | A failed read returns no position; the caller's old position then returns the missed items once |
| T-POS-02 | integration | ADR-F037-03 | Two changes at one simulated time read across two reads, and a third arriving later at that time: each returned exactly once |
| T-POS-03 | unit | ADR-F037-03 | 201 items at one time: the first read returns 200; the second → `bad_data` `no_progress`, position unchanged. A page where every element is rejected → `no_progress` |
| T-EDGE-01 | unit | edge cases | `startPosition` with a future time or no organisation → `bad_data`, no request |
| T-SRC-01 | security | FR-008, US7-1 | A source not on the list → `not_allowed` `source_not_approved`; mock log shows no request. A listed address of `http://127.0.0.1:80@other.example/`, `http://localhost:3448`, `http://other.example/` or `https://user:pass@gov-sim.example/` → `not_allowed` `connector_disabled`, no request and no credential asked for |
| T-MODE-01 | unit | FR-014, US7-2 | `live` in a simulation environment → refused, connector `disabled` |
| T-MODE-02 | unit | FR-014, US7-3 | Only `simulated` and `live` are valid; `sandbox` → `not_allowed` `connector_disabled` with the SIM-SBX-03 reason |
| T-ADDR-01 | integration | FR-014, US7-4 | Changing `baseAddress` to a second mock listener makes the connector read it, with no code change |
| T-DCF-01 | security | FR-010, US7-5, SC-004 | A caller adds `stakeholderName` and `hubRecordId`; across all connector requests the mock log's parameter, header and body field names are within the declared set (`org`, `changedSince`, `since`, `status`, `limit`; `host`, `connection`, `authorization`, `x-request-id`, `accept`), and the drop is logged by field name. The same assertion, run against a hand-made request with one undeclared header and one undeclared parameter, fails |
| T-LOC-01 | unit | FR-018, US7-6 | Only `processingLocation` exactly `Australia` enables a source; `Australia and Singapore`, `australia` and `Australia (loopback)` do not |
| T-RID-01 | integration | FR-018, US7-7 | The same UUID v4 is in the connector diagnostic and the mock log; a mock request with a non-UUID id → 400 |
| T-SHR-01 | unit | FR-011, US7-8 | `health()` and `capabilities()` answer; every failure category is one of F-002's; no token parameter on the port; each call's diagnostic has duration and retry count |
| T-PRIV-01 | security | FR-010, I-02 | No connector diagnostic and no mock log entry in any test holds a `personName`, `workEmail` or `RCPT-` value |
| T-INJ-01 | security | edge case, X-01 | An instruction-like title is returned byte-identical; no extra request is made |
| T-RATE-01 | unit | A-05, CF-07 | The limiter delays the 11th request in one second; beyond the budget → `throttled` |
| T-RFP-01 | security (start path) | P10, FR-023 | `npm run probe` runs the four public-source sub-doors: each reached by its service persona and refused to the retail probe identity and a seeded hub user; a door made to leak fails the run |
| T-SEC-01 | security | FR-022, US4-15 | The deployment inventory (F-011) lists neither mock; product code imports no `mocks/` module (dependency rule) |
| T-OFF-01 | integration | FR-022, NFR-003 | The F-037 suites pass with outbound network blocked |

## Existing tests this feature changes

| File | Change | CR |
|---|---|---|
| `tests/integration/government-side.test.ts` | the asserted item identifiers of `policy-publish` and `user-action` (lines 61 and 67) become `PACK-ITEM-730003` and `PACK-ITEM-740003`; the local-profile lodge case now expects `played` and result `pass` | CR-F037-03 |
| `tests/integration/outlook-mocks-started.test.ts`, `tests/integration/assistant-start.test.ts`, `tests/system/*` | read only: part names come from `systemPartNames()`; they are re-run, and changed only if they list ports | CR-F037-04 |
| `tests/integration/local-start-simulation-failure.test.ts`, `tests/helpers/started-system.ts` | the port plan gains two ports | CR-F037-04 |
| `tests/integration/local-start-simulation.test.ts` | two rows only in its seed-to-part table: `sys-013` → `public-feeds-mock`, `sys-023` → `consultation-portal-mock`; every other assertion unchanged (tasks feedback 1 B1) | CR-F037-04 |
| the guard test of `scripts/local-system/served-contracts.ts` | not edited; it passes once the two mock contracts are listed in `EXCLUDED_CONTRACTS` | CR-F037-04 |

Not affected (**Observed**): `tests/unit/government-side.test.ts`, `tests/unit/scenario-validator.test.ts`, `tests/integration/reference-week-play.test.ts` and `tests/scenarios/performance/reference-week.yaml` keep their `PACK-ITEM-` references, which stay in the simulation cast and are played against the test-only target or only validated.

**Run unchanged and must pass**: `tests/integration/samples.test.ts` and `tests/integration/scenario-engine-repeat.test.ts`, with no edit to either and no edit to any F-043 contract, schema or validator. Why they should (**Inferred** from reading the merged code; no test is run in this round): both play the samples against the test-only target; the validator finds the new items in the generated `pack.json`; the identifiers match `^PACK-ITEM-[0-9]{3,6}$`; the test-only target accepts any contract-valid event; and the 14 sample files stay 14. The samples name the new items only after the generator has put them in `pack.json`, so the generator task comes before the sample task.

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-DIR-01, T-POL-01, T-CNS-01, T-CNS-02, T-RCP-01 against the answer key |
| SC-002 | T-FLT-01 to T-FLT-07, T-POS-01, T-POS-02 |
| SC-003 | T-DIR-03, T-POL-02, T-LDG-03 |
| SC-004 | T-DCF-01 |
| SC-005 | T-STR-01 |
| SC-006 | T-SEED-01, T-SEED-03, T-SEED-07, T-KEY-01 |
| SC-007 | T-FLT-01 to T-FLT-06, T-DCF-01, T-RID-01, T-MODE-01 |
| SC-008 | T-ENG-04, T-ENG-05 |

## Sources used

See `plan.md` "Sources used".
