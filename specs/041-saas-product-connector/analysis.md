Ready for review

# Specification Analysis Report — 041-saas-product-connector

Prepared 2026-12-08 under `prompts/analyze-report.md`; re-checked the same day after `review/tasks-feedback-1.md` was applied. The re-check was made by the agent that applied the feedback, so it is not an independent review.

Critical Issues Count: 0

**Inputs** (hashes **Observed** with `shasum -a 256`): `spec.md` `4a54f5d4722f`, `plan.md` `59acaee4a242` (= G3.yaml), `tasks.md` `95a1d97565c2`, `test-strategy.md` `f0294415f9fc`, `data-model.md` `e4a497e189c5` (= G3.yaml), `threat-model.md` `8cd4ee06636f` (= G3.yaml), constitution 1.4.0 `973481983343`.

**Checks** (**Observed** after the edits): `check_gate.py --feature 041 --gate G3` PASSED (WVR-001 in force). `check_traceability.py --feature 041 --stage tasks` PASSED: no requirement without a task, no task without a trace ID, no ID outside the spec. `test-strategy.md` has 79 test IDs; the one added by the feedback (T-WH-12) is on T028. 49 tasks.

## Findings

| ID | Severity | Location(s) | Summary | Recommendation |
|----|----------|-------------|---------|----------------|
| M1 | MEDIUM | `spec.md` SC-011; `plan.md` "Reviewer notes" B5; `test-strategy.md` SC-011 row | SC-011 says "100% of probe runs" report the webhook door tested. By design a plain `npm run probe` reports `webhookDoor=not-run` and exits 1. Accepted at G3; the spec text was not changed. | Record in the G4 decision that SC-011 means "every probe run with a plan file". |
| M2 | MEDIUM | `spec.md` SC-005; `plan.md` "Reviewer notes" B2; `tasks.md` T039, T040 | With `CON23_RETRY_LIMIT` = 2, an outage longer than three job runs holds the send aside and support must send it back. Accepted at G3. | Carry in the G4 decision. T048's run book covers send-back. |
| M4 | MEDIUM | `tasks.md` T045 | The implement run stops for two directory seed review records under `governance/approvals/004-…` and `009-…`. T046 and T049 wait. Planned. | Write the two records when the stop note arrives. |
| M6 | MEDIUM | `spec.md` FR-017, Story 6 s5; `test-strategy.md` T-RID-01 | The web-app hop of IT-47 is not exercised: F-041 adds no screen. | Record as Partial, carried to F-047. |
| M7 | MEDIUM | constitution P10; `plan.md` Access design | Only the webhook door is registered with the probe. `GET /api/v1/saas/changes` returns product ids and change times, no content, and has no probe door. | Approver confirms it is not a door that returns records. |
| M8 | MEDIUM | `plan.md` Constitution Check P5; `tasks.md` T002, T049 | Spectral contract lint is not installed, so P5 is **not run**. | G5 condition for the tech lead. |
| M9 | MEDIUM | `G3.yaml` notes; `tasks.md` T001, T049 | DEC-F041-OI01, -OI02, -REG and -DC02 are not on this branch. **Source** (tasks feedback 1): they are in `governance/decisions/DECISIONS.md` in the main checkout. Not verified here. T001 compares them with the plan once they arrive and cites the G3 record until then. | Bring the records to this branch before implement, so T001 can compare. |
| L2 | LOW | `tasks.md` T007, T015, T044, T048 | Some new files are not in the plan's Project Structure; each sits in a folder the plan names. | None needed. |
| L3 | LOW | `spec.md` Story 4 s16, OI-03, Q8, gate status | Stale text that the plan supersedes. | Refresh at the next spec change. |
| L4 | LOW | `spec.md` Story 2 s7, FR-008 | "rejected" means both a `400` refusal and a read-back outcome. | Note in the run book (T048). |
| L5 | LOW | `spec.md` Story 2 intro | "Answer quickly" has no number; tested as `202` before processing. | None needed. |
| L6 | LOW | `traceability.md` `BI-021`; `spec.md` `BI-21` | Two spellings of one ID. | Cosmetic. |
| L7 | LOW | git status | `tasks.md`, `traceability.md` and this report are untracked. | Commit before the G4 record hashes them. |
| L8 | LOW | `mock-specifications/saas-mock.md` SM-04 | SM-04 speaks of "the seed's ring-fenced scopes", but the seed holds no such list. T010 makes it a mock setting, default `["retail-facing"]`, and corrects the line. | None needed. |

