# Implementation notes — F-022 Issues, positions and message library

Written at tasks feedback 1 to hold the notes that `tasks.md` may not carry. The implementer adds to it; T075 writes the
"How to read this change" section.

## Open items for the owner

### OI-F022-TASKS-01 — 85 tasks against a limit of 40

- **Fact**: `tasks.md` has **85** tasks (75 at the first G4 pack, plus T076 to T085 for the P21 pictures and comparison).
  The limit is 40.
- **Ruling applied** (coordinator, DLG-001, most restrictive): no story is split into a follow-up feature and no scope is
  dropped; moving scope is the owner's decision.
- **What was tried**: tasks that can merge without losing a requirement or the tests-first order were looked for. Almost
  none can. The feature changes 12 earlier-feature artifacts (CR-F022-01 to -12), adds 25 operations, three store
  actions and two tables. Constitution P10 and the AGENTS.md rule need a failing test task before each build task, so the
  work is mostly test and build pairs (about 30 pairs). Merging a pair breaks the order; merging unrelated tasks breaks
  "one task per commit" and "each task names its requirement ids, files and test". The hand-off and document tasks
  (T069, T071, T072, T075) could be joined, which saves at most 3 tasks and would renumber the rest, so it was not done.
- **Result**: the count cannot reach 40 without dropping scope. The full set is kept. **Owner decision needed**: accept 85,
  or choose which stories move to a follow-up feature.

### OI-F022-TASKS-02 — answer-key schema fields

The answer-key schema 1.1.0 has no field for a version number, a next review date or a service identity. T021 adds an
optional field for each through T002's route, and lists the contract file for re-approval at the code gate.
**PROPOSAL**: `expectedPage.currentVersionNumber`, `expectedPage.nextReviewDate`, `action.identity`.

### OI-F022-TASKS-03 — design-system viewports (closed at tasks feedback 2)

Tasks feedback 1 used 1280, 1024 and 375 px. `design/design-system.md` §11 names 1440 × 900 and 390 × 844, with 1024 × 768 as a
sanity pass. At tasks feedback 2 the coordinator ruled to use the design-system widths: **1440, 1024 and 390 px**. Changed in
`plan.md` (P21 screen list), `contracts/issues-positions-ui.md`, `test-strategy.md` (T-A11Y-01, T-PIC-01) and `tasks.md`
(the picture-task preamble, T065 and T085). Dark and contrast are now taken at 1440 and 390. There is no longer a difference to
record as a decision at T085.

### OI-F022-TASKS-04 — reading level

T065 checks each screen message with the Flesch-Kincaid grade formula (at most grade 8). The reading of whole screens stays a
manual G5 review item.

## How to read this change

(Written by T075.)

## Progress

- T001 (12:20 to 12:21): `npx vitest run tests/contract/f022-contracts.test.ts`. **Observed** first run: 4 failed, 9 passed.
  Findings: (1) the overlay's `#/components/responses/ODataError` (401, 412) exists nowhere (F-005 has the schema
  `ODataError` but no such response; F-006's overlay has the same dangling reference); (2) `discardOpenDraftUnseen` took no
  `If-Match`, though the store action needs it; (3) schema `OwnerRequest` is defined in both F-014 and F-022 with different
  shapes; (4) the test itself had to read the overlay's local references against F-005's file, as the overlay says it is
  merged into it (a test fix). `spectral: not run` (not installed; GTE-ARCH-03 not marked passed, DEC-F022-06).
  `record-door-conventions.test.ts` now also reads the F-022 BFF file: 5 passed, 0 findings.
- T002 (12:21): same command, **Observed** 13 passed. Contract files changed, for re-approval at the code gate:
  `contracts/issues-positions-bff.openapi.yaml` (schema `OwnerRequest` renamed `PositionOwnerRequest`; `If-Match` added to
  `discardOpenDraftUnseen`); `contracts/record-store-f022.openapi.yaml` (401 and 412 now name F-005's `Unauthorised` and
  `PreconditionFailed`). No operation, field, status or problem type the plan names was renamed.
