Ready for review

# Specification Analysis Report — F-048 Local Data Pack at Full Size and Name Screening

**Stage:** analyze, re-run after tasks feedback 1 (read-only for `spec.md` and `plan.md`; `tasks.md` was changed by the feedback step). **Date:** 2026-12-01.
**Tasks hash analysed:** `3ef2b2072780` (the earlier report analysed `b47a3e040514`).
**Gate:** G3 valid at the last check (**Observed** in the earlier run; not re-run in this step).
**Traceability:** **Observed**: `check_traceability.py --feature 048 --stage tasks` ended `TRACEABILITY PASSED` (no requirement without a task, no task without a trace ID, no task ID absent from the spec).

Critical Issues Count: 0

## Findings

Every finding of the earlier report was resolved or answered by tasks feedback 1. None is open.

| ID | Severity | Was | Status now |
|---|---|---|---|
| I1 | HIGH | T058 forbade the literal 2, but the contract exits 2 | **Resolved**: T058 forbids only literals that appear as a target in the required-values table; exit codes 0, 1 and 2 are allowed |
| U1 | MEDIUM | T005 named a build-day argument the contract lacks | **Resolved**: T070 adds `readToday` in `office-holder-list.ts` as the one function that reads the clock, for the list-date checks only, never written to an output; no argument added. T005 scans for the clock outside it |
| I2 | MEDIUM | WVR-002 on this branch named only F-003 | **Resolved by a person**: the base branch was merged (feedback; **Observed**: WVR-002 on this branch now names F-048). T001 stays as a confirmation, and Dependencies says so |
| I3 | MEDIUM | T062 omitted the data-model §1.4 integrity rules that T060 tests | **Resolved**: T062 lists them |
| C1 | LOW | No F-004 note | **Resolved**: Dependencies and T080 say the F-004 seed tasks need this feature merged first |
| I4 | LOW | T046 did not depend on T045 | **Resolved**: T046 needs T045 |
| D1 | LOW | DEC-18 shown as open in the plan and contract | **Resolved as a task**: T078 records DEC-18 (365 days) as decided in `plan.md` and `contracts/generator-cli.md`. Those two files are not edited at this gate; a person re-approves them at G5 |
| D2 | LOW | `spec.md` says "Draft" and "G2: not approved" | **Reviewer note**: not changed here. Editing `spec.md` would make the G2 approval stale, and the approval records are the authority. Fix at the next spec change |
| P1 | LOW | T073, T074 come from the template | **Kept**, as the reviewer decided |
| T1 | LOW | T010 before T033 and T034 | None needed; types add no behaviour |

No duplicate requirements. No constitution conflict (P1 to P20, Part B).

## Coverage summary

| Requirement | Has task? | Implementation tasks | Test tasks |
|---|---|---|---|
| FR-001 | Yes | T010, T024, T040, T041, T042, T046, T051, T054, T055 | T016, T029, T030, T036 |
| FR-002 | Yes | T010, T044, T045, T047, T048, T053 | T004, T031, T032, T033, T034, T060 |
| FR-003 | Yes | T041, T046, T061, T062 | T029, T030, T060 |
| FR-004 | Yes | T008, T051, T054, T070 | T005, T036 |
| FR-005 | Yes | T061, T062 | T056, T057, T058 |
| FR-006 | Yes | T062, T063, T064 | T059, T060 |
| FR-007 | Yes | T040, T045, T048, T049, T052, T054 | T033, T034, T038, T039, T060 |
| FR-008 | Yes | T023, T028, T051 | T015, T017, T037 |
| FR-009 | Yes | T009, T026 | T006, T012 |
| FR-010 | Yes | T021, T026 | T011, T012 |
| FR-011 | Yes | T025, T026 | T013 |
| FR-012 | Yes | T023, T026 | T013, T015 |
| FR-013 | Yes | T024, T026, T028 | T016, T017, T037 |
| FR-014 | Yes | T009, T022, T025, T051 | T018, T019, T037 |
| FR-015 | Yes | T070, T071, T074 | T065, T067, T068, T069, T073 |
| FR-016 | Yes | T027 | T014, T068 |
| FR-017 | Yes | T007, T027, T071 | T004, T066 |
| FR-018 | Yes | T027, T074 | T014, T037, T068, T073 |
| FR-019 | Yes | T027, T070, T071 | T066, T068 |
| FR-020 | Yes | T009, T070, T071 | T006, T065, T067 |
| NFR-001 | Yes | T052, T077 | T038 |
| NFR-002 | Yes | T043, T044, T050, T053 | T019, T035, T073 |
| SC-001 to SC-007 | Yes | as in the earlier report | T060, T036, T037, T067, T069, T014, T066, T068, T038 |

Requirements without a task: **none**.

## Constitution alignment

No CRITICAL issue. P1 every requirement has a task and its test first. P3 nothing beyond the requirements except the audit records (kept by decision). P5 contracts exist before implementation. P10 tests first, synthetic data only. P15 no new dependency. Part B: no task writes a human-owned file (**Inferred** from the paths named; T078 now names `plan.md` and `contracts/generator-cli.md`, which are feature documents and not on the human-owned list, to be re-approved at G5).

## Unmapped tasks

None. T001 to T003, T055, T064, T072 and T075 to T084 are setup, evidence and closing tasks, each with trace IDs.

## Metrics

- Total requirements: 29 (20 FR, 2 NFR, 7 SC)
- Total tasks: 84 (unchanged)
- Coverage: 100%
- Ambiguity count: 0
- Duplication count: 0
- Critical Issues Count: 0

## Next actions

- No CRITICAL issue and no open HIGH or MEDIUM finding. G4 is not blocked.
- Approve G4 on the new `tasks.md` hash (`3ef2b2072780`).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `specs/048-local-data-pack-at/plan.md` | G3 | `b6d74cde11a7` |
| `specs/048-local-data-pack-at/tasks.md` | Tasks feedback 1 | `3ef2b2072780` |
| `specs/048-local-data-pack-at/contracts/generator-cli.md` | G3 | `ec05dca1df03` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | Base branch merged | `91a1c1d7b4cf` |
| `specs/048-local-data-pack-at/review/tasks-feedback-1.md` | Feedback 1 | not hashed |
