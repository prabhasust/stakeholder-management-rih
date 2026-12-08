# Specification Analysis Report — F-034 Administration

**Needs input.** Read-only analysis of `spec.md`, `plan.md` and `tasks.md` (`/speckit.analyze`, `prompts/analyze-report.md`), re-checked after tasks feedback 1. One action is a person's before implement: merging the base branch (finding M1).

- **Stage:** analyze. **Feature:** 034-administration. **Date:** 2026-12-08.
- **G3:** valid at the first analysis (**Observed**). `plan.md` and `data-model.md` hashes still equal the G3 record (**Observed**). The gate check was not re-run: applying feedback is not a gated stage.
- **Traceability:** `check_traceability.py --feature 034 --stage tasks` printed `TRACEABILITY PASSED` on the new `tasks.md` (**Observed**).
- **Test ids:** the first analysis found all 88 `T-A…` ids of `test-strategy.md` in a task. This round moves T-AUX-03 from T039 to T023 and removes none (**Inferred**).

Critical Issues Count: 0

## Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| I1 | Inconsistency (spec vs plan) | HIGH | spec.md edge case "access settings are unreadable"; plan.md "Not met"; T027 (T-ASET-11) | The spec says the reference lists and settings still open read-only for the hub administrator. The plan refuses every admin door instead, and T-ASET-11 tests that refusal. The plan's rule is the more restrictive one (P7 fail closed), and G3 confirmed the "Not met" list. `spec.md` still states the opposite. | The G4 approver accepts the deviation. A spec amendment, or the F-006 change request the plan names, goes to the next replanning. No task change. |
| I2 | Inconsistency (spec vs tasks) | HIGH | spec.md Story 9 scenario 4; plan.md "Not met"; T036 (T-AREP-04) | The scenario says the refusal "is logged (F-006)". F-008's door queues `access.denied` and writes no F-006 entry, and T-AREP-04 asserts that. The coverage table of `tasks.md` now says "in part", and T040 records it. | The G4 approver accepts it. The F-008 change request stays the product owner's choice. |
| M1 | Prerequisite not met | HIGH | tasks.md "Before T001"; tasks feedback 1 B1 | The base branch `chore/sdd-factory-setup` (`1e2000b`) is **not** merged into `sdd/F-034`. The commit and the merge were refused by the agent's permissions in this round (**Observed**). `tasks.md` is written against the base's waivers and F-051 theme, and tells the implementer to stop if they are absent. | A person or the coordinator commits the staged plan-stage files and merges before implement (`review/impact.md`). |
| U2 | Governance status | MEDIUM | plan.md ADR and CR tables; ADR-F034-01, -03 to -07 ("Status: Proposed (G3)") | G3 is approved, but these ADRs and most CRs still read "Proposed". The tasks build on them. The plan says each owning feature accepts its CR at G5. | The G4 approver states in the G4 note that approving G3 accepted the ADRs; CR acceptance by owners stays at G5. |
| C2 | Governance record | LOW | WVR-PERF-01 record (base branch) | The record exists on the base branch. Its text still opens "Needs input" and ends by asking the owner where to place it. | The owner confirms it is final (T040 lists the hand-off). |
| V1 | New carrier on the base | LOW | F-051 `organisation-type-counts.ts` (base); data-model.md §1.2 | F-051's Home chart names organisation types, counted over records the user may open. A rename shows, because the rows are read each time. A retired type is not marked "Retired" there. **Assumption:** a count is not a record or link, so FR-005 does not require the mark. | The approver says if the mark is wanted; it would be a change request on F-051. |
| P3 | Plan text behind tasks | LOW | threat-model.md D-34-01 | The threat names T-ASPD-01, which does not count calls. T030 and T033 now assert the 12-count limit. | T040(d) records those results against D-34-01. No change to the approved threat model. |
| P1 | Stale plan text | LOW | plan.md DEC-F034-20 ("Open") | The G3 pack addendum records the contract lint as run and clean. | Note in `implementation-notes.md` that DEC-F034-20 is closed. |
| P2 | Stale plan text (handled) | LOW | plan.md "Processing location", migration row | The plan says the migration runs from a workstation. G3 condition 4 says otherwise for the check step. T004 fixes this before T022. | None beyond T004. |
| O1 | Ordering | LOW | T009, T015, T018, T028–T038 | Some new tests are red by design for a while: T009's seeded-row parts until T015; the door inventory and probe parts of T018 until T034 and T038. No existing test is expected to go red. | Record expected red in `implementation-notes.md`. |
| O2 | Task size | LOW | T011, T018 | Each writes many cases in several files as one task. | Optional: commit per test file under the same task id. |
| D1 | Duplication | LOW | spec.md FR-028 | FR-028 restates FR-020 for the measures page. Intentional. | None. |

