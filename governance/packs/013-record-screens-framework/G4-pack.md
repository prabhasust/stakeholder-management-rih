Ready for review

# G4 pack — F-013 Record Screens Framework — prepared by agent for human review (revision 1)

Approver: tech lead (held by the product owner under WVR-001). `/speckit.analyze` has not run yet; its report is
added to this pack before you decide.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/013-record-screens-framework/tasks.md` | `26dc2b5323cf4920661cfc44af3a9a64ebb91db3f47e6c52018535e03426b94d` |

The G3 record told the tasks stage to apply G3 decisions 1 to 11 to the plan documents first. They are applied, so
these approvals are stale until you re-approve them with this gate (**Observed**: `check_gate.py` reports G3 STALE
for the six files marked ✱, and G2 STALE for `spec.md`):

| File | SHA-256 (12) | Change (G3 item) |
|---|---|---|
| ✱ `plan.md` | `2271639b8ee2` | Decisions table: DECs accepted at G3; DEC-F013-07 open for G4; CR-F013-02 added; OI-F013-01 owner architect, due G5 (7); OI-F013-03 closed; OI-F013-04 cursor key (11). F-006 and F-011 dependency rows; requirement map for FR-004, FR-025, FR-031 |
| ✱ `data-model.md` | `faf05b27d1ea` | §3 hosted cursor key (11); §4 problem types via CR-F013-02 (3, 5); §9 `sortedBy` (9) |
| ✱ `research.md` | `9ca0a591b2c1` | R-09 hosted key (11); R-10 G3 decision (3, 5) |
| ✱ `contracts/record-door-conventions.md` | `40440ee1ef3a` | Scope-change door in the check (1); RDC-07 (3); `outcome_unknown` by type (5) |
| ✱ `contracts/records-bff.openapi.yaml` | `22f5bc113ee5` | `Unavailable` names `identity_unavailable` (3) |
| ✱ `contracts/framework-answer-key.schema.json` | `0fd46b74fa65` | `sortedBy` per user (9) |
| `spec.md` (G2 STALE) | `46d06b2158a4` | Clarifications Q2 bullet: "scenarios 2 to 11" (4); `checklists/spec-changes.md` SCH-19 |
| `test-strategy.md` | `2ff295bd5d82` | TS-04 (2), TS-09 (8), TS-11 (9), TS-21 (10), TS-22 (1), TS-23 (3); new TS-38 (5), TS-39 (2) |
| `architecture/ADR-F013-01-one-system-definition.md` | `5846c27caaeb` | Consequences: the eight tests move onto the helper (2) |
| `architecture/CR-F013-02-access-bff-door-kind-and-problem-types.md` (new) | `88a784a5268c` | Part A door kind (1); part B two problem types (3, 5) |
| `governance/packs/013-record-screens-framework/G3-pack.md` | `ec335a5f344d` | §4 reports G2 STALE (6); §5 OI rows (7, 11) |

## 2. Summary in five lines

- 37 tasks in 10 phases, within the 40-task cap: contract check and CR-F013-02 → CR-F013-01 → pack (US8) → start
  path (US1) → read doors (US6) → components (US7) → list (US2, MVP) → record page (US3) → form (US4) → closing.
- A failing-test task comes before every build task. Each test task says what a caller sees.
- Every FR-035 component is kept, so DEC-F013-07 (moving five components out) is not needed to fit the cap.
- The eight existing start tests move onto `startSystem()` (T014, T015). The form is proved only through the
  test-only door (GAP-F013-01, carried to F-014).
- `check_traceability.py --feature 013 --stage tasks` PASSED (**Observed**): every spec ID has a task, every task has
  trace IDs, and no task uses an ID that is not in the spec.

## 3. Trace coverage

Every FR-001 to FR-044, SC-001 to SC-011 and every baseline ID the spec cites has a task; see "Coverage" in
`tasks.md`. Out of scope, carried only by the hand-off task T036: FR-029, FS-INT-04, SYN-TIM-01 (F-016), FS-ROL-01
(F-015), FS-RPT-06 (F-027), FS-MIG-06 (F-033), NFR-PERF-01, NFR-PERF-09 (F-036), FS-ACC-10 (F-008). Missing: none.

## 4. Review results

| Check | Result |
|---|---|
| `check_gate.py --feature 013 --gate G3` at the start of the stage | PASSED (**Observed**) |
| `check_gate.py --feature 013 --gate G3` after applying the G3 decisions | FAILED: G3 STALE for the six ✱ files; G2 STALE for `spec.md` (**Observed**). Both expected under the G3 record and AGENTS.md "Stale approvals" |
| `check_traceability.py --feature 013 --stage tasks` | PASSED (**Observed**) |
| `/speckit.analyze` (E-review of tasks) | not run; next human action |
| build, test, lint, type check, scan | not run (tasks stage; no code changed) |

No Critical or High finding is known to the agent. The independent review has not run.

## 5. Assumptions and open questions

| ID | Item | Owner | By |
|---|---|---|---|
| A-T1 | **Assumption.** CR numbering: G3 item 1 calls the door-kind change "CR-F013-01", but that id already names the F-005 change. The door-kind change is held as CR-F013-02 part A, beside the two problem types (part B): same F-006 file, same owner. Confirm, or name the id you want | product owner (F-006 owner) | G4 |
| A-T2 | **Assumption.** In CR-F013-02 part B, `problem.ts` sends `outcome_unknown` with its own type, so F-006's scope-change door replies with the new type. No existing test asserts the old type (**Observed**: no test names `outcome_unknown`) | product owner (F-006 owner) | G4 |
| DEC-F013-07 | Move tile, card, role chip, AI label and source link to a follow-up feature. **Recommendation: reject.** All of them fit in T020 and T021 within the cap | product owner | G4 |
| OI-F013-01 | Confirm Dataverse `$orderby` and search `selectColumns` against the vendor's documentation | architect (F-005 owner) | G5 |
| OI-F013-02 | If `sys-001.json` changes on regeneration, a person records a directory review; T008 stops for it | synthetic-data owner | before T009 / G5 |
| OI-F013-04 | Hosted cursor key shared by every instance | architect | before the first sandbox run (F-011) |
| GAP-F013-01 | Form proved through the test-only door; F-014 repeats Story 4 scenarios 2 to 11 | product owner | carried to F-014 |
| Review advisory (not decided at G3) | The plan review asked for a threat-model element for the background service. G3 did not decide it. T032 adds it to the architecture document, but `threat-model.md` is unchanged | security lead | G4 or G5 |

## 6. Changes since last approval

This is the first G4 pack. The plan-document changes made at this stage are listed in section 1.

## 7. Agent self-check

- Role B06. A1, A4 and A6 were followed. Ran `prompts/author-self-check.md` "Tasks and analyze" and fixed what it
  found: test tasks come first and assert behaviour; no task writes a human-owned file; each task names its IDs,
  files and test; commands use `--feature 013`; the parallel sections match the task numbers.
- The before-tasks hook (`speckit.govgates.check`) was satisfied by running `check_gate.py --feature 013 --gate G3`
  directly. `.specify/scripts/bash/setup-tasks.sh` needed a permission this run did not have. The feature folder
  came from `.specify/feature.json` instead.
- Files changed outside `specs/013-…`: only this pack and the G3 pack (agent outputs). No human-owned file was
  changed. Work stayed in the foreground with no subagent, as the G3 record requires.
- Stop events: none. Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Run `/speckit.analyze` and add its report here. Then approve G4, re-approving the six ✱ plan documents and
`spec.md`, if you accept A-T1 and A-T2 and decide DEC-F013-07.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/approvals/013-record-screens-framework/G3.yaml` | 2026-12-04 | `5d9deef15a2c` |
| `specs/013-record-screens-framework/reviews/plan-review.md` | pass 1 | `cf0921b14369` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | `81efab523a1d` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
