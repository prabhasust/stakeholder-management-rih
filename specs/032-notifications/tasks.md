# Tasks: Notifications (F-032)

**Input**: `specs/032-notifications/` — `plan.md` (G3 approved), `spec.md` (G2 approved `38f05b030ac2`), `data-model.md`, `contracts/`, `test-strategy.md`, `change-requests.md`, `research.md`, `quickstart.md`.
**Feature number for scripts**: `032` (`check_traceability.py --feature 032`). Backlog id F-032, branch `sdd/F-032`.
**Commit rule**: one task per commit, message `T### [FR-###] short summary`. Tick a box only when its commit exists. The implementer changes this file only to tick boxes; anything else goes in `specs/032-notifications/implementation-notes.md`.

## Format

`- [ ] T### [P] [US#] [IDs] Description — file path (test id)`

- `[P]` = can run in parallel with other `[P]` tasks of the same block (different files, no unfinished dependency).
- `[US#]` = user story of `spec.md` (US1 reminders, US2 position approval, US3 risk escalation, US4 owner change and capture summary, US5 access and content, US6 list and choices, US7 connector and job, US8 Teams mock and seed, US9 answer key, US10 modes and safety). Setup, Foundational and Polish tasks carry no story label.
- Test ids (`T-REM-01` and so on) are those of `test-strategy.md`. **Every test task comes before the task that implements it.** A test task writes the test, runs it, and records the failing run (command and the failure seen) in `implementation-notes.md` as **Observed** evidence. Only then does the build task follow. Each test asserts what a caller observes: a response, a refusal, a count or a value, never "the function exists".
- Test data comes from the pack (2.32.0) and its answer key. A seeded-data test takes expected results from the answer key, counts the cases it ran, and fails when the count is 0.
- Commands (existing, none added): `npm run build`, `npm run lint`, `npm run type-check`, `npm test`, `npm run test:e2e`, `npm run generate`, `npm run validate`, `npm run start:local`, `npm run probe`, `python3 governance/scripts/check_residency.py`, `python3 governance/scripts/check_graph_scopes.py`.
- No task writes a human-owned file (`governance/`, `.github/`, `prompts/`, `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs`, `.claude/`). Catalogue and register changes are for a person (see "Hand-offs to a person").

## Story order and why

Priority order of `spec.md` is kept inside each phase, but the build order follows what depends on what: the Teams mock and its seed (US8) before the connector (US7) before any story that sends (US2, US3, US4, US1); the list door (US6) before the stories whose tests read the in-hub entry; the cross-cutting access pack (US5) last, because it needs every surface to exist.

---

## Phase 1: Setup

- [x] T001 [FR-023] Write test T-CTR-00 (first task of the feature): both OpenAPI files load with F-002's `loadOpenApiContract`; `teams-seed.schema.json`, `teams-answer-key.schema.json` and `notification-settings.schema.json` compile; every `$ref` resolves; every object schema sets `additionalProperties: false`; every BFF operation lists 401, 429 and 503. Run it; record the result — `tests/contract/notifications-contracts.test.ts`
- [x] T002 [FR-038] Re-read the pack version on the base branch (`data/synthetic/config/pack.json`, 2.31.0 at plan time). If another feature merged first, take the next minor and note the new target in `implementation-notes.md` (DEC-F032-13) — `data/synthetic/config/pack.json` (read only)
- [x] T003 [NFR-003] Run `npm run build`, `npm run lint`, `npm run type-check` and `npm test` on the untouched branch; record the green start as **Observed** in `implementation-notes.md`; write the "How to read this change" section header there — `specs/032-notifications/implementation-notes.md`
- [x] T004 [P] [FR-032] Create empty module folders with an `index.ts` each, following the layout of `packages/commitment-rules` and `connectors/outlook-mail`: `packages/notification-rules/`, `connectors/teams/`, `mocks/teams/`, `services/bff/src/notifications/`, `apps/web/src/features/notifications/`. Connector and mock stay in separate folders — `connectors/teams/index.ts`, `mocks/teams/server.ts` (stub)

## Phase 2: Foundational (blocks every story)

**Rule package (tests first)**

- [x] T005 [P] [FR-011] Write T-RULE-01: the 6 kinds and their 6 kind words (`Commitment reminder`, `Position waiting for approval`, `Position approved`, `Position returned`, `Risk escalation`, `Relationship owner changed`) come back in contract order — `tests/unit/notifications-rules-kinds.test.ts`
- [x] T006 [P] [FR-010] Write T-RULE-02: `teamsAllowedFor` returns `no` for a restricted record, `no` for a ring-fenced scope, `no` when the setting is unreadable, `yes` otherwise — `tests/unit/notifications-rules-teams-allowed.test.ts`
- [x] T007 [P] [FR-008, FR-043] Write T-RULE-03: event keys per data-model §4; row id = UUID v5(`eventKey:recipient`); same inputs give the same id; a person named twice gives one id — `tests/unit/notifications-rules-event-keys.test.ts`
- [x] T008 [P] [FR-015, FR-016] Write T-RULE-04: F-034 values `teams` and `teams-and-email` read as Teams on, every other value as off; `risk-escalated` is always on whatever the choice — `tests/unit/notifications-rules-channel-defaults.test.ts`
- [x] T009 [P] [FR-013] Write T-RULE-05: wording of approved placeholders only is accepted; free text is refused with the error naming `value`; the change is audited with who, when, old and new value — `tests/unit/notifications-rules-wording.test.ts`
- [x] T010 [FR-011] Implement `kinds.ts` and `words.ts` so T005 passes — `packages/notification-rules/kinds.ts`, `packages/notification-rules/words.ts`
- [x] T011 [P] [FR-010] Implement `teamsAllowedFor` so T006 passes — `packages/notification-rules/teams-allowed.ts`
- [x] T012 [P] [FR-008, FR-043] Implement event keys and the UUID v5 row id (`NOTIFICATION_NAMESPACE`) so T007 passes — `packages/notification-rules/event-keys.ts`
- [x] T013 [P] [FR-015, FR-016] Implement channel defaults and the fixed risk-escalation rule so T008 passes — `packages/notification-rules/channel-defaults.ts`
- [x] T014 [P] [FR-013] Implement the wording validator so T009 passes — `packages/notification-rules/wording.ts`

**Settings (CR-F032-07)**

- [x] T015 [FR-013, FR-016, NFR-MNT-01] Write a test that the five new settings (`notification.reminderTimes`, `notification.ringFencedScopes`, `notification.wording.<kind>`, `notification.listRetentionDays`, `notification.countReadLimit`) exist with the data-model §6 defaults, validate against `notification-settings.schema.json`, refuse bad values, and fail closed when unreadable (no reminder, every scope ring-fenced, built-in wording, retention 1, count limit 1); a change through `changeSetting` takes effect on the next read with no release — `tests/unit/notifications-settings.test.ts`
- [x] T016 [FR-013, FR-016, NFR-MNT-01] Add the five settings and their validators (`ownedBy: "F-032"`) so T015 passes — `packages/settings-catalogue/definitions/notifications.ts`, `packages/access-model/setting-validators.ts`

**Record store, access model, change path (CR-F032-01, 02)**

- [x] T017 [FR-008, FR-009, FR-010, FR-042, FR-043, NFR-RF-01, NFR-RF-03] Write T-RULE-06 to T-RULE-09: a signed-in user cannot create a row for a record they may not open, for a recipient the record does not name, for a non-hub user, with `raisedBy` of someone else, or with a supplied `teamsAllowed` (each refused, store holds 0 new rows); a valid row on a general record stores `yes`, on a restricted or ring-fenced record stores `no`; delete is refused for a user, an administrator and the job identity; a row older than 30 days is hidden from the list but stays in the store; a second create of the same event and recipient is refused; the job identity reads only the columns RS-48 lists — `tests/security/notifications-store-rules.test.ts`
- [x] T018 [FR-008, FR-043] Add `notification` and `notification-choice` canonical schemas (`additionalProperties: false`, data-model §2, §3) — `packages/canonical-model/` (new schema files beside the existing ones)
- [x] T019 [FR-008, FR-042, FR-043] Add the two tables, the `If-Match` conditional claim and the reads for the job identity to CON-08 — `connectors/record-store/`
- [x] T020 [FR-008, FR-010, FR-042, FR-043] Add rules RS-47 to RS-51 to the records mock so T017 passes — `mocks/record-store/` (rules file and table definitions)
- [x] T021 [P] [FR-043] Add the `records-notification-job` persona beside `RECORDS_REMINDER_CHECK_PERSONA_ID` — `mocks/shared/persona` (existing persona file)
- [x] T022 [FR-010, NFR-RF-01, NFR-RF-03] Class both tables `general-personal`, add them to the ring-fencing registries, reuse `party-is-caller` for choices and a recipient-is-caller read for notifications; no administrator right on either — `packages/access-model/`
- [x] T023 [FR-046, FR-010] Write T-HOOK-01 through the started backend's `AccessControlledRecords.changeScopeAndSensitivity`: every pending, held-aside and outcome-unknown row of the record and of its children becomes `teamsAllowed` `no` with the new scope and sensitivity; sent rows are unchanged; a `no` never returns to `yes` (`conflict`) — `tests/system/notifications-scope-change.test.ts`
- [x] T024 [FR-046, FR-010] Implement RS-50 inside the scope-change store action (same transaction) and name the step in the doc comment of `changeScopeAndSensitivity` so T023 passes — `mocks/record-store/` (scope-change action), `services/bff/src/access/access-scope-change.ts` (comment only)

