---
description: "Task list for F-026 Accountability view"
---

# Tasks: Accountability view (F-026)

**Ready for review.** 63 tasks in 8 phases (T063 sits in Phase 3). No task writes a file that a person owns (nothing under `.github/`, `governance/` or `prompts/`, and not `AGENTS.md` or `CLAUDE.md`).

**Input**: `specs/026-accountability-view/` — `plan.md`, `spec.md`, `data-model.md`, `research.md`, `contracts/`, `architecture/` (ADR-F026-01 to 03, CR-F026-01 to 05), `test-strategy.md` (TS-nn), `quickstart.md`, `threat-model.md`. G3 approved (`governance/approvals/026-accountability-view/G3.yaml`).

## Base, decisions and open items

| ID | What the build must know |
|---|---|
| DEC-F026-01 to DEC-F026-06 | Taken as the plan states them (`plan.md` "Decisions and waivers"): the `status` values, the Closed column empty with "Include closed items" under `all-open`, Cancelled only in the owner list with closed items, `arrange=column`, the order rules and the filter-value rules. A task that finds a decision unclear stops with a G01 note; it does not choose. |
| Pack version | Settled at merge time (CR-F026-05). Set only in `data/synthetic/config/pack.json`; no test types it. T002 records the next free minor. |
| OI-F026-04 | The organisation filter works in simulated mode only. Outside it the door answers 503. Nothing in this list changes that. |
| OI-F026-06 | Issue rows are not links until F-022 registers an `issues` page (FR-008). T040 tests this with a test-registered page. |
| No mock change | The records mock and CON-08 are unchanged (`connector-impact.md`). T011 tests them; no task edits `mocks/record-store/` or `connectors/record-store/`. |
| Sandbox | A person's run (`quickstart.md` section 4). T060 writes the hand-off note. |

## Format and rules for the implementer

`- [ ] T### [P?] [US?] [trace IDs] description — files — Test: …`

- **[P]**: touches different files from its neighbours and needs no unfinished task.
- **Test first (P10)**: a test task is written, run and seen to fail. Record the command and the failure in `implementation-notes.md` before the build task starts. Where a test spans several tasks, its task names the task at which it must be fully green. A test that was never seen to fail is reported as a P10 gap, never as a pass.
- Each test file's header comment names the requirement IDs it proves.
- All data comes from the pack (2.17.0 or the next free minor) and the accountability answer key. No hand-written fixture.
- A test that compares with the answer key counts the answer-key cases it ran and fails when that count is 0.
- Door tests go through `startSystem()` (`tests/helpers/started-system.ts`). "Today" is T (2026-12-01, Canberra): tests pass `now` = T.
- One task per commit: `T### [FR-###] short summary`. A requirement id that is not one of F-026's own FR-001 to FR-020 is written with its feature, for example `F-050 FR-030`, in tasks and commits.
- Tick boxes only in this file. Everything else goes in `implementation-notes.md`, with a "How to read this change" section (T061) and a list of any plan document updated.
- Between Phase 3 and T048, tests T016 to T023 fail as expected: a task in that span runs the suites it names, never all of `npm test`.
- Speed: quick checks only (WVR-PERF-01). Full browser suites once, in the G5 round (WVR-E2E-01).
- Abbreviations: `acc/` = `services/bff/src/accountability/`; `api/` = `services/bff/src/api/`; `web/` = `apps/web/src/features/accountability/`; `shared/` = `apps/web/src/shared/`; `syn/` = `data/synthetic/`.

## Phase 1: Setup

- [x] T001 [FR-017, SIM-CON-08, NFR-INT-09] **First task (P5, TS-01).** Contract test: `accountability-bff.openapi.yaml` and `accountability-answer-key.schema.json` parse and every `$ref` resolves; F-013's convention rules RDC-01 to RDC-12 give 0 findings; every object sets `additionalProperties: false`; each of the three operations lists 401, 429 and 503, and 403 where it makes an access decision; no parameter names the caller (T-12). The test also exposes a reply validator (`validateAccountabilityReply(door, status, body)`) that checks a reply against the contract schema and refuses undeclared properties; T063 and the door tests use it. A defect found is fixed in `contracts/`, listed in `implementation-notes.md` and re-approved with G3 at the code gate (a contract edit makes G3 stale for that file) — `tests/contract/accountability-bff-contract.test.ts`, `tests/helpers/accountability-reply-validator.ts` — Test: `npm test -- tests/contract/accountability-bff-contract.test.ts`
- [x] T002 [NFR-003, NFR-INT-09] Run `npm ci` and `npm test` for the baseline; record the result, the seed counts (132 issues, 98 commitments, 59 risks, **Observed** in pack 2.16.0) and the next free pack minor version from `data/synthetic/config/pack.json` — `specs/026-accountability-view/implementation-notes.md` — Test: `npm test`
- [x] T003 [NFR-001, FR-017] Add script `test:perf:accountability` and its Playwright config (copy of `tests/performance/playwright.risks.config.ts`, `testMatch: "accountability-pages.perf.ts"`); extend `generate:api-types` with the accountability contract; generate `web/accountability-types.ts` — `package.json`, `tests/performance/playwright.accountability.config.ts`, `web/accountability-types.ts` — Test: `npm run generate:api-types`, `npm run type-check`

## Phase 2: User Story 5 — every case is in the synthetic pack (P1; first, because every other story tests with it)

