---
description: "Task list for F-037 public feeds and consultation portal connectors"
---

# Tasks: Public Feeds and Consultation Portal Connectors (F-037)

**Input**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, `connector-specifications/`, `mock-specifications/`, `test-strategy.md`, `threat-model.md`, `nfr-verification-plan.md`, `quickstart.md` in `specs/037-public-feeds-and-consultation/`. G3 approved 2026-12-08.

**Format**: `- [ ] T### [P?] [US?] [requirement IDs] description, test IDs, files`. `[P]` means different files and no dependency on an unfinished task. Test IDs `T-XXX-nn` are rows of `test-strategy.md`; the row is the pass condition.

## Rules for every task

- Mode is simulated only. Synthetic data only. Never set a connector to live or sandbox.
- A test task is written and **seen to fail** before the task that implements it. Record the failing run as Observed in `implementation-notes.md`. Where a test checks something already approved or already built, say so there instead of claiming a failure. For a test that starts the whole system, the recorded failure must be the missing part or the missing refusal; a refusal of the identity seed (H1 not yet written) is not a failing-first run.
- A test asserts what a caller observes: a response, a refusal, a value or a log entry. Name the FR id in each `describe` or `it`.
- One task per commit: `T### [FR-###] short summary`. Change this file only to tick boxes.
- Do not edit anything under `governance/`, `.github/`, `prompts/`, `.dependency-cruiser.cjs`, `AGENTS.md` or `CLAUDE.md`. Do not edit `contracts/` (hashed by G3) or any F-043 contract, schema or validator.
- No new package. No file under `mocks/`, `connectors/`, `services/` or `apps/` may contain the text `answer-key`, comments included (`tests/security/answer-key-not-loaded.test.ts` scans for it).
- Follow `governance/standards/code-readability-standard.md`. Rule ids PF-01 to PF-10 and PP-01 to PP-09 appear in mock code and tests.
- Test runs follow WVR-E2E-01: after each task run its own tests and `npx vitest run --changed chore/sdd-factory-setup`. The full suite runs once, in T074. WVR-PERF-01: no long speed, load or soak run.

---

## Phase 1: Setup