**Closed since the first analysis:**

- **A1** (WVR-E2E-01 unknown): `tasks.md` carries the waiver's rules.
- **C1** (coverage overclaim): the table marks the parts "in part".
- **U1** (administrator with a business role): T018 tests it; `tasks.md` Reviewer note 1 says why no seeded user is added.
- **T1, T2** (foreign and out-of-scope ids): out of the trace tags; Reviewer note 2 says why T024 and T040 still name them.

No constitution conflict was found. P7 is met more restrictively than the spec in I1. The P12 deferral rests on WVR-PERF-01, with the planted delay (T039) and store-call budgets (T025, T030, T033) it requires. P14's AI spend cap is outside F-034's approved scope (DEC-F034-14).

## Coverage summary

| Requirement | Has task? | Task ids | Notes |
|---|---|---|---|
| FR-001 | Yes | T003, T004, T007, T008, T019–T022, T024 | Migration T021/T022 |
| FR-002 | Yes | T008, T019, T020, T023, T024 | |
| FR-003 | Yes (in part) | T002, T006, T007, T020, T023–T026 | Assessments and topics not met |
| FR-004 | Yes | T019, T020, T023, T024 | |
| FR-005 | Yes (in part) | T002, T006, T009, T010, T015, T019, T020, T025, T026 | As FR-003 |
| FR-006, FR-007 | Yes | T009, T010, T019, T020 | |
| FR-008 | Yes | T001, T014, T015, T019, T020, T025, T026 | CR-13; hidden-link case |
| FR-009 | Yes (in part) | T027–T029 | `ai.enabled` read only |
| FR-010 – FR-013 | Yes | T027–T029 | |
| FR-014 | Yes | T011, T013, T018 | |
| FR-015 | Yes | T016, T017 | |
| FR-016 | Yes | T011, T013, T018, T040 | |
| FR-017 | Yes | T007, T008, T011, T013, T018 | |
| FR-018 | Yes | T018, T023, T024 | |
| FR-019 | Yes | T012, T030–T032 | |
| FR-020 | Yes | T011, T013, T018, T030–T032 | |
| FR-021 | Yes | T008, T012, T030, T031 | |
| FR-022 | Yes | T005, T009, T010, T030, T031 | |
| FR-023 | Yes | T033–T035 | |
| FR-024 | Yes (in part) | T027, T028, T033–T035 | Use target held at 100 |
| FR-025 – FR-027 | Yes | T008–T010, T012, T033–T035 | |
| FR-028 | Yes | T013, T018, T033, T034 | |
| FR-029 | Yes | T016, T017 | |
| FR-030 | Yes | T023, T024, T039 | 95% speed run deferred |
| FR-031 | Yes | T016, T017, T040 | |
| FR-032 | Yes | T001, T007, T018, T034, T038 | |
| FR-033, FR-034 | Yes | T009, T010, T014, T015 | |
| FR-035 | Yes | T036, T037 | US9 scenario 4 in part |
| FR-036 | Yes | T016, T017, T036, T037, T039 | |
| SC-001 – SC-007, SC-009 – SC-011 | Yes | T014, T018, T019, T027, T030, T033, T036, T039 | |
| SC-008 | Quick check only | T039 | Not claimed |

**Requirements without tasks:** none. **Unmapped tasks:** none.

## Metrics

- Total requirements: 47 (36 FR + 11 SC)
- Total tasks: 40 (cap DEC-F034-18)
- Coverage: 100% of requirements have at least one task. Four FRs and SC-008 are met in part, as the approved plan states.
- Findings: 3 high, 1 medium, 8 low. The critical count is the line above "Findings".
- Ambiguity count: 0
- Duplication count: 1 (D1, intentional)

## Next actions

1. Merge the base branch (M1).
2. At G4, accept I1 and I2, and state that G3 accepted the ADRs (U2).
3. Confirm the WVR-PERF-01 record is final (C2).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/034-administration/spec.md` | G2-approved | `b3e4a85065f0` |
| `specs/034-administration/plan.md` | G3-approved | `ceb6d5ddbe74` |
| `specs/034-administration/tasks.md` | tasks stage, after feedback 1 | `0635325dc9e9` |
| `specs/034-administration/data-model.md` | G3-approved | `b157d6b40dd6` |
| `specs/034-administration/test-strategy.md` | working copy | `43eb65e5a940` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/approvals/034-administration/G3.yaml` | 2026-12-08 | read, not hashed |
| WVR-E2E-01, WVR-PERF-01, `design/design-system.md`, F-051 `organisation-type-counts.ts` | base `1e2000b` | read from the base, not hashed |
| `prompts/analyze-report.md` | Unversioned | read, not hashed |