**Goal**: FR-018's 22 cases and their answer key, by script. **Independent test**: two builds are identical, the counts match and each case has an answer-key entry.

- [x] T004 [US5] [FR-018, FR-020, NFR-SEC-D07, SIM-DAT-01, SIM-DAT-03, SIM-DAT-06, SIM-DAT-08, SYN-CHK-02, SYN-CHK-04, SYN-CHK-08, SYN-CHK-11, SYN-CHK-15, SYN-CHK-16, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-SEED-01, SYN-SEED-04, SYN-TIM-01, SYN-PRN-07] Failing pack test (TS-16): the pack holds the 22 cases (6 issues, 10 commitments, 6 risks) of `data-model.md` section 11; the seed holds 138 issues, 108 commitments and 65 risks; two builds are byte-identical; each seed records the pack version; dates are offsets from T; every earlier item is unchanged; cast people only, simulation domains only, no barred identifier, every item marked simulated; `npm run reconcile` passes (10 organisations, 40 people, 150 interactions within 5%); each agent-written title is in the writing audit and screened; the generation log shows `accountability-answer-key` before `accountability-items` — `tests/integration/accountability-pack.test.ts` — Test: this file
- [x] T005 [P] [US5] [FR-019, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06] Failing answer-key tests (TS-17): the key validates against `contracts/accountability-answer-key.schema.json`; every FR-018 case has an entry; **every case has the parts its type needs ("Answer-key minimum" below) and none of them is empty**; `views` covers each filter alone, owner with stakeholder, stakeholder with role, each `status`, `arrange=column` with each `column`, the organisation of S1 and S2, and the default view, for each seeded tester; nothing under `services/`, `mocks/`, `connectors/` or `apps/` imports or loads the key, and no seed holds it. **Show it failing first on a key with one needed part emptied** (the test empties it in memory) and record that failure — `tests/integration/accountability-answer-key.test.ts`, `tests/security/accountability-answer-key-isolation.test.ts` — Test: these files
- [x] T006 [US5] [FR-018, FR-020, SYN-GEN-03, SYN-GEN-06, SIM-DAT-10] Write the generator configuration under WVR-002: titles for the 22 cases, the closure note and the reason, the canary phrase of `ACV-CANARY`, and the fixed sentences; log each generation in the writing audit and screen the text — `syn/config/accountability-plan.json`, `syn/plants/canary-phrases.json` — Test: T004
- [x] T007 [US5] [FR-018, SIM-DAT-06] Layout: choose S1 `PACK-PER-3008`, S2 `PACK-PER-3007` (same organisation, another external person) and S3 `PACK-PER-3040` from the cast; assign owners and testers from F-021's profiles (`engagerOwner`, `relOwner`, `lead`, `steward`, `retailOwner`; testers `engagerGeneral`, `retailEngager`, an Executive-only user, `admin`); add a seeded user only where one of the five FR-018 item 9 users is missing. FR-011 refuses three roles, so T028 needs a user for each: the hub administrator (`admin`), the compliance reviewer (in the seed) and a UST support administrator (none was found in the seed, **Observed** in analysis C1), which T007 adds as a refused-role tester — `syn/accountability-layout.ts` — Test: T004
- [x] T008 [US5] [FR-019, SYN-PRN-04, SYN-KEY-06] Answer-key builder, worked out from the plan file and `data-model.md` sections 3 to 7, not from the hub's code: for each case and each tester the list rows and owner order, board columns with totals, each filter result, owner choices, refusals, logged reads, the backend (`SYS-006`) and `connectorTests`. `logged` is every restricted row the store returned for that request, including rows off the page shown (up to 1,000 per table), as `research.md` R-11 says. Each `views` entry for a board also holds the paired total of each column (its `arrange=column` row count under the same `status`), so T044 compares with the key and the contract schema is unchanged. It counts every issue, commitment and risk already in the seed (FR-018 item 8, `COM-PAGE-01` to `-26` reused) — `syn/accountability-answer-key.ts` — Test: T005
- [x] T009 [US5] [FR-018, FR-020, SYN-SEED-01, SYN-SEED-04] Item generator for the 22 items, their links (two stakeholder roles, one client role, one retired role `Former Liaison`), the soft-deleted commitment, the archived risk and the canary issue, each with its scope, sensitivity, responsible person and history; as `commitment-items.ts` does — `syn/accountability-items.ts` — Test: T004
- [ ] T010 [US5] [FR-018, FR-019, FR-020, NFR-003] CR-F026-05: wire into the generator (answer key first, then items), seed derivation, writing audit and screening; set the pack version in `config/pack.json` only; write `generated/accountability-generation-log.json`; run `npm run generate`, `validate`, `reconcile`. Update an earlier count expectation only where the new rows change it, never weakening a check — `syn/generate-pack.ts`, `syn/config/pack.json`, `syn/seeds/`, `syn/answer-key/accountability-answer-key.json` — Test: T004 and T005 green; `npm test`
- [x] T011 [P] [US5] [FR-017, SIM-CON-08, SIM-MCK-05, SIM-MCK-15, SIM-MCK-16, IT-115] Failing records-mock contract test (TS-15 part): with the mock seeded from the new pack, `listRecords` (`where`, `whereIn`) and `readRecord` return each of the 22 cases with its scope, sensitivity and responsible person, hide `ACV-CANARY` from a Network user and `ACV-RESTRICTED` from a user without clearance, and, for each of the five fault modes (down; slow with a 10-second delay; throttled 429; bad data; duplicate), give the reply the answer key's `connectorTests` name. The test file also states that sandbox parity is a person's run (T060) — `tests/contract/record-store-f026.contract.test.ts` — Test: this file green after T010

