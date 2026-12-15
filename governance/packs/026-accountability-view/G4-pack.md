Ready for review

# G4 pack — F-026 Accountability view — prepared by agent for human review

Approver: tech lead. Under WVR-001 the product owner holds this role, and under DLG-001 it is delegated to the coordinator agent. This pack approves nothing.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/026-accountability-view/tasks.md` | `dbdcb60bd440fd27d121ce0c1f945673e92449764f2f8c23be0a21ee78da0e29` |
| `specs/026-accountability-view/analysis.md` (same text as `analysis-report.md` here) | `60a18415df200684ebecc1fd8d7ad3b690106c89a4c3309856f51f6dc0e2c56e` |

- `spec.md` (`8278dd7878a7…`) and `plan.md` (`8f7770d55c60…`) are unchanged since G3 (**Observed**).
- The G3 check passes (**Observed**).
- `tasks.md` is untracked on `sdd/F-026`; it is not committed yet.

## 2. Summary in five lines

1. 62 tasks in 8 phases. Each user story has its own phase, the pack and answer key come first, and the contract test is the first task (P5).
2. Every FR, NFR and SC has at least one task (33 of 33). The traceability check passes.
3. Analysis: **0 Critical, 0 High**, 8 Medium, 8 Low.
4. Three points the G3 decision carried to tasks are only partly in the tasks (C3, C8). The third, cursor coverage, is met: only the list door returns a cursor.
5. SC-007's 95% speed measure stays open under WVR-PERF-01 (C4).

## 3. Trace coverage

`check_traceability.py --feature 026 --stage tasks` gives **TRACEABILITY PASSED** (**Observed**).

It also lists FR-021 to FR-051 as if they were F-026 requirements. Those IDs are other features' requirements, written in the task tags without a prefix (finding I1).

## 4. Review results

Full table: `analysis-report.md`. These are the points worth fixing or knowing before approval:

| ID | Point |
|---|---|
| I1 | Prefix the cross-feature trace IDs in the task tags (for example `F-021 FR-023`), so that commit messages do not cite requirements F-026 does not have. |
| C1 | T028 refuses only `admin`. The compliance reviewer and the UST support administrator (FR-011) are untested. A compliance reviewer exists in the seed; no UST support administrator was found. |
| C2 | No task tests GET `/api/v1/accountability/{id}` for a hidden id against an unknown id ("hidden direct read" in the answer-key minimum). |
| A1 | T051's "each restricted item the view returned" against R-11 ("rows read are logged even when not shown"). Define `logged` as rows read. The privacy question stays at the code gate, as G3 recorded. |
| C3 | G3 asked for an answer-key field for the paired column-total check. T044 compares two live replies instead. Accept that, or fold the field into `views` in T008 with no schema change. |
| C5, C6 | TS-01 reply validation and the Year 8 reading level have no task. |

No independent review of `tasks.md` has run yet.

## 5. Please note when deciding

| Point | Detail |
|---|---|
| Pack version | Set by merge order, as the G3 note records: one value in `config/pack.json`. F-025 and F-027 also extend the pack. |
| Stale approvals during the build | T001 (a contract defect fix) and T062 (`docs/architecture/architecture.md` §20) may change G3-approved or plan documents. Under AGENTS.md they are listed at G5. |
| Changes to other features | CR-F026-01 to CR-F026-05 are carried out by T015, T026, T037 and T010. T037 updates F-010's navigation test for `built: true`. |
| Open items | OI-F026-01 to OI-F026-04 stay open and are not marked passed. |

## 6. Changes since last approval

First G4 pack for F-026.

## 7. Agent self-check

- **Written in this stage:** `specs/026-accountability-view/analysis.md`, `governance/packs/026-accountability-view/analysis-report.md` and this pack.
- **Not changed:** `spec.md`, `plan.md`, `tasks.md`, the contracts and every human-owned file. Nothing was committed.
- **Checks run:** the G3 gate check, the traceability check and the artifact hashes (**Observed**). Build, test, lint, type check and scan were not run, because no F-026 code exists yet.
- **Events:** no stop event. Injection suspects: none.

## 8. Recommendation (the agent's recommendation, not a decision)

Have the tasks author apply I1, C1, C2 and A1 to `tasks.md`; these are small text edits. Then approve G4, accepting C3 to C6 as recorded.
