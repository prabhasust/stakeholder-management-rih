# Specification Analysis Report — F-034 Administration

**Ready for review.** Read-only analysis of `spec.md`, `plan.md` and `tasks.md` (`/speckit.analyze`, `prompts/analyze-report.md`), re-checked after tasks feedback 2. One new item needs the G4 approver: CR-17 (finding F1).

- **Stage:** analyze. **Feature:** 034-administration. **Date:** 2026-12-08.
- **G3:** valid at the first analysis (**Observed**). This round changed no file that `G3.yaml` hashes (**Observed**: `git diff --stat`). The gate check was not re-run: applying feedback is not a gated stage.
- **Traceability:** `check_traceability.py --feature 034 --stage tasks` printed `TRACEABILITY PASSED` on the new `tasks.md` (**Observed**).
- **Test ids:** the first analysis found all 88 `T-A…` ids of `test-strategy.md` in a task. This round removes none (**Inferred**).

Critical Issues Count: 0

## Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| I1 | Inconsistency (spec vs plan) | HIGH, accepted | spec.md edge case "access settings are unreadable"; plan.md "Not met"; T027 (T-ASET-11) | The spec says the reference lists and settings still open read-only for the hub administrator. The plan refuses every admin door instead. | Accepted in tasks feedback 2. A spec amendment, or the F-006 change request the plan names, goes to the next replanning. |
| I2 | Inconsistency (spec vs tasks) | HIGH, accepted | spec.md Story 9 scenario 4; T036 (T-AREP-04) | A refused access-report call is queued as `access.denied` and writes no F-006 entry. The scenario is met in part. | Accepted in tasks feedback 2. |
| F1 | Conflict with a merged check | MEDIUM | `tests/unit/design-banned-patterns.test.ts`; CR-06; T020 | The scan refuses the word "rating" in web code. The list key `status-rating` would reach `register-types.ts` and the admin screen, so the test would fail (**Inferred**; not run). CR-17 lets through that exact string only, and T020 does it test first. | The G4 approver accepts CR-17, or asks for the key to be renamed (G3 again). |
| U2 | Governance status | MEDIUM | plan.md ADR and CR tables; ADR-F034-01, -03 to -07 | G3 is approved, but these ADRs and most CRs still read "Proposed". | The G4 approver states that approving G3 accepted the ADRs; CR acceptance by owners stays at G5. |
| P4 | Plan text behind the base | LOW | plan.md Constitution Check and "F-050 Design system"; test-strategy.md T-AUX-04 | The plan cites constitution 1.4.0, has no P21 row and says F-051 is not merged. T-AUX-04 names fewer screens and states than T039. | T006 updates the plan before any screen is built. T039 is the wider check and governs. |
| P3 | Plan text behind tasks | LOW | threat-model.md D-34-01 | The threat names T-ASPD-01, which does not count calls. T030 and T033 assert the 12-count limit. | T040(d) records those results against D-34-01. |
| P1 | Stale plan text | LOW | plan.md DEC-F034-20 ("Open") | The G3 pack addendum records the contract lint as run and clean. | Note in `implementation-notes.md` that it is closed. |
| P2 | Stale plan text (handled) | LOW | plan.md "Processing location", migration row | G3 condition 4 differs for the check step. T004 fixes this before T022. | None beyond T004. |
| O1 | Ordering | LOW | T009, T015, T018, T028–T038 | Some new tests are red by design for a while: T009's seeded-row parts until T015; the door inventory and probe parts of T018 until T034 and T038. No existing test is left red at the end of a task. | Record expected red in `implementation-notes.md`. |
| O2 | Task size | LOW | T011, T018, T039 | Each holds many cases in several files as one task (the cap is 40). | Optional: commit per file under the same task id. |
| D1 | Duplication | LOW | spec.md FR-028 | FR-028 restates FR-020 for the measures page. Intentional. | None. |

**Closed since the last analysis:**

- **M1** (base not merged): merged at `df36bd5` (**Observed**).
- **Review B4** (F-051 screen list): CR-16, accepted; T017 and T037 name the three files, and the test stays unchanged.
- **Review B5** (constitution P21): T039 lists screens, states, sizes, themes and the comparison table; T006 updates the plan.
- **Ring-fence filter:** now `ring-fenc`.
- **C2** (WVR-PERF-01) and **V1** (Home chart): accepted in tasks feedback 2.

No unresolved constitution conflict was found. P21 is met by T006 and T039. P7 is met more restrictively than the spec in I1. The P12 deferral rests on WVR-PERF-01, with the planted delay (T039) and store-call budgets (T025, T030, T033). P14's AI spend cap is outside F-034's approved scope (DEC-F034-14).

## Coverage summary

| Requirement | Has task? | Task ids | Notes |
|---|---|---|---|
| FR-001 | Yes | T003, T004, T007, T008, T019–T022, T024 | Migration T021/T022 |
| FR-002 | Yes | T008, T019, T020, T023, T024 | |
| FR-003 | Yes (in part) | T002, T006, T007, T020, T023–T026 | Assessments and topics not met |
| FR-004 | Yes | T019, T020, T023, T024 | |
| FR-005 | Yes (in part) | T002, T006, T009, T010, T015, T019, T020, T025, T026, T039 | As FR-003 |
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
| FR-029 | Yes | T006, T016, T017, T039 | |
| FR-030 | Yes | T006, T023, T024, T039 | 95% speed run deferred |
| FR-031 | Yes | T016, T017, T040 | |
| FR-032 | Yes | T001, T007, T018, T034, T038 | |
| FR-033, FR-034 | Yes | T009, T010, T014, T015 | |
| FR-035 | Yes | T036, T037, T039 | US9 scenario 4 in part |
| FR-036 | Yes | T006, T016, T017, T036, T037, T039 | |
| SC-001 – SC-007, SC-009 – SC-011 | Yes | T014, T018, T019, T027, T030, T033, T036, T039 | |
| SC-008 | Quick check only | T039 | Not claimed |

**Requirements without tasks:** none. **Unmapped tasks:** none.

## Metrics

- Total requirements: 47 (36 FR + 11 SC)
- Total tasks: 40 (cap DEC-F034-18)
- Coverage: 100% of requirements have at least one task. Four FRs and SC-008 are met in part, as the approved plan states.
- Findings: 2 high (both accepted), 2 medium, 7 low. The critical count is the line above "Findings".
- Ambiguity count: 0
- Duplication count: 1 (D1, intentional)

## Next actions

At G4: accept or refuse CR-17 (F1), and state that G3 accepted the ADRs (U2).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/034-administration/spec.md` | G2-approved | `b3e4a85065f0` |
| `specs/034-administration/plan.md` | G3-approved | `ceb6d5ddbe74` |
| `specs/034-administration/tasks.md` | tasks stage, after feedback 2 | `a1914a8307e3` |
| `specs/034-administration/data-model.md` | G3-approved | `b157d6b40dd6` |
| `specs/034-administration/test-strategy.md` | working copy | `43eb65e5a940` |
| `specs/034-administration/architecture/change-requests.md` | after feedback 2 | `e8e4b4a2d9c9` |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `governance/approvals/034-administration/G3.yaml` | 2026-12-08 | read, not hashed |
| WVR-E2E-01, WVR-PERF-01 | base merge `df36bd5` | `6a84320bc91a`, `a67fcde47a33` |
| `design/design-system.md`; F-051 `plan.md` | version 2; merged | `36081df7bf72`, `e9fecf067cea` |
| `prompts/analyze-report.md` | Unversioned | read, not hashed |