**Answer-key minimum** (T005, T008). A part that is needed holds at least one entry.

| Case (`caseId`) | Parts that must not be empty |
|---|---|
| `ACV-ISS-*`, `ACV-OPP-OPEN`, `ACV-COM-*`, `ACV-RSK-*` (case 1) | `items`, `views`, `ownerChoices` |
| `ACV-ORG-PEER`, `ACV-TWO-PEOPLE` | `items`, `views` (organisation of S1 and S2) |
| `ACV-CANARY`, `ACV-HIDDEN-ONLY` | `items`, `views` (Network and Retail-facing testers), `refusals` |
| `ACV-RESTRICTED` | `items`, `views`, `logged`, `refusals` |
| `ACV-SOFTDEL`, `ACV-ARCHIVED` | `items`, `views`, `refusals` |
| `ACV-TWO-ROLES`, `ACV-RETIRED-ROLE` | `items`, `views` (role filter) |
| `ACV-NO-LINK` | `items`, `views` (unfiltered and stakeholder filter) |
| `COM-PAGE-01` to `-26` (reused) | `views` (board column over 25, `arrange=column`) |
| every route | `refusals` (move, change, POST, DELETE, hidden direct read, hidden filter), `connectorTests` |

**Checkpoint**: the pack and key exist.

## Phase 3: Foundational — rules, doors and cross-door tests (blocks the stories below)

