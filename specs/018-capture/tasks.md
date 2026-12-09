# Tasks: Capture (F-018)

**Ready for review.**

**Input**: Approved feature documents under `specs/018-capture/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`,
`contracts/`, `architecture/`, `test-strategy.md`, `threat-model.md`, `nfr-verification-plan.md`,
`ring-fencing-residency.md`, `connector-impact.md`, `privacy-assessment.md`, `cost-model.md`, `quickstart.md`).

**Prerequisites**: G3 valid (`python3 governance/scripts/check_gate.py --feature 018-capture --gate G3` → GATE CHECK
PASSED, **Observed** 2026-12-08). The G3 record (`governance/approvals/018-capture/G3.yaml`, coordinator under DLG-001,
`conditions: []`) sets these rules for this list, all applied:

- **Binding**: the first contract task gives every operation its own security requirement, and Spectral must then show
  0 errors (T001, T002).
- **The four "worth fixing" points** of plan review pass 3, with the TS-49 split of 60, 60, 60, 60 and 54 (T003; proved
  by T040, T054 and T057).
- **The security lead's decisions are open.** Each is built in its restrictive interim only:

| Open decision | What these tasks build | What they do not build |
|---|---|---|
| DEC-F018-27 (opt-in row labels) | Matching and opt-in behind the switch, **shipped off** | No task sets `CALENDAR_MATCHING_SWITCHED_ON` to `true` |
| DEC-F018-05 (one-event read without opt-in) | CalendarPort 1.1.0 part A only; a not-opted-in meeting save is refused | No `readChosenEvent` |
| DEC-F018-13 (office.js) | `saveToCaptureInbox`, built and tested | No add-in manifest, page, office.js, CSP exception or `package:outlook-add-in` |
| OI-02 (app registration) | Sign-in code and Teams package, tested against the identity mock | No registration change (a person's) |
| OI-10 (owner-only rule) | The rule in F-006 and RS-21 in the records mock, as recommended (narrows only) | Real-store settings (sandbox, a person) |

With all of them open, only pasted notes and seeded items reach the inbox in a normal start.

**Tests**: Included. Every requirement has a task that writes a failing test, placed before the task that makes it
pass. Test ids `TS-nn` are from `test-strategy.md`, which holds each pass and fail criterion in full; a test task names
the TS rows it writes and must meet every criterion in them. Case ids `CAP-Cnn` are in
`contracts/capture-answer-key.schema.json`.

**Organization**: By user story, in dependency order: contract; store, access, connector, switch and door frame; the
pack (US9) before anything reads a case; then saving (US1), matching (US2), review and confirm (US3), one interaction
(US4), attachments (US5), notes (US6), Teams and phone (US7), capture rate (US8), failures (US10), closing.

## Task line format

`- [ ] T### [P?] [US#?] Description — path(s) — trace IDs — test: TS-nn or task`

`[P]` means different files and no dependency on an incomplete task. Paths are from the repository root; short names
such as `data-model.md` and `contracts/…` are under `specs/018-capture/`.

## Rules that apply to every task

- One task per commit, message `T### [FR-###] short summary` (AGENTS.md).
- Follow `governance/standards/code-readability-standard.md`: small functions, the spec's words (capture item, capture
  inbox, opt-in, read point, rate record, waiting attachment reference, shared identity), comments that say why.
- A test is seen to fail before the code that makes it pass is written. Record the first failing run (command and
  failure) in `specs/018-capture/implementation-notes.md` as **Observed**. Where a test row can only pass after a later
  task (the task text says so), record which assertions still fail, and tick the test task when the test is written.
- A test that could pass on its first run (it asserts that something is absent, or it checks something already built)
  is seen to fail once with the fault it guards against planted; then remove the plant and record both runs.
- Every test that needs the running system uses `startSystem()` from `tests/helpers/started-system.ts`, signs in as a
  seeded user and compares with `data/synthetic/answer-key/capture-answer-key.json`. No hand-written fixture. A missing
  case is added to the generator (T019, T020), never to the test. The one exception is a test port that repeats a pack
  item up to a limit (T030, T053, T054), as TS-49's mail port does.
- **Kept replies** (constitution P7): `once()` replays without deciding access, so every door that takes an
  Idempotency-Key (save, notes, confirm, dismiss, calendar matching change) decides access **before** it calls
  `once()`. Checks that a first success changes (status `new`, `If-Match`) go **inside** `once()`, so an allowed repeat
  still gets the kept reply.
- Tests of matching and opt-in start the system with `calendarMatchingTestSwitch` **on**. Only T028's TS-48 and the
  shipped pictures run without it.
- No task writes a human-owned file: nothing under `.github/`, `governance/`, `prompts/`, `policy/`, `.claude/`; not
  `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs`, `.spectral.yaml`, `.gitleaks.toml`, `.specify/memory/`,
  `docs/roadmap.md` or `features.yml`. A CI workflow goes under `pipeline/proposed/` with a hand-off note.
- Another feature's files change only as `architecture/change-requests.md` allows (CR-F018-01 to -07). That feature's
  own tests keep passing unchanged; record the run. Any other such edit is listed in `implementation-notes.md` with
  what, why and the tests that pass.
- No file under `services/bff/src/capture/` names a role (TS-25 scans for it). Every capture read asks `user eq me`.
- Only existing pinned packages. Simulated mode only: no tenant, no internet, no deploy, no connector set to `live`.
  Synthetic data only.
- Screens follow `contracts/capture-screens-ui.md`, `design/design-system.md` §0, §8, §12 and §13, and reuse the shared
  components; nothing is restyled inside the feature. The web first load is near its budget: capture pages and the Home
  card load lazily.
- `tasks.md` is changed only by ticking boxes. Notes go in `implementation-notes.md`, which lists every plan document a
  task updated (T002 and T003 make G3 report STALE for them; that is expected and re-approved at the code gate).

## Phase 1: Setup — contract first (P5)

**Purpose**: The contract has never been parsed by a test, and Spectral found 16 errors at G3.

- [X] T001 Write the failing contract tests: `capture-bff.openapi.yaml` parses; every cross-file `$ref` (F-006, F-013, F-014, F-016) resolves with `tests/helpers/openapi-refs.ts`; exactly 16 `operationId`s; **each operation declares its own `security: [{HubUserToken: []}]`** (G3 binding, rule API-05); every object has `additionalProperties: false`; every operation lists 401, 403 and 429 with F-006's `Problem`; the answer-key schema compiles with `ajv` 2020. Also read `packVersion` in `data/synthetic/config/pack.json` on the base branch and record it with the version F-018 takes (next minor; 2.13.0 if the base is still 2.12.0; DEC-F018-09) — `tests/contract/capture-bff-contract.test.ts`, `tests/contract/capture-answer-key-schema.test.ts`, `specs/018-capture/implementation-notes.md` — FR-033, FR-034 — test: TS-01
- [X] T002 Fix every T001 finding, adding the per-operation `security` block to all 16 operations without changing any operation, field, status or reason; if a fix would change one, stop with a G01 note. Then run `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/018-capture/contracts/capture-bff.openapi.yaml --ruleset .spectral.yaml`, which must show **0 errors**; record the counts. If the command is refused permission, record `not run`, ask in the status block for the coordinator to run it, leave this box unticked until a 0-error result is recorded, and carry on once T001 passes — `specs/018-capture/contracts/capture-bff.openapi.yaml`, `specs/018-capture/contracts/capture-answer-key.schema.json` — FR-033 — test: T001
- [X] T003 Apply plan review pass 3's four points to the plan documents. (1) `test-strategy.md` TS-49 and `data-model.md` §9.2: through the door (an email has no rate record) the change sets are **60, 60, 60, 60 and 54** with 20 references in the confirm set; the 60, 60, 60, 60, 55 case with a rate record stays a unit test of `confirmChangeSets`. (2) `data-model.md` §9.2 and TS-49 (**Proposal**): a pending key no longer in the message stays on the remainder row; once every findable file has its reference the row ends `retries_used_up`, shows "{n} more files could not be stored.", alerts support once and is never dropped. (3) `capture-screens-ui.md` §3, source outcome `matching_off` (**Proposal**): "Calendar matching is off, so the original meeting is not opened. You can still review and confirm." and, while not switched on, "Calendar matching is not switched on yet, so the original meeting is not opened. You can still review and confirm." (4) CAP-12 and the same line in `plan.md` "Performance and reliability" (**Proposal**): "{file}: Not stored yet. It will be stored while you are signed in."; the "Files without a reference yet" row cites `tests/e2e/capture-interaction-documents.spec.ts` — `specs/018-capture/test-strategy.md`, `data-model.md`, `contracts/capture-screens-ui.md`, `plan.md` — FR-007, FR-024, FR-030 — test: none (documents); proved by T040, T054, T057