**Background service (CR-F032-08)**

- [x] T025 [FR-042, FR-045] Write a test that `outcome_unknown` is a valid failure category and job-control value, and that the simulated start gives the recipient guard the seeded hub users (today `[]`) — `tests/unit/notifications-job-enum.test.ts`
- [x] T026 [FR-042, FR-045] Add `outcome_unknown` to `FailureCategory` and the job-control enum; pass the seeded hub users to `createTestHubUserList` so T025 passes — `services/background/src/domain/job.ts`, `scripts/start-background-simulated.ts`

**Raise builder (ADR-F032-04)**

- [x] T027 [FR-003, FR-005, FR-009, FR-010, FR-043] Write tests for `notificationRowsFor`: a non-hub recipient is left out and only counted (`notNotifiedCount`), never named; a recipient who may not open the record is left out and counted; a person named twice gets one row; a restricted or ring-fenced record gives `teamsAllowed` `no`; an unreadable hub-user list refuses every recipient; the rows hold references only (no title, name, date or comment) — `tests/unit/notifications-raise.test.ts`
- [x] T028 [FR-003, FR-005, FR-009, FR-010, FR-043] Implement `notificationRowsFor` so T027 passes — `services/bff/src/notifications/raise.ts`

**Checkpoint**: rule package, settings, two tables with RS-47 to RS-51, the RS-50 hook, the enum and the raise builder pass their tests.

---

## Phase 3: User Story 8 — Teams mock seeded from the pack (Priority: P1)

**Goal**: A developer with no tenant and no internet starts a Teams mock that copies the Graph interface for the one operation used, applies "seen only by its recipient", has five fault modes, and holds a pack-derived seed.
**Independent test**: `npm run start:local` with no network; read the mock's description, status view and request log; run the access plant; switch each fault on; play the sample scenario; reset.

### Tests first (US8)

- [x] T029 [P] [US8] [FR-033, FR-035, FR-036, FR-037, SYN-SEED-01, SYN-SEED-02, SYN-SEED-03, SYN-SEED-04, SYN-SEED-05, SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-DAT-04, SIM-DAT-09, SIM-DAT-10, SIM-MCK-10, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, NFR-SEC-D07] Write T-MCK-04 to T-MCK-07 and T-MCK-10 to T-MCK-12: the seed records pack version 2.33.0 and carries scope, sensitivity, responsible person, who may see it and recipient on every item; a seed from another version is refused at start; every item is a type 5, 6 or 28 pack item except the two fault fixtures; dates are offsets re-based at start; every item is at or below `general` (fails on any exception); real-interface and seed forms match; building twice from the same configuration and fixed seed gives identical files; the safety scan finds only simulation domains, no identifier, no person's name, the `SIMULATED DATA` marker — `tests/contract/teams-seed.test.ts`
- [x] T030 [P] [US8] [FR-034, SYN-SEED-05, SYN-TIM-01] Write T-MCK-08: the seed holds at least the Story 8 scenario 8 counts (4 reminder steps; FS-NOT-02, 03 approved, 03 returned, 04, 07; 1 capture-waiting; each matching a pack record; all CON-04 plants the pack holds — 1 today; 2 fault fixtures); the test names the plant count and fails if any is short — `tests/contract/teams-seed-counts.test.ts`
- [x] T031 [P] [US8] [FR-038, SYN-SEED-04, SIM-MCK-14] Write T-MCK-18: pack version is the minor step above the base, all 25 seed files in `data/synthetic/seeds/` record it, and every existing mock's start-up test passes against its re-derived seed — `tests/contract/pack-version-seeds.test.ts`
- [x] T032 [P] [US8] [FR-030, FR-031, SIM-MCK-05, SIM-MCK-06, SIM-MCK-07, SIM-MCK-15, SIM-MCK-16, SIM-MCK-17, SIM-M365-01, SIM-M365-02, SIM-M365-04, SIM-M365-05] Write T-MCK-02, 03, 13 to 15, 17, 20: Graph addresses, field names and error format; 429 carries a retry time (own request limit setting, P-03: 30 requests per 1,000 ms, Retry-After 1); reset returns to seed state; the description states mock version, copied interface version, every rule and every left-out item with its carrier; a real-identity token is refused; the status view shows counts only (no text, no recipient); in duplicate mode the mock answers twice or keeps two copies and removes no repeat — `tests/contract/teams-mock.test.ts`
- [x] T033 [P] [US8] [FR-032, SIM-MCK-13, SIM-MCK-14, SIM-MCK-18, SIM-CON-10, NFR-INT-09, NFR-INT-10] Write T-MCK-01, T-MCK-16, T-SEC-01: all mocks including Teams start with one command, offline, ready in 5 minutes; the Teams mock is absent from the deployment inventory; `mocks/teams/` and `connectors/teams/` are separate; no product code imports `mocks/` — `tests/system/teams-mock-start.test.ts`, `tests/security/teams-separation.test.ts`
- [x] T034 [P] [US8] [FR-044] Write T-MCK-19: the scenario engine plays the sample `teams.meeting` step; the mock then holds a meeting with its transcript, hosted by the side the step says; transcript content is at or below `general` and passes the same item check; the hub's connector reads none of it — `tests/system/teams-meeting-intake.test.ts`
- [x] T035 [P] [US8] [FR-034, FR-041, SIM-MCK-16] Write the plant test T-MCK-09: after a full run that sends to the plant's seeded recipient and to another seeded user, the mock's request log holds no message to any recipient containing a plant value or any record fact at all; the plant's record gives an in-hub entry only to its permitted viewer. Expected to stay red until US5 wiring exists (marked in notes). Depends on the SYS-006 notification delivery line: if the line is not on this branch when the test runs, record it as expected-blocked (as T097), never as passing — `tests/security/teams-plants.test.ts`

### Build (US8)

- [x] T036 [US8] [FR-033, FR-034, FR-036, SYN-SEED-01] Write the generator extension that builds Teams items from content types 5, 6 and 28 (types 5 and 6 above `general` are not seeded and are counted, P-09), with offsets, markers and the notification wording produced from the same wording settings — `data/synthetic/teams-items.ts`
- [x] T037 [US8] [FR-035, SYN-SEED-04] Replace `PLANT-ACCESS-007` and `FAULT-SYS-003-DUPLICATE` with `general` versions, keep `FAULT-SYS-003-MALFORMED`, and name seeded hub users (not mock personas) in the plant — `data/synthetic/test-plants.ts`
- [x] T038 [US8] [FR-038, SYN-SEED-01] Merge the Teams items in `generate-pack.ts`, raise `packVersion` to 2.32.0 (or the version T002 decided), run `npm run generate` so all 25 seed files are re-derived, and run `npm run validate` — `data/synthetic/generate-pack.ts`, `data/synthetic/config/pack.json`, `data/synthetic/seeds/*.json`
- [x] T039 [P] [US8] [FR-030, FR-031, SIM-M365-01, SIM-MCK-01] Implement the Graph slice endpoint, mock-token check, TLS-only listener on 127.0.0.1:3455, the notification store with TM-01 to TM-07 and the "seen only by its recipient" rule — `mocks/teams/server.ts`, `mocks/teams/notification-store.ts`, `mocks/teams/access-rules.ts`
- [x] T040 [P] [US8] [FR-030, SIM-MCK-05] Implement the five fault modes (down; slow 10,000 ms; throttled 429 with retry time; bad data; duplicate with no de-duplication) and the self-throttle — `mocks/teams/faults.ts`, `mocks/teams/self-throttle.ts`
- [x] T041 [P] [US8] [FR-044] Register the `teams.meeting` intake with the scenario engine and ship the sample scenario — `mocks/teams/engine-intake.ts`, `mocks/teams/scenarios/sample-teams-meeting.json`
- [x] T042 [US8] [FR-030, FR-031, SIM-MCK-17] Implement the description (versions, rules, left-out list with carriers incl. OI-F032-R2CARRIERS), the status view, the request log and reset; align it with `mock-specifications/teams-mock.md` and write `mocks/teams/SPEC.md` — `mocks/teams/description.ts`, `mocks/teams/SPEC.md`
- [x] T043 [US8] [FR-032, SIM-MCK-14] Replace the generic `mock-SYS-003` part with the `teams-mock` part on 3455 and list the Graph slice as consumed and the notifications contract as served — `scripts/local-system/system-definition.ts`, `scripts/local-system/served-contracts.ts`
- [x] T044 [US8] [FR-041] No registration here. The three probe door ids (`notifications-list`, `notifications-count`, `notification-choices`) are registered once, in T106 after T080 builds the doors, so `npm run probe` has no door without a handler at the Phase 3 to 6 checkpoints — no file
- [x] T045 [US8] [FR-030, FR-033] Run T029 to T034 and `npm run start:local`; record the passing run and the scenario play in `implementation-notes.md` — `specs/032-notifications/implementation-notes.md`