- [x] T001 [NFR-001] Run `npm ci`, `npm run build`, `npm run lint`, `npm run type-check` before any change and record each result as Observed, with any failure that exists before this feature, in `specs/037-public-feeds-and-consultation/implementation-notes.md` (create it with the sections "Base facts", "Failing-first runs", "How to read this change", "Plan documents updated")
- [x] T002 [FR-024, FR-025, FR-027] Record these facts under "Base facts" in `specs/037-public-feeds-and-consultation/implementation-notes.md`: (a) the pack version on base `chore/sdd-factory-setup`; F-037 takes its next minor (DEC-F037-10; 2.11.0 is already F-051's, so expect 2.12.0 or later); (b) the count of government people in `data/synthetic/persons/cast-plan.json`; (c) the government pack people not routed to SYS-006, and the one chosen for `person_not_in_hub`, or that one must be added to the cast through name screening (DEC-F037-05); (d) the records-seed verified person chosen for `contradicts_confirmed_record` (research R-05); (e) the id of the first seeded hub user with persona `data-steward` in the Network scope (DEC-F037-17); (f) whether the lodger mapped in `mock-specifications/portal-mock.md` is still that user in `data/synthetic/generated/seeded-hub-users.json`

---

## Phase 2: Foundational (blocks every story)

- [x] T003 [P] [FR-019, FR-022, SIM-CON-03, SIM-MCK-01] Write T-CTR-00: both OpenAPI files and both JSON schemas in `specs/037-public-feeds-and-consultation/contracts/` parse and compile; the seed schema accepts one good record of each kind and fault fixture and refuses each with one added field; the settings schema refuses an added field. Passes when written (approved files), so the added-field cases are its proof, in `tests/contract/public-sources-contract-files.test.ts`
- [x] T004 [FR-022] Run `tests/contract/served-contracts.test.ts` and record whether it fails on the two new contracts, then list both mock contracts in `EXCLUDED_CONTRACTS` as "Mock contract" (CR-F037-04) so it passes with no test edit, in `scripts/local-system/served-contracts.ts`
- [x] T005 [P] [FR-009, FR-023, SIM-CON-06] Write a failing test: a run on `sys-013` can be issued a credential for `MOCK-FEEDS-SERVICE-PERSONA` and a run on `sys-023` one for `MOCK-PORTAL-SERVICE-PERSONA`, and `findRunByCredential` returns that persona, in `tests/unit/public-sources-personas.test.ts`
- [x] T006 [FR-009, FR-023] Add the two personas to `FIXED_PERSONAS` (CR-F037-01, ADR-F037-02) until T005 passes and `tests/unit/persona-viewers.test.ts` still passes, in `mocks/shared/persona.ts`

**Checkpoint**: contracts checked, both identities exist.

---

## Phase 3: US5 answer key, then the pack and seeds (US4 data)

**Goal**: every seeded item exists in the pack, has an answer-key entry written first, and both seeds meet FR-024.
**Independent test**: `npm run generate && npm run validate && npm run reconcile`, then `npm test -- tests/unit/public-sources`.
US5 (P2) comes first because SYN-KEY-01 needs each entry before its item.

- [x] T007 [P] [US5] [FR-026, SYN-KEY-01, SYN-KEY-06] Write failing T-KEY-01 and T-KEY-02: every item and fault fixture of both seeds has an entry with `seededBackends` and per-test expected results as data-model §5; a generation log shows the answer-key step before the items step, as `RegisterGenerationLog` does, in `tests/unit/public-sources-answer-key.test.ts`
- [x] T008 [P] [US4] [FR-024, FR-025, US4-12, SYN-SEED-02, SYN-SEED-05, SYN-CHK-15, SYN-CHK-18, SYN-CHK-19, SYN-PRN-10, FS-ACC-03] Write failing T-SEED-01, T-SEED-03, T-SEED-07: both seeds validate against `public-sources-seed.schema.json`; every record has the access values of data-model §3 (fault fixtures included, A-06); a copy with `homePhone` in either form is refused; item counts equal the pack's; every minimum and offset of data-model §4 is met and a seed one short fails, in `tests/unit/public-sources-seed.test.ts`
- [x] T009 [P] [US4] [FR-025, SYN-SEED-03, SYN-TIM-01, SYN-PRN-09, SYN-CHK-16, SIM-DAT-10] Write failing T-SEED-04, T-SEED-05, T-SEED-09: after rebasing, the B4 consultation is open at T and closes 21 days after it; each item's two forms hold the same content; every F-037 item id is in the range of its kind and nothing else is in `PACK-ITEM-700000` to `799999`, in `tests/unit/public-sources-seed-forms.test.ts`
- [x] T010 [P] [US4] [FR-027, NFR-004, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-PRN-07, SIM-DAT-09, FS-DM-07, NFR-SEC-D07, SYN-PRN-01, SYN-SAF-02, SYN-SAF-10, SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-PRN-08] Write failing T-SEED-06 and T-SEED-08: the pack and every seed carry `PACK_VERSION`; two generations give identical hashes; every new item passes F-003's safety checks (screened cast, two simulation domains, no identifier pattern, markings, paper and submission footer) and every text comes from the template file, in `tests/unit/public-sources-content.test.ts`
- [x] T011 [US4] [FR-027] Add the fixed templates for titles, questions, paper titles and submission texts, each marked as data-model §2 and research R-14 say, in `data/synthetic/content/public-sources-templates.json` (test: T010)
- [x] T012 [US5] [FR-026, SYN-KEY-04] Build the entries (F-008 `ConnectorAnswerKeyEntry` shape, DEC-F037-14) for every item, fault fixture and feed-mode item, before any item is built, in `data/synthetic/public-sources-answer-key.ts` (test: T007)
- [x] T013 [US4] [FR-024, FR-025, SYN-SEED-01] Add the four kinds to `PackItem.kind` (CR-F037-05) and build the items from the T012 list with the fixed ids and offsets of data-model §2 and §4: the seeded changes, the `new_arrival` of `PERSON-004` at −380, the two feed-mode items, policy items, consultations, two submissions, and the four `servedFrom: engine` items `PACK-ITEM-718001`, `718002`, `730003`, `740003`, in `data/synthetic/types.ts` and `data/synthetic/public-sources-items.ts` (use the T002 choices; change `data/synthetic/persons/cast-plan.json` only if T002 (c) says so) (tests: T008, T009)
- [x] T014 [US4] [FR-025, SYN-SEED-04] Route the four kinds (new rule for SYS-013 and SYS-023; `CON-15`, `CON-16` in `connectorSystems`) in `data/synthetic/config/seed-routing.json`; derive their records with exactly the fields of the seed schema (no `dataClass`) and give the SYS-013 and SYS-023 fault fixtures the access values of data-model §3 plus `duplicateOfPolicy`, leaving every other seed's fixtures unchanged, in `data/synthetic/derive-seeds.ts` (tests: T008, `tests/contract/seed-routing.test.ts`)
- [x] T015 [US4] [FR-027, NFR-004, SIM-DAT-04] Wire the two builders and the order log into `data/synthetic/generate-pack.ts`; set the new version of T002 (a) in `data/synthetic/config/pack.json`, and set `BASE_PACK_VERSION` in `tests/helpers/pack-version.ts` to the base version, not the new one (2.11.0 today; `PACK_VERSION` there is worked out as its next minor); run `npm run generate`, `npm run validate`, `npm run reconcile`; commit every re-derived seed and generated file in this commit; T007 to T010 pass except the identity-seed part of T-SEED-06 (see "Human action H1")
- [x] T016 [US4] [FR-027] Run `npx vitest run --changed chore/sdd-factory-setup`; fix only failures caused by the new items or version without weakening an assertion (a failure caused only by the missing H1 records is listed, not fixed); record in `specs/037-public-feeds-and-consultation/implementation-notes.md` the generation id and seed hash of `data/synthetic/seeds/sys-001.json` and of the change records, so a person can write H1

**Checkpoint**: seeds and answer key complete. Hand H1 to a person now; T017 onwards continue meanwhile.

---

## Phase 4: US4 Develop against the two mocks (P1)

**Goal**: both mocks serve their seeds over their own loopback listeners and start with one command.
**Independent test**: start all mocks offline, read each with the right and a wrong identity, reset, read again.
Mocks come before the connectors (CF-17).

- [x] T017 [US4] [FR-022, FR-023] Write the shared test harness: both mocks on port 0 over one `MockRunManager`, credentials per persona and for a seeded hub user, a settable simulated clock, an answer-key reader, and a contract validator that checks every reply (T-CTR-01) against the contract file whose path the mock's `description.ts` exports as `contractPath`, in `tests/helpers/public-sources-harness.ts`
- [x] T018 [P] [US4] [FR-020, FR-022, FR-023, SIM-MCK-04, SIM-MCK-06, SIM-MCK-16] Write failing raw-HTTP tests for PF-01 to PF-10: the three reads (inclusive time, order, `limit`, `hasMore`, open means `opensAt` <= now < `closesAt`, unknown org empty, future time 400), the feed modes, 401 and 403, reset, and a seed of another pack version refused at run creation (T-SEED-02); replies match the contract, the `bad_data` fault reply is asserted to **fail** it, and the mock's `contractPath` is this feature's `contracts/public-feeds-mock.openapi.yaml` (T-CTR-01), in `tests/integration/public-feeds-mock.test.ts`
- [x] T019 [P] [US4] [FR-006, FR-020, FR-023, NFR-INT-13] Write failing raw-HTTP tests for PP-01 to PP-09 and T-LDG-01: lodging by a seeded user, 403 `hub_identity_lodging_refused` and a log entry for the CON-16 and test personas with nothing added, same `Idempotency-Key` keeps one receipt, forward-only status (409), unknown consultation 404, body over 64 KiB 413, missing marking 400, a seed of another pack version refused at run creation (T-SEED-02), the `bad_data` fault reply asserted to **fail** the contract, and the mock's `contractPath` is this feature's `contracts/consultation-portal-mock.openapi.yaml` (T-CTR-01), in `tests/integration/consultation-portal-mock.test.ts`
- [x] T020 [P] [US4] [FR-022, SIM-MCK-07, SIM-MCK-10, SIM-MCK-12, SIM-MCK-15, SIM-MCK-17, NFR-002] Write failing T-MCK-01, T-MCK-02, T-MCK-03: 150 requests give 150 entries with names only and no `RCPT-` text, reset empties the log, `/status` counts; each description states version 1.0.0, the SIM section copied and the review trigger; the service persona gets 403 on both test controls and `/status`, in `tests/integration/public-feeds-mock-log.test.ts`
- [x] T021 [P] [US4] [FR-022, SIM-MCK-05] Write failing tests of each mock's own five fault modes on the wire as the mock specifications' tables say (503; 10,000 ms delay shortened by `slowDelayMilliseconds`; 429 `Retry-After: 2`; bad element at index 1 or last; named item twice), none on test controls, in `tests/integration/public-sources-faults-mocks.test.ts`
- [x] T069 [P] [US4] [FR-022, NFR-003, SIM-ENV-04, SIM-ENV-05] Write failing T-OFF-01 before either mock exists: both mocks start and every mock read answers with outbound non-loopback connections refused, following `tests/integration/records-offline.test.ts`, in `tests/integration/public-sources-offline.test.ts`. T043 and T046 add the connector reads to the same file
- [x] T022 [US4] [FR-020, FR-022, FR-023, FR-025] Build the feeds mock (own listener, token check, per-run state from `registerStateFactory`, routes, faults, own request log and status view, description) in `mocks/sys-013-public-feeds/{server,routes,state,faults,description}.ts` until the feeds parts of T018, T020, T021 and T069 pass
- [x] T023 [US4] [FR-006, FR-020, FR-022, FR-023] Build the portal mock the same way, loading consultation ids and titles from seed `sys-013`, with the receipt id redacted as `{receiptId}` in the log (DEC-F037-16), in `mocks/sys-023-consultation-portal/{server,routes,state,faults,description}.ts` until T019, the portal parts of T020 and T021, and the whole of T069 pass
- [x] T024 [US4] [FR-022, SIM-MCK-14, NFR-ARC-02, NFR-003] Write failing T-STR-01: the started system has `public-feeds-mock` and `consultation-portal-mock` ready within 300,000 ms with seeds loaded, on 127.0.0.1, and no `mock-SYS-013` or `mock-SYS-023` part, in `tests/integration/public-sources-start.test.ts`. The failing run recorded must be the missing part, not the identity-seed refusal (needs H1)
- [x] T025 [US4] [FR-023, SIM-MCK-18, NFR-INT-11] Write failing T-ACC-01 on the started system: the reading persona gets items; a hub user, `MOCK-RETAIL-PROBE-SERVICE` and the other connector's persona get 403 with no item; a control credential, another seed's token, a real-issuer-shaped token and no token get 401, in `tests/security/public-sources-access.test.ts`. The failing run recorded must be the missing mock or the missing refusal, not the identity-seed refusal (needs H1)
- [x] T026 [US4] [FR-022] Create both mocks and their state factories in the simulation environment and expose them (part of CR-F037-06), in `mocks/scenario-engine/local-environment.ts` (tests: T024, T025)
- [x] T027 [US4] [FR-022, SIM-PRN-04, NFR-INT-09] Add the two start parts and `PortPlan` entries (3448, 3449; `PUBLIC_FEEDS_MOCK_PORT`, `CONSULTATION_PORTAL_MOCK_PORT`), create each service persona's run, and add `sys-013`, `sys-023` to `SEEDS_WITH_THEIR_OWN_PART` (CR-F037-04), in `scripts/local-system/system-definition.ts` and, only where ports are listed, `tests/helpers/started-system.ts` and `tests/integration/local-start-simulation-failure.test.ts`; in `tests/integration/local-start-simulation.test.ts` change only two rows of its seed-to-part table, `sys-013` → `public-feeds-mock` and `sys-023` → `consultation-portal-mock`, with every other assertion unchanged (CR-F037-04, tasks feedback 1 B1); re-run `tests/integration/outlook-mocks-started.test.ts`, `tests/integration/assistant-start.test.ts` and `tests/system/`; T024 and T025 pass (needs H1)

**Checkpoint**: US4 mocks usable with no tenant.

---

## Phase 5: US7 Safe by construction: approved sources, mode, location, public values only (P3)

**Goal**: the shared connector core refuses everything it must before any call exists to make.
**Independent test**: change settings and observe which reads are made, refused or filtered.
It runs before US1 despite its priority, so no read is ever built without its refusals. T-DCF-01, T-RID-01, T-ADDR-01, T-SHR-01, T-PRIV-01 and T-INJ-01 drive the ports, so they are written here and pass as the reads are built (T040, T053, T054).

- [x] T028 [P] [US7] [FR-008, FR-011, FR-014, FR-018, NFR-INT-01, NFR-INT-04, NFR-INT-05, NFR-001, SIM-MCK-08, SIM-MCK-11] Write failing T-MODE-01, T-MODE-02, T-LOC-01 and the settings half of T-SRC-01: only `simulated` and `live` are valid, `live` refused in simulation, `sandbox` `connector_disabled` with the SIM-SBX-03 reason; location exactly `Australia`; the four bad addresses give `connector_disabled` and an unlisted source `source_not_approved`, with no credential asked for, in `tests/unit/public-sources-settings.test.ts`; also write failing T-SHR-01 (FR-011: `health()` and `capabilities()` answer, `breaker_open` and `disabled` included; every failure is a shared category; no caller value reaches `Authorization`; each diagnostic has request id, duration and retry count) in `tests/unit/public-sources-shared-interface.test.ts`; in the same file, against both mocks, for each port a call with a wrong-persona credential issued on the run gives `forbidden` and a call with an unknown credential gives `unauthorised`, each with exactly one request in the mock log (ports contract refusal 6; passes from T040 for CON-15 and T046 for CON-16)
- [x] T029 [P] [US7] [FR-010, FR-014, FR-018, NFR-INT-08, SIM-MCK-12] Write failing T-DCF-01, T-RID-01, T-ADDR-01 and the request half of T-SRC-01, each over **every operation of both ports** (`readDirectoryChanges`, `readPolicyItems`, `readOpenConsultations`, `readSubmissionReceipt`): received parameter, header and body names stay in the declared set when a caller adds `stakeholderName` and `hubRecordId`, the drop is logged by name, the same assertion fails on a hand-made undeclared request; one UUID v4 in diagnostic and mock log, non-UUID gives 400; a second listener is read after a settings change only; no request for a refused source, in `tests/security/public-sources-outbound.test.ts`; also write failing T-PRIV-01 (no diagnostic or mock log holds a `personName`, `workEmail` or `RCPT-` value after success, refusal and fault calls) and T-INJ-01 (an instruction-like title is returned byte-identical with no extra request) in `tests/security/public-sources-privacy.test.ts`
- [x] T030 [US7] [FR-011, FR-013] Define the ports, call context, value types and `ServiceCredentialSource` exactly as `contracts/public-sources-ports.md` and data-model §1, with no token parameter and no write operation, in `connectors/public-sources/port.ts` (tests: T028, T036)
- [x] T031 [US7] [FR-008, FR-014, FR-018, SIM-MCK-03] Add the simulation settings (data-model §7) in `infra/profiles/proposed/public-sources.simulation.json` and the reader with the schema, mode, address, location and approved-list rules (F-002 `selectConnectorMode`) in `connectors/public-sources/settings.ts` until the settings cases of `public-sources-settings.test.ts` (T028) pass; its cases that call a port pass from T040
- [x] T076 [P] [US7] [FR-012, FR-016, FR-017] Write failing tests of the HTTP client's single-attempt function (`sendOnce`), against a throwaway loopback listener: no reply is aborted at 5,000 ms (fake timers) and reported as `timeout`, and the listener sees the connection closed; a reply of 1 MiB plus one byte is `bad_data`; 401 `unauthorised`, 403 `forbidden`, 404 `not_found`, 429 `throttled`, 503 and a refused connection `unavailable`, and a non-JSON 200 `bad_data`, each from exactly one request (T051 puts retries around `sendOnce` without changing it), in `tests/unit/public-sources-http-client.test.ts`
- [x] T032 [US7] [FR-010, FR-012, FR-018] Put the research R-08 values in one place, `connectors/public-sources/limits.ts`, and build the HTTP client (`node:http(s)`, `x-request-id`, only the data-model §8 fields after `filterDataClassFields`, 5,000 ms abort, 1 MiB ceiling, shared categories, payload-free diagnostic) in `connectors/public-sources/http-client.ts` until T076 passes (T029 passes from T040, T043 and T046)

---

## Phase 6: US1 Read directory changes (P1) 🎯 MVP

**Goal**: CON-15 returns each directory change after a position, and changes nothing.
**Independent test**: read one organisation from a point and compare with the answer key.

- [x] T033 [P] [US1] [FR-001, US1-1, US1-2, SIM-CON-05] Write failing T-DIR-01, T-DIR-02, T-DIR-04: exactly the answer-key changes with every field and `nextPosition`; all six kinds, with the −5 day `role_change`; unknown organisation empty, departure with empty title, acting start and end in time order, in `tests/integration/public-feeds-directory.test.ts`
- [x] T034 [P] [US1] [FR-004, FR-007, NFR-INT-04] Write failing T-DIR-03, T-DIR-05, T-DIR-06: every request goes to the source and the reset records mock logs none from the connector; each feed-mode item is returned unchanged in its mode only, in `tests/integration/public-feeds-directory-modes.test.ts`
- [x] T035 [P] [US1] [FR-013, NFR-INT-03] Write failing T-POS-01, T-POS-02, T-POS-03, T-EDGE-01: a failed read gives no position; same-time items across reads exactly once; 201 at one time ends in `no_progress`; a future time, a missing organisation, a position of the other feed, a position of another organisation, `seenAtSince` of 201 ids and a request identifier that is not a UUID v4 are each `bad_data` naming the field, with no request. The "every element rejected → `no_progress`" part of T-POS-03 needs per-item rejection and passes from T052, in `tests/unit/public-sources-read-position.test.ts` and `tests/integration/public-feeds-position.test.ts`
- [x] T036 [P] [US1] [FR-007, FR-019, FR-006] Write failing T-OPS-01 (exact `capabilities()` lists, no other function), T-MAP-01 (each contract field maps with no loss) and the connector half of T-CTR-01 (each connector's `contractPath` equals its mock's, so both load the same file; US4-2, SIM-CON-03), in `tests/unit/public-sources-mapping.test.ts`
- [x] T037 [US1] [FR-013] Build `startPosition`, next-position and no-progress rules (ADR-F037-03) in `connectors/public-sources/read-position.ts` (test: T035; its "every element rejected" part passes from T052)
- [x] T038 [US1] [FR-019] Put the one field mapping (data-model §9) and each connector's `contractPath` in `connectors/public-sources/mapping.ts` (test: T036)
- [x] T039 [US1] [FR-001, FR-004] Build `readDirectoryChanges` with refusals 1 to 3 of the ports contract, `health()` and `capabilities()`, with no match to any hub record, in `connectors/public-sources/public-feeds-connector.ts` (tests: T033, T034)
- [x] T040 [US1] [FR-009, FR-014, SIM-CON-01, NFR-INT-07] Add the factory, the only place the mode is read, in `connectors/public-sources/index.ts`, and a pointer to the connector specifications in `connectors/public-sources/SPEC.md`; T033 and T034, the directory-read cases of T028 and T029 and the CON-15 parts of T036 pass; T035 passes except the "every element rejected" part of T-POS-03 (from T052)

**Checkpoint**: MVP. Directory changes readable end to end.

---

## Phase 7: US2 Read policy items and open consultations (P1)

**Independent test**: read policy items from a point and open consultations at T; compare with the answer key.

- [x] T041 [P] [US2] [FR-002, FR-003, US2-1, US2-2, US2-3, FS-R2-19] Write failing T-POL-01, T-CNS-01, T-CNS-02: the −20 item and not the −60 item; only open consultations (closing exactly now excluded) with questions and a PDF paper reference and no body; B4 in both reads with one `itemId`, in `tests/integration/public-feeds-policy.test.ts`
- [x] T042 [P] [US2] [FR-007, US2-5] Write failing T-POL-02: as T-DIR-03 for both reads, in `tests/integration/public-feeds-policy-readonly.test.ts`
- [x] T043 [US2] [FR-002, FR-003] Add `readPolicyItems` and `readOpenConsultations` in `connectors/public-sources/public-feeds-connector.ts` until T041, T042 and the policy and consultation cases of T029 pass; add the three CON-15 reads to `tests/integration/public-sources-offline.test.ts` (checks what is already built; say so in the notes)

---

## Phase 8: US3 Read a receipt, never lodge (P2)

**Independent test**: lodge as a seeded user, read through CON-16, then try to lodge as its identity.

- [x] T044 [P] [US3] [FR-005, US3-1, US3-2, SIM-CON-04] Write failing T-RCP-01, T-RCP-02: the five receipt fields as the answer key; unknown receipt `not_found`; malformed one `bad_data` with no request; with the portal mock's `bad_data` fault on, a reply that fails the receipt schema is `bad_data` with no receipt, in `tests/integration/consultation-portal-receipt.test.ts`
- [x] T045 [P] [US3] [FR-005, FR-020, US3-5] Write failing T-LDG-02: a seeded user lodges by hand, CON-16 reads `received`; the same key gives the same receipt, in `tests/integration/consultation-portal-lodging.test.ts`
- [x] T046 [US3] [FR-005, FR-006, FR-009] Build `readSubmissionReceipt`, `health()`, `capabilities()` with no write operation and the receipt id in no diagnostic or error, and export the factory, in `connectors/public-sources/consultation-portal-connector.ts` and `connectors/public-sources/index.ts` until T044, T045, T036 (in full) and the receipt cases of T028 and T029 pass; add the receipt read to `tests/integration/public-sources-offline.test.ts`

---

## Phase 9: US6 Never lose or double an item (P2)

**Independent test**: switch each fault mode on in each mock and observe what the caller gets.

- [x] T047 [P] [US6] [FR-012, FR-013, FR-017, US6-1, US6-4, US6-5] Write failing T-FLT-01, T-FLT-04, T-FLT-05 (fake timers above 2 s): waits at least `Retry-After`, `Retry-After` 60 gives `throttled` after one request; slow gives `timeout` after 3 tries inside 45,000 ms; down opens the breaker for 30,000 ms and recovery returns each missed item once; no partial page, in `tests/integration/public-sources-faults-availability.test.ts`
- [x] T048 [P] [US6] [FR-015, FR-016, NFR-AVL-11] Write failing T-FLT-02, T-FLT-03: duplicate returned once and reported on all three reads; bad element rejected at index 1 with the rest returned; only-bad page `no_progress`; a page whose `items` is not a list or whose `hasMore` is not a boolean (from a throwaway loopback listener) `bad_data`; non-JSON or over 1 MiB `bad_data` (already built by T032; say so in the notes), in `tests/integration/public-sources-faults-content.test.ts`
- [x] T049 [P] [US6] [FR-012, FR-017, US6-6] Write failing T-FLT-06: the five modes on a receipt read; duplicate gives one receipt and a lodging adds one submission, in `tests/integration/public-sources-faults-portal.test.ts`
- [x] T050 [P] [US6] [FR-012] Write failing T-FLT-07 and T-RATE-01: waits 1,000 and 2,000 ms ±20 % with a fixed random source, never past 45,000 ms; the 11th request in a second is delayed, and beyond the budget is `throttled`, in `tests/unit/public-sources-limits.test.ts`
- [x] T051 [US6] [FR-012, FR-013, FR-017] Wrap every call in `retryConnectorCall`, `CircuitBreaker` and `createTargetRateLimiter` with the 30,000 ms `Retry-After` cap in `isEligible`, in `connectors/public-sources/http-client.ts` until T047, T049 and T050 pass and T076 and T028's `forbidden` and `unauthorised` cases still pass (one request, no retry), with no change under `connectors/shared/`
- [x] T052 [US6] [FR-015, FR-016] Add page-shape, per-item, duplicate and rejected checks in `connectors/public-sources/reply-checks.ts` and use them in `connectors/public-sources/public-feeds-connector.ts` until T048 and the whole of T035 pass

---

## Phase 10: US7 closing proofs, with every read and fault now built (P3)

- [x] T053 [US7] [FR-011, US7-8] Run T-SHR-01 (written failing in T028) against both finished ports and make it pass, fixing only what it finds, in `connectors/public-sources/`
- [x] T054 [US7] [FR-010] Run T-PRIV-01 and T-INJ-01 (written failing in T029) after success, refusal and fault calls on both ports and make them pass, fixing only what they find, in `connectors/public-sources/`, `mocks/sys-013-public-feeds/` and `mocks/sys-023-consultation-portal/`

---

## Phase 11: Scenario engine, samples and ring-fence probe (US1-6, US2-4, US3-6, US4-16)

- [x] T055 [P] [US1] [FR-021, US1-6, SIM-RT-01, SIM-RT-08] Write failing T-ENG-01 with the down variant: the change appears from its step time only, in the engine run only; a mismatch or unmapped person is `target-refused` and nothing is added; a down mock is `target-error` with nothing half-applied; a `departure` step with no item (a test-only scenario) returns that person's latest entry with an empty position title and `itemId` `PACK-ITEM-790001`, in `tests/integration/public-feeds-engine.test.ts`
- [x] T056 [P] [US2] [FR-021, US2-4] Write failing T-ENG-02: `PACK-ITEM-730003` appears from its step time with the step's `closesAt` and leaves the open list after it; a second `policy.publish` step for the same item with a later `closes_at` leaves exactly one consultation with that `itemId`, carrying the new `closesAt` (spec edge case, feeds mock intake rules), in `tests/integration/public-feeds-engine-policy.test.ts`
- [x] T057 [P] [US3] [FR-021, US3-6] Write failing T-ENG-03: the lodging is `played`, CON-16 reads it with the grant; unmapped or test persona refused; the granted credential is in no run log or report and reads no other run, in `tests/integration/consultation-portal-engine.test.ts`
- [x] T058 [US4] [FR-021, US4-16] Write failing T-ENG-04 and T-ENG-05: the three samples give `pass` in the local profile with no "target not present"; each new item validates, plays and is recorded with exactly its id; `PACK-ITEM-020` against the feeds mock is `target-refused`, in `tests/integration/public-sources-engine-samples.test.ts`
- [x] T059 [US4] [FR-006, FR-007, US3-7, NFR-INT-13] Write failing T-LDG-03 on the started system: across every portal run's log, accepted lodgings equal submissions added, each `seeded_user` or `scenario_engine`, and every `service_identity` lodging is 403, in `tests/integration/consultation-portal-full-run.test.ts`
- [x] T060 [US1] [FR-021] Build the feeds intake (one-row mapping, refusals 422 `event_refused`, departure ids from `PACK-ITEM-790001`) in `mocks/sys-013-public-feeds/feeds-engine-intake.ts` (tests: T055, T056)
- [x] T061 [US3] [FR-021] Build the portal intake (one-row mapping, address and run persona must agree) in `mocks/sys-023-consultation-portal/portal-engine-intake.ts` (test: T057)
- [x] T062 [US4] [FR-021] Register both intakes and grant each connector identity a credential on the engine's run through `connectorAccess()`, never logged (CR-F037-06, ADR-F037-05), in `mocks/scenario-engine/local-environment.ts` and `mocks/scenario-engine/run-controller.ts` until T055 to T057 pass
- [x] T063 [US4] [FR-021, SIM-RT-08] Change item references only (CR-F037-03): `020`→`718001`, `021`→`718002` in `tests/scenarios/samples/directory-change.yaml`; `023`→`730003` in `policy-publish.yaml`; `024`→`740003` and the two-line comment in `user-action.yaml`; in `tests/integration/government-side.test.ts` the two asserted ids and the local-profile lodge case (now `played`, `pass`). T058 and T059 pass
- [x] T064 [US4] [FR-021] Run `tests/integration/samples.test.ts` and `tests/integration/scenario-engine-repeat.test.ts` **unedited**, with `npm run scenario:samples`; record the output in `implementation-notes.md` for the G5 pack (G3 condition). If either fails, stop (G01); do not edit them
- [x] T065 [US4] [FR-023] Write failing T-RFP-01: `npm run probe` reaches each of `feeds-directory`, `feeds-policy`, `feeds-consultations`, `portal-submission` as its service persona, refuses the retail probe identity and a seeded user, and fails on a planted leak, in `tests/security/public-sources-ring-fence-probe.test.ts`
- [x] T066 [US4] [FR-023] Add `PUBLIC_SOURCE_DOORS` and `probePublicSourceDoors` under `connector-endpoints` (CR-F037-02) in `mocks/ring-fence-probe/{door-registry,probe,public-source-door-run}.ts` until T065 passes and `tests/integration/probe.test.ts`, `tests/integration/probe-step.test.ts` still pass

---

## Phase 12: Polish, evidence and hand-off

- [x] T067 [P] [FR-026, SYN-KEY-04] Write T-KEY-03: dependency-cruiser, run with a rule held in the test's own fixture, finds no import of the answer key from `mocks/`, `connectors/`, `services/`, `apps/` over a non-zero module count, and reports a planted import, in `tests/security/public-sources-answer-key-isolation.test.ts` and `tests/fixtures/public-sources/answer-key-rule.cjs` (`.dependency-cruiser.cjs` is not edited)
- [x] T068 [P] [FR-022, NFR-001, SIM-CON-10, NFR-INT-10, SIM-MCK-13, SIM-PRN-13] Write T-SEC-01: neither mock is named in the client deployment description (`infra/environment.bicep`, `infra/main.bicep`, `infra/modules/`) and no product folder imports `mocks/`; a planted line fails the check, in `tests/security/public-sources-deployment.test.ts`
- [x] T071 [FR-019, SIM-CON-09, NFR-INT-12, FS-R2-05, NFR-PRV-01] Write the failing carried-requirements test (pattern of `tests/unit/f019-carried-requirements.test.ts`) before the hand-off file exists: each carried id has a row naming a carrier and a gate, in `tests/unit/f037-carried-requirements.test.ts`
- [x] T070 [FR-019, NFR-002, SIM-CON-09, SIM-CON-07, SIM-CON-08, SIM-MCK-02, SIM-MCK-09, SIM-SBX-03, SIM-M365-01, SIM-M365-06, SYN-SEED-06, FS-R2-05, FS-R2-14, NFR-INT-02, NFR-INT-12, NFR-PRV-01, BI-21, SIM-PRN-09, NFR-AI-08] Write the hand-off: no sandbox exists, so list what a person proves in the client Test environment before live (CON-15 §12, CON-16 §12), and a "Carried elsewhere" table with carrier and gate for every out-of-scope or part-covered id in the spec's scope table, with OI-01 to OI-05, RF-F037-01 and DEC-F037-20, in `specs/037-public-feeds-and-consultation/sandbox-handoff.md`, until T071 passes
- [x] T072 [P] [FR-011, FR-018, NFR-AVL-11] Write the run book (start, ports, health states, diagnostics and request id, what each failure category means, alerting is F-012's, rollback as one revert of seeds and code together) in `docs/runbook-f037.md`, and the release notes draft in `docs/release-notes/F-037.md`
- [x] T073 [FR-019, NFR-002, SIM-CON-02] Check `docs/architecture/architecture.md` §22, both connector and both mock specifications and `quickstart.md` against what was built; add the two connectors and mocks to `connectors/README.md` and `mocks/README.md`; correct what the approved plan documents now get wrong: the pack version (`plan.md`, `data-model.md` §2, `quickstart.md` §1), the review record ids (`plan.md` DEC-F037-11, `quickstart.md` §1), "five" engine items to "four" (`data-model.md` §4), and add a "P21 not applicable, no screen" row to the `plan.md` Constitution Check; list any plan document changed in `implementation-notes.md` (G3 then shows stale for those; a person re-approves at G5). Write "How to read this change" there
- [x] T074 [NFR-001, NFR-003, NFR-004, NFR-INT-03, NFR-INT-08, NFR-SEC-A06, NFR-SEC-A11] NFR and quickstart verification (D05): run `quickstart.md` §1 to §6; run `npm run build`, `npm run lint`, `npm run type-check`, the full `npm test -- --maxWorkers=3` (DEC-TEST-LOAD-01 for load failures), the light browser set of WVR-E2E-01, `python3 governance/scripts/check_residency.py`, `python3 governance/scripts/check_graph_scopes.py` and `python3 governance/scripts/check_traceability.py --feature 037 --stage implement`; record each result as Observed, or "not run" with the reason, in `implementation-notes.md`
- [x] T075 [FR-010, FR-023, NFR-SEC-D07] Security close (D04): confirm each threat S-01 to X-02 and each privacy row of `threat-model.md` has a passing test and record the table; run the secret scan if permitted, else mark it for a person (H3), in `specs/037-public-feeds-and-consultation/implementation-notes.md`

---

## Human actions (not agent tasks)

| ID | Who | Action | When |
|---|---|---|---|
| H1 | Product owner | Write the version-only review records for the re-derived identity seed and change records under `governance/approvals/` (DEC-F037-11). The plan names `GEN-017` and `GEN-009-R7`; F-051 has since used both, so use the ids the generation log gives (T016) | After T016. Every task that starts the whole system waits for it: T024, T025, T027, T058, T059, T063, T064, T065, T066, T074 |
| H2 | Catalogue owner, compliance owner | Set the class of the receipt identifier (OI-04). Moved from "before G4" by tasks feedback 1 B2 (note 1) | Before any sandbox or live use of CON-16 |
| H3 | A person | Secret scan, if the agent's session may not run it | Before G5 |
| H4 | Product owner, catalogue owner | Answer OI-02 | Before F-045's plan |

Until H1 exists the started system refuses the identity seed. Do not turn the review check off. Carry on with tasks that do not start the whole system (Phases 5 to 10 do not); T026 and T027 wait until T024 and T025 have been seen to fail for the right reason. If only start-path tasks and tasks that depend on them remain, stop with a G01 note.

## Dependencies and order

1. Phase 1 → 2 → 3 → 4 → 5 → 6.
2. After Phase 6: Phase 7 (same connector file as Phase 9, so before it) and Phase 8, which can run beside Phase 7 except `index.ts`.
3. Phase 9 after 7 and 8. Phase 10 after 9.
4. Phase 11 after 7 and 8. T063 only after T015, T060, T061 and T062.
5. Phase 12 last: T071 before T070; T074 and T075 after everything else.
6. Task numbers are labels, not the order: T069 runs in Phase 4 before T022, and T076 (added at the tasks gate) runs in Phase 5 before T032.

| Story | Needs | Independent test |
|---|---|---|
| US1 | US4 mocks, US7 core | Phase 6 |
| US2 | US1 connector | Phase 7 |
| US3 | US4 mocks, US7 core | Phase 8 |
| US4 | Pack and answer key | Phases 4 and 11 |
| US5 | Nothing | T007 with T015 |
| US6 | US1 to US3 | Phase 9 |
| US7 | US4 mocks | Phases 5 and 10 |

**Parallel examples**: US4: T018, T019, T020, T021, T069. US7: T028, T029, T076. US1: T033, T034, T035, T036. US2: T041, T042. US3: T044, T045. US6: T047, T048, T049, T050. US5 with US4 data: T007, T008, T009, T010.

**Implementation strategy**: MVP is Phases 1 to 6 (pack, mocks, safe core, directory reads). Then add US2, US3, faults, engine and probe, checking at each phase. The feature merges as one: seeds and code move together.

## Coverage

| Requirement | Test tasks (first) | Build tasks |
|---|---|---|
| FR-001 | T033, T035 | T039 |
| FR-002, FR-003 | T041 | T043 |
| FR-004 | T034 | T039 |
| FR-005 | T044, T045 | T046 |
| FR-006 | T019, T036, T059 | T023, T046 |
| FR-007 | T034, T036, T042 | T030, T039, T043 |
| FR-008 | T028, T029 | T031 |
| FR-009 | T005, T025 | T006, T040, T046 |
| FR-010 | T029 | T032, T054 |
| FR-011 | T028, T036 | T030, T039, T046, T053 |
| FR-012 | T076, T047, T049, T050 | T032, T051 |
| FR-013 | T035, T047 | T037, T051 |
| FR-014 | T028, T029 | T031, T040 |
| FR-015, FR-016 | T076, T048 | T032, T052 |
| FR-017 | T076, T047, T049 | T032, T051 |
| FR-018 | T028, T029 | T031, T032 |
| FR-019 | T003, T018, T019, T036, T071 | T038, T040, T070, T073 |
| FR-020 | T018, T019 | T022, T023 |
| FR-021 | T055 to T058 | T060 to T063 |
| FR-022 | T004, T018, T020, T021, T024, T068, T069 | T022, T023, T026, T027 |
| FR-023 | T005, T025, T065 | T006, T022, T023, T066 |
| FR-024, FR-025 | T008, T009 | T013, T014 |
| FR-026 | T007, T067 | T012 |
| FR-027, NFR-004 | T010 | T011, T015 |
| NFR-001 | T028, T068 | T031 |
| NFR-002 | T020 | T022, T023, T070 |
| NFR-003 | T024, T069 | T027 |

## Required task types

| Type | Where |
|---|---|
| Contracts and contract tests | T003, T004, T017 |
| Access grant and refusal; ring-fencing pack | T019, T025, T065, T066 |
| Mock and seed before connector | Phases 3 and 4 |
| Connector in simulated mode: mapping, fault modes, class filter | T029, T036, T047 to T049; specifications written at plan |
| Sandbox and person-run note | T070 |
| Accessibility | Not applicable: no screen |
| Observability | T028, T029, T072 (alerts are F-012's) |
| Security and scans | T025, T029, T067, T068, T075 |
| Residency | T028, T074 |
| Performance | T024 (5-minute start), T050 (limiter); headroom is F-036's |
| Infrastructure code | Not applicable: one settings file (T031); nothing is provisioned |
| Documents | T070, T072, T073 |

## Notes for analyze and the G4 approver

1. **OI-04 is moved to a named later gate** (tasks feedback 1 B2, product owner, 8 Dec 2026): it is due before any sandbox or live use of CON-16, not before G4 (H2). Reason: the build does not depend on the answer. DEC-F037-16 keeps the restrictive handling: the receipt identifier is handled as not published, sent only in the one read back to the portal that issued it, never logged or put in an error, and sent to the loopback mock only. CON-16 is never set to live. The catalogue owner and the compliance owner set the class before then.
2. **Pack version and review ids moved** after the plan was written: the base now holds 2.11.0 and `GEN-017` / `GEN-009-R7` (F-051). DEC-F037-10's own rule covers the version (T002); the ids in DEC-F037-11 and `quickstart.md` §1 are out of date.
3. **`data-model.md` §4 says "five engine items"**; §2 and CR-F037-03 name four. T013 builds the four named. The departure step has no item.
4. **T-KEY-03's rule lives in a test fixture**, because `.dependency-cruiser.cjs` is human-owned. A person may add the rule there later.
5. The two lint warnings noted in `G3.yaml` (`info-contact`) are left: no task edits a contract.

## Sources used

| Path | Version |
|---|---|
| `specs/037-public-feeds-and-consultation/spec.md`, `plan.md`, `data-model.md`, `contracts/`, `research.md`, `quickstart.md`, `threat-model.md` | As hashed in `governance/approvals/037-public-feeds-and-consultation/` G2 and G3 |
| `test-strategy.md`, `nfr-verification-plan.md`, mock and connector specifications | As on this branch at 1f49ab9; `test-strategy.md` gains one row in "Existing tests this feature changes" |
| `specs/037-public-feeds-and-consultation/review/tasks-feedback-1.md` | Tasks gate feedback 1, 8 Dec 2026 |
| `governance/decisions/WVR-E2E-01`, `WVR-PERF-01`, `DECISIONS.md` (DEC-TEST-LOAD-01) | As on this branch at 2c82aa1 |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | Preset |

## Phase 13: Convergence

- [ ] T077 [FR-012, NFR-INT-03] HIGH: make both cases of T-RATE-01 in `tests/unit/public-sources-limits.test.ts` pass again when that file runs alone (observed at convergence: the 11-read case sees 12 arrivals at the source, not 11; the 31-read case fails its 30-success count). Find whether the cause is the limiter or retry code in `connectors/public-sources/http-client.ts` and `limits.ts` sending a request twice, or the fake clock helper; fix the code if it is the former, the test set-up only if the latter (assertions unchanged), per FR-012 (partial)
- [ ] T078 [plan: test hygiene] LOW: restore `test-results/register-duplicate-timing.json`, rewritten by test runs and not part of this feature (it shows as modified), per implementation-notes "Decisions taken by default (T012 to T016)" (unrequested)