**Checkpoint**: The contract parses, every operation names its security, Spectral shows 0 errors.

## Phase 2: Foundational — store, access, calendar port, switch and door frame

**Purpose**: Changes to merged features, test first and mock before connector, and the frame every capture door uses.

- [x] T004 [P] Write the failing schema and store tests: capture-item and interaction schemas have exactly the columns and data classes of `data-model.md` §2 and §7 (`noteText` `opinion`, secured; no body or content column); the four new tables match §3 to §6; `srih_interaction_document` serves `associate` and `listRelated` for 250 documents; each new table and the relationship under the five fault modes (down; slow, 10-second delay; throttled, 429; bad data; duplicate), same result shape from mock and connector; a field outside its data class is not returned — `tests/unit/capture-schema.test.ts`, `tests/contract/record-store-capture.test.ts` — FR-019, FR-020, FR-033, SIM-CON-08, SIM-MCK-05, SIM-MCK-09, NFR-SEC-D03 — test: TS-24 (schema part), TS-37 (records part)
- [x] T005 [P] Write the failing owner-only and capture-right tests: for each of the five tables, every other role and the service identity get the missing-row answer for list, read, count, create, change and archive, and the store is unchanged; RS-17 counts leave the tables out; a confirmed or dismissed item refuses every change; an opt-in row refuses every change but archiving; `mayUseCapture` is true only with `create` on interactions and a team scope; `captureAccessOf` for two scopes gives `network-and-retail-facing` and the lowest clearance; `mayAddNotes` follows the column profile (the assertions on seeded cases CAP-C30 and CAP-C36 go green at T020) — `tests/security/capture-owner-only.test.ts`, `tests/unit/capture-access.test.ts` — FR-040, FR-041, FS-ACC-01, FS-ACC-02, FS-ACC-03, FS-ACC-04, NFR-SEC-D03 — test: TS-25
- [x] T006 [P] Write the failing CalendarPort 1.1.0 tests: `sharedIdentity` comes from `iCalUId`, is the same for every attendee's copy, differs per occurrence and is `null` when Graph sends none; `listEvents` and `readEvent` under the five fault modes; the opt-in refusal and privacy skip are unchanged; `capabilities()` does **not** list `readChosenEvent`; data class filter: `sharedIdentity` is classed `general`, one of `CALENDAR_APPROVED_DATA_CLASSES`, and a Graph reply holding fields outside the mapping (privacy marking, categories, attachments, an extra property) gives a `CalendarEvent` with none of them (the assertions that need seeded `iCalUId`, CAP-C14 and CAP-C16, go green at T020) — `tests/contract/calendar-port-1-1.test.ts`, `tests/contract/capture-parity.test.ts` — FR-010, FR-020, FR-033, SIM-CON-08, SIM-MCK-05, SIM-MCK-09 — test: TS-46, TS-37 (calendar part)
- [x] T007 Build CR-F018-01, mock first: RS-21 in `mocks/record-store/capture-owner-rule.ts` and the new tables and relationship in the mock; then the schemas (`capture-item`, `interaction`, `calendar-opt-in`, `calendar-read-point`, `capture-rate`, `waiting-attachment`), `table-rules.ts`, `types.ts`, connector `TableName` and mapping, and both `SPEC.md` files. T004 passes; F-005 suites pass unchanged — `mocks/record-store/`, `packages/canonical-model/`, `connectors/record-store/` — FR-019, FR-020, FR-021, FR-041 — test: T004, T005 (mock part)
- [x] T008 Build CR-F018-02 A to C: the owner-only rule for `x-owner-column` tables (decided before scope and sensitivity), the capture right, the column profile on `noteText`; kind class `business` for the new tables; `capture-access.ts` and `capture-records.ts` (every read `user eq me`). T005 passes; F-006 suites pass unchanged — `packages/access-model/visibility.ts`, `packages/access-model/kind-classes.ts`, `services/bff/src/capture/capture-access.ts`, `services/bff/src/capture/capture-records.ts` — FR-040, FR-041, FR-042, FS-ACC-05 — test: T005
- [x] T009 Build CR-F018-03 part A only, mock first: `iCalUId` in the calendar mock's replies and the `$select`, `sharedIdentity` on `CalendarEvent`, port version 1.1.0, `SPEC.md` files; no `readChosenEvent` (DEC-F018-05 open). T006 passes except its seeded `iCalUId` assertions (T020 adds them to `sys-021.json`); F-017 suites pass unchanged — `mocks/outlook-calendar/`, `connectors/outlook-calendar/` — FR-020, FR-038 — test: T006
- [x] T010 Write the failing switch and decision tests: `CALENDAR_MATCHING_SWITCHED_ON` is `false`; the start option `calendarMatchingTestSwitch` makes the backend refuse to start in sandbox or live mode or without the harness; `currentDecision` per `data-model.md` §3 (newest row wins; `on` under other access writes `off`/`access_changed`; no row writes `off`/`no_readable_record`; the same access gives the same `decidedUnderAccess` text); `setDecision` writes a new row, archives older ones and creates or discards the read point in one change set — `tests/unit/capture-calendar-decision.test.ts`, `tests/system/capture-switch-start.test.ts` — FR-006, FR-007, NFR-PRV-03 — test: TS-14 (unit part), TS-48 (start part)
- [x] T011 Build the switch and the decision: `calendar-matching-switch.ts`, `currentDecision` and `setDecision` in `calendar-matching.ts`, the backend start option, and the option in the test harnesses (CR-F018-06). T010 passes — `services/bff/src/capture/calendar-matching-switch.ts`, `services/bff/src/capture/calendar-matching.ts`, `services/bff/src/start-backend.ts`, `tests/helpers/started-system.ts`, `tests/e2e/global-setup.ts` — FR-006, FR-007 — test: T010
- [x] T012 Write the failing door-frame tests: all 16 operations answer through `startSystem()` and no other capture route exists (goes fully green at T078); Executive, Approver, Compliance Reviewer, Hub Administrator, Support Admin and a user with no team scope get 403 `capture` on all 15 `/capture` doors with 0 mail and calendar calls (CAP-C13; the seeded-user assertions go green at T020); body limits of 16,000 (`addNotesToCaptureInbox`) and 48,000 (`confirmCaptureItem`) and 4,000 elsewhere; the source, run and attachment locks serialise two overlapping calls for one key — `tests/system/capture-doors-served.test.ts`, `tests/security/capture-roles.test.ts`, `tests/system/body-limit.test.ts`, `tests/unit/capture-locks.test.ts` — FR-033, FR-040, FS-ACC-01, FS-ACC-02 — test: TS-02, TS-10
- [x] T013 Write the failing audit and access-log tests: create (save, match, notes), confirm, close and dismiss each write one audit entry and one `record.change` with user, time and item id and no content; each request returning a restricted or ring-fenced capture record writes one access-log entry, and with the log down answers 503 `log_unavailable` with nothing returned (green door by door; fully by T068) — `tests/security/capture-audit.test.ts`, `tests/security/capture-access-log.test.ts` — FR-043, FR-045, FS-ACC-08 — test: TS-28, TS-29
- [x] T014 Build the door frame: both door files mounted in `server.ts`, the capture-right check first (before any `once()`), inputs checked against the contract, per-route body limits (CR-F018-04 D); unbuilt operations answer 501. TS-10 and the limit tests pass — `services/bff/src/api/capture-doors.ts`, `services/bff/src/api/capture-write-doors.ts`, `services/bff/src/server.ts` — FR-040 — test: T012
- [x] T015 Build `capture-logging.ts` (access log through F-006 `logged-read`, fail closed; audit and `record.change` through F-008; `flow.failed` support alerts with no content, `contracts/capture-ports.md` §4) and `capture-locks.ts` — `services/bff/src/capture/capture-logging.ts`, `services/bff/src/capture/capture-locks.ts` — FR-043, FR-045, BRU-12 — test: T012 (locks), T013
- [x] T016 Write the failing ring-fence test: the probe runs every capture door id for each seeded user with 0 rows outside scope or owner; the canary sweep finds 0 canaries; the access plant (CAP-C36) appears to its owner only; the surfaces registry lists every capture surface of `ring-fencing-residency.md` with `builtBy: "F-018"` and a `checkedBy` test that exists (the CAP-C36 and CAP-C31 assertions go green at T020, the whole test at T078) — `tests/security/capture-ring-fence.test.ts` — FR-028, NFR-RF-01, NFR-RF-04 — test: TS-03
- [x] T017 Add the surfaces and probe ids (CR-F018-02 D, CR-F018-06): door kind `capture` with its eight ids, `interaction-documents` under `records-interface`, and `builtBy: "F-018"` rows — `mocks/ring-fence-probe/door-registry.ts`, `tests/security/ring-fencing-surfaces.ts` — FR-028, NFR-RF-01 — test: T016

