Ready for review

# Specification analysis report — F-023 Risk and escalation register

Stage: analyze, re-checked after tasks gate feedback 1. Date 7 Dec 2026.
G3 check: `python3 governance/scripts/check_gate.py --feature 023 --gate G3` → `GATE CHECK PASSED` (**Observed**).
Traceability: `python3 governance/scripts/check_traceability.py --feature 023 --stage tasks` → `TRACEABILITY PASSED`
(**Observed**). It checks that each ID is on a task line, not that the task builds it: see H4.

Severity rule used (`prompts/analyze-report.md`): CRITICAL = violates the constitution, a requirement has no task, or
tasks contradict the plan.

**Critical Issues Count: 0**

## Open findings

| ID | Severity | Location | Summary | What is left |
|---|---|---|---|---|
| H1 | HIGH | `tasks.md` "Base", T002 | F-051 is not in this checkout. The part names in the screen tasks were read from `sdd/F-051` with `git show`. | The coordinator merges `sdd/F-051` before approving G4 (feedback B2). A part that differs is used as it is and noted. |
| H3 | HIGH | `tasks.md` T052, T088; constitution Part C.5 | The WVR-PERF-01 record is not on file. The 95% speed measure is recorded as deferred, not passed. | The owner places the record before G5. |
| H4 | HIGH | `tasks.md` OI-F023-12, T005; `spec.md` FR-031, SC-011; `plan.md` FR-031 row | FR-031 and SC-011 are not built; the G3-approved plan says the card is registered. Under the severity rule this would be Critical. It is rated HIGH because the gate decision itself directs it (feedback B1). T003 brings the plan into line. | Approving G4 accepts FR-031 as not met. A person corrects the spec wording. `check_traceability.py --stage implement` will report FR-031 with no test. |
| L3 | LOW | `tasks.md` Sources used | No hash for the F-051 files. | Known after the merge. |
| L4 | LOW | `tasks.md` T003, T014, T087 | These change G3-approved `plan.md`, `risk-answer-key.schema.json` and `risk-screens-ui.md`, so G3 will show STALE during the build. The tasks tell the implementer to make each change. | List the files in the implementer's status. A person re-approves at G5. |
| L5 | LOW | `spec.md` Edge Cases ("duplicate"), FR-030 ("type strip"), Story 6 sc. 5; `test-strategy.md` TS-31 | The wording differs from the project fault rule (T027) and from DEC-F023-15. | T087 fixes the test strategy and UI contract. The spec wording is a person's to correct. |

## Closed since the first report

| ID | Closed by |
|---|---|
| C1 (CRITICAL) | CR-F023-06 and T056 to T058 removed; no change to F-051's Home files |
| H2 | DEC-F023-15 (type marker); T044, T051, T053, T072 |
| M1 | No change to `design-system.md` or `shared/theme-components/`; the matrix is built in the feature (T049, T050) |
| M2 | T085 says five change requests |
| M3 | T061: sensitivity raised through F-006's `changeRecordScopeAndSensitivity` (**Observed** in `access-bff.openapi.yaml`; no F-023 door does) |
| M4 | T051: a cell with more than one page of risks |
| L1 | T016: soft-deleted and archived differ by who archived |
| L2 | T013: Relationship-Owner-only input |

## Coverage summary

Test and build tasks per requirement are in `tasks.md` "Coverage"; it is the one copy. **Observed** there: every FR and
NFR except FR-031 has a test task and a build task. SC-001 to SC-010 have test tasks. FR-031 has a note task only, and
SC-011 is not met (H4). TS-01 to TS-38 are cited by tasks; TS-39 is named only as not built (**Observed**).

## Constitution alignment

- **Part C.5 (H3):** the waiver is decided but not on file.
- **P10:** test tasks come before build tasks; cross-door tests T023 to T029 are written first and are green at T076;
  the first task is the contract test (P5, T001).
- Other principles: no conflict found.

## Metrics

| Metric | Value |
|---|---|
| Total requirements | 45 (FR-001 to FR-031, NFR-001 to NFR-003, SC-001 to SC-011) |
| Total tasks | 88 (T001 to T091; T056 to T058 removed) |
| Requirements built and tested by tasks | 43 of 45 (not FR-031, SC-011) |

## Next actions

1. Coordinator: merge `sdd/F-051` into `sdd/F-023` (H1), then decide G4.
2. Owner: place the WVR-PERF-01 record before G5 (H3); decide OI-F023-12 after F-051 merges (H4).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/023-risk-and-escalation-register/spec.md` | re-approved at G3 (SCH-01) | `48f3da5ac64c` |
| `specs/023-risk-and-escalation-register/plan.md` | G3-approved | `ab5ed8cb51ea` |
| `specs/023-risk-and-escalation-register/tasks.md` | revised, feedback 1 | `dfe8fa34255b` |
| `specs/023-risk-and-escalation-register/traceability.md` | tasks stage | `afe632ef41b8` |
| `specs/023-risk-and-escalation-register/review/tasks-feedback-1.md` | 7 Dec 2026 | `06d2951a592b` |
| `sdd/F-051` shared parts and `design/design-system.md` | read with `git show` / `git grep` | not computed |