**Checkpoint**: the Teams mock starts with the other mocks, holds the 2.32.0 seed and passes its tests (T035 may stay red until US5).

---

## Phase 4: User Story 9 — Answer key for every Teams connector test (Priority: P2)

**Goal**: every Teams seed item has an answer-key entry naming backend, recipient and expected result of each connector test that uses it.

- [x] T046 [US9] [SYN-KEY-04, SYN-KEY-06, FR-039] Write T-KEY-01 to T-KEY-04: each seed item has an entry naming backend `SYS-003`, the recipient and each connector test with its expected result; each plant names the seeded user who may see it, one who may not, and the outcome for each; each fixture names the fault and expected error; no mock or hub code loads the key; the test counts entries and fails at 0 — `tests/contract/teams-answer-key.test.ts`
- [x] T047 [US9] [SYN-KEY-06, FR-039] Implement the Teams answer-key entries to the `teams-answer-key.schema.json` shape and merge them beside `addOutlookAnswerKey` — `data/synthetic/teams-answer-key.ts`, `data/synthetic/generate-pack.ts`
- [x] T048 [US9] [SYN-KEY-04, FR-039] Run `npm run generate`, then T046 and T030; record the result — `specs/032-notifications/implementation-notes.md`

---

## Phase 5: User Story 7 — Teams connector and the send job (Priority: P1)

**Goal**: CON-04 sends one content-free notification to one hub user as the notification service identity, reports every failure plainly, and the job keeps the once-only record, holds failures aside and never reads a business record.
**Independent test**: call the connector against the mock in each fault mode; run the job twice for one event; read the mock's request log and the rows' `teamsState`.

### Tests first (US7)

- [x] T049 [P] [US7] [FR-018, FR-019, FR-043] Write T-CON-01 to T-CON-03: the mock's request log shows one message to that user sent as the notification service identity holding only the kind words and the list link; the connector offers exactly send, health and capabilities (no read of chats, channels, meetings or transcripts, no channel post, no guest message); a recipient not on the hub-user list gets `not_allowed` and the mock receives nothing — `tests/contract/teams-connector-send.test.ts`
- [x] T050 [P] [US7] [FR-020, FR-029, SIM-CON-04, SIM-CON-05, SIM-MCK-05] Write T-CON-04 to T-CON-07 and T-CON-09: throttled waits at least the retry time, then logs one message or returns `throttled` and is never reported sent; slow (10 s) with the 8,000 ms attempt limit returns `timeout`; down opens the breaker for 30,000 ms and returns `unavailable`; malformed reply returns `bad_data`; health reports the mock's state in each mode and every failure is one of the shared errors — `tests/contract/teams-connector-faults.test.ts`
- [x] T051 [P] [US7] [FR-008, FR-042, SIM-CON-05, NFR-INT-03] Write T-CON-08 and the duplicate-mode part of T-MCK-20: the same notification passed twice, and the mock in duplicate mode, give two copies at the mock and no de-duplication in connector or mock; the same event raised twice gives one job send and one entry in the job's sent record. Depends on the SYS-006 notification delivery line: if the line is not on this branch when the test runs, record it as expected-blocked (as T097), never as passing — `tests/integration/teams-send-once.test.ts`
- [x] T052 [P] [US7] [FR-021, FR-042, NFR-INT-13] Write T-CON-10 and T-LOG-01: connector logs, telemetry, run history and diagnostics hold operation, outcome, duration and retry count and no notification text and no recipient id — `tests/security/notifications-logs.test.ts`
- [x] T053 [P] [US7] [FR-007, FR-042, FR-045, NFR-AVL-11] Write T-CON-06, T-CON-11, T-CON-12: when the mock is down the row is held aside with its reason, no automatic retry, and the in-hub entry exists; a timeout after Teams may have accepted gives `outcome-unknown`, held aside, never resent; a claimed row found at start-up becomes `outcome-unknown`; on send-back by an administrator the checks run again: an event row uses the stored decision and the hub-user list (job reads no record; a stored `no` stays `no`), a reminder uses the SYS-006 step 1 sensitivity and scope and the commitment's status, a stale reminder is discarded with the logged reason `source-record-withdrawn`. Depends on the SYS-006 notification delivery line: if the line is not on this branch when the test runs, record it as expected-blocked (as T097), never as passing — `tests/integration/notification-job-hold-aside.test.ts`
- [x] T054 [P] [US7] [FR-043, FR-010] Write T-RACE-01: a scope change before the claim gives 0 calls and `not-sent` with reason `teams-not-allowed`; a change after the claim gives exactly 1 content-free message, row `sent`, and `teamsAllowed` `no`. Depends on the SYS-006 notification delivery line: if the line is not on this branch when the test runs, record it as expected-blocked (as T097), never as passing — `tests/integration/notification-race.test.ts`
- [x] T055 [P] [US7] [FR-043, FR-018, NFR-SEC-A11] Write T-START-01, **Phase 5 part (mock and sending job)**: `startSystem()` serves the Teams mock on 3455 and registers `notification-send`; F-012's catalogue check passes only with the catalogue wording and the job is refused at start when the listing is missing (OI-F032-SVC-OUTBOX); the job reads no business record. The **closing part** (the started system serves the notification operations on their five paths) is written here as a separate test file, `tests/system/notifications-start-doors.test.ts`, marked expected-red, and is run and recorded only in T126 after Phase 11. Depends on the SYS-006 notification delivery line: if the line is not on this branch when the test runs, record it as expected-blocked (as T097), never as passing — `tests/system/notifications-start.test.ts`
- [x] T056 [P] [US7] [FR-007, NFR-001, NFR-PERF-08] Write T-PERF-01, **Phase 5 part (mock and sending job)**: a row created through the store under the job's rules reaches the mock, and the in-hub row and the Teams message are each within 5 minutes of the event, read from run history and row times (`raisedOn`, `teamsSentOn`). No door or raise path is wired by hand to make it pass. The **closing part** (one delivery of each of the 6 kinds, through the doors and the job) is written here as a separate test file, `tests/system/notifications-perf-kinds.test.ts`, marked expected-red, and is run and recorded only in T126 after Phase 11. Depends on the SYS-006 notification delivery line: if the line is not on this branch when the test runs, record it as expected-blocked (as T097), never as passing — `tests/system/notifications-perf.test.ts`

### Build (US7)

- [x] T057 [US7] [FR-022, SIM-CON-02, SIM-CON-06] Write the connector specification from `connector-specifications/CON-04.md`: operations, permission (service identity, least permission, approved in the register before use outside simulated mode), data classes, limits, error handling, modes, what simulation cannot prove — `connectors/teams/SPEC.md`
- [x] T058 [P] [US7] [FR-019, FR-023, SIM-CON-01, SIM-CON-03, SIM-CON-07] Implement the port (`sendNotification`, `health`, `capabilities`) and the single field mapping (kind to preview text and template parameter, recipient to user id, fixed topic from settings) — `connectors/teams/port.ts`, `connectors/teams/mapping.ts`
- [x] T059 [P] [US7] [FR-020, FR-021] Implement the Graph client on `node:https` with TLS minimum 1.2, `client-request-id`, 8,000 ms attempt limit, 2 retries with 500 ms back-off, `Retry-After`, breaker (5 failures / 30,000 ms) and vendor-error mapping to the shared errors plus `not_allowed` — `connectors/teams/graph-client.ts`, `connectors/teams/vendor-errors.ts`
- [x] T060 [US7] [FR-018, FR-019, FR-021, FR-025] Implement `teams-connector.ts`: hub-user check, service identity only, stateless, no content or recipient in logs — `connectors/teams/teams-connector.ts`
- [x] T061 [US7] [FR-043, FR-018] Implement the job's adapters: rows through CON-08 under RS-48 and RS-49, and the CON-04 sender behind the job's port — `services/background/src/adapters/dataverse-notification-rows.ts`, `services/background/src/adapters/teams-sender.ts`
- [x] T062 [US7] [FR-007, FR-008, FR-042, FR-043, FR-045, NFR-ARC-12, NFR-INT-03] Implement the `notification-send` job (every 60 s): claim a `pending` row by conditional update (the single decision point), apply Teams choices, send, record `sent` / `held-aside` / `outcome-unknown` / `not-sent`, check the sent record before every send, write run-history event and delivery times — `services/background/src/jobs/notification-send.ts`
- [x] T063 [US7] [FR-045] Implement send-back and discard re-checks for held-aside and outcome-unknown items — `services/background/src/jobs/notification-send.ts`
- [x] T064 [US7] [FR-018, FR-019, FR-020, FR-043] Run T049 to T054 and the Phase 5 parts of T055 and T056 (mock and sending job only); record the failing-then-passing runs in `implementation-notes.md`. The closing parts of T055 and T056 are not recorded as passing here; their pass is recorded in T126 — `specs/032-notifications/implementation-notes.md`