- T004 (12:22): `npx vitest run tests/contract/served-contracts.test.ts` failed first naming
  `issues-positions-bff.openapi.yaml` and `record-store-f022.openapi.yaml`; both are now excluded with reasons (the second
  is a vendor overlay, like F-016's); 4 passed. Combined run of the three contract files: 22 passed.
- Type-check (`npm run type-check`) **Observed**: 2 errors in files this feature does not touch
  (`apps/web/src/features/risks/risk-register-view.test.ts`, `apps/web/src/features/capture/ai/ProposalPanel.tsx`), already
  there. `npm run lint`: 0 findings.

- T005 (2026-12-15): `npx vitest run tests/contract/f022-canonical-model.test.ts`. **Observed** first run: 16 failed, 0 passed
  (no enum, no `authors`, no new tables).
- T006 and T007 (2026-12-15): same command, **Observed** 16 passed. Built: the three canonical schemas, two new schemas
  (`issue-interaction`, `position-return`), `types.ts`, `table-rules.ts` (new scope rule `pair-stricter`),
  `kind-classes.ts`, `connectors/record-store/mapping.ts` (lookups, `POSITION_RETURN_TABLE_NAMES`), and F-005's store contract
  `record-store-webapi.openapi.yaml`.

- T008 (2026-12-15): `npx vitest run tests/unit/record-store-refusal-reasons.test.ts`. **Observed** first run: 15 of 21 failed.
- T009 (2026-12-15): same file, **Observed** 21 passed. New shared category `refused` (type only; `SHARED_ERROR_CATEGORIES` stays
  at 9) with `reason`, as F-006 did for `not_allowed`; kept in step in `services/background/src/domain/job.ts` and
  `jobs/commitment-reminders-check.ts`. `contract.ts` reads `x-srih-refusal-reasons` from F-022's overlay.
- Regression run after T006 to T009: `npx vitest run tests/contract tests/integration/record-scope-rules.test.ts` and the unit
  files above: all passed except two files that failed under load and passed alone. Fixture changes: `tests/support/records-samples.ts`
  (issue sample gains `stateOfPlay`), `tests/integration/record-scope-rules.test.ts` (version gets `authors`),
  `tests/contract/record-store-contract-file.test.ts` (1.7.0), `tests/unit/canonical-model.test.ts` (40 tables).
  `npm run build`, `lint`, residency and graph-scopes: pass. `type-check`: only the 2 errors that were there before.
  Not run this round: the full `npm test`, browser specs, security scan (no scan command is defined in `package.json`).

- T010 (2026-12-15): `npx vitest run` on the four new files (`tests/contract/record-store-f022-rules.test.ts`,
  `tests/integration/f022-refused-write-log.test.ts`, `tests/security/f022-tamper-connector.test.ts`,
  `tests/security/f022-mock-parity.test.ts`). **Observed** first run, before any mock code: 4 files failed, 79 failed and 15
  passed of 94.
- T011 (2026-12-15): same four files, **Observed** 93 of 94 passed. The one failing case is the parity case "the records mock
  and the access model agree (T015)", reading B (`decideAction`): 5 mismatches, all `create-version` by
  `relationship_owner` (never-approved/discarded as owner; approved/none as owner, author, named-approver and other). It waits
  on T015, the access-model copy. Reading A (written rights) matches for every case.
  Existing tests updated for the new rules: `tests/unit/records-mock-rules.test.ts` (RS-38 to RS-44 added to the list) and
  `tests/unit/records-mock-description.test.ts` (contract version 1.7.0, stale since T006).
  Regression: `npx vitest run tests/contract tests/integration/record-scope-rules.test.ts` plus the new files and the two
  unit files: the only failures were the T015 case above, and two contract files (`record-store-f014-faults`,
  `record-store-interactions`) that failed while another full run was loading the machine and passed alone (139 of 139).
  `npm run build`, `lint`, residency and graph-scopes: pass. `type-check`: only the 2 errors from before.
  Still waiting: T013 (connector `PositionStorePort`, connector-side action cases; the connector does not carry
  `position-return`, so it refuses that table locally with `bad_data`, and the return-reason test goes over HTTP), T015
  (parity reading B), T025 (pack data). `access-log-list.ts` is unchanged. The G3 STALE on the two F-022 contract files is
  carried on for the code gate. The mock's role helpers are in `role-rights-copy.ts`.

- T012 (2026-12-15): `npx vitest run tests/contract/record-store-f022-faults.test.ts tests/contract/record-store-f022-mode.test.ts
  tests/integration/f022-connector-failures.test.ts`. **Observed** first run, before any connector code: 3 files failed, 30 of 30 failed
  (`openVersionState` and the other two were not functions).
- T013 (2026-12-15): same command, **Observed** 30 of 30 passed. Built: `PositionStorePort` and its types (`port.ts`), the three
  operations and a mode check on each port operation that touches a position table (`runOnTables` in `record-store-connector.ts`;
  `mapping.ts` holds the action names and the table list), `guarded` takes an optional retry limit (a write action is resent once), the
  `bad_data` answer of the mock's actions (`position-actions.ts`), and the "F-022 changes (as built)" sections of
  `connectors/record-store/SPEC.md` and `mocks/record-store/SPEC.md`. Regression: `npx vitest run tests/contract` plus the unit,
  security and integration files of T005 to T011: 2150 passed, 1 failed, 1 skipped; the one failure is the parity case "the records mock
  and the access model agree (T015)", known since T011 and waiting for T015. `npm run build`, `lint`, residency, graph-scopes: pass.
  `type-check`: only the 2 errors that were there before. The full `npm test` and the browser specs were not run this round.
  Not covered by T012 and left to the tasks that own them: the backend parts (T045 `log_unavailable` and `outcome_unknown` at the door,
  T064 a door answering 503 `unavailable`).
- T014 to T019 (2026-12-15), CR-F022-01 A to J: tests first (`f022-access-rights`, `f022-role-matrix`, `f022-draft-audience`,
  `f022-change-in-progress`, `f022-body-limit`, `f022-problem-and-log-keys`), then `role-rights.ts`, `decide-action.ts`
  (`decideReturn`, `decideChildWrite`, the audience and `change_in_progress` steps), `vocabulary.ts`, `scope-change.ts`, the BFF
  facts (`record-facts.ts`, `access-changes.ts`), the `refused` problem, the body limit, the `positionEvent` log key, and the
  generator's access answer key (regenerated, pack stays 2.30.0). **Observed**: `npx vitest run tests/security/access tests/security/f022
  tests/unit/access-decide-action.test.ts ... tests/integration/assistant-source-check.test.ts` all pass except two cases of
  `access-visibility-routes.test.ts` (see the open item below). Earlier tests whose fixtures had to follow the new rules (no
  expectation weakened): `access-decide-action`, `access-role-matrix`, `access-mock-parity`, `f022-mock-parity`,
  `access-privileged-roles` (T-ACT-03: the version sits under a parent that names the approver), `outcome-unknown-problem`,
  `assistant-source-check` and `tests/support/scope-change-fixtures.ts` (a position arranged with `buildWorld`, because the store now
  sets a position's status and refuses a second open version).

- T020 to T025 (2026-12-15, session of the resumed run): the earlier run built the pack tests, plan, answer key, items, seeds and
  assistant questions but ticked none. This session **Observed**: `npx vitest run tests/unit/f022-pack-cases.test.ts
  f022-pack-determinism f022-pack-safety f022-pack-seed f022-pack-assistant` 49 of 49 passed; `npm run generate` twice, then
  `git status --porcelain data/synthetic` empty (two builds identical, pack 2.31.0); `npm run validate` "Pack validation passed";
  `npm run reconcile` outcome success. Re-run of the T010, T012 and T014 files (record-store-f022-rules, refused-write-log,
  tamper-connector, mock-parity, record-store-f022-faults, -mode, f022-connector-failures, f022-role-matrix,
  f022-access-rights): 187 of 187 passed, so the parity case that waited for T015 now passes. `tests/unit/assistant-seed.test.ts`
  44 of 44 passed. The list of changed Q-026 and Q-032 outcomes that T024 asks for was **not** enumerated this session (a script
  could not be written); the F-028 comment in `assistant-question-set.ts` (SB-06) still describes the old assumption. Open for a
  person or the next round.

## Decisions taken by default

- ASSUMPTION (T019): the F-006 contract `access-bff.openapi.yaml` is now **1.3.0**, not the 1.2.0 the plan names, because F-027 took 1.2.0.
- ASSUMPTION (T015/T017): the scope-change route is still F-049's stub (it refuses every caller), so the HTTP mapping of
  `change_in_progress` on that door is not wired; the decision (`decideScopeChange`) and the failure layer exist and are tested.
- OPEN (T017): `tests/security/access-visibility-routes.test.ts` (`network` and `retail-facing` engagers, "opens by id exactly the
  records the answer key says") fails on the seeded position rows, which hold no `audience`, so the fail-closed audience rule hides
  them. This is the intended effect of D; the seed and the answer key are regenerated at T023 and T025. The test is not changed.
- Plan documents updated (G3 will report STALE): F-006 `access-bff.openapi.yaml` and `data-model.md`, and
  `packages/canonical-model/schemas/access-log-entry.schema.json` (the `positionEvent` key).

- ASSUMPTION (T013): `discardOpenDraft` takes the position row's version as a fourth argument (`discardOpenDraft(context, positionId,
  version, log)`), because the contract (`record-store-f022.openapi.yaml`, changed at T002) requires `If-Match` and the plan's table in
  `record-store-delta.md` section 2 left it out. Chosen because the contract wins over a summary table. Recorded for the code gate.
- ASSUMPTION (T013): a time-out after an action was sent comes back from the connector as category `timeout`, not `outcome_unknown`;
  `outcome_unknown` is a problem type of the door (T045), as for the other connectors, and the shared categories have no such value.

- ASSUMPTION (T003, DEC-F022-10): rule ids RS-20 to RS-26 become **RS-38 to RS-44** in code and in the contract files, because
  the old numbers are used by other features. The plan documents still say RS-20 to RS-26 (not rewritten; see T003 below).
- ASSUMPTION (T006): the F-005 store contract was at 1.6.0, not the 1.3.0 the task names, so it is now **1.7.0**.
- ASSUMPTION (T006): `proposedTitle` and `proposedType` are optional in the canonical schema (existing version rows hold
  neither); the hub's API makes them required on a new draft (T-series tests, later tasks).
- ASSUMPTION (T007): `position-return` is not in `TABLE_NAMES` or `ALL_TABLE_NAMES` (new `POSITION_RETURN_TABLE_NAMES`), so no
  generic door lists, searches or exports it; `srih_positionreturn` has no kind class (fail closed). `issue-interaction` is
  in `TABLE_NAMES` with class `business`; the mock's own rule for it is T011.
- Existing tests changed for the new table: `tests/unit/record-store-mapping.test.ts` (count 39 to 40),
  `tests/unit/access-vocabulary.test.ts` (class list).
- Plan document updated: F-005's `record-store-webapi.openapi.yaml` (G3 will report it as changed).
- ASSUMPTION (T011, RS-38): a row with no `srih_audience` at all (a row of an older seed, a position or version F-005 or F-006
  suites made before F-022) is not judged by the audience rule, so those suites run unchanged. Rows the mock itself creates, and
  the pack rows of T025, always hold the column.
- ASSUMPTION (T011, status codes and reasons): the plan says what each rule refuses, not with which status. Chosen, and written in
  `mocks/record-store/SPEC.md` rows RS-38 to RS-44: 400 for a column the caller may not send (RS-39, naming the column, and the
  wrong number or a wrong value of RS-42, RS-43); 403 `not_allowed` for a caller without the right (and for every touch of a return
  reason, RS-44, and every change or delete of an issue-interaction row, RS-43); 404 for a row outside the audience; 409 with a
  reason of `x-srih-refusal-reasons` for a state refusal (`version_locked`, `retired`, `change_in_progress`, `version_open`,
  `version_in_review`, `own_draft`, and the rest); a second issue-interaction row for a pair is 409 `pair_exists`, a reason the
  overlay does not list, so the connector reads it as `conflict`, not `refused`. A person confirms the codes against the real
  store in sandbox ([Confirm], DEC-F022-05).
- ASSUMPTION (T011, order of checks): sight (404), then for an approval the own-draft rule, then the role (403), then a stale
  `If-Match` (412), then the lifecycle (409). A plain write: sight, role, columns (400), the state of the position (retired,
  open-version audience, owner only when a never-approved position has no open version), then the rule of the table.
- ASSUMPTION (T011, eligibility): "the named approver is eligible" means the user holds the approver role and may open the
  position by scope, level and role. It is read from the seeded users; a test's `changeUserAccess` does not change it.
- ASSUMPTION (T011, approve): approving sets the position's status, current approved version, and takes `title`, `positionType`
  and `issue` from the version's proposed values; it does not set `nextReviewDate` (no rule in the data model gives one).
- ASSUMPTION (T011, restart): the reset of the position row's title, type and issue from the new blank Draft (DEC-F022-13) is
  done only when the position is never-approved and every earlier version is Discarded; a brand-new position's first version
  does not reset anything.
- ASSUMPTION (T011, the role rights): the mock's own copy of who may update or create a position (`mayUpdatePosition`,
  `mayCreatePosition`, `holdsApproverRole`, `isSeLead`) sits in `role-rights-copy.ts`, beside its other copied rights, and
  `srih_positionreturns` has no signed-in read there. T015 adds the access model's copy; the parity test compares the two.
- ASSUMPTION (T011, files beyond the task's list): three new mock files, to keep each under the 300-line target (RD-04):
  `position-audience.ts` (RS-38, read by `operation-context.ts` and `search.ts`), `position-rules.ts` (RS-39 and RS-41 to RS-44, and
  the `refused` entry of a plain write) and `position-action-call.ts` (the body check, the entry and the commit the three actions
  share). `access-log-list.ts` is unchanged: a `refused` entry is an ordinary row of the same table and its `$filter` subset already
  reads it. `store.ts` gained the repeat memo of an action (`rememberActionReply`) and `snapshot()` now keeps the access log when
  a change set is put back, so a refused write inside a change set still leaves its entry (append-only, NFR-DAT-02).
- ASSUMPTION (T010, test fixes found when the mock first ran): `GET` by id needs `$select`, so the tests ask for the id column; the
  parity test compared an alias with a hub id (the named approver was the actor by mistake) and named an owner who was already
  the owner (the write changed nothing); the connector has no operation for a return reason (it is not in `ALL_TABLE_NAMES`, T007),
  so the T-AUDIT-02 case for a return reason sends the write to the mock directly, over HTTP, and the same entry is expected.
  No expectation was weakened; each fix made a case test what its name says.
- Existing test changed for RS-39 (the plan's `data-model.md` §8 lists it): `tests/integration/record-scope-rules.test.ts` no
  longer sends `authors` with a new version, since the store sets them.

## T003 — what the base looks like now (Observed), and what is not done

- Pack version: `data/synthetic/config/pack.json` says **2.30.0** (the plan saw 2.10.0). The next free minor is therefore
  **2.31.0**, to be re-checked at T023 against the other branches.
- **RS-20 to RS-26 are taken.** RS-01 to RS-37 are all in use in `mocks/`, `connectors/` and the contracts (for example
  RS-20 risk rating F-023, RS-21 F-018, RS-22 F-021, RS-24 F-025). The connector reads the `SRIH:RS-nn:` token, so reusing a
  number would be a real clash. **RS-38 and up are free.** PROPOSAL (DEC-F022-10 says renumber if taken): RS-20 to RS-26
  become **RS-38 to RS-44** (same order).
- SCK-08 is free (SCK-01 to SCK-07 exist). `package.json` has not changed since the plan.
- Two seeded SRIH Approver accounts exist (`data/synthetic/config/directory.json`, persona `approver`, 2 accounts). Whether a
  third persona is needed for the "may not open it" case is left to T021 and T022 (DEC-F022-04).
- F-051: its commits are in this branch's history.
- **Renumbering not done.** It means rewriting 17 approved F-022 plan documents, which G3 will then report STALE (expected),
  and `tasks.md` and `spec.md` may not be edited, so the old numbers stay there. When it is done, this table is the key:
  RS-20→38, RS-21→39, RS-22→40, RS-23→41, RS-24→42, RS-25→43, RS-26→44. The `pattern` in `RefusedError`
  (`record-store-f022.openapi.yaml`) must follow. T003 is therefore left unticked.

## Tasks feedback 2 — what changed

- Widths now 1440, 1024 and 390 (above). `plan.md` P21 row now says "pending G3 re-approval" for the screen list.
- T076 to T084: `[P]` removed (one shared spec file); each names its failing test `S1 pictures` to `S9 pictures`.
- T066 and T068: re-run the pictures and update the T085 table. T021: names the contract file and the route; says which T020
  tests wait for it.
- Also re-approval needed at G3 (changed again): `plan.md`, `contracts/issues-positions-ui.md`, `test-strategy.md`.
- OI-F022-TASKS-01 (85 tasks against 40) is left open for the owner; the count and scope are unchanged.

## Plan documents updated at tasks feedback 1 (for re-approval at G3)

- `plan.md` — Constitution Check against 1.6.0, P10 answer-key rule, P21 row, "P21 screen list".
- `contracts/issues-positions-ui.md` — re-checked against `design/design-system.md`.
- `test-strategy.md` — row T-PIC-01 (not on the G3 record's list).

## Run stopped 2026-12-15 (continuation run, no task ticked)

- **Observed:** 24 tasks ticked before this run; T003 and T026 to T085 (about 60) are open. T003 stays open for the reason recorded above (renumbering RS-20 to RS-26 to RS-38 to RS-44 in the approved plan documents needs a person).
- **Observed:** `check_gate.py --feature 022 --gate G4` reports G3 STALE only for `contracts/issues-positions-bff.openapi.yaml`, `message-library-answer-key.schema.json` and `record-store-f022.openapi.yaml`, which T002 told the implementer to change. Per AGENTS.md this is noted and not a stop; a person re-approves at G5.
- **Observed:** two subagent attempts (types `implementer` and `general-purpose`) for T026 to T030 were refused Bash by the permission system on their first call and changed nothing. No permission was bypassed.
- **Not done:** T026 onwards. Each test task needs its own support helpers (as `tests/support/commitment-doors.ts` does for F-021), a read of the answer key and a new door set in `services/bff/src/api`. That is more than one session can do reliably without delegation.
- **Next:** allow Bash for subagents (vitest, `npm run lint`, `npm run type-check`, `check_gate.py`) or run T026 onwards in direct sessions, one story phase at a time.

## Verification failure, fix attempt 2026-12-15 (no code changed)

- **Observed** (`.sdd-verify/verify.log`, full `vitest run`, exit 1; the log ends without a summary): lint and type-check passed. Failures fall into three groups.
- **1. System suites skipped (about 15 files, e.g. `risk-escalation`, `role-lens-*`, `document-upload-faults`).** Re-run of `tests/system/risk-escalation.test.ts`: `startSystem` throws "The seed GEN-034 has no review record yet. A person must review it and write the record at governance/approvals/004-sign-in-with-entra/directory-review-GEN-034.yaml." That file is under `governance/approvals/**`, which is human-owned. Not fixable by an agent. A person writes the review record.
- **2. Earlier-item digest tests fail because F-022 changed the pack (2.31.0, commit 77a9b10d).** Re-run: `tests/integration/document-pack.test.ts` `syn_chk_02` (digest 59a1a3bc… against expected 32e127fa…). The same cause fits the `fr_027`/`fr_032` "earlier row of the records seed is unchanged" and answer-key tests, `fr_041` pack version, and the `fr_015` audit entry test. Earlier features fixed this by adding a named exclusion list for their own items (see F-020, F-033). Doing so for F-022 means deciding which earlier items F-022 may change; that is a plan decision (T003 and the pack plan), so I changed nothing.
- **3. Likely load flakes.** `interaction-form-recovery.test.tsx` (2 failures in the full run) passed 32 of 32 on its own re-run. The `fr_027` throttled/down failures in the person/organisation tests were not re-run and not diagnosed.
- **Next:** a person writes the GEN-034 review record, and decides the F-022 exclusion lists for the earlier-item tests (or lets the next round add them under T020 to T025). Then re-run only the failed files.
