**Ready for review.** The critical count is in Metrics below, and nowhere else.

# Specification Analysis Report — F-021 Commitments and obligations

Stage: analyze (read-only for `spec.md` and `plan.md`; `tasks.md` was revised by tasks gate feedback 1 and 2). Date: 2026-12-08.
G3 check: `check_gate.py --feature F-021 --gate G3` → `GATE CHECK PASSED` (**Observed**).
Traceability: `check_traceability.py --feature 021 --stage tasks` → `TRACEABILITY PASSED` (**Observed**).

## Findings from the first analysis and how `tasks.md` now answers them

| ID | Severity then | Status | Where it is answered |
|----|----|----|----|
| C1 | critical | Resolved | T033 (failing fault e2e test) now comes before T032 (the form). |
| C2 | critical | Resolved | WVR-PERF-01 is recorded as approved (owner, compensating controls, expiry F-036 G4 or 31 Mar 2027). T083 is quick checks only and cites it. The 95th percentile measures of NFR-001 and SC-008 go to the end-to-end pass; T107 writes the hand-off; T093 records them as `not run, deferred`. |
| H1 | high | Resolved | `integration-catalogue.yaml` SYS-006 lists the reminder read, two-step and read only (**Observed**). T049 to T052 are unblocked and build exactly that read. |
| H2 | high | Resolved | T063 split into test T063 and build T098; T065 split into test T099 and build T065 (forward reference to T078 removed); T085 is a failing test in Phase 2 with its build T106; the per-door fault tests of T079 now sit in each door's test task (the "fault clause"), and T079 only checks that all 15 operations were covered. |
| M1 | medium | Resolved by owner decision | `notRemindedCount` stays as an answer-level count that holds no commitment data; FR-015 "nothing else" applies to each reminder (T047). |
| M2 | medium | Resolved | Other features' IDs carry their prefix (`F-050 FR-055`, `F-051 FR-040`, and so on). |
| M3 | medium | Resolved | `BI-01`, `BRU-07`, `BRU-09`, `BRU-10` match the spec. |
| M4 | medium | Resolved | T109 checks the Year 8 reading level (NFR-002). |
| M5 | medium | Resolved | T019 and T025 carry the FR-033 clause (backend each item is seeded into and expected connector test results). |
| L1 | low | Resolved | `commitment-client.ts` and `HomeBoard.tsx` match the plan. |
| L2 | low | Resolved | T060 asserts the saved-views menu place is kept. |
| L3 | low | Resolved | T023 names `data/synthetic/answer-key/writing-audit.json`. |
| L4 | low | Resolved | T065 no longer points to T078. |
| L5 | low | Resolved | T029 includes a person's page case. |
| L6 | low | Open for the plan owner | `sandbox-handoff.md`, `runbook.md` and `release-notes-draft.md` are listed in `implementation-notes.md`; the plan's tree is edited at the next plan edit. |
| L7 | low | Resolved | The Coverage section states that SC-001 to SC-011 trace through the TS rows, and SC-008 through T107. |

New in feedback round 1 (reviewer item 5): T108 adds the CON-08 data class filter and request identifier tests for `commitment-history`, `consulted` and `informed`.

Feedback round 2: T053 (failing TS-17 test, with the unreadable-schedule alert part) now comes before T052; T085 (failing logging test) and its build T106 moved after T076, the last door, to the start of Phase 11; T108 is in the FR-029 coverage row; the Dependencies section states both orders and the DEC-F021-01 and TS-18 note for the implementer.

## Findings now

| ID | Category | Severity | Location | Summary | Recommendation |
|----|----------|----------|----------|---------|----------------|
| N1 | Consistency | LOW | `test-strategy.md` TS-18, `plan.md` DEC-F021-01 | Both still say the reminder read is blocked until the owner lists it. The catalogue now lists it. | The plan owner updates the wording at the next plan edit (`review/impact.md`). `tasks.md` follows the catalogue. |

No duplications. No unresolved placeholders in `tasks.md`.

## Coverage summary

Every requirement FR-001 to FR-036 and NFR-001 to NFR-003 has at least one task and a failing-test task before its build task (see the Coverage table in `tasks.md`). NFR-001's 95th percentile measure is carried to the end-to-end pass under WVR-PERF-01 (T107), not claimed here. Tasks with no mapped requirement: none.

## Metrics

- Total requirements: 39 (FR-001 to FR-036, NFR-001 to NFR-003); success criteria: 11
- Total tasks: 103 (none blocked)
- Coverage: 39/39 requirements have a task
- Duplication count: 0
- Critical Issues Count: 0

## Next actions

1. A person reviews the tasks gate.
2. The plan owner edits TS-18 and DEC-F021-01 wording (N1) at the next plan edit.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/021-commitments-and-obligations/spec.md` | G3 (SCH-01 to SCH-07) | `d393e45d836a` |
| `specs/021-commitments-and-obligations/tasks.md` | tasks gate feedback 2 | `2970caa2c65f` |
| `governance/semantics/integration-catalogue.yaml` | as merged from the base branch | `14193be7f1d5` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | approved | `c9a8d9e1eefe` |