**Checkpoint**: a row created by hand reaches the mock exactly once, or is held aside with a reason.

---

## Phase 6: User Story 10 — Mode by setting, refuse live, send only approved data (Priority: P3)

**Goal**: sandbox is one setting; live and a target outside Australia are refused; only `general` data is sent.

- [x] T065 [P] [US10] [FR-024, FR-026, FR-027, FR-025, NFR-INT-05, NFR-INT-08, SIM-MCK-03, SIM-MCK-04, SIM-MCK-08, SIM-MCK-09, SIM-MCK-10, SIM-MCK-11, SIM-MCK-12] Write T-MODE-01 to T-MODE-06: sandbox by one setting with no package change and no credential in code or settings; live refused in a simulation environment; location outside Australia or not recorded refuses enabling; the same contract tests run in simulated mode (ready for a person in sandbox); one request id appears in every log through the mock's request log; a send holding one field of each of the seven data classes delivers only `general` plus the recipient id and logs the drop — `tests/integration/teams-modes.test.ts`
- [x] T066 [P] [US10] [FR-023, FR-028, NFR-005, NFR-PERF-10] Write T-MODE-07 to T-MODE-09: the specification states the required items (checked at review E12); one contract file is used by tests and the mock and the mapping test passes with no Teams type reaching the caller; the connector's test-only limit holds back extra calls and loses none — `tests/integration/teams-contract-limits.test.ts`
- [x] T067 [P] [US10] [NFR-002, NFR-SEC-D01, FR-026, NFR-ARC-01, NFR-ARC-02, NFR-004] Write T-MODE-10, T-MODE-11, T-TLS-01: TLS below 1.2 or plain HTTP is refused by connector and mock; the connector is enabled outside simulated mode only when the recorded location is Australia (`Australia` required; the catalogue placeholder counts as not Australia) — `tests/integration/teams-tls-residency.test.ts`
- [x] T068 [US10] [FR-024, FR-026, NFR-INT-05] Implement mode selection (simulated default, sandbox by one setting, live refused) in the only place the mode is read, the location check and the stand-in secret store use — `connectors/teams/settings.ts`, `connectors/teams/index.ts`
- [x] T069 [US10] [FR-025, FR-027, FR-028] Implement the data-class filter with the logged drop, the request-id pass-through and the request limiter — `connectors/teams/teams-connector.ts`, `connectors/teams/graph-client.ts`
- [x] T070 [US10] [FR-029, SIM-CON-08, SIM-M365-06] Write the note of what a person must run in sandbox mode (contract tests unchanged, parity, real access rules and Teams limits, OI-01, OI-03) — `connectors/teams/SANDBOX-HANDOFF.md`
- [x] T071 [US10] [FR-024, FR-026] Run T065 to T067 and `python3 governance/scripts/check_graph_scopes.py` (no scope string in code, DEC-F032-14); record the results — `specs/032-notifications/implementation-notes.md`

---

## Phase 7: User Story 6 — In-hub list and channel choices (Priority: P2)

**Goal**: each user sees only their own notifications, newest first, with the access decision made as the viewer at every read, and chooses Teams on or off per kind (risk escalation fixed on).
**Independent test**: sign in as seeded users, open the header control and the profile section, change choices, raise events and read the result.

### Tests first (US6)

- [x] T072 [P] [US6] [FR-014, FR-010, FR-047, NFR-SEC-L01, FS-ACC-03, FS-ACC-04] Write T-LIST-01 to T-LIST-03: the list is newest first with read marks and an unread count; mark one and mark all as read lower the count; an entry for a record the user can no longer open is neither shown nor counted; a request for another user's list is refused with one body and written to the security log with no notification content; the page is at most 100 items and the count reads at most 200 rows; a store outage gives 503, never a partial page — `tests/system/notifications-list.test.ts`
- [x] T073 [P] [US6] [FR-015, FR-016, FS-DQ-05, FS-ADM-01] Write T-LIST-04 to T-LIST-07: a user turns Teams off per kind and the next notification respects it; turning off risk escalation is refused with the reason (400 `risk_escalation_fixed`); a muted commitment reminder still appears in the list; an administrator default applies to users with no choice of their own — `tests/system/notifications-choices.test.ts`
- [x] T074 [P] [US6] [FR-017, NFR-UX-01, NFR-UX-02, NFR-UX-03, NFR-UX-04, NFR-UX-05] Write T-LIST-08 to T-LIST-10 and T-PIC-01 (browser): axe finds no WCAG 2.1 AA failure at 1440×900 and 390×844; contrast 4.5:1 (3:1 large text and interface parts); unread and sensitivity never by colour alone; works in current Edge, Chrome, Teams desktop and mobile; the keyboard walk-through (open, read, open an entry, mark all read, change and save a choice) works with visible focus; pictures of all seven states of plan.md:134 (loading, empty, unread, all read, error, capture summary shown, risk escalation fixed) are taken from the system started by `npm run start:local`, in the light theme of `design/design-system.md`, and compared with that reference, each difference fixed or recorded (P21). T-PIC-01 in `test-strategy.md` is brought into line by T124 — `tests/e2e/notifications.spec.ts`
- [x] T075 [P] [US6] [FR-047, NFR-PRV-05, NFR-PRV-06] Write T-LIST-11: the find, correct and export procedure includes both tables and the notice says notifications and choices are kept — `tests/system/notifications-dsar.test.ts`
- [x] T076 [P] [US6] [FR-006, FS-NOT-06, FS-CAP-06] Write T-CAP-02 to T-CAP-04: a user with 3 capture items waiting they may open sees one summary entry with the number 3 and a link to the capture inbox and nothing of their content; 0 waiting gives no entry; nothing is stored, scheduled or sent to Teams for it, with no user signed in — `tests/system/notifications-capture-summary.test.ts`

### Build (US6)

- [x] T077 [US6] [FR-014, FR-010, FR-047] Implement list and count as the viewer: read the record as the viewer at every read, hide an entry for a record the viewer may not open or after the retention setting (hiding, never deleting), 100-item page, 200-row count limit, security-logged refusals — `services/bff/src/notifications/list.ts`, `services/bff/src/notifications/count.ts`, `services/bff/src/notifications/item-words.ts`
- [x] T078 [US6] [FR-015, FR-016] Implement the choice doors and rule RS-51 use, with `risk_escalation_fixed` — `services/bff/src/notifications/choices.ts`
- [x] T079 [US6] [FR-006, FS-NOT-06] Implement the capture summary using F-018 `countNewItems` as the calling user; never stored, never pushed — `services/bff/src/notifications/capture-summary.ts`
- [x] T080 [US6] [FR-014, FR-015, FR-047] Implement the six operations on five paths with the route table, 401, 429, 503 responses, undeclared properties refused, and the probe adapters for the three door ids — `services/bff/src/api/notification-doors.ts`
- [x] T081 [P] [US6] [FR-017] Add `"notifications"` to `HeaderPlace` and draw the registered control in the existing empty place — `apps/web/src/shared/shell/header-controls.ts`, `apps/web/src/shared/shell/Header.tsx`
- [x] T082 [P] [US6] [FR-014, FR-017] Build the header notifications control and list with F-035's shared feed parts, states loading / empty / unread / all read / error — `apps/web/src/features/notifications/NotificationsControl.tsx`, `apps/web/src/features/notifications/NotificationList.tsx`
- [x] T083 [P] [US6] [FR-015, FR-017] Build the profile notification section (Teams toggle per kind, risk escalation fixed on with the reason) — `apps/web/src/features/notifications/ProfileNotificationSection.tsx`
- [ ] T084 [US6] [FR-047, NFR-PRV-05, NFR-PRV-06] Add both tables to the find, correct and export procedure and update the notice text — the paths are **to be found**: plan.md does not name them, and a search for "find, correct" under `docs/` and `apps/web/` finds only `docs/roadmap.md`. Locate the procedure and the notice first and record the exact paths in `implementation-notes.md` (disclosed in the G4 pack)
- [ ] T085 [US6] [FR-014, FR-015, FR-017, FR-047] Run T072 to T076 and `npm run test:e2e`; record the runs and the picture comparison. The record step covers all seven states of plan.md:134 (loading, empty, unread, all read, error, capture summary shown, risk escalation fixed), pictures taken from the system started by `npm run start:local`, light theme of `design/design-system.md` — `specs/032-notifications/implementation-notes.md`