- [x] T012 [P] [FR-002, FR-003, FR-007, FS-COM-03] Failing unit test (TS-05): for each of the 22 cases, `open`, `dueState` and `boardColumn` at T equal the answer key; a commitment due T is not overdue, T+7 is due soon and T+8 is neither; an issue with status `pending` is open and shows its stored word; the commitment and risk paths never call `issueIsOpen` — `tests/unit/accountability-rules.test.ts` — Test: this file
- [x] T013 [FR-002, FR-003, FR-007] The item rule: `accountabilityItemOf` uses F-021's `canberraDateOf`, `isOpenStatus`, `dueState` and `boardColumn` (F-021's `done` shown as `closed`); risks open unless `closed`; the issue rule alone in `issue-state.ts` for F-022 to replace — `acc/accountability-rules.ts`, `acc/issue-state.ts` — Test: T012
- [x] T014 [P] [FR-004, FR-014] Failing unit test (TS-23, CR-F026-01): with `showCount={false}` a group heading holds no digit and a group with count 0 is not drawn; the default still shows the count; F-021's commitments-list tests pass unchanged — `shared/records/PinnedGroups.test.tsx` — Test: this file
- [x] T015 [FR-004, FR-014] CR-F026-01: add the `showCount` option to `PinnedGroups`, default unchanged — `shared/records/PinnedGroups.tsx` — Test: T014; F-021's suites stay green
- [x] T016 [P] [FR-017, FR-011, NFR-INT-09, SIM-MCK-15] Failing served-when-started test (TS-02), fully green at T048: through `startSystem()` the three doors answer 200 for `engagerGeneral`; `/accountability` is served by the web app; the served-contract check lists the F-026 contract — `tests/system/accountability-served.test.ts` — Test: this file
- [x] T017 [P] [FR-010, FR-017, SIM-MCK-16, IT-109, NFR-RF-01] Failing access probe (TS-03), fully green at T048: the probe runs `accountability-list`, `-board` and `-owners` as every seeded user and finds 0 records outside the user's scope or clearance — `tests/system/access-probe-accountability.test.ts` — Test: this file
- [x] T018 [P] [FR-006, FR-010, FR-012, FR-014, FR-015, F-006 FR-027, NFR-RF-01, IT-30, FS-ACC-03, FS-ACC-04, BRU-10] Failing ring-fence and canary test (TS-04), fully green at T053: for `engagerGeneral` and `retailEngager`, `ACV-CANARY`, `ACV-HIDDEN-ONLY`, `ACV-SOFTDEL` and `ACV-ARCHIVED` (and `ACV-RESTRICTED` for `engagerGeneral`) are absent from rows, cards, column totals, the list total, owner choices and applied filters; the canary phrase is in no reply; S3 gives the same reply as a stakeholder with no items (empty, no number) — `tests/security/accountability-ring-fence.test.ts` — Test: this file
- [x] T019 [P] [FR-016, FR-017, NFR-UX-10, SIM-MCK-05, IT-121] Failing fault test (TS-15), fully green at T048: for each door and each fault mode the reply equals `connectorTests` — 503 `unavailable` for down, slow and bad data, 429 with `Retry-After` for throttled, 200 with no item twice for duplicate. A fresh system for each throttled, down and slow case — `tests/system/accountability-faults.test.ts` — Test: this file
- [x] T020 [P] [FR-008, FS-ACC-02] Failing read-only test (TS-10), green at T026 (the route kind claims only GET and answers every other method 404 with no store call, and the GET pair answers 404 with the route in place), and still green at T048: POST, PUT, PATCH and DELETE to each of the three paths and to `/api/v1/accountability/{caseId}` answer 404 `not_found`, and a store snapshot before and after is identical. Hidden direct read (FR-010): GET `/api/v1/accountability/ACV-CANARY` as `engagerGeneral` gives the same status and body as GET for a random id, and the expected result is the answer key's `refusals` entry — `tests/system/accountability-read-only.test.ts` — Test: this file
- [x] T021 [P] [FR-010, NFR-RF-01] Failing query-limit test (TS-25), fully green at T048: on the list door a cursor issued to one tester and sent by another, an edited cursor and a cursor with a changed filter are each 400 naming `cursor`, with no row and no store call; the same cursor by its own user and query gives the next page; an unknown parameter, a repeated `status`, a `pageSize` of 101, an over-long cursor and a non-uuid `owner` are each 400 naming the parameter, with no store call — `tests/system/accountability-query-limits.test.ts` — Test: this file
- [x] T022 [P] [NFR-001, NFR-PERF-02, NFR-PERF-03] Failing store-call budget test (TS-24), fully green at T048: store calls per door stay within `data-model.md` section 8 for the default view, stakeholder S1, the organisation of S1 and role Regulator — `tests/system/accountability-store-calls.test.ts` — Test: this file
- [x] T023 [P] [FR-001, FR-016, DC-05] Failing data-class and observability test (added here; no TS row, recorded in the notes), fully green at T048: store reads ask only for the fields of `data-model.md` section 1; no reply holds a description, state of play, closure note or reason; each reply carries `X-Request-Id`, and the door's one log line holds the operation, outcome and that id and no title or name — `tests/system/accountability-observability.test.ts` — Test: this file
- [x] T063 [P] [FR-017, NFR-INT-09, FR-010] Failing reply-schema test (TS-01 pass condition, written before T024 to T026): through `startSystem()`, every reply of the doors in TS-02 to TS-15 (200 bodies, and the 400, 401, 403, 404, 429 and 503 error bodies those tests provoke) is run through T001's `validateAccountabilityReply`; a reply with an undeclared property fails; the test counts the replies it checked and fails on 0. It goes green door by door: owners door at T042, list door at T032, board door and `arrange=column` at T048; the error replies are green at T026. Each of T027, T038, T039 and T044 also calls the validator on every reply it reads — `tests/system/accountability-reply-schema.test.ts` — Test: this file
- [x] T024 [FR-010, FR-016] Query parsing: only the declared parameters, enums, uuids, `pageSize` ≤ 100 and cursor length; the cursor bound to the user and the exact query; each failure is 400 naming the parameter before any store read — `api/accountability-query.ts` — Test: T021
- [x] T025 [FR-001, FR-010, FR-012, F-006 FR-027, NFR-RF-01] The reads: the three tables as the signed-in user through F-006's read sequence (at most 1,000 rows each), a second `decideAction(user, "view", facts)` per row, archived rows and commitments with a `removal` left out, owner names through F-014's `hubUserNamesOf`, duplicates removed by id, and `complete` false when a read was cut off — `acc/accountability-reads.ts` — Test: T018, T022, T023 (parts)
- [x] T026 [FR-008, FR-011, FR-017] CR-F026-03 and CR-F026-04: the `accountability-read` route kind (GET only; any other method is not claimed and answers 404 with no store call), door call and registry with one payload-free log line per call; the three handlers answer 501 until their story builds them; served-contract row; probe door ids; the six ring-fence surfaces with `builtBy: "F-026"` — `api/accountability-doors.ts`, `api/accountability-door-call.ts`, `api/accountability-door-registry.ts`, `services/bff/src/server.ts`, `scripts/local-system/served-contracts.ts`, `mocks/ring-fence-probe/door-registry.ts`, `tests/security/ring-fencing-surfaces.ts` — Test: T020 green at this task; T016, T017 still red until T048

**Checkpoint**: the rules, reads and door shell exist; the doors answer 501.

## Phase 4: User Story 1 — see who owns what for a stakeholder (P1) 🎯 MVP

**Goal**: one screen of the open items for a stakeholder, grouped by owner. **Independent test**: for each seeded user and each stakeholder view in the answer key, rows, owner groups and order equal the key.

