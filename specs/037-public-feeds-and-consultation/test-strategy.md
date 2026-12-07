# Test strategy (D07): Public Feeds and Consultation Portal Connectors (F-037)

**Rules**: every test is written and seen to fail before its code (P10), and the failing run is recorded as Observed in `implementation-notes.md`. Synthetic data only. Tests assert what a caller observes: a value, a refusal or a log entry. Suites: `tests/unit/`, `tests/contract/`, `tests/integration/`, `tests/security/`; the mocks are reached through `startLocalSuite` (the one start command's helper) in at least T-STR-01, T-ACC-01, T-LDG-03, T-ENG-04 and T-RFP-01 (P10 served-when-started). Fault and wait tests use fake timers where waits exceed 2 s. Expected results come from the answer key (FR-026).

## Tests

| ID | Level | Requirement / scenario | What the caller observes (pass) |
|---|---|---|---|
| T-CTR-00 | contract | FR-019, P5 | Both OpenAPI files and both JSON schemas parse and compile with the pinned `yaml` and `ajv`; first task of the tasks stage |
| T-CTR-01 | contract | FR-019, FR-022, US4-2 | Every mock reply in every test validates against the contract; connector and mock load the same file path |
| T-OPS-01 | unit | FR-006, FR-007, US3-3 | `capabilities()` equals the exact lists in the ports contract; the port objects have no other function |
| T-MAP-01 | unit | FR-019 | `mapping.ts` maps each contract field to the hub value and back with no loss |
| T-DIR-01 | integration | FR-001, US1-1, SC-001 | A people read for one organisation from a position returns exactly the answer-key changes after it, none before, with every field and a `nextPosition` |
| T-DIR-02 | integration | FR-001, FR-024, US1-2 | The seed's changes include each of the six kinds; a `role_change` at −5 days is returned as `role_change` |
| T-DIR-03 | integration | FR-007, US1-3, SC-003 | After all reads, the records mock's request log holds no request from the connector, and no hub record changed |
| T-DIR-04 | integration | edge cases | Unknown organisation → empty page; departure with empty title returned as is; acting start and end of one person in one window, in time order |
| T-DIR-05 | integration | FR-004, US1-4 | In `person_not_in_hub` mode the extra change is returned unchanged; in `normal` mode it is not |
| T-DIR-06 | integration | FR-004, US1-5 | In `contradicts_confirmed_record` mode the change whose title differs from a verified records-seed person is returned unchanged |
| T-POL-01 | integration | FR-002, US2-1 | A policy read from between −60 and −20 days returns the −20 item and not the −60 item, with `nextPosition` |
| T-POL-02 | integration | FR-007, US2-5 | After policy and consultation reads, no hub request was made (as T-DIR-03) |
| T-CNS-01 | integration | FR-003, US2-2 | Open read returns only consultations with `closesAt` after now; one at exactly now is not returned; each has questions and a paper reference with `fileType` `application/pdf` and no body |
| T-CNS-02 | integration | FR-003, FR-024, US2-3 | At T the B4 consultation is open (opens −243, closes +21); a policy read from before −243 returns it as `itemKind: consultation` with the same `itemId` |
| T-RCP-01 | integration | FR-005, US3-1 | Reading a seeded receipt returns `receiptId`, `lodgedAt`, `status`, `consultationItemId`, `consultationTitle` as in the answer key |
| T-RCP-02 | integration | FR-005, US3-2 | An unknown well-formed receipt → `not_found`; a malformed one → `bad_data` with no request in the mock log |
| T-LDG-01 | security | FR-006, US3-4 | A lodging with the CON-16 identity's token → 403 `hub_identity_lodging_refused`, and the mock log has a `refused` entry |
| T-LDG-02 | integration | FR-020, US3-5 | A seeded hub user lodges by hand → 201 with a new receipt, status `received`; CON-16 then reads it |
| T-LDG-03 | integration (start path) | FR-006, US3-7, SC-003 | After the three sample scenarios and all connector tests, every write in the portal log has origin `seeded_user` or `scenario_engine`; none from the hub |
| T-ENG-01 | integration | FR-021, US1-6 | A `directory.change` step at time S is not returned by a read before S and is returned after S; a step into a down mock leaves no half change |
| T-ENG-02 | integration | FR-021, US2-4 | A `policy.publish` step with `closes_at` appears from its time with that `closesAt`, and drops out of the open list after `closesAt` in simulated time |
| T-ENG-03 | integration | FR-021, US3-6 | A `user.action` `lodge-submission` step succeeds and CON-16 reads its receipt |
| T-ENG-04 | integration (start path) | FR-021, US4-16, SC-008 | `npm run scenario:samples`: the three samples pass in the local profile, 0 steps "target not present" |
| T-STR-01 | integration (start path) | FR-022, US4-1, SC-005 | `npm run start:local` with no network: `public-feeds-mock` and `consultation-portal-mock` ready within 300,000 ms with seeds loaded |
| T-SEED-01 | unit | FR-025, US4-3, SC-006 | Each seed validates against `public-sources-seed.schema.json`; pack version recorded; every item has scope, sensitivity, responsible person, one viewer |
| T-SEED-02 | integration | FR-025, US4-4 | A seed with another pack version is refused at run creation |
| T-SEED-03 | unit | FR-025, US4-5 | Every seed item is a pack item of the four kinds, plus exactly 2 fault fixtures; counts match the pack |
| T-SEED-04 | unit | FR-025, US4-6 | After rebasing, the B4 consultation closes 21 days after the run's T and is open at T |
| T-SEED-05 | unit | FR-025, US4-11 | For every item, `realInterfaceForm` and `mockSeedForm` hold the same content and expected result |
| T-SEED-06 | unit | FR-027, NFR-004, US4-14 | Pack version is the base minor + 1; every seed in `data/synthetic/seeds/` records it; two runs of `npm run generate` give identical hashes; every existing mock starts on its re-derived seed |
| T-SEED-07 | unit | FR-024, US4-12, SC-006 | Counts meet every minimum in data-model §4; a seed one short fails the test |
| T-SEED-08 | unit | FR-027, US4-13 | Every new item passes F-003's safety checks: cast people only, `gov-sim.example` / `evo-sim.example`, no identifier patterns, "SIMULATED DATA", paper and submission footer text; every text is from the template file |
| T-KEY-01 | unit | FR-026, US5-1 to US5-4 | Every seed item has an answer-key entry with `seededBackends` and the tests that use it; directory entries name the reads that must and must not return them; consultations name `closesAt` and the open-read result; fixtures name the fault |
| T-KEY-02 | unit | SYN-KEY-01 | The generator writes each new item's answer-key entry before the item (order check on the generation log) |
| T-KEY-03 | security | FR-026, US5-5 | Dependency rule: nothing in `mocks/`, `connectors/`, `services/`, `apps/` imports the answer key; a planted import fails the rule |
| T-ACC-01 | security (start path) | FR-023, US4-7 | The reading service persona gets items; a hub user, `MOCK-RETAIL-PROBE-SERVICE`, a token with a real issuer shape and no token are each refused (401/403) with no item |
| T-MCK-01 | integration | FR-022, US4-9 | Request log holds every request with id and fields; reset returns to seed; status view shows received requests and feed mode |
| T-MCK-02 | unit | FR-022, US4-10 | Each mock's description states version 1.0.0, "copies SIM v1.5 section 5.4" (or 5.5), and that it is reviewed when a real source is approved |
| T-MCK-03 | security | E-02 | The service persona gets 403 on `PUT /directory/feed-mode` and `PUT /gov/submissions/{receiptId}/status`; `MOCK-TEST-PERSONA` gets 204 |
| T-FLT-01 | integration | FR-012, FR-017, US6-1 | Throttled: waits ≥ `Retry-After`; success after the mode is cleared returns each item once; retries out → `throttled`, position unchanged, next read returns the items once; `Retry-After` 60 → `throttled` without waiting |
| T-FLT-02 | integration | FR-015, US6-2 | Duplicate: the item is returned once and listed in `report.duplicates` |
| T-FLT-03 | integration | FR-016, US6-3 | Bad data: good items returned; `report.rejected` has the position; a whole-bad or > 1 MiB reply → `bad_data` |
| T-FLT-04 | integration | FR-017, US6-4 | Slow (10 s) with a 5,000 ms limit → `timeout`, no partial page |
| T-FLT-05 | integration | FR-012, FR-017, US6-5 | Down: `unavailable`; after 3 failed reads the breaker opens (no request in the log for 30,000 ms); after recovery a read from the unchanged position returns every missed item once |
| T-FLT-06 | integration | FR-012, US6-6 | The five modes on the portal: as T-FLT-01 to T-FLT-05 for one receipt read; duplicate gives exactly one receipt |
| T-POS-01 | unit | FR-013 | A failed read returns no position; the caller's old position then returns the missed items once |
| T-POS-02 | integration | ADR-F037-03 | Two changes at one simulated time read across two reads: each returned exactly once |
| T-POS-03 | unit | ADR-F037-03 | 201 items at one time → `bad_data` `boundary_overflow`; position unchanged |
| T-EDGE-01 | unit | edge cases | `startPosition` with a future time or no organisation → `bad_data`, no request |
| T-SRC-01 | security | FR-008, US7-1 | A source not on the list → `not_allowed` `source_not_approved`; mock log shows no request |
| T-MODE-01 | unit | FR-014, US7-2 | `live` in a simulation environment → refused, connector `disabled` |
| T-MODE-02 | unit | FR-014, US7-3 | Only `simulated` and `live` are valid; `sandbox` → `not_allowed` `connector_disabled` with the SIM-SBX-03 reason |
| T-ADDR-01 | integration | FR-014, US7-4 | Changing `baseAddress` to a second mock run makes the connector read that run, with no code change |
| T-DCF-01 | security | FR-010, US7-5, SC-004 | A caller adds `stakeholderName` and `hubRecordId`: neither appears in the mock log; the drop is logged by field name |
| T-LOC-01 | unit | FR-018, US7-6 | A source whose `processingLocation` does not start with "Australia" cannot be enabled |
| T-RID-01 | integration | FR-018, US7-7 | The same request id is in the connector diagnostic and the mock log |
| T-SHR-01 | unit | FR-011, US7-8 | `health()` and `capabilities()` answer; every failure category is one of F-002's; no token parameter on the port |
| T-PRIV-01 | security | FR-010, I-02 | No diagnostic in any test holds a `personName`, `workEmail` or `RCPT-` value |
| T-INJ-01 | security | edge case, X-01 | An instruction-like title is returned byte-identical; no extra request is made |
| T-RATE-01 | unit | A-05, CF-07 | The limiter delays the 11th request in one second; beyond the budget → `throttled` |
| T-RFP-01 | security (start path) | P10, FR-023 | `npm run probe` runs the four public-source sub-doors: each reached by its service persona and refused to the retail probe identity and a seeded hub user |
| T-SEC-01 | security | FR-022, US4-15 | The deployment inventory (F-011) lists neither mock; product code imports no `mocks/` module (dependency rule) |
| T-OFF-01 | integration | FR-022, NFR-003 | The F-037 suites pass with outbound network blocked |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-DIR-01, T-POL-01, T-CNS-01, T-CNS-02, T-RCP-01 against the answer key |
| SC-002 | T-FLT-01 to T-FLT-06, T-POS-01, T-POS-02 |
| SC-003 | T-DIR-03, T-POL-02, T-LDG-03 |
| SC-004 | T-DCF-01 |
| SC-005 | T-STR-01 |
| SC-006 | T-SEED-01, T-SEED-03, T-SEED-07, T-KEY-01 |
| SC-007 | T-FLT-01 to T-FLT-06, T-DCF-01, T-RID-01, T-MODE-01 |
| SC-008 | T-ENG-04 |

## Sources used

See `plan.md` "Sources used".