---

## Phase 8: User Story 2 — Position approval notifications (Priority: P1)

**Goal**: the approver hears of a submitted position; the author and owner hear of approval or return; no return comment travels.
**Independent test**: submit, approve and return pack positions as seeded users.

- [x] T086 [P] [US2] [FR-003, FR-001, FR-043, FS-NOT-02, FS-NOT-03, FS-POS-04] Write T-POS-01 to T-POS-03: submit gives the named approver one entry and one Teams message "Position waiting for approval" within 5 minutes; approve and return give the author and the owner one entry and one message each ("Position approved" or "Position returned"); author = owner gets one; the return comment is in neither entry nor message; door reply carries `notNotifiedCount`. Depends on the SYS-006 notification delivery line: if the line is not on this branch when the test runs, record it as expected-blocked (as T097), never as passing — `tests/system/notifications-positions.test.ts`
- [x] T087 [US2] [FR-003, FR-043] Add the optional notification rows to `changePositionState` in the same transaction for submit, approve and return — `mocks/record-store/position-action-call.ts`
- [x] T088 [US2] [FR-003, FR-043] Build the rows with `notificationRowsFor` in the three doors and add optional `notNotifiedCount` (0 to 50) to their replies — `services/bff/src/api/position-write-doors.ts`
- [x] T089 [US2] [FR-003, FS-NOT-02, FS-NOT-03] Run T086; record the failing-then-passing runs — `specs/032-notifications/implementation-notes.md`

---

## Phase 9: User Story 3 — Risk escalation, always (Priority: P1)

**Goal**: named escalation contacts hear within 5 minutes and cannot mute it; a restricted risk reaches them in the hub only.
**Independent test**: escalate seeded risks with every channel muted.

- [x] T090 [P] [US3] [FR-004, FR-001, FS-NOT-04, FS-RSK-02, FS-RSK-03, NFR-PERF-08] Write T-ESC-01 to T-ESC-06: each of two contacts gets one entry and one "Risk escalation" message within 5 minutes; a contact with every choice off still gets both; the same level again notifies nobody, ELT to Board notifies the Board's contacts once; a contact who may not open the risk gets nothing and the person who set the flag is told 1 could not be notified; a restricted or ring-fenced risk gives an entry only (no Teams message); changing the contact list changes the next escalation with no release; an empty list is recorded as 0 contacts notified. Depends on the SYS-006 notification delivery line: if the line is not on this branch when the test runs, record it as expected-blocked (as T097), never as passing — `tests/system/notifications-escalation.test.ts`
- [x] T091 [US3] [FR-004, FR-043] Add one notification row per event recipient to the escalation change set (flag, history, event and rows in one change) and replace the "What F-032 must do" section of F-023's event contract with the pointer to ADR-F032-04 — `services/bff/src/risks/escalation.ts`, `specs/023-risk-and-escalation-register/contracts/escalation-event.md`
- [x] T092 [US3] [FR-004, FS-NOT-04] Run T090; record the failing-then-passing runs — `specs/032-notifications/implementation-notes.md`

---

## Phase 10: User Story 4 — Owner change and capture summary (Priority: P2)

**Goal**: the old and new primary owner hear of a change; a secondary change sends nothing. (The capture summary is built and tested in Phase 7, T076 and T079.)

- [x] T093 [P] [US4] [FR-005, FR-046, FS-NOT-07, FS-REG-06, BRU-08] Write T-OWN-01: a primary owner change gives the old and the new owner one entry and one "Relationship owner changed" message each; a secondary change gives nothing; reply carries `notNotifiedCount`. Depends on the SYS-006 notification delivery line: if the line is not on this branch when the test runs, record it as expected-blocked (as T097), never as passing — `tests/system/notifications-owner-change.test.ts`
- [x] T094 [US4] [FR-005, FR-046] Add rows for the old and new primary owner to `changePrimaryOwnerDoor`'s change set beside the F-035 activity entries; add optional `notNotifiedCount` to the reply — `services/bff/src/api/register-owner-doors.ts`
- [x] T095 [US4] [FR-005, BRU-08] Run T093; record the failing-then-passing runs — `specs/032-notifications/implementation-notes.md`

---

## Phase 11: User Story 1 — Commitment reminders (Priority: P1)

**Goal**: owners are reminded 7 days before, 1 day before and on the day; owner, consulted and informed users weekly while overdue; nothing after Done or Cancelled; once each.
**Independent test**: advance `SimulatedClock` across each step for answer-key commitments.

- [x] T096 [P] [US1] [FR-002, FR-007, FR-008, FR-016, FS-NOT-01, FS-COM-03] Write T-REM-01 to T-REM-08: per answer-key commitment and step, the owner gets one entry and one "Commitment reminder" message at the step time (09:00 Canberra default); overdue goes to owner and informed users on due+1, +8, +15; Done or Cancelled gets none; a rerun or a restart gives each recipient one; delivery within 5 minutes with both times in run history; a commitment created inside 7 days or already overdue gets only the steps ahead; a due-date change re-plans without re-sending; above `general` no title is read and the entry shows no title. The 09:00 default is the default of the hub's configured time zone setting (spec A-02, DEC-F032-10), which the test reads; no client-specific place name appears in code or tests (P16). Depends on the SYS-006 notification delivery line: if the line is not on this branch when the test runs, record it as expected-blocked (as T097), never as passing — `tests/system/notifications-reminders.test.ts`
- [x] T097 [P] [US1] [FR-002, FS-COM-02] Write T-REM-09 and T-REM-10 (consulted user treated as informed; a consulted user who may not open gets nothing). FS-COM-02 stays **expected-blocked** until OI-F032-CONSULTED closes (it closes with the same SYS-006 catalogue record as OI-F032-SVC-OUTBOX): write and run both tests, record "blocked", do not count them as pass — `tests/system/notifications-reminders-consulted.test.ts`
- [x] T098 [P] [US1] [FR-002, FR-001] Write a test that the job's commitment read uses only the listed two-step read: step 1 reads exactly the listed fields, step 2 reads `title` only for a `general` commitment, no description, closure note, link or history is read, nothing is written to SYS-006 beyond the job's own notification rows and sent record; a title never appears in a Teams message — `tests/security/notifications-reminder-read.test.ts`
- [x] T128 [US1] [FR-002, FS-COM-02] Add the consulted recipients to F-021's answer key, before T127. In `data/synthetic/commitment-answer-key.ts`, the overdue-step reminders (`remindersOf`, where `wanted` is the owner plus informed users) gain the commitment's `consultedIds`, filtered by what each consulted user may see (`sees`), with the owner still counted once. The values are derived from the generated pack's commitments and consulted links, never typed in (P10). Run `npm run generate` and `npm run validate` and record both results. F-021's existing expectations stay unchanged: only the consulted recipients are added, and F-021's existing tests must pass without edits. **Depends on OI-F032-CONSULTED**, which closes with the same SYS-006 record as OI-F032-SVC-OUTBOX: if that record is not on this branch when T127 runs against these entries, T127 (a) is expected-blocked and is not counted as passing (as T097) — `data/synthetic/commitment-answer-key.ts`, `specs/032-notifications/implementation-notes.md`
- [x] T127 [P] [US1] [FR-002] Write the tests for CR-F032-03 first, after T128 has added the consulted recipients to the answer key, and record a failing run in `implementation-notes.md` before T099 and T100; with OI-F032-CONSULTED open, record (a) as expected-blocked, never as passing: (a) F-021's TS-15 answer-key expectations (the consulted recipients T128 derived) are asserted (a consulted user is treated as informed in the overdue steps; an owner who is also consulted gets one entry) and TS-16 expects `consulted` and `scope` and `sensitivity` where F-021's contract now carries them, while every existing F-021 expectation stays as it is; (b) `readReminderConsulted` in CON-08 returns the consulted users of a commitment through the mock's rule RS-23 and nothing else. A F-021 test is never weakened to make it pass; the answer key supplies the expected values — `tests/unit/commitment-due-reminders.test.ts`, `tests/integration/commitment-reminders-key.test.ts`, `tests/security/commitment-reminder-content.test.ts` (F-021's files, expectations added), `tests/integration/record-store-reminder-consulted.test.ts`
- [x] T099 [US1] [FR-002] Amend F-021's rule R-4 and types for consulted users and scope: `ReminderCommitment` gains `consulted` and `scope`, `Reminder` gains `sensitivity` and `scope`; change both callers in the same task; amend `contracts/commitment-reminders.md`; make T127's F-021 expectations (TS-15, TS-16) pass without weakening any F-021 test — `packages/commitment-rules/due-reminders.ts`, `specs/021-commitments-and-obligations/contracts/commitment-reminders.md`
- [x] T100 [US1] [FR-002] Add `readReminderConsulted` to CON-08 and use it in the reminder reader adapter behind a switch that stays off until OI-F032-CONSULTED closes, and allow the consulted relationship in the records mock rule RS-23, so T127 (b) passes — `connectors/record-store/` (`readReminderConsulted`), `services/background/src/adapters/commitment-reminder-reader.ts`, `mocks/record-store/` (rule RS-23)
- [x] T101 [US1] [FR-002, FR-016] Implement reminder raising in the job: `dueRemindersOn` through the listed read, `teamsAllowed` from the step 1 sensitivity and scope, step times from `notification.reminderTimes`, create rows as the job identity under RS-47 — `services/background/src/jobs/notification-send.ts`
- [x] T102 [US1] [FR-002, FS-NOT-01] Run T096 to T098, T128 and T127; record the failing-then-passing runs and the blocked ones — `specs/032-notifications/implementation-notes.md`