**Closed since the first run**: H2 (kept-reply cases are in T022 and T024), M3 (T-SEED-01 now reads the version from `pack.json`), M5 (T-CTR-01 is on T023 and T041), L1 (path in T029). H1 is restated as M9. The three blocking findings of `reviews/tasks-review.md` and its "worth fixing" items are in the task list.

## Coverage summary

| Requirement key | Has task? | Task IDs (build / test) | Notes |
|---|---|---|---|
| FR-001 | Yes | T019, T024 / T018, T023 | |
| FR-002 | Yes | T013, T019 / T012, T018 | |
| FR-003 | Yes | T019 / T018 | |
| FR-004 | Yes | T019, T029, T031 / T018, T028, T030 | |
| FR-005 | Yes | T027, T029 / T026, T028 | |
| FR-006 | Yes | T027, T029 / T026, T028 | |
| FR-007 | Yes | T005, T029 / T004, T028 | |
| FR-008 | Yes | T005, T031 / T004, T030 | |
| FR-009 | Yes | T029, T033 / T028, T032 | M7 |
| FR-010 | Yes | T017, T021, T025 / T016, T018, T020, T022 | send half of IT-64 Partial (OI-01) |
| FR-011 | Yes | T017, T044 / T016, T043 | |
| FR-012 | Yes | T021, T024, T025 / T020, T022 | |
| FR-013 | Yes | T021, T036, T038, T040 / T020, T035, T037, T039 | M2 |
| FR-014 | Yes | T042 / T041 | screen is F-047 |
| FR-015 | Yes | T044 / T043 | |
| FR-016 | Yes | T003, T019, T047 / T002, T008 | M8 |
| FR-017 | Yes | T036, T044 / T023, T035, T043 | M6 |
| FR-018 | Yes | T024 / T023, T034, T046 | |
| FR-019 | Yes | T010, T011 / T008, T009 | |
| FR-020 | Yes | T011, T013 / T009, T012 | |
| FR-021 | Yes | T007 / T006 | |
| FR-022 | Yes | T007, T045 / T006, T008, T045 | M4 |
| FR-023 | Yes | T015 / T014 | |
| FR-024 | Yes | T007 / T006 | |
| NFR-001 | Yes | T019, T029 / T028, T043 | |
| NFR-002 | Yes | T036 / T035 | headroom F-036 |
| NFR-003 | Yes | T049 / T046 | |
| NFR-004 | Yes | T029 / T028, T046 | |
| SC-001 | Yes | T016, T018, T022 | |
| SC-002 | Yes | T018 | |
| SC-003 | Yes | T028 | log line and event on every refusal |
| SC-004 | Yes | T028, T030 | |
| SC-005 | Yes | T035, T039 | M2 |
| SC-006 | Yes | T022, T031 | T-SEND-03, with a mutation |
| SC-007 | Yes | T006 | |
| SC-008 | Yes | T014 | |
| SC-009 | Yes | T012 | |
| SC-010 | Yes | T016, T043 | |
| SC-011 | Yes | T032 | M1 |
| SC-012 | Yes | T045 | |

Requirements without a task: none. Tasks without a trace ID: none.

## Constitution alignment

No principle is violated. P10 has one point for a person (M7) and P5 has one control not run (M8). The plan's conditions on P7, P8, P9 and P12 stand as approved at G3.

## Metrics

- Requirements: 40 (FR 24, NFR 4, SC 12), all with at least one task
- Tasks: 49 (over the 40 limit; kept as one feature by the product owner's decision in tasks feedback 1)
- Findings: 0 high, 7 medium, 7 low

## Next actions

- Run the next independent tasks review, then decide G4.
- Carry M1, M2, M6 and M8 into the G4 decision. Settle M9 before implement.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/041-saas-product-connector/spec.md` | G2 + three G2 conditions | `4a54f5d4722f` |
| `specs/041-saas-product-connector/plan.md` | G3 | `59acaee4a242` |
| `specs/041-saas-product-connector/tasks.md` | after tasks feedback 1 | `95a1d97565c2` |
| `specs/041-saas-product-connector/test-strategy.md` | G3 + tasks feedback 1 | `f0294415f9fc` |
| `specs/041-saas-product-connector/data-model.md` | G3 | `e4a497e189c5` |
| `specs/041-saas-product-connector/threat-model.md` | G3 | `8cd4ee06636f` |
| `specs/041-saas-product-connector/traceability.md` | tasks stage | `10f09da0e6f0` |
| `specs/041-saas-product-connector/review/tasks-feedback-1.md` | 2026-12-08 | `cf032d47c7d2` |
| `governance/approvals/041-saas-product-connector/G3.yaml` | 2026-12-08 | `5fd54968f9b2` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