**Checkpoint**: Owner-only records hold in the mock, non-capture users are refused, matching is off.

## Phase 3: User Story 9 — Every capture rule has a pack case (Priority: P1)

**Goal**: Pack 2.13.0 with the 36 cases and their answer key.

**Independent test**: Generate twice, count the cases, validate the key, reconcile the Local counts.

- [x] T018 [US9] Write the failing pack test: all 36 cases counted, failing if any is short; each key entry written before its text; S&E lead inbox at T holds 3 meetings and 2 emails; every seed records the new version; cast-only people, simulation domains, no prohibited identifier, simulated mark; two builds identical; Local counts within 5%; mail ≤ `sensitive`, calendar ≤ `general-personal`; the key validates against its schema and no module under `services/` or `mocks/` imports it — `tests/unit/capture-pack.test.ts` — FR-034, FR-035, FR-036, FR-037, SYN-SEED-01, SYN-SEED-02, SYN-SEED-03, SYN-SEED-04, SYN-SEED-05, SYN-TIM-01, SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06, SYN-MSY-05, SYN-MSY-08, SYN-MSY-10, SYN-MSY-11, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09, SIM-DAT-01, SIM-DAT-03, SIM-DAT-07, SIM-DAT-09, NFR-SEC-D07 — test: TS-42
- [x] T019 [US9] Build the plan and answer key first: the 36 cases, three note qualities (one of at least 500 words and within 4,000 characters) and injection traps, text written under WVR-002 and screened; the CAP-C01 email and the CAP-C14 meeting (which has one unknown attendee and an agenda) each have a body sentence found in no subject, name or other item; where an outcome depends on an open decision (CAP-C11 save), omit `saveOutcome` and let T023 state the interim — `data/synthetic/config/capture-plan.json`, `data/synthetic/capture-answer-key.ts`, `data/synthetic/answer-key/capture-answer-key.json` — FR-035, FR-036, FR-037 — test: T018
- [x] T020 [US9] First merge the current base into this branch if it has moved. Then build the cases and pack 2.13.0: mail, calendar (with `iCalUId`) and store seeds, seeded opt-in rows decided at T − 30 days with `decidedUnderAccess`, item `origin`, rate history, a rate record for each seeded `new` matched item, the access plant; no item an earlier feature relies on is changed; `npm run generate`, `npm run validate`, `npm run reconcile` clean; earlier answer keys regenerated only by their generators; `npx vitest run --maxWorkers=3` passes for earlier features and every mock start-up — `data/synthetic/capture-items.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/config/pack.json`, `data/synthetic/seeds/`, `tests/helpers/pack-version.ts` — FR-034, FR-035, SIM-MCK-14, SYN-SEED-04 — test: T018

**Checkpoint**: Every later test has its data.

## Phase 4: User Story 1 — Save an email or meeting (Priority: P1)

**Goal**: One chosen reference becomes one capture item, and opening it proposes only people the user may open.

**Independent test**: Save seeded references by request, twice, throttled and another user's; open the items.

- [x] T021 [P] [US1] Write the failing source-people and matching tests: worst cases of `data-model.md` §2.1 and §2.2 keep each column ≤ 4,000 and parseable, with the user listed and the left-out counts right; known stakeholder with organisation on the source's date; unknown and hidden-scope addresses identical in shape; shared address never matched; a person the user has since lost is not proposed; `automatic_reply` and `no_known_stakeholder` marks (the confirm refusal goes green at T045; "Add person" by role at T049); attached item, link and file over 4 MiB carry their not-saved reason, an inline image starts unticked and an unticked file is not stored (storing assertions go green at T055). **Meeting review** (Story 2 sc. 10): save the CAP-C14 meeting (test switch on, opted in) and open it: the title, type "meeting", start and end, the organiser and known attendees each with organisation as the answer key gives them, the unknown attendee as "Not a known stakeholder", and no body text in the reply. **Stored-row body scan** (threat T-12): after a save, a matching run and a confirm, for both email and meeting, no row of any table in the records mock holds the seeded body sentence of CAP-C01 or CAP-C14 (the match part goes green at T033, the confirm part at T045; plant a copied body once to see it fail) — `tests/unit/capture-fit-to-column.test.ts`, `tests/system/capture-people-matching.test.ts`, `tests/system/capture-review-marks.test.ts`, `tests/system/capture-attachments-not-saved.test.ts`, `tests/security/capture-no-body-stored.test.ts` — FR-004, FR-005, FR-011, FR-019, FR-022, FR-044, BRU-13, NFR-PRV-02, FS-ACC-09 — test: TS-24, TS-07, TS-08, TS-32
- [x] T022 [P] [US1] Write the failing email-save tests: 201 `created` with no body or content; repeat, mock duplicate and two saves at once give one item; another user's and a made-up reference give byte-identical 404 `source_not_found`; throttled gives 201 after retry or 503 `source_throttled` and no item; more than 250 attachments gives `source_unavailable`; a source whose old item the user can no longer read gives one new item that never mentions the old one (CAP-C32); `already_confirmed` goes green at T045; **kept reply** (P7): a repeat with the same key after the user loses the capture role is 403, logged, with no item id; the same key and reference from another user gives their own `source_not_found`, never the kept reply — `tests/system/capture-save-email.test.ts`, `tests/security/capture-other-reference.test.ts`, `tests/system/capture-save-throttled.test.ts` — FR-001, FR-002, FR-003, FR-040, NFR-SEC-A07, NFR-INT-03, FS-CAP-01 — test: TS-04, TS-05, TS-06
- [x] T023 [P] [US1] Write the failing meeting-save tests under the interim: switch on and opted in gives 201 with one `readEvent`; not opted in gives 409 `calendar_matching_off`, no read; switch off gives 409 `meeting_save_not_available`, no read; private, confidential and personal give 404 `meeting_not_saved`, nothing stored; not ended and cancelled give their 409s; a second save gives `already_saved` — `tests/system/capture-save-meeting.test.ts` — FR-010, FR-038, FS-CAP-05, SYN-MSY-11 — test: TS-09
- [x] T024 [US1] Build `fit-to-column.ts` (caps, cutting measured as written, `attachmentKeyOf`) and `source-people.ts` — `services/bff/src/capture/fit-to-column.ts`, `services/bff/src/capture/source-people.ts` — FR-004, FR-011, FR-019, FR-022 — test: T021
- [x] T025 [US1] Build email save: `save-to-inbox.ts` (look-then-create under the source lock, audit, event) and `saveToCaptureInbox`, deciding the capture right before `once()` — `services/bff/src/capture/save-to-inbox.ts`, `services/bff/src/api/capture-write-doors.ts` — FR-001, FR-002, FR-003, FR-043 — test: T022
- [x] T026 [US1] Add meeting save to the same module, using `currentDecision` and `readEvent` only — `services/bff/src/capture/save-to-inbox.ts` — FR-010, FR-038 — test: T023
- [x] T027 [US1] Build `people-matching.ts`, `review-marks.ts` (prefix setting `capture.automaticReplyPrefixes`) and `openCaptureItem` (matched at open; restricted reads logged) — `services/bff/src/capture/people-matching.ts`, `services/bff/src/capture/review-marks.ts`, `services/bff/src/api/capture-doors.ts` — FR-004, FR-005, FR-044, FR-045, BRU-13 — test: T021