---

## Phase 12: User Story 5 — Only entitled hub users are notified; nothing about a record leaves in a message (Priority: P1)

**Goal**: a notification never reaches a non-hub user or a user who may not open the record, and never carries a record fact into Teams.
**Independent test**: raise each event with a recipient list mixing entitled hub users, non-entitled hub users and an outside address; read both mocks and each user's list.

- [x] T103 [P] [US5] [FR-009, FR-010, FR-011, FR-012, FR-041, BRU-12, FS-AIG-05, FS-ACC-01, FS-ACC-05, FS-SOC-05, NFR-INT-13, NFR-RF-01, NFR-RF-04] Write T-RF-01 to T-RF-06 and T-RF-09: a non-hub address is refused and counted by reason, never named; a user in another scope gets nothing on any channel; each Teams message holds only kind words and the list link (no title, name, date, badge, record link, field); each in-hub entry holds only the permitted items; following the link re-checks access and shows the usual no-access answer after access is lost; the Teams mock's request log holds no recipient outside the hub; a restricted or ring-fenced record gives an entry only — `tests/security/notifications-access.test.ts`
- [x] T104 [P] [US5] [FR-010, FR-041, FR-046, NFR-RF-01, NFR-RF-04] Write T-RF-07, T-RF-08, T-RF-12, T-RF-13: the ring-fencing pack for seeded users in each placeholder scope includes both surfaces and fails when any user is notified about a record they may not open; removing access removes the entry from list and count; reclassifying to restricted before the send gives no Teams message and the entry stays; moving into a ring-fenced scope after the event gives no Teams message and the entry stays. Depends on the SYS-006 notification delivery line: if the line is not on this branch when the test runs, record it as expected-blocked (as T097), never as passing — `tests/security/ring-fencing-surfaces.ts`, `tests/security/notifications-ring-fence.test.ts`
- [x] T105 [P] [US5] [FR-013, NFR-RF-03] Write T-RF-10 and T-RF-11: a hub administrator and a UST support administrator with no access to a ring-fenced record see no notification content and no other user's list in settings or run history; a wording change accepts only placeholders and is audited — `tests/security/notifications-admin.test.ts`
- [x] T106 [US5] [FR-010, FR-011, FR-041] Add the notification surfaces (Teams mock log and in-hub list) to the ring-fencing surfaces and, as the only registration (T044 holds none), the three probe door ids to `npm run probe` now that T080 has built the doors; fix what T103 to T105 find — `tests/security/ring-fencing-surfaces.ts`, `mocks/ring-fence-probe/door-registry.ts`
- [x] T107 [US5] [FR-034, FR-041] Take T035 (plants) off expected-red; run it with the whole set; record the plant count. Depends on the SYS-006 notification delivery line: if the line is not on this branch when the test runs, record it as expected-blocked (as T097), never as passing — `tests/security/teams-plants.test.ts`
- [x] T108 [US5] [FR-009, FR-010, FR-011] Run T103 to T107 and `npm run probe`; record the failing-then-passing runs — `specs/032-notifications/implementation-notes.md`
- [x] T126 [US7] [FR-007, FR-018, FR-043, NFR-001, NFR-PERF-08, NFR-SEC-A11] Closing run of T055 and T056, after Phase 11 and T108: run `tests/system/notifications-start-doors.test.ts` (the started system serves the notification operations on five paths) and `tests/system/notifications-perf-kinds.test.ts` (one delivery of each of the 6 kinds, through the doors and the job, the in-hub row and the Teams message each within 5 minutes). No path is wired by hand to make either pass; take them off expected-red and record the failing-then-passing runs, with a test blocked by the SYS-006 notification delivery line recorded as expected-blocked and not counted as passing — `specs/032-notifications/implementation-notes.md`

---

## Phase 13: Polish and closing

- [x] T109 [P] [NFR-INT-09, NFR-003] Write and run T-OFF-01: the whole suite passes with the network blocked — `tests/system/offline-suite.test.ts`
- [x] T110 [P] [FR-027, SIM-MCK-12] Observability: confirm one request id in every log from the doors to the mock's request log, payload-free diagnostics per call, run-history counts per run, and the mock status view; add any missing metric or alert note to the run book — `docs/runbook-f032.md`
- [ ] T111 [P] [FR-009, NFR-SEC-A11] Security: run the threat-model checks of `threat-model.md` (T-02, I-01, I-02, I-05, S-03, C-01) as listed tests, run the secret scan (gitleaks with `.gitleaks.toml`) and the dependency scan; list residual items RR-01 to RR-03 for the security lead — `specs/032-notifications/implementation-notes.md`
- [x] T112 [NFR-004, NFR-ARC-01, NFR-ARC-02] Residency: run `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py`; record that SYS-003 residency is still unrecorded (OI-03) and that CON-04 refuses to be enabled outside simulated mode — `specs/032-notifications/implementation-notes.md`
- [x] T113 [P] [NFR-001, NFR-PERF-08, NFR-PERF-10] NFR verification per D05: record single-delivery times per kind from T056, the 60 s job interval and 30,000 ms call bound; state that load runs go to the end-to-end pass under WVR-PERF-01 and the 50% headroom to F-036 — `specs/032-notifications/nfr-verification-plan.md` (fill the results column only)
- [x] T114 [P] [FR-040, FS-NOT-01, FS-NOT-04, FS-RSK-03] Confirm no email was built: CON-02 has no send operation, the mail mock is unchanged, F-017's "sends nothing" tests (T-SEND-01) pass unchanged — run F-017's existing `tests/integration/outlook-mail-mock.test.ts` and `tests/integration/outlook-calendar-mock.test.ts` (paths from F-017 tasks.md) and record the result
- [x] T115 [P] [NFR-004] Infrastructure code: not applicable. Plan adds no cloud resource, pipeline or deployment unit (`plan.md` "Cost, run and support impact"); a CI workflow, if a person wants one, goes under `pipeline/proposed/` with a hand-off note — no file
- [x] T116 [FR-022, FR-023] Documents and diagrams: confirm `docs/architecture/architecture.md` section 32 matches what was built (components, trust boundaries, the eight sequences with failure paths), add any changed ADR status note, and keep `connector-specifications/CON-04.md` and `mock-specifications/teams-mock.md` in step with the code — `docs/architecture/architecture.md`, `specs/032-notifications/architecture/`
- [x] T117 [FR-040, FS-NOT-05, FS-SOC-03, FS-CAP-08, FS-R2-08, SIM-CON-09, SIM-MCK-02, SIM-M365-03, SIM-DAT-06, SIM-DAT-07, SYN-SEED-06, NFR-INT-11, NFR-INT-12] Record the out-of-scope and not-applicable baseline ids in `implementation-notes.md` with the carrying feature from the spec's coverage table (F-031 weekly digest; F-035 mentions; F-018 tab support; Release 2 transcripts; client certification; F-011 shared mock host; no change notification used; no canary or trap in content-free messages; F-019 assistant seed; mock results are early warning, not proof) — `specs/032-notifications/implementation-notes.md`
- [x] T118 [FR-045, NFR-AVL-11] Run book, monitoring and rollback steps: write the run book (start, health, hold-aside and send-back by an administrator, what the status view shows) and the rollback of the plan's "Cost, run and support impact" (revert the merge commit; restore pack 2.31.0 and its 25 seeds; a person drops the two tables in a real store) — `docs/runbook-f032.md`
- [x] T119 [FR-011, FR-040] Docs and release notes draft: user-facing summary of the header control and the profile section, the settings added, and the known limits (no email, Teams message carries the kind only, restricted or ring-fenced records are in-hub only) — `docs/release-notes/F-032.md`
- [x] T120 [NFR-003] Process task (no requirement of its own; tagged with the closing-checks requirement, like T121, because the traceability script needs one id). Write the "How to read this change" note for the pull request (code readability standard, RD-29): the reading order (rules package, store rules, raise builder, mock, connector, job, doors, screens), what each CR touched, where the single decision point is, and the plan documents updated by tasks — `specs/032-notifications/implementation-notes.md`
- [x] T122 [FR-017] Plan document change: in `plan.md` change line 476 ("Five doors and two screens") to "six operations on five paths and two screens", consistent with plan.md:46 and T080. List `plan.md` in the G5 pack as a plan document for re-approval (G3 condition) — `specs/032-notifications/plan.md`
- [x] T123 [FR-002, FR-016] Plan document change for the reminder time zone (DEC-F032-10, spec A-02, P16): bring `plan.md` DEC-F032-10, `data-model.md` line 32 (`eventKey`, "a Canberra day") and line 120 (`notification.reminderTimes`, "Canberra time") into line with the spec: the step times are in the hub's configured time zone setting, 09:00 each by default (P-07), and no client-specific place name is fixed in the event key or the setting text. List both files in the G5 pack for re-approval — `specs/032-notifications/plan.md`, `specs/032-notifications/data-model.md`
- [x] T124 [FR-017, NFR-UX-01] Plan document change: bring `test-strategy.md` T-PIC-01 (line 52) into line with plan.md:134 (P21): pictures at 1440×900 and 390×844 from the system started by `npm run start:local`, in the light theme of `design/design-system.md`, in all seven states (loading, empty, unread, all read, error, capture summary shown, risk escalation fixed). List `test-strategy.md` in the G5 pack for re-approval — `specs/032-notifications/test-strategy.md`
- [x] T125 [FR-029] Plan document change (E05 check 7): mark in `test-strategy.md` each test a person runs in sandbox mode (the contract tests rerun against the UST tenant or a vendor test system, parity, real access rules, Teams limits), matching `connectors/teams/SANDBOX-HANDOFF.md` (T070). List `test-strategy.md` in the G5 pack for re-approval — `specs/032-notifications/test-strategy.md`
- [ ] T121 [NFR-003] Run all five checks in one session — build, test, lint, type check, security scan — plus `check_residency.py`, `check_graph_scopes.py` and `python3 governance/scripts/check_traceability.py --feature 032 --stage implement`; record each result as **Observed** — `specs/032-notifications/implementation-notes.md`