- [x] T027 [P] [US1] [FR-001, FR-002, FR-004, FR-014, FS-ACV-01, FS-DM-08, FS-REG-06, FS-COM-02, FS-POS-01, NFR-DAT-09, SC-001] Failing list test (TS-06): for each `arrange=owner` view of the answer key, the row ids in order, the owner group order, each row's pinned sub-group, `total`, and the default holding open items only equal the key; the default hides `ACV-ISS-CLOSED`, `ACV-COM-DONE` and `ACV-COM-CANC`; a commitment shows its due date and an issue or risk shows `dueDate: null`; no reply holds a per-owner number — `tests/system/accountability-list.test.ts` — Test: this file
- [x] T028 [P] [US1] [FR-011, FS-ACC-01, SC-006, T-10] Failing navigation test (TS-11): the six roles see "Accountability" under Engagement; each of the three refused roles (hub administrator `admin`, compliance reviewer, UST support administrator) does not see it, a direct visit shows the shell's refusal, and each door answers that user 403 `not_allowed`; the test runs all three and counts three, failing when it ran fewer — `tests/integration/accountability-navigation.test.ts`, `tests/e2e/accountability-access.spec.ts` — Test: these files
- [x] T029 [P] [US1] [FR-001, FR-003, FR-008, FR-013, F-021 FR-023, NFR-UX-04] Failing web unit tests (TS-13, TS-22): a row shows type icon and word, title, owner, due date as "27 Nov 2026" or "No due date", and status pill; an overdue commitment shows the overdue icon and the word "Overdue"; a commitment row opens `/my-commitments/{id}`, a risk row `/risks/{id}`, and an issue row is not a link while no `issues` page is registered and becomes one when a test registers it; the word "scope" is absent. Browser spec (TS-22): in the started system a commitment row and card open `/my-commitments/{id}` and a risk row and card open `/risks/{id}`, and an issue row and card are not links — `web/AccountabilityRow.test.tsx`, `tests/e2e/accountability-open-record.spec.ts` — Test: these files; the spec with `npx playwright test --config tests/e2e/playwright.config.ts accountability-open-record`
- [x] T030 [P] [US1] [FR-004, FR-014, FR-015, FR-016, F-050 FR-030, NFR-002, NFR-UX-09, NFR-UX-10] Failing page tests (TS-14): the words of `accountability-messages.ts` score at or below Year 8 on a reading-level measure the test names (the test counts the messages it scored and fails on 0; NFR-002 plain English); the total is in words; owner and pinned sub-headings hold no digit; the empty state is one sentence and "Clear filters", identical for "nothing exists" and "nothing visible" (S3); the busy and unavailable messages and "Try again" are as UI-07; the saved-views place is kept and shows no menu. Browser spec (TS-14): in the started system the empty state for "nothing exists" and for S3 ("nothing visible") is the same sentence with "Clear filters", and the unavailable and cut-short messages show as UI-07 when the store is made unavailable or cut short — `web/AccountabilityPage.test.tsx`, `tests/e2e/accountability-states.spec.ts` — Test: these files; the spec with `npx playwright test --config tests/e2e/playwright.config.ts accountability-states`
- [x] T031 [US1] [FR-004, F-050 FR-035] The list order (`data-model.md` section 6): owner groups by `en-AU` case-insensitive name then id, "No owner" last; within a group overdue, due soon, then by due date, then no due date by title; ties by title, type, id — `acc/accountability-order.ts` — Test: T027 (order part)
- [x] T032 [US1] [FR-001, FR-002, FR-004, FR-014, FR-005] `listAccountabilityItems` for the default view and the status parameter: open items by default, closed on request, `total` over returned rows, group sub-places for overdue and due soon; replace the 501 — `api/accountability-doors.ts`, `acc/accountability-reads.ts` — Test: T027, T023 green
- [x] T033 [P] [US1] [FR-013, FR-016, NFR-UX-09] Messages, paths and the door client: the UI-07 words, `/accountability` addresses, a client that calls only the backend-for-frontend — `web/accountability-messages.ts`, `web/accountability-paths.ts`, `web/accountability-client.ts` — Test: T030 (message part)
- [x] T034 [US1] [FR-001, FR-008, FR-013, F-021 FR-023] The row, from F-050 and F-051 parts only: `Card` kind, `StatusPill`, `Avatar`, `ListRow`; issue rows link only when the `issues` page exists — `web/AccountabilityRow.tsx` — Test: T029
- [x] T035 [US1] [FR-004, FR-013, FR-014, F-050 FR-031] The owner list: `PinnedGroups` with `showCount={false}`, owner headings with no number, the empty saved-views place — `web/AccountabilityOwnerList.tsx` — Test: T030 (heading part)
- [x] T036 [US1] [FR-001, FR-015, FR-016] The page and its registration: toolbar, applied-filter line, states, `registerFeaturePage("accountability")`; no CSS in the folder — `web/AccountabilityPage.tsx`, `web/accountability-registrations.tsx` — Test: T030
- [x] T037 [US1] [FR-011] CR-F026-02: `built: true` for the navigation item; update F-010's navigation tests that expect `built: false` for it — `packages/navigation-catalogue/navigation-catalogue.ts`, `tests/unit/shell/navigation-catalogue.test.ts` — Test: T028

**Checkpoint**: Story 1 runs from the answer key on the list.

## Phase 5: User Story 2 — filter by owner, stakeholder, role and status (P1)

**Goal**: four filters that apply together and are stated in words. **Independent test**: each filter combination of the answer key, for each seeded user, lists what the key lists.

