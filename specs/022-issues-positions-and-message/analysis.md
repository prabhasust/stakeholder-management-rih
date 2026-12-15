**Ready for review**

# Specification Analysis Report — F-022 Issues, positions and message library

Stage: analyze, re-run after tasks feedback 2 (`review/tasks-feedback-2.md`; Critical Issues Count 0). Read-only for `spec.md`. Protocol:
`prompts/analyze-report.md`.

**Observed in this session**: `check_traceability.py --feature 022 --stage tasks` → requirements without tasks: none; tasks
without trace IDs: none; IDs in tasks not in spec: none; TRACEABILITY PASSED. Task count by `grep -c "^- \[ \] T" tasks.md`
→ 85. **Not run in this session**: `check_gate.py` (applying feedback is not a gated stage; G3 will report STALE for
`plan.md` and `contracts/issues-positions-ui.md` until a person or the delegate re-approves them).

## Findings

Findings of the previous run are shown with how each was resolved.

| ID | Category | Severity | Location(s) | Summary | Resolution |
|----|----------|----------|-------------|---------|------------|
| C1 | Constitution | resolved (was CRITICAL) | plan.md Constitution Check "P21" row and "P21 screen list"; tasks.md T076 to T085 | P21: screens, viewports, themes and named states are now listed in the plan; one picture task per screen (S1 to S9) and a comparison task with `design/design-system.md` exist, after T064 so they run on the started system | Fixed. Plan re-approval is a person's step. |
| C2 | Constitution | resolved (was CRITICAL) | tasks.md "Answer-key rule"; T026, T035, T040, T041, T042, T046, T050, T052, T053 | P10 answer-key rule is in "Rules that apply to every task"; each listed task names its case kinds, counts cases and fails on 0; the expected values moved out of the task text into answer-key cases (T021 writes them) | Fixed |
| I1 | Inconsistency | resolved | plan.md Constitution Check; tasks.md Sources | Both cite constitution 1.6.0 (`b181f3125d7d`) | Fixed |
| I2 | Inconsistency | resolved | contracts/issues-positions-ui.md | Re-checked against `design/design-system.md`; the false "no design-system.md exists" is removed | Fixed |
| I3 | Coverage | resolved | tasks.md T040 | Open-Draft change and the neither-owner-nor-author refusal added | Fixed |
| U1 | Underspecification | resolved | tasks.md T027, T042 | The service-identity list is read from F-006 `plan.md` P6 and the mock's `role-rights-copy.ts`; the test fails on an empty list | Fixed |
| A2 | Ambiguity | resolved | tasks.md T065 | Flesch-Kincaid grade ≤ 8 on each message; whole-screen reading stays a manual G5 item | Fixed |
| T1 | Task count | MEDIUM (open, owner) | tasks.md (85 tasks; limit 40) | Over the limit of 40. Coordinator ruling (DLG-001): no split, no dropped scope. No merge was possible without losing tests-first order or one task per commit | Recorded as OI-F022-TASKS-01 in `implementation-notes.md` for the owner. Not a critical issue under the ruling |
| T2 | Underspecification | LOW (open) | answer-key schema 1.1.0 | No field for version number, next review date or service identity | OI-F022-TASKS-02: T021 adds optional fields through T002's route |
| T3 | Inconsistency | resolved | plan P21 viewports vs design-system §11 | Widths were 1280, 1024, 375; design reference has 1440, 1024, 390 | Fixed at tasks feedback 2: all documents use 1440, 1024 and 390 (OI-F022-TASKS-03 closed) |
| T4 | Parallelism | resolved | tasks.md T076 to T084 | Nine `[P]` tasks edited one file | `[P]` removed; each names its failing test (`S1 pictures` to `S9 pictures`) |
| T5 | Underspecification | resolved | tasks.md T066, T068, T021 | Fixes did not re-take pictures; T021's contract route and the T020 tests waiting on it were not named | T066 and T068 re-run T076 to T084 and update T085; T021 names the contract file, T002's route and the waiting tests |
| A1 | Ambiguity | LOW | spec.md FR-013, FR-009 | "Nobody MUST" read as MUST NOT | Next spec revision |
| D1 | Duplication | LOW | plan.md dependency table | "Timeout after an approval was sent" appears twice | Next plan edit |
| I4, I5, I6, U2 | Various | LOW | as in the previous run | Accepted at G3 or noted for the next revision | No change |

## Coverage summary

All 38 functional requirements, 4 NFRs and 12 success criteria have at least one task and at least one test task with a lower
number. Per-ID detail: tasks.md "Coverage" table and `traceability.md` (regenerated in this session). The picture tasks
T076 to T085 add to NFR-002 and carry NFR-UX-01, FR-001 to FR-016, FR-019, FR-020, FR-023, FR-025, FR-034, FR-036 and FR-038 as
trace ids. No requirement lost a task.

Requirements without a task: **none**. Tasks without a mapped requirement: **none**.

## Constitution alignment issues

None open. P21 and the P10 answer-key rule are met by the plan rows and tasks above. P1 to P20 unchanged.

## Metrics

- Total requirements: 54 (FR 38, NFR 4, SC 12)
- Total tasks: 85 (limit 40; owner item T1)
- Coverage % (requirements with ≥ 1 task): 100%
- Ambiguity count: 1
- Duplication count: 1
- Critical Issues Count: 0

## Next actions

No critical issues. Before `/speckit-implement`:

1. A person or the delegate re-approves G3 for `plan.md` and `contracts/issues-positions-ui.md`, then reviews G4.
2. The owner decides on the 85-task count (T1).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/022-issues-positions-and-message/spec.md` | G2-approved | `a09a91dedfbf` |
| `specs/022-issues-positions-and-message/plan.md` | G3 plus tasks feedback 1 | `9b379d689c78` |
| `specs/022-issues-positions-and-message/contracts/issues-positions-ui.md` | G3 plus tasks feedback 1 | `276353533cdf` |
| `specs/022-issues-positions-and-message/test-strategy.md` | plan stage plus T-PIC-01 | `29e30967c7d2` |
| `specs/022-issues-positions-and-message/tasks.md` | G4 candidate (revised) | see `sha256sum` at review |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `design/design-system.md` | version 2, theme version 3 | `0097c4b8a628` |