**Checkpoint**: A save by request gives one item and opening it reveals nothing hidden.

## Phase 5: User Story 2 — Calendar matching (Priority: P1; built, shipped off)

**Goal**: Matching works behind the switch; as shipped it reads no calendar and says so.

**Independent test**: Play the scenarios with the test switch on; start without it and check the mock log is empty.

- [x] T028 [US2] Write the failing opt-in and shipped-default tests: new user `off`; one action turns it on, with an audit entry per change; as shipped, settings say `calendarMatchingAvailable: false`, get is `off`, PUT `on` is 409 `calendar_matching_not_available`, run offers 0, 0 calendar calls and no row written even with a seeded `on` row; the tick setting is 10 by default and held to 5 to 15; **kept reply** (P7, switch on): a repeat of a change with the same key after the user loses the capture role is 403, logged, nothing written; the same key from another capture user writes their own row and answers their own state (the TS-48 matched-original assertion goes green at T042, its profile card at T037) — `tests/system/capture-opt-in.test.ts`, `tests/system/capture-matching-not-switched-on.test.ts` — FR-006, FR-009, FR-040, FS-CAP-02, NFR-PRV-06 — test: TS-11, TS-48
- [x] T029 [US2] Write the failing opt-out and R1 tests: no read after opt-out; read point archived; a run held mid-way creates nothing more; a gap meeting is never offered; paths A, B, P1, P2 and P3 all answer `off` with 0 reads (the matched item's source assertion goes green at T042) — `tests/integration/capture-opt-out.test.ts`, `tests/integration/capture-r1.test.ts` — FR-007, FR-041, NFR-PRV-03 — test: TS-13, TS-14
- [x] T030 [US2] Write the failing selection, gap and duplicate tests: every not-offered and offered case of TS-15; windows ≤ 31 days over a 70-day gap; read point survives a restart; `partly_read`; duplicate mode, overlapping runs and save-during-run give one item and one rate record; 3 failed runs in a row, with a restart between, alert once; limits of threat T-18: a run reads at most 20 pages, and with a test calendar port giving 21 `new` matched items ended in the last 7 days it re-reads exactly 20 — `tests/integration/capture-matching-rules.test.ts`, `tests/integration/capture-signed-out-gap.test.ts`, `tests/integration/capture-matching-duplicates.test.ts` — FR-008, FR-009, FR-010, FR-012, FS-CAP-03, NFR-AVL-11 — test: TS-15, TS-16, TS-17
- [x] T031 [US2] Write the failing IT-07 test, the user-action test and three scenario files: item within 30 simulated minutes with one `record.change`; 0 reads for engager07; every read tied to a session tick; `save-to-hub` and `capture-session-tick` act with the named user's token — `tests/integration/capture-it07.test.ts`, `tests/unit/capture-user-actions.test.ts`, `tests/scenarios/capture/it-07-meeting-ends.yaml`, `it-08-private-events.yaml`, `it-114-signed-out-gap.yaml` — FR-007, FR-008, FR-009, NFR-PERF-07, NFR-SEC-A07 — test: TS-12
- [x] T032 [US2] Build `getCaptureSettings`, `getCalendarMatching` and `setCalendarMatching`, with the switch behaviour of `data-model.md` §3.1; the change decides the capture right before `once()` — `services/bff/src/api/capture-doors.ts`, `services/bff/src/api/capture-write-doors.ts` — FR-006, FR-009 — test: T028
- [x] T033 [US2] Build `runMatching` and `runCalendarMatching`: windows, selection over every attendee, dedupe under the source lock, decision re-read before each create, read point, at most 20 pages and 20 re-reads, rate record, failed-run alert — `services/bff/src/capture/calendar-matching.ts`, `services/bff/src/api/capture-write-doors.ts` — FR-007, FR-008, FR-009, FR-010, FR-012, FR-043 — test: T029, T030
- [x] T034 [US2] Add the two user actions (CR-F018-06) — `mocks/scenario-engine/user-actions.ts` — FR-009 — test: T031
- [X] T035 [US2] Write the failing browser tests: tick at sign-in then each interval read from settings (set to 5); a failed tick is silent; an Executive sends none; the profile card shows off with the exact notice and one switch, and with the shipped default the not-switched-on line and no switch — `tests/e2e/capture-session-tick.spec.ts`, `tests/e2e/capture-profile.spec.ts` — FR-006, FR-009, FR-040, NFR-PRV-06, NFR-UX-04 — test: TS-47, TS-11
- [X] T036 [US2] Generate the web types (extend `generate:api-types`), then build the client, messages and session tick, started for capture users only — `package.json`, `apps/web/src/features/capture/capture-types.ts`, `capture-client.ts`, `capture-messages.ts`, `capture-session-tick.ts`, `capture-registrations.tsx` — FR-009, FR-031, NFR-INT-06 — test: T035
- [X] T037 [US2] Build the profile page and calendar matching card, with `/profile` reached from the user menu "Your profile" (CR-F018-05) — `apps/web/src/features/capture/ProfilePage.tsx`, `CalendarMatchingCard.tsx`, `apps/web/src/features/shell/components/UserMenu.tsx`, `packages/navigation-catalogue/navigation-catalogue.ts` — FR-006, FS-CAP-02 — test: T035

**Checkpoint**: Scenarios pass with the switch on; shipped, no calendar is read.

## Phase 6: User Story 3 — Review, confirm or dismiss (Priority: P1)

**Goal**: The inbox and review screen; one confirm makes one interaction; dismiss keeps the minimum.

**Independent test**: On seeded items, confirm one with edits, fail one for a missing role, dismiss one.

- [X] T038 [P] [US3] Write the failing list, source, dismiss and invisibility tests: own new items newest first and own count only; source outcomes `opened`, `matching_off`, `source_gone`, `unavailable`, `no_source`, with nothing kept; a dismissed item holds only the allowed values, creates nothing, is not offered again, and a re-save makes one new item; dismiss with another user's item id is the same 404 body as a made-up id; dismiss or source of a confirmed or dismissed item is 409 `item_closed`; dismiss with a stale `If-Match` is 412, nothing written; **kept reply** (P7): a repeat of a dismiss with the same key after the user loses the capture role is 403 and logged, and the same key from another user is the missing-item 404; unconfirmed content is found on no other surface (TS-23: plant the subject on one record door once to see it fail) — `tests/system/capture-inbox.test.ts`, `tests/system/capture-source.test.ts`, `tests/system/capture-dismiss.test.ts`, `tests/security/capture-unconfirmed-invisible.test.ts` — FR-013, FR-014, FR-017, FR-018, BRU-02, FS-CAP-04 — test: TS-18, TS-22, TS-23
- [X] T039 [P] [US3] Write the failing confirm tests: every TS-21 pass and fail criterion, plus an email that has left the mailbox gives 409 `source_gone` (CAP-C33), a person the user can no longer open is refused, a stale `If-Match` is 412, and confirm is refused outside simulated mode wherever F-016's is. **Access refusals by direct request**: (a) a team the user is not in, (b) a level the user is not cleared for (CAP-C30), (c) `notes` or stakeholder views from a user without the column profile (CAP-C28): each 403, logged, nothing saved, item still `new`. Another user's item id is the same 404 body as a made-up id; a confirmed or dismissed item gives 409 `item_closed`. **After a confirm** of an email, a meeting and a note: the stored item's `proposedMatches`, `proposedSummaryAndFields`, `noteText` and `sharedIdentity` are empty; the meeting's rate record is `confirmed: true` and `getMyCaptureRate` counts one more confirmed meeting (that count goes green at T068). **View source** (Story 3 sc. 19): the confirmed meeting answers `source_unavailable`, a confirmed note `no_source`. **Kept reply** (P7): a repeat with the same key after the user loses the capture role, or clearance for the chosen level, is 403 and logged, with no interaction id; the same key from another user is the missing-item 404 — `tests/system/capture-confirm.test.ts` — FR-015, FR-016, FR-018, FR-020, FR-027, FR-040, FR-042, FR-043, FS-ACC-05, FS-ROL-02, FS-DM-02, FS-INT-05, FS-CAP-06 — test: TS-21
- [X] T040 [P] [US3] Write the failing change-set arithmetic test: 27 links, 10 topics and 250 files give 60, 60, 60, 60, 54, and with a rate record 60, 60, 60, 60, 55; exactly as many files as fit leaves no remainder row; no reference id twice — `tests/unit/capture-confirm-writes.test.ts` — FR-016, FR-021 — test: TS-49 (unit)
- [X] T041 [US3] Build `listCaptureItems` and `getCaptureCount` — `services/bff/src/api/capture-doors.ts` — FR-013, FR-045 — test: T038
- [X] T042 [US3] Build `getCaptureItemSource` (live read, plain text, matched item never read while opted out, `meeting_cancelled` stored) — `services/bff/src/api/capture-doors.ts` — FR-007, FR-014, FR-022 — test: T038
- [X] T043 [US3] Extract `confirmedInteractionWrites` with `SourceAcceptance` and add the `note` source type (CR-F018-04 A, B); F-016's suites pass unchanged — `services/bff/src/interactions/confirmed-write.ts`, `services/bff/src/api/interaction-write-doors.ts`, `services/bff/src/interactions/source-reference.ts`, `source-view.ts` — FR-016, FS-INT-05 — test: T039 and F-016's suites
- [X] T044 [US3] Build `confirm-writes.ts`, the pure change-set arithmetic of `data-model.md` §9 and §9.2 — `services/bff/src/capture/confirm-writes.ts` — FR-016, FR-021 — test: T040
- [X] T045 [US3] Build `confirm-capture.ts` and `confirmCaptureItem`: before `once()`, decide the capture right, the item read as the user, `note_masked`, **F-006's create decision** on the chosen team and level and **F-016's hidden-text check** (`writesHiddenText`), both refused through `refusedAndLogged` (in F-016 these sit in `createInteractionDoor`, not in the writes T043 extracts); then attachment keys checked against the message read now, F-016's confirm rules, one change set (item confirmed with its four value columns emptied, rate record `confirmed: true`) then follow-ups, audit and event — `services/bff/src/capture/confirm-capture.ts`, `services/bff/src/api/capture-write-doors.ts` — FR-016, FR-018, FR-043, BRU-02 — test: T039
- [X] T046 [US3] Build `dismiss-capture.ts` and `dismissCaptureItem`, deciding the capture right and reading the item as the user before `once()` — `services/bff/src/capture/dismiss-capture.ts`, `services/bff/src/api/capture-write-doors.ts` — FR-017, FS-CAP-04 — test: T038
- [x] T047 [US3] Write the failing screen tests and the IT-10 scenario: list and review side by side; header count, Home card and timeline place (words for no add-in); the §12.3 parts and no AI element; "Add person" only by role; every field editable, one team pre-selected, no sensitivity pre-selected, edits never saved to the item; a failed confirm keeps edits; each `matching_off` line from T003; the original is shown as plain text, never HTML; dates read "27 Nov 2026" and the word "scope" appears nowhere; an Executive has no menu item — `tests/e2e/capture-inbox.spec.ts`, `tests/e2e/capture-review.spec.ts`, `tests/e2e/capture-review-edit.spec.ts`, `tests/scenarios/capture/it-10-dismiss.yaml` — FR-007, FR-013, FR-014, FR-015, FR-031, FR-033, FR-040, FR-044, SYN-MSY-10, FS-CAP-06 — test: TS-18, TS-19, TS-20, TS-07
- [x] T048 [US3] Build the inbox page and list and register it: navigation item built, header count, lazy Home card, timeline "Save an email" place (CR-F018-05) — `apps/web/src/features/capture/CaptureInboxPage.tsx`, `CaptureItemList.tsx`, `capture-registrations.tsx`, `packages/navigation-catalogue/navigation-catalogue.ts` — FR-013, FS-CAP-06 — test: T047
- [x] T049 [US3] Build the review screen: source card, review form (reusing F-016's people grid and topic chooser), "Add person" through F-014's form, offered only to a role that may add people, and fixed action bar — `apps/web/src/features/capture/CaptureReview.tsx`, `SourceCard.tsx`, `ReviewForm.tsx`, `ActionBar.tsx` — FR-014, FR-015, FR-030, FR-031, FR-044 — test: T047

**Checkpoint**: A seeded item can be reviewed, confirmed or dismissed on screen.

## Phase 7: User Story 4 — One meeting or email, one interaction (Priority: P2)

**Goal**: The second user is told it is already recorded, and learns nothing they may not.

**Independent test**: Two engagers, one source; the first confirms, then the second opens.

- [X] T050 [US4] Write the failing already-recorded tests and the IT-09 scenario: `closed`, `needs_owner`, no reveal, confirm-after-open gives 409 `already_recorded`, two confirms at once give one interaction, interaction never changed (attachments stored once goes green at T055). **After a close** as "Already recorded": the stored item's `proposedMatches`, `proposedSummaryAndFields`, `noteText` and `sharedIdentity` are empty; its rate record is `confirmed: true` and `getMyCaptureRate` counts one more confirmed meeting (that count goes green at T068) — `tests/integration/capture-already-recorded.test.ts`, `tests/scenarios/capture/it-09-two-attendees.yaml` — FR-020, FR-027, SYN-MSY-05, NFR-INT-03 — test: TS-30
- [X] T051 [US4] Build `already-recorded.ts` (hashed `SharedIdentity`, identity lock), use it in open and confirm; closing an item empties its four value columns and sets its rate record `confirmed: true`; show CAP-11 and CAP-11b — `services/bff/src/capture/already-recorded.ts`, `services/bff/src/capture/confirm-capture.ts`, `services/bff/src/api/capture-doors.ts`, `apps/web/src/features/capture/CaptureReview.tsx` — FR-020, FR-027, FS-ACC-04 — test: T050

**Checkpoint**: One source gives one interaction wherever the second user may see it.

## Phase 8: User Story 5 — Attachments (Priority: P2)

**Goal**: Every kept file is stored once, in the right folder, through CON-05, and waits as a reference only.

**Independent test**: Confirm with the documents mock up and down; read folders, labels and waiting rows.

- [X] T052 [P] [US5] Write the failing storing tests: folder and label by the interaction's scope and level, restricted when chosen; only CON-05 calls and no label call from capture; `listInteractionDocuments` lists labelled documents only, to those who may open them (list assertions go green at T058) — `tests/integration/capture-attachments.test.ts` — FR-021, FR-023, FS-CAP-09, FS-ACC-07, BRU-11 — test: TS-31
- [X] T053 [P] [US5] Write the failing waiting tests and the IT-122 scenario: every TS-33 pass and fail criterion (owner-only status, once-only storing, long outage, retries used up, label not applied, email gone, interaction closed, unknown outcome, restart, no content held; status-door assertions go green at T058); limits of threat T-18, with T054's test mail port: one retry request tries at most 10 files, and a second retry request sent while one runs answers `running` and does nothing — `tests/integration/capture-waiting-attachments.test.ts`, `tests/scenarios/capture/it-122-documents-down.yaml` — FR-021, FR-024, NFR-AVL-11, BRU-12 — test: TS-33
- [X] T054 [P] [US5] Write the failing 250-file test with a test mail port: change sets of **60, 60, 60, 60, 54**; 10 tried at confirm; all 250 stored and listed once (the listing goes green at T058); store down at a follow-up, restart and unknown outcome lose and double nothing; email deleted gives `email_gone` with the count; a file removed from the message ends "could not be stored" with its count and one alert; 251 files refused — `tests/integration/capture-many-attachments.test.ts` — FR-021, FR-024, FR-030 — test: TS-49
- [X] T055 [US5] Build storing: `tryStore` (re-read, CON-05, one change set for document, association and reference) and the at-most-10 attempts after confirm under the attachment lock — `services/bff/src/capture/waiting-attachments.ts`, `services/bff/src/capture/confirm-capture.ts` — FR-021, FR-023, FS-ACC-07 — test: T052
- [X] T056 [US5] Build follow-up sets, `retryDue`, the states and alerts of `data-model.md` §11, and `retryWaitingAttachments` (at most 10 files a request; one run a user, a second answers `running`) — `services/bff/src/capture/waiting-attachments.ts`, `services/bff/src/api/capture-write-doors.ts` — FR-024, FR-030, NFR-AVL-11 — test: T053, T054
- [X] T057 [US5] Write the failing interaction-page test: documents listed; to the confirming user only, the CAP-12 words from T003, "Stored, label not applied", final states and the "{n} more files" line — `tests/e2e/capture-interaction-documents.spec.ts` — FR-021, FR-024, NFR-UX-04 — test: TS-49 (screen words), TS-33
- [X] T058 [US5] Build `getMyAttachmentStatus` and `listInteractionDocuments` — `services/bff/src/api/capture-doors.ts` — FR-021, FR-024, FR-045 — test: T052, T053
- [X] T059 [US5] Add the documents section and own waiting files to the interaction page through a page slot (CR-F018-04 C); F-016's suites pass unchanged — `apps/web/src/features/capture/AttachmentStatusSection.tsx`, `apps/web/src/features/interactions/InteractionRecordPage.tsx` — FR-021, FR-024 — test: T057

**Checkpoint**: No kept file is lost or doubled outside the two named exceptions.

## Phase 9: User Story 6 — Pasted notes (Priority: P2)

**Goal**: A note becomes an item, secured as opinion.

**Independent test**: Paste the three note qualities; confirm one, dismiss one; try without the column profile.

- [X] T060 [US6] Write the failing note tests: every TS-27 and TS-26 criterion (500-word note, 4,001 refused, no profile refused, masked item dismiss only, text in no list, count, event or log, one access-log entry per read) and the dialog with its live count and refusal words; **kept reply** (P7): a repeat with the same key after the user loses the column profile or the capture role is 403, logged, with no item id; the same key and text from another user makes their own item — `tests/system/capture-notes.test.ts`, `tests/security/capture-note-text.test.ts`, `tests/e2e/capture-notes.spec.ts` — FR-025, FR-040, FR-042, FS-CAP-07, FS-ACC-05, NFR-PRV-04 — test: TS-26, TS-27
- [X] T061 [US6] Build `notes-to-inbox.ts` and `addNotesToCaptureInbox`, deciding the capture right and the column profile before `once()`; return note text from open only with the profile and a logged read — `services/bff/src/capture/notes-to-inbox.ts`, `services/bff/src/api/capture-write-doors.ts`, `services/bff/src/api/capture-doors.ts` — FR-025, FR-042 — test: T060
- [X] T062 [US6] Build "Add notes" and the note and masked states — `apps/web/src/features/capture/AddNotesDialog.tsx`, `CaptureInboxPage.tsx`, `SourceCard.tsx` — FR-025, FR-042 — test: T060

**Checkpoint**: In the shipped state a user can add, confirm and dismiss an item.

## Phase 10: User Story 7 — Teams and phone (Priority: P3)

**Goal**: A Teams package with single sign-on, and capture on a phone.

**Independent test**: Tab mode at 390×844 with the identity mock; inspect the package output.

- [x] T063 [US7] Write the failing package, sign-in and phone tests: manifest as `contracts/capture-ports.md` §7, no secret or application permission, hub host only; **no add-in file or office.js address in any build output**; tab signs in the named user with no sign-in page; failure shows the message and no data; wrong audience is 401; bottom bar "Capture", "Log an interaction" first, F-016 draft saved — `tests/unit/capture-packages.test.ts`, `tests/e2e/capture-teams-sign-in.spec.ts`, `tests/e2e/capture-phone.spec.ts` — FR-026, FR-039, FS-CAP-08, NFR-SEC-A07, NFR-UX-06 — test: TS-34, TS-35
- [x] T064 [US7] Build nested app sign-in beside F-004's, with the existing MSAL library — `apps/web/src/features/sign-in/nested-app-sign-in.ts`, `apps/web/src/features/sign-in/sign-in-deps.ts` — FR-026 — test: T063
- [x] T065 [US7] Build the Teams package and its script; nothing is installed or deployed — `apps/teams-app/manifest.template.json`, `scripts/teams-app/package-teams-app.ts`, `scripts/teams-app/make-icons.ts`, `package.json` — FR-026 — test: T063
- [x] T066 [US7] Fill the bottom bar's `capture` place and put the quick log first on phones (CR-F018-05) — `apps/web/src/features/shell/components/BottomBar.tsx`, `MorePanel.tsx`, `apps/web/src/features/capture/capture-registrations.tsx` — FR-026, NFR-UX-06 — test: T063

**Checkpoint**: The phone view captures and logs; the package is built.

## Phase 11: User Story 8 — Capture rate (Priority: P3)

**Goal**: Each user sees their own figures only.

**Independent test**: Read each seeded user's rate against the key.

- [x] T067 [US8] Write the failing rate tests: figures equal the key; `rate: null` with no matched meeting; no route gives another's, a team or an overall figure; over 366 days refused; the card shows the figures and "No matched meetings in this period." — `tests/system/capture-rate.test.ts`, `tests/e2e/capture-rate.spec.ts` — FR-027, FS-CAP-10 — test: TS-36
- [x] T068 [US8] Build `capture-rate.ts` and `getMyCaptureRate` — `services/bff/src/capture/capture-rate.ts`, `services/bff/src/api/capture-doors.ts` — FR-027, FR-045 — test: T067, T013
- [x] T069 [US8] Build the rate card on the profile page — `apps/web/src/features/capture/CaptureRateCard.tsx`, `ProfilePage.tsx` — FR-027 — test: T067

**Checkpoint**: Own figures match the key.

## Phase 12: User Story 10 — Failures (Priority: P2)

**Goal**: Every fault gives plain words, and nothing is lost, doubled or falsely reported.

**Independent test**: Each fault mode on the four mocks during save, match and confirm; assistant off.

- [x] T070 [US10] Write the failing fault tests: every TS-37 criterion for mail, calendar, documents and records in all five modes, with the words of `plan.md` "Performance and reliability" — `tests/integration/capture-faults.test.ts` — FR-030, FR-033, NFR-INT-03, NFR-AVL-11, NFR-UX-10, SIM-MCK-05 — test: TS-37
- [x] T071 [P] [US10] Write the AI-off and injection tests, and see each fail once by planting the fault it guards against (an assistant call; trap text rendered as HTML), then remove the plant — `tests/system/capture-ai-off.test.ts`, `tests/security/capture-injection.test.ts` — FR-029, FR-033, NFR-AVL-10, NFR-AI-08, FS-AIG-06 — test: TS-38, TS-39
- [x] T072 [US10] Fix every T070 and T071 finding in the capture modules and messages — `services/bff/src/capture/`, `services/bff/src/api/capture-doors.ts`, `capture-write-doors.ts`, `apps/web/src/features/capture/capture-messages.ts` — FR-029, FR-030 — test: T070, T071

**Checkpoint**: All fault modes pass.

## Phase 13: Polish and closing

- [x] T073 Write the accessibility test, then fix what it finds: keyboard-only path, visible focus, listbox keys, dates and Canberra times, no word "scope", word or icon with each status, axe 0 serious on CAP-02, CAP-03, CAP-06 and CAP-15 — `tests/e2e/capture-accessibility.spec.ts`, `apps/web/src/features/capture/` — FR-031, NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-09 — test: TS-40
- [x] T074 Take the pictures and compare them: CAP-01 to CAP-18 at 1440×900 and 390×844, three states in dark and contrast, the second run with the shipped default; open every picture, compare with §12.3, fix or record each difference — `tests/e2e/capture-screenshots.spec.ts`, `package.json` (`test:e2e:shots-capture`), `specs/018-capture/evidence/pictures/comparison.md` — FR-032 — test: TS-41
- [x] T075 Write the quick speed check and run it with the bundle budget (WVR-PERF-01: quick checks only): 20 inbox loads with p95 < 3 s; a planted 10 s mail delay leaves the review usable; `npx vitest run tests/performance/bundle-size.test.ts` — `tests/performance/playwright.capture.config.ts`, `tests/performance/capture-inbox.perf.ts`, `package.json` (`test:perf:capture`) — NFR-003, NFR-PERF-02 — test: TS-45
- [x] T076 Write the failing observability test, then close its gaps: the request id reaches the mail, calendar, documents and records mock logs and the access log; each `flow.failed` alert carries only flow, reason and time; no log line holds a subject, address, file name or note — `tests/system/capture-observability.test.ts`, `services/bff/src/capture/capture-logging.ts` — FR-043, FR-024, BRU-12, NFR-AVL-11 — test: the test in this task
- [x] T077 Write the residency test and see it fail once with one capture component's location planted outside Australia, then remove the plant and run the security, offline and residency checks and record each as Observed: `npx vitest run tests/security`, `npx vitest run tests/security/foundation-scan.test.ts`, `gitleaks detect --source . --config .gitleaks.toml --no-banner` (a person; else `not run`), `python3 governance/scripts/check_residency.py`, `python3 governance/scripts/check_graph_scopes.py`, the capture suites under `vitest.offline.config.ts`; map T-01 to T-26 and the privacy-threat table to a test and result, with add-in rows `not applicable` while DEC-F018-13 is open — `tests/unit/capture-residency.test.ts`, `specs/018-capture/implementation-notes.md` — NFR-001, NFR-002, NFR-INT-09, NFR-ARC-01, NFR-ARC-02 — test: TS-43, TS-44
- [x] T078 Add the test that plays all six scenario files, then run the whole-feature checks: all 16 operations answer (no 501), `npm run probe`, TS-03 green, `npm run test:e2e` (restore tracked `test-results` afterwards) — `tests/integration/capture-scenarios.test.ts` — FR-028, FR-033, NFR-RF-04 — test: TS-02, TS-03, TS-12
- [x] T079 Check `docs/architecture/architecture.md` §16 sequences S1 to S8 and their failure paths against the built code, and update it, the connector specifications and the ADR and change-request statuses where the build differs — `docs/architecture/architecture.md`, `connectors/outlook-calendar/SPEC.md`, `connectors/record-store/SPEC.md`, `specs/018-capture/architecture/` — FR-033, NFR-INT-06 — test: none (document); record the module found for each step as Observed
- [x] T080 NFR verification per D05: run every row of `nfr-verification-plan.md`; write the sandbox note for a person (calendar parity TS-46; the record-store, mail and document contract tests capture uses, run in sandbox mode with the same results, FR-033 and Story 10 sc. 5; threat T-25's check, after the security lead approves OI-02, that the app registration lists only Microsoft's Teams and Outlook client ids and no Graph scope; DEC-F018-19 [Confirm] items, real Teams desktop, mobile and Edge, Dataverse ownership settings, OI-01, OI-02, OI-F017-03; mock results are not proof); propose the CI job and hand-off note — `specs/018-capture/implementation-notes.md`, `pipeline/proposed/ci-f018-additions.yml`, `pipeline/proposed/F-018-handoff.md` — FR-033, NFR-001, NFR-003, NFR-PERF-07, NFR-INT-11, NFR-UX-02 — test: TS-43, TS-45, TS-12
- [x] T081 Write the run book (start, the switch, alerts, attachment states; rollback: revert the F-018 merge commits, then `npm run generate`) and release notes naming each thing not delivered with its decision, and each out-of-scope id with its carrier: FS-AIC-01, FS-AIC-04, FS-AIC-05, FS-ROL-03, NFR-AI-11, NFR-AI-12 (F-020); FS-NOT-06 (F-032); FS-R2-08 (Release 2); FS-ACC-09 leaver process (F-009); NFR-UX-08 (F-036); NFR-SEC-A11 (OI-05); NFR-PRV-01 (compliance owner signs before pilot) — `docs/runbook-f018.md`, `docs/release-notes/F-018.md` — FR-001, FR-006, FR-007, FR-008, FR-009, FR-012, FR-020, FR-023, FR-038, FR-039, FS-AIC-01, FS-AIC-04, FS-AIC-05, FS-ROL-03, NFR-AI-11, NFR-AI-12, FS-NOT-06, FS-R2-08, FS-ACC-09, NFR-UX-08, NFR-SEC-A11, NFR-PRV-01 — test: none (document); check every listed id appears with its carrier; the release notes also name, each with its decision, the Outlook route of FR-001 and FR-039 (DEC-F018-13), hand-saved meetings FR-038 (DEC-F018-05), FR-006 to FR-009, FR-012, SC-002 and SC-004 as built but not switched on (DEC-F018-27), IT-06 with a seeded restricted letter (Q3, FR-023), "Add me" (OI-07, FR-020) and meeting "View source" (OI-11); and every command exists in `package.json`
- [X] T082 Close: write "How to read this change" in the notes (where to start, which test proves what), list the plan documents updated, then run `npm run build`, `npx vitest run --maxWorkers=3`, `npm run lint`, `npm run type-check`, the security scan of T077 and `python3 governance/scripts/check_traceability.py --feature 018 --stage implement`, recording each result; the G5 pack needs T002's recorded 0-error Spectral run — `specs/018-capture/implementation-notes.md` — NFR-001, FR-033 — test: every suite above

## Held for open decisions (not tasks; no box to tick)

| If recorded | Follow-on, raised as new tasks at that time |
|---|---|
| Yes to DEC-F018-27 | One reviewed change sets `CALENDAR_MATCHING_SWITCHED_ON` to `true` and cites the record; TS-48 then proves the new default; FR-041 and Story 3 sc. 17 noted at the next spec edit |
| Yes to DEC-F018-05 | `readChosenEvent` in mock then connector, its contract and fault tests, save and source use; TS-09, TS-46, TS-48 cases |
| Yes to DEC-F018-13 | Add-in manifest, page, CSP and `package:outlook-add-in` (`contracts/capture-ports.md` §6); TS-34 add-in cases; the empty-inbox and timeline words return to those of §3 |

## Required task types

| Type | Tasks |
|---|---|
| Contract files and tests | T001, T002, T006 |
| Unit tests then code | T010/T011, T021/T024, T040/T044 |
| Access grant and refusal; ring-fencing pack | T005/T008, T012/T014, T016/T017, T022/T025 |
| Mock service and seed | No new backend, so no new mock; mock changes come before connector changes (T007, T009) and seeds before stories (T020) |
| Connector work | T004, T006, T007, T009 (five fault modes, data class); end to end T070 |
| Sandbox note for a person | T080 |
| Accessibility | T073 |
| Observability | T015, T076 |
| Security and threat checks | T077 |
| Residency | T077 |
| Performance | T075 |
| Infrastructure code | Not applicable: no new Azure resource, service or hosting change (cost model: zero) |
| Documents and diagrams | T079, T081 |
| Run book, monitoring, rollback, release notes | T081 |
| "How to read this change" | T082 |

## Coverage

| FR / NFR | Tasks | Test tasks |
|---|---|---|
| FR-001 to FR-003 | T025 | T022 |
| FR-004, FR-005, FR-011, FR-044 | T024, T027, T049 | T021, T047 |
| FR-006, FR-007 | T011, T032, T033, T037, T042 | T010, T028, T029, T035 |
| FR-008, FR-009, FR-012 | T032, T033, T034, T036 | T028, T030, T031, T035 |
| FR-010, FR-038 | T009, T026, T033 | T006, T023, T030 |
| FR-013 to FR-015 | T041, T042, T048, T049 | T038, T047 |
| FR-016 to FR-018 | T043 to T046 | T038, T039, T040 |
| FR-019 | T007, T024 | T004, T021 |
| FR-020 | T007, T009, T051 | T004, T006, T050 |
| FR-021 to FR-024 | T024, T042, T044, T055, T056, T058, T059 | T021, T040, T052, T053, T054, T057 |
| FR-025, FR-042 | T008, T061, T062 | T005, T060 |
| FR-026, FR-039 (FR-039: interim, no add-in) | T064, T065, T066 | T063 |
| FR-027 | T045, T051, T068, T069 | T039, T050, T067 |
| FR-028 | T017, T078 | T016 |
| FR-029, FR-030 | T049, T056, T072 | T054, T070, T071 |
| FR-031, FR-032 | T036, T049, T074 | T047, T073, T074 |
| FR-033 | T002, T014, T079 | T001, T004, T006, T012, T070, T071, T078 |
| FR-034 to FR-037 | T019, T020 | T001, T018 |
| FR-040, FR-041 | T007, T008, T014 | T005, T012, T029 |
| FR-043, FR-045 | T015, T025, T027, T045, T058, T068 | T013, T076 |
| NFR-001 | T077, T080, T082 | T077 (TS-43) |
| NFR-002 | T077 | T077 (TS-44) |
| NFR-003 | T075 | T075 (TS-45), T031 |

Success criteria follow `test-strategy.md` "Success criteria to tests". The baseline ids of the spec appear on the task
lines (checked by `check_traceability.py --feature 018 --stage tasks`).

**Delivered only behind the switch or not at all while the decisions are open**: FR-006, FR-008, FR-009, FR-012,
SC-002 (built and tested, off); FR-038 hand-saved meetings; FR-039.

## Dependencies

- T001 → T002 → everything else (T002's Spectral record may follow, as T002 says). T003 before T040, T047, T054, T057.
- T004, T005 → T007 → T008. T006 → T009. T010 → T011. T008 → T012 → T014 → T015.
- T007, T009 → T020 (the seeds need the new tables and `iCalUId`). T019 → T020.
- T020 (pack) before every story test is run. The Phase 2 assertions that need seeded cases (T005, T006, T012, T016) go
  green at T020.
- US1 (T021 to T027) needs Phase 2 and the pack.
- US2 (T028 to T037) needs T011 and US1's save and open.
- US3 (T038 to T049) needs US1; T048 needs T036 (client and messages).
- US4 needs T045. US5 needs T045. US6 needs T027, T046, T048. US7 needs T048. US8 needs T033, T037, T045.
- US10 needs US1 to US6. Phase 13 last; T074 after every screen task; T082 last.

## Parallel examples

- Phase 2: T004, T005 and T006 together (different test files).
- US1: T021, T022 and T023 together, then T024 before T025 to T027.
- US3: T038, T039 and T040 together.
- US5: T052, T053 and T054 together.
- Build tasks that share `capture-doors.ts`, `capture-write-doors.ts` or `package.json` run one at a time.

## Implementation strategy

1. **First visible result**: Phases 1 to 4, then T035 and T036 (the web client US3 needs), then US3 (review and confirm
   seeded items). Then US6 if it helps: pasted
   notes are the only way a user adds an item in the shipped state.
2. Then US2, US4, US5, US7, US8, US10 and closing. The order of the list is the default; each story ends at a
   checkpoint that can be shown.
3. Run narrow test files while building; the full suite at T020 and T082.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/spec.md` | G2-approved | `b7c507508356` |
| `specs/018-capture/plan.md` | G3-approved | `5b47c4b0a002` |
| `specs/018-capture/data-model.md` | G3-approved | `446f61370f83` |
| `specs/018-capture/contracts/capture-bff.openapi.yaml` | 1.0.0, G3-approved | `a9d4001b141f` |
| `specs/018-capture/contracts/capture-ports.md` | G3-approved | `4383573fc5c0` |
| `specs/018-capture/contracts/capture-screens-ui.md` | G3-approved | `a35e06a99936` |
| `specs/018-capture/contracts/capture-answer-key.schema.json` | G3-approved | `9b3abaeab374` |
| `specs/018-capture/test-strategy.md` | G3 pack revision 3 | `85775af11bcb` |
| `specs/018-capture/threat-model.md` | G3-approved | `59cfc98b4483` |
| `specs/018-capture/nfr-verification-plan.md` | G3 pack revision 3 | `f6d912b48139` |
| `specs/018-capture/connector-impact.md` | G3 pack revision 3 | `97bfc540a2c7` |
| `specs/018-capture/architecture/change-requests.md` | G3 pack revision 3 | `4231607e18d6` |
| `specs/018-capture/quickstart.md` | G3-approved | `ec19b15fca44` |
| `specs/018-capture/reviews/plan-review.md` | Pass 3 | `6ce24e0c877e` |
| `governance/approvals/018-capture/G3.yaml` | 2026-12-08 | `8ed97c54ddbb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd | `c7ec60700667` |

## Phase 14: Convergence

- [X] T083 Record a Spectral result of **0 errors** for `specs/018-capture/contracts/capture-bff.openapi.yaml` with `npx --yes @stoplight/spectral-cli@6.17.1 lint … --ruleset .spectral.yaml`; the command is refused to the agent in every run, so a person runs it and pastes the counts into `implementation-notes.md`; fix any error without changing an operation, field, status or reason, then tick T002 per FR-033, T002 (partial)
- [x] T084 Finish T020 once a person has (a) decided how the base (`chore/sdd-factory-setup`, 134 commits ahead) is merged and which pack version F-018 takes (G03; the base is already at 2.14.0, plan says 2.13.0, notes say 2.15.0) and (b) written the two review records `governance/approvals/004-sign-in-with-entra/directory-review-GEN-021.yaml` and `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R11.yaml`; then raise `data/synthetic/config/pack.json` and the six seeds to the chosen version, run `npm run generate`, `npm run validate`, `npm run reconcile`, make `capture-pack` "every seed records the new pack version" pass, run `npm test -- --maxWorkers=3`, and tick T020 per FR-034, SYN-SEED-04, T020 (partial)
- [X] T085 Run the security scan that needs a person (`gitleaks detect`, T077) and record its result in `implementation-notes.md`; the agent has only recorded `not run` per NFR-SEC-D03, T077 (partial)
- [x] T086 Re-run `start-command` fr_001, fr_002 and `tls-web-dev-server` inside the whole-suite run on a quiet machine (they failed only on port contention in T082's run) and record 0 failures other than T020's per NFR-003, T082 (partial)

## Phase 15: Convergence

- [x] T087 Bring the first-load JavaScript to the F-010 budget (173,532 bytes gzip; now 174,097, 565 over, `npx vitest run tests/performance/bundle-size.test.ts` fails). Option 1 (load the Home card's client on demand) was tried in continuation run 3 and does not help: Home is already on demand. A person decides first (G03): (a) slim shell code F-018 keeps in the first load (`capture-registrations.tsx`, `CaptureSignInProvider`, the menu entry in `Shell.tsx`, `UserMenu.tsx`, `BottomBar.tsx`) after a base-only build shows how many bytes are F-018's, or (b) raise the budget by 565 bytes with an ADR and a G3 change request. Then re-run the whole suite with `--maxWorkers=3`, tick T020 and T084, and record the result per NFR-PERF-02, NFR-003, T084 (partial)