- [x] T038 [P] [US2] [FR-005, FS-ACV-01, FS-DM-05, FS-ROL-01, BRU-09, FS-ADM-02, SC-002] Failing filter test (TS-07): each filter alone, owner with stakeholder, stakeholder with role, each `status` value, the organisation of S1 and S2 (`ACV-TWO-PEOPLE` once, `ACV-ORG-PEER` included), role Regulator and the retired role `Former Liaison`, `ACV-TWO-ROLES` once; `ACV-NO-LINK` never under a stakeholder; `stakeholder` without `stakeholderKind` is 400 naming `stakeholderKind` — `tests/system/accountability-filters.test.ts` — Test: this file
- [x] T039 [P] [US2] [FR-006, FR-010, F-006 FR-029, FS-ACC-03, FS-ACC-04, NFR-RF-01] Failing dropped-filter test (TS-08): a request naming S1 as `retailEngager`, a random uuid, a hidden owner and an unknown role gives the same status and the same body except `droppedFilters`; the other filters still apply; no hidden name appears; owner choices equal the key and never hold `retailOwner` for a Network tester; the same request repeated after the tester's access settings change follows the new access — `tests/system/accountability-dropped-filters.test.ts` — Test: this file
- [x] T040 [P] [US2] [FR-005, FR-006, FR-013, NFR-UX-05] Failing web tests: the filter bar offers the owners, a stakeholder search (`RecordSearch`, visible people and organisations only) and every role including retired ones; the applied filters are stated in words with a way to clear each; a dropped filter shows "One filter could not be applied, so it was left out." and names nothing — `web/AccountabilityFilterBar.test.tsx` — Test: this file
- [x] T041 [US2] [FR-005, FR-006, FR-010] Filters: owner (must be an owner choice), stakeholder (person by its links; organisation by F-014's `rollUpOf`, each item once), role by F-023's `withRole` over links read as the user, status as `data-model.md` section 5; `droppedFilters` and `appliedFilters`; wire into `listAccountabilityItems`; after it only the board door's parts of T016 to T023 are still red — `acc/accountability-filters.ts`, `api/accountability-doors.ts` — Test: T038, T039
- [x] T042 [US2] [FR-005, FR-006] `listAccountabilityOwners` and the owner choices from visible items only, ordered as owner groups, with no count — `acc/owner-choices.ts`, `api/accountability-doors.ts` — Test: T039
- [x] T043 [US2] [FR-005, FR-006, FR-013] The filter bar — `web/AccountabilityFilterBar.tsx` — Test: T040

**Checkpoint**: Stories 1 and 2 hold; hidden and unknown filter values answer alike.

## Phase 6: User Story 3 — the view as a card board by status (P1)

**Goal**: four columns of cards that cannot be moved. **Independent test**: for each seeded user and each board view in the answer key, columns, cards and totals equal the key.

- [x] T044 [P] [US3] [FR-007, FR-009, FR-014, F-021 FR-021, FS-ACV-02, SC-003] Failing board test (TS-09): columns and cards equal the key for each filter; under `all-open` the Closed column has 0 rows and total 0; under `all` it is filled; `ACV-COM-CANC` is on no column; the Open column over 25 (`COM-PAGE-*`) returns 25 cards and the right total; `arrange=column&column=<c>` returns that column's items in board order; for each board view, each column `total` equals the paired total the answer key's `views` entry holds for it (T008), which is the row count of `arrange=column&column=<c>` with the same `status`, under every `status`; the test also checks that the live `arrange=column` count equals the key's value; `column` without `arrange=column` is 400 naming `column` — `tests/system/accountability-board.test.ts` — Test: this file
- [x] T045 [P] [US3] [FR-007, FR-008, FR-013, FR-014, F-021 FR-021, F-050 FR-030, FS-ACV-02] Failing board web tests (TS-13, TS-22): a card shows the type strip with icon and word, title, owner initials and name, due date or "No due date", and status pill; the Closed column under the default shows "Closed items are not included." and "Include closed items"; a column heading states its number in words; the over-25 column shows "Show all <n> in the table"; there is no drag handle and no "Move to…" menu; a card opens its record page — `web/AccountabilityBoardView.test.tsx`, `web/AccountabilityBoardTable.test.tsx` — Test: these files
- [x] T046 [P] [US3] [NFR-002, NFR-UX-05, NFR-UX-01, NFR-UX-03, FR-013] Failing keyboard and accessibility spec (TS-18): keyboard alone reaches every filter, row, column and card with a visible focus ring; arrow keys move between cards but never move one; axe finds no WCAG 2.1 AA violation on the list, the board and the board's table — `tests/e2e/accountability-keyboard.spec.ts` — Test: `npx playwright test --config tests/e2e/playwright.config.ts accountability-keyboard`
- [x] T047 [US3] [FR-007, FR-009] The board order and the four columns of at most 25 cards each, with totals over returned rows — `acc/accountability-order.ts`, `acc/accountability-board.ts` — Test: T044 (columns part)
- [x] T048 [US3] [FR-007, FR-009, FR-014] `getAccountabilityBoard` and `arrange=column` with `column`, replacing the 501 — `api/accountability-doors.ts` — Test: T044, T016 and T020 fully green
- [x] T049 [US3] [FR-007, FR-008, FR-013, F-050 FR-032] The card and the board view from F-021's `Board` without `canDrag`, `onDropCard` or `cardControls` — `web/AccountabilityCard.tsx`, `web/AccountabilityBoardView.tsx` — Test: T045
- [x] T050 [US3] [FR-007, FR-009] The board's table by column and the "Show as table" and "Show all <n> in the table" links, which send the same `status` and the `column` — `web/AccountabilityBoardTable.tsx`, `web/AccountabilityPage.tsx` — Test: T045; T046

**Checkpoint**: Stories 1 to 3 hold.

## Phase 7: User Story 4 — only what I may open (P1)

**Goal**: no hint of an item the user may not open, by any route. **Independent test**: the canary sweep, the probe and the logged-read check over every route.

- [x] T051 [P] [US4] [FR-012, FS-ACC-08, SC-005] Failing logging test (TS-12): for each tester the access log holds one entry for every restricted row the store returned for that request, including rows off the page shown (R-11), matching `logged` exactly (not only the rows in the reply); `ACV-RESTRICTED`'s row carries `sensitivity: restricted`; a log write failure gives 503 `log_unavailable` and no rows — `tests/integration/accountability-logging.test.ts` — Test: this file
- [x] T052 [US4] [FR-012, FR-013, FS-ACC-08] The sensitivity badge on rows and cards, icon and word, from `SensitivityBadge` — `web/AccountabilityRow.tsx`, `web/AccountabilityCard.tsx` — Test: T051 and T029
- [x] T053 [US4] [FR-010, FR-012, NFR-RF-01, IT-30, SC-005] Run the access evidence and fix any leak in the hub, never by dropping a case: T017, T018 and T051 fully green; `npm run probe`; the canary sweep finds 0 canaries outside their scope. Record each command and result as **Observed** — `specs/026-accountability-view/implementation-notes.md` — Test: `npm test -- tests/security/accountability- tests/system/access-probe-accountability.test.ts tests/integration/accountability-logging.test.ts`; `npm run probe`
- [ ] T054 [US4] [FR-010, FR-017, SIM-MCK-16] Check that every surface and door F-026 adds is in the ring-fencing test pack and the app canary sweep, and that the F-026 contract is in the served list; any gap is fixed in the T026 registries — `tests/security/ring-fencing-surfaces.ts`, `mocks/ring-fence-probe/door-registry.ts`, `scripts/local-system/served-contracts.ts` — Test: `npm test -- tests/security`

**Checkpoint**: all four stories hold.

## Phase 8: Polish and closing

- [ ] T055 [P] [FR-013, F-051 FR-051, NFR-UX-04, NFR-UX-06, SC-010] Token lint: no colour, size or spacing literal under `web/`; type, status, overdue and sensitivity each carry an icon and a word; the folder holds no CSS — `apps/web/src/features/accountability/` — Test: F-050's token lint through `npm run lint`
- [ ] T056 [P] [FR-013, NFR-002, FS 9.7, SC-010] Pictures (TS-19): UI-08's screens, viewports, themes and states from the started system; the six FR-013 pictures; each compared with `design/design-system.md` and each difference fixed or recorded — `tests/e2e/accountability-screenshots.spec.ts`, `specs/026-accountability-view/evidence/` — Test: `npx playwright test --config tests/e2e/playwright.config.ts accountability-screenshots`
- [ ] T057 [P] [NFR-001, NFR-PERF-01, NFR-PERF-02, NFR-PERF-03, SC-007] Speed check (TS-20): a few loads of the list and the board within 3 s and of three filtered views (stakeholder S1, organisation of S1, role Regulator) within 5 s, in simulated mode on the Local pack; a planted 4-second store delay makes the check fail (shown first); the 95% measure is left to the end-to-end pass under WVR-PERF-01 and reported `not run` here — `tests/performance/accountability-pages.perf.ts` — Test: `npm run test:perf:accountability`
- [ ] T058 [P] [NFR-003, NFR-INT-09, NFR-INT-10, NFR-INT-11, FR-017] Offline and residency check (TS-21): the F-026 suites pass with network access off and no tenant setting; no new dependency in `package.json`, no new region, service or outbound call; a mock token on a real door is 401 (T-18) — `tests/system/accountability-offline.test.ts` — Test: this file
- [ ] T059 [P] [FR-010, FR-016] Security checks per the threat model: each of T-01 to T-18 and P-01 to P-06 has its named test run and the result recorded; a threat with no run test is reported `not run`, never as passed; `npx vitest run tests/security/foundation-scan.test.ts`; `gitleaks detect --source . --config .gitleaks.toml --no-banner` (`not run` with the reason if absent) — `specs/026-accountability-view/implementation-notes.md` — Test: `npm test -- tests/security/accountability-`
- [ ] T060 [P] [FR-017, NFR-INT-11, SIM-CON-08] Sandbox hand-off note: what a person must run (contract and fault tests in sandbox mode with equal results; scenarios 1, 3, 4, 8 to 11 as the matching users; the organisation filter limit OI-F026-04); the mock is early warning, not proof — `specs/026-accountability-view/sandbox-handoff.md` — Test: each step matches `quickstart.md` section 4
- [ ] T061 [P] [FR-013] "How to read this change" section and the list of plan documents updated, in the notes (code readability standard, RD-29) — `specs/026-accountability-view/implementation-notes.md` — Test: read the section
- [ ] T062 [P] [NFR-001, NFR-002, NFR-003, FR-016] Closing documents: update the architecture document's section 20 from "proposal" to the built state with its four text sequences and failure paths; the run book (request id, access log, no new metric or alert and why) and rollback (revert F-026 and CR-F026-01 to 05, run `npm run generate`); the release notes draft naming what is not built and its carrier (F-022 issue statuses and page, F-027, F-036, F-031) — `docs/architecture/architecture.md`, `docs/runbook-f026.md`, `docs/release-notes/F-026.md` — Test: rollback steps match `plan.md`; each named carrier exists in `features.yml`

## Required task types

| Type | Where |
|---|---|
| Contract files and contract tests first | T001, T063 |
| Unit tests, then code | T012 to T015, T029, T034 |
| Access tests: grant and refusal; new surfaces in the ring-fencing pack | T017, T018, T020, T028, T039, T051, T054 |
| Mock service and its seed | Not applicable: no new backend; the records mock is unchanged. Its seed comes from T010 and is tested at T011 |
| Connector work in simulated mode: tests and the five fault modes | T011, T019 (no new operation, so no new D11 specification) |
| Sandbox note | T060 |
| Accessibility for each new screen | T046, T055, T056 |
| Observability | T023 |
| Security: threat-model controls and scans | T021, T059 |
| Residency | T058 |
| Performance | T022, T057 |
| Infrastructure code | Not applicable: nothing is deployed or provisioned; hosting is F-011 |
| Documents and diagrams | T062 |
| Closing: NFR verification (D05) | T022, T057, T058 (per `nfr-verification-plan.md`) |
| Closing: "How to read this change" | T061 |

## Dependencies and order

- Phase 1 then Phase 2. T004 and T005 first in Phase 2; T006 to T009 follow; T010 wires them; T011 after T010.
- Phase 3 needs Phase 2. Tests T012, T014, T016 to T023 and T063 are written before T013, T015, T024 to T026. T016 to T023 go fully green only at T048, when the board door exists.
- Phase 4 (US1) needs Phase 3. Phases 5 to 7 need Phase 3 and T032; Phase 6 (US3) needs T041.
- Phase 8 needs the stories.
- **Parallel**: T005 with T004; T011 with T012; T012, T014, T016 to T023 and T063 together; T027 to T030; T038 to T040; T044 to T046; T051 with T044; T055 to T062.
- **MVP**: Phases 1 to 4 (T001 to T037) give the list for a stakeholder, grouped by owner, with the navigation item.

## Coverage

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T023, T025, T027, T032, T034 | T027, T029 |
| FR-002 | T012, T013, T032 | T012, T027 |
| FR-003 | T012, T013, T029 | T012, T029 |
| FR-004 | T014, T015, T031, T035 | T014, T027, T030 |
| FR-005 | T038, T041, T042, T043 | T038, T040 |
| FR-006 | T039, T041, T042 | T039, T040 |
| FR-007 | T012, T044, T047, T048, T049 | T044, T045 |
| FR-008 | T020, T026, T029, T034, T049 | T020, T029, T045 |
| FR-009 | T044, T047, T048, T050 | T044, T045 |
| FR-010 | T017, T018, T021, T024, T025, T053, T054 | T017, T018, T021, T053 |
| FR-011 | T016, T026, T028, T037 | T028 |
| FR-012 | T018, T025, T051, T052 | T018, T051 |
| FR-013 | T029, T033, T034, T049, T055, T056 | T029, T045, T055, T056 |
| FR-014 | T014, T015, T027, T044 | T027, T030, T044, T045 |
| FR-015 | T018, T030, T036 | T030 |
| FR-016 | T019, T023, T030, T033, T036 | T019, T030 |
| FR-017 | T001, T003, T011, T016, T017, T019, T026, T054, T058, T063 | T001, T011, T016, T019, T063 |
| FR-018 | T004, T007, T009, T010 | T004 |
| FR-019 | T005, T008, T010 | T005 |
| FR-020 | T004, T006, T010 | T004 |
| NFR-001 | T003, T022, T057 | T022, T057 |
| NFR-002 | T030, T046, T055, T056, T062 | T030, T046, T056 |
| NFR-003 | T002, T010, T058 | T058 |

Success criteria: SC-001 T027 · SC-002 T038, T039 · SC-003 T044 · SC-004 T020, T029, T045 · SC-005 T018, T051, T053 · SC-006 T028 · SC-007 T057 (quick check; 95% at the end-to-end pass) · SC-008 T004, T005 · SC-009 T011, T016, T019 · SC-010 T055, T056.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/026-accountability-view/plan.md` | G3-approved | `8f7770d55c60` |
| `specs/026-accountability-view/spec.md` | G2-approved | `8278dd7878a7` |
| `specs/026-accountability-view/data-model.md` | on this branch | `2385ea68b154` |
| `specs/026-accountability-view/test-strategy.md` | on this branch | `cf6a940c745b` |
| `specs/026-accountability-view/threat-model.md` | on this branch | `ce50d0a7c201` |
| `specs/026-accountability-view/nfr-verification-plan.md` | on this branch | `2875eeb757fc` |
| `specs/026-accountability-view/quickstart.md` | on this branch | `4a7d8e64aa52` |
| `specs/026-accountability-view/contracts/accountability-screens-ui.md` | on this branch | `f89a85f9f116` |
| `specs/026-accountability-view/architecture/CR-F026-01 to 05` | on this branch | `50f3f0ea3fc6`, `6c8243cb6b66`, `0f8e5ba28640`, `a761ad3932d7`, `54481cfd0753` (01 to 05) |
| `specs/023-risk-and-escalation-register/tasks.md` | merged F-023 (format model) | `71aa67c76756` |
| `prompts/author-self-check.md` | Tasks and analyze list | `1bc0523273b1` |

## Phase 9: Convergence

- [ ] T064 Set `BASE_PACK_VERSION` in `tests/helpers/pack-version.ts` to `2.16.0`, so that `PACK_VERSION` gives 2.17.0 when T010 sets `packVersion` in `data/synthetic/config/pack.json`; T010 names `pack.json` only, and the helper would otherwise expect 2.16.0 per plan: pack version decision (CR-F026-05) (missing)