---

## Hand-offs to a person (not tasks; nothing here is written by the implementer)

- Catalogue listings in `governance/semantics/integration-catalogue.yaml`: OI-F032-SVC-OUTBOX (the notification-send job's SYS-006 use) and OI-F032-CONSULTED (the consulted relationship in the reminder read). The owner approved both SYS-006 lines in chat on 18 Dec ("Approve both": consulted users in the reminder read, and the notification delivery use); the catalogue record is being committed on the base by the owner. Until that record is on the base and merged into this branch the job is refused at start, and T097 (FS-COM-02) stays expected-blocked. G4 will not be approved until the line is on the base and merged into this branch.
- **SYS-006 dependency:** these tests depend on the SYS-006 notification delivery line: T035/T107, T051, T053, T054, T056, T086, T090, T093, T096, T104. If the line is not on the feature branch when one runs, record it as expected-blocked (as T097 is) and never count it as passing.
- Graph permission in the register (OI-01), SYS-003 residency (OI-03), request limit and recipient identifier class (OI-02) before any sandbox run.
- Spectral lint of both OpenAPI files (not installed, P5 "not run"): a person, kept in the G4 pack.
- Sandbox parity run, real access-rule evidence and the [Confirm] vendor facts (DEC-F032-15): a person.
- Open items for the product owner or compliance owner: OI-F032-EMAIL, OI-F032-RESTRICTED, OI-F032-SVC-CAPTURE, OI-F032-SECALERT, OI-F032-R2CARRIERS, OI-F032-RETENTION, OI-F032-RACE.
- Stale approvals at the code gate: plan documents the tasks above update, listed in the G5 pack for re-approval: `plan.md` (T122, T123), `data-model.md` (T123), `test-strategy.md` (T124, T125), the F-023 event contract (T091), the F-021 reminder contract (T099), `packages/commitment-rules/due-reminders.ts` and F-021's changed contract and tests (T099, T127: `specs/021-commitments-and-obligations/contracts/commitment-reminders.md`, `tests/unit/commitment-due-reminders.test.ts`, `tests/integration/commitment-reminders-key.test.ts`, `tests/security/commitment-reminder-content.test.ts`), `data/synthetic/commitment-answer-key.ts` (T128), `nfr-verification-plan.md` (T113), and `tasks.md` ticks.
- **F-021 files written by this feature:** T099 and T127 write files F-021 owns (`packages/commitment-rules/due-reminders.ts`, its contract and its tests), and T128 writes F-021's answer key. T127 stays `[P]` only because no other task in Phase 11 writes those files (T096 to T098 write F-032 test files; T128 runs before it, not beside it). If a task is added that writes any of them, remove `[P]` from T127. F-021's owner reviews these at G5.
- Size: 128 tasks (T001 to T128) is over MAX_TASKS 40. The list is kept whole; the size decision is held for the owner and recorded at the gate.

## Dependencies and order

- Phase 1 → Phase 2 → Phase 3 (US8) → Phase 4 (US9) → Phase 5 (US7) → Phase 6 (US10) → Phase 7 (US6) → Phases 8 to 11 (US2, US3, US4, US1; independent of each other once Phases 5 and 7 are done) → Phase 12 (US5) → Phase 13.
- Inside a phase, a test task precedes the task that implements it. T010 precedes T011 to T014. T018 to T022 precede T024. T036 and T037 precede T038. T039 to T042 precede T043. T057 precedes T058 to T060. T060 precedes T061 and T062. T128 precedes T127; T127 precedes T099 and T100. T080 precedes T106 (the only probe registration). T126 runs after T108; T122 to T125 run before T121.
- T004 ahead of everything that adds files to its folders. T038 ahead of T047 (same file, `generate-pack.ts`).

## Parallel examples

- Phase 2 tests: T005, T006, T007, T008, T009 together; then T011, T012, T013, T014 together after T010.
- Phase 3 tests: T029, T030, T031, T032, T033, T034, T035 together; builds T039, T040, T041 together after T036 to T038.
- Phase 5 tests: T049 to T056 together (T055 and T056 closing parts are written but run only in T126); T058 and T059 together after T057.
- Phase 7: T072 to T076 together; T081, T082, T083 together after T080.
- Phases 8, 9, 10 and 11 by different developers once Phase 7 is ticked: T086, T090, T093 and T096 to T098 together; T128, then T127 (beside T096 to T098 once T128 is done).
- Phase 13: T109 to T111 and T113 to T115 together (T112 writes the same file as T111 and runs after it); T122 to T125 together.

## Implementation strategy

- **MVP**: Phases 1 to 5 plus Phase 7 and Phase 8: a Teams mock and connector that send one content-free message once, an in-hub list read as the viewer, and position approval notifications. This proves the single decision point, the content rule and the access rule end to end.
- Then US3 (risk escalation), US1 (reminders, with consulted users blocked), US4 (owner change), then the cross-cutting US5 pack and the polish phase.
- Stop at each checkpoint: run the phase's tests and `npm run build`, `npm run lint`, `npm run type-check`, `npm test`; do not start the next phase with a red test that is not marked expected-blocked.

## Coverage

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T086, T090, T096, T098 | T086, T090, T096 |
| FR-002 | T096 to T102, T123, T127, T128 | T096, T097, T098, T127 |
| FR-003 | T027, T028, T086 to T089 | T027, T086 |
| FR-004 | T090 to T092 | T090 |
| FR-005 | T027, T028, T093 to T095 | T027, T093 |
| FR-006 | T076, T079 | T076 |
| FR-007 | T053, T056, T062, T096, T126 | T053, T056, T096, T126 |
| FR-008 | T007, T012, T017, T020, T051, T062, T096 | T007, T017, T051 |
| FR-009 | T017, T027, T028, T103 | T017, T027, T103 |
| FR-010 | T006, T011, T017, T023, T024, T054, T072, T077, T103, T104 | T006, T017, T023, T054, T072, T103, T104 |
| FR-011 | T005, T010, T103, T106 | T005, T103 |
| FR-012 | T103 | T103 |
| FR-013 | T009, T014, T015, T016, T105 | T009, T015, T105 |
| FR-014 | T072, T077, T080, T082 | T072 |
| FR-015 | T008, T013, T073, T078, T083 | T008, T073 |
| FR-016 | T008, T015, T016, T073, T096, T101, T123 | T015, T073, T096 |
| FR-017 | T074, T081 to T083, T122, T124 | T074 |
| FR-018 | T049, T055, T060, T061, T126 | T049, T055, T126 |
| FR-019 | T049, T058, T060 | T049 |
| FR-020 | T050, T059 | T050 |
| FR-021 | T052, T059, T060 | T052 |
| FR-022 | T057 | review E12 |
| FR-023 | T001, T058, T066 | T001, T066 |
| FR-024 | T065, T068 | T065 |
| FR-025 | T065, T069 | T065 |
| FR-026 | T065, T067, T068 | T065, T067 |
| FR-027 | T065, T069 | T065 |
| FR-028 | T066, T069 | T066 |
| FR-029 | T050, T070, T125 | T050, T065 |
| FR-030 | T032, T039, T040, T042, T045 | T032 |
| FR-031 | T032, T039, T042 | T032 |
| FR-032 | T004, T033, T043 | T033 |
| FR-033 | T029, T036, T045 | T029 |
| FR-034 | T030, T035, T107 | T030, T035 |
| FR-035 | T029, T037 | T029 |
| FR-036 | T029, T036 | T029 |
| FR-037 | T029 | T029 |
| FR-038 | T002, T031, T038 | T031 |
| FR-039 | T046, T047, T048 | T046 |
| FR-040 | T114, T117 | T114 |
| FR-041 | T103, T104, T106 | T104 |
| FR-042 | T017, T051, T052, T053, T062 | T017, T051, T053 |
| FR-043 | T017, T054, T055, T061, T062, T126 | T054, T055, T126 |
| FR-044 | T034, T041 | T034 |
| FR-045 | T053, T063 | T053 |
| FR-046 | T023, T024, T093, T094, T104 | T023, T093 |
| FR-047 | T072, T075, T077, T084 | T072, T075 |
| NFR-001 | T056, T113, T126 | T056, T126 |
| NFR-002 | T067 | T067 |
| NFR-003 | T003, T109 | T109 |
| NFR-004 | T067, T112 | T067 |
| NFR-005 | T066 | T066 |
| FS-COM-02 (consulted users) | T097, T099, T100, T127, T128 | T097, T127 — **Covered (blocked until OI-F032-CONSULTED closes)** |

The remaining baseline ids the spec lists (FS-, SIM-, SYN-, BRU-, NFR-INT, NFR-RF, NFR-UX, NFR-SEC, NFR-PRV and similar) appear on the tasks that cover them above; out-of-scope and not-applicable ones are recorded by T117.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/032-notifications/spec.md` | G2-approved | `38f05b030ac2` |
| `specs/032-notifications/plan.md` | G3-approved | `b673427f9ea6` |
| `specs/032-notifications/data-model.md` | plan stage | `427307cda278` |
| `specs/032-notifications/test-strategy.md` | plan stage | `566ec43f751c` |
| `specs/032-notifications/change-requests.md` | plan stage | `4c2102697ab0` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | preset | not hashed |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |

## Phase 14: Convergence

Appended by `/speckit-converge` on 2026-12-18. At that date T001 to T016 are ticked; T017 to T128 are unticked and already carry every other remaining requirement, so none is repeated here. The tasks below close gaps no existing task covers: the two blockers recorded in `implementation-notes.md` ("Blockers"), and work done outside any task. T129 and T130 run **before** T017 and T025 (they unblock them); the implementer takes them first despite their position.

- [x] T129 Add the `srih_notification` and `srih_notificationchoice` tables, columns and keys (data-model §2, §3) to the record-store contract, the one file the records mock and CON-08 read every table from, so T017 to T024 can start. List the contract in the G5 pack for F-005's owner to re-approve (CR-F032-01) per FR-008, FR-042, FR-043 (missing) — `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`
- [x] T130 Add `outcome_unknown` to every place `FailureCategory` is listed, so T025 and T026 do not leave one out: the two F-012 contract files and the three code files T026 does not name. List the F-012 files in the G5 pack for re-approval per FR-042, FR-045 (missing) — `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml`, `specs/012-background-service-and-scheduled/contracts/job-events.schema.json`, `services/background/src/domain/job-runner.ts` (FAILURE_PRECEDENCE), `services/background/src/jobs/commitment-reminders-check.ts`, `services/background/src/jobs/dispatch-security-events.ts`
- [x] T131 Review the one-line edit to another feature's test, `tests/system/record-cursor.test.ts` line 86 (`simulated: true as const`), which no task names. Either keep it, record why in `implementation-notes.md` and list the file for its owner at G5 (T121 needs a clean type check), or revert it per NFR-003 (unrequested) — `tests/system/record-cursor.test.ts`, `specs/032-notifications/implementation-notes.md`
- [x] T132 Restore `test-results/register-duplicate-timing.json` to the base version: it is a test-run artefact that changed with no task, and it must not enter the G5 pack per NFR-003 (unrequested) — `test-results/register-duplicate-timing.json`
- [x] T133 Align plan documents with what T015 and T016 decided: `data-model.md` §6 and `notification-settings.schema.json` say `notification.wording.<kind>` but the keys are camel case (`notification.wording.commitmentReminder` and so on, F-034's key pattern); the schema text says an unreadable `notification.reminderTimes` gives the built-in 09:00 while T015, data-model §6 and the code give "no reminder". List both files in the G5 pack for re-approval per FR-013, FR-016 (partial) — `specs/032-notifications/data-model.md`, `specs/032-notifications/contracts/notification-settings.schema.json`
- [x] T134 Record the additive optional `textCheck` field on `SettingDefinition` (F-034's `kinds.ts`) and the new exports in `packages/access-model/index.ts`: neither is named by T016, and a public interface change needs an ADR and a G3 change request. Write the note as a change request in `change-requests.md` style inside `implementation-notes.md`, with the reason (no new setting kind) and the F-034 tests that pass unchanged, and list `kinds.ts` for F-034's owner at G5 per NFR-MNT-01 (unrequested) — `specs/032-notifications/implementation-notes.md`

## Phase 15: Convergence

Appended by `/speckit-converge` on 2026-12-18 (second pass). At that date T001 to T028 and T129 to T134 are ticked; T029 to T128 are unticked and already carry every other remaining requirement, so none is repeated here. The tasks below close gaps no existing task covers: work found in the tree outside any task.

- [x] T135 Delete the stray debug test `tests/unit/zz-probe.test.ts` (it only prints seed rows and asserts nothing) so it does not enter the G5 pack per NFR-003 (unrequested) — `tests/unit/zz-probe.test.ts`
- [x] T136 Restore `test-results/register-duplicate-timing.json` and `test-results/interaction-store-calls.json` to the base version: both are test-run artefacts that changed again after T132 with no task. If a test pins the new call counts, say so in `implementation-notes.md` and keep the file only with that reason per NFR-003 (unrequested) — `test-results/register-duplicate-timing.json`, `test-results/interaction-store-calls.json`, `specs/032-notifications/implementation-notes.md`
- [x] T137 Record the early pack-version work in `implementation-notes.md`: the tree already holds `packVersion` 2.32.0 and a regenerated pack (about 110 files under `data/synthetic/`), the new `BASE_PACK_VERSION` in `tests/helpers/pack-version.ts`, and the pack-version change in `tests/scenarios/f009/every-change-kind.yaml`, while T031 and T038 are unticked. State which part of T038 is done and which is not (the Teams items in `generate-pack.ts`, `npm run validate`). List the other features' contract files that pin the pack version for their owners to re-approve at G5: `specs/006-access-model/contracts/access-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json` per FR-038, NFR-MNT-01 (partial) — `specs/032-notifications/implementation-notes.md`
- [x] T138 Reconcile T022's wording with what was built: T022 says both tables are class `general-personal`, the code and `implementation-notes.md` use `business` (an ASSUMPTION, since `KindClass` has no such value). Ask the plan owner to confirm at G5, and list `packages/access-model/kind-classes.ts` in the pack; do not change `tasks.md` text per FR-010, NFR-RF-01 (partial) — `specs/032-notifications/implementation-notes.md`
