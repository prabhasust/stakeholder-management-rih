Needs input

# G4 pack — F-023 Risk and escalation register — prepared by agent for human review

Approver: tech lead (held by the product owner under WVR-001; delegated to the coordinator agent under DLG-001).
**One thing is needed before approval:** the coordinator merges `sdd/F-051` into this branch.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/023-risk-and-escalation-register/tasks.md` | `dfe8fa34255bf3d9aa834b42669c3d25d8ec4f603acab561d5becc7585a19cca` |
| `specs/023-risk-and-escalation-register/traceability.md` | `afe632ef41b83e8dc9ac6b4830b99a516d61d5ab784533be0510855f3eb6602c` |
| `specs/023-risk-and-escalation-register/analysis.md` (same text as `analysis-report.md` here) | `4ea53c082e0df53e8a0988e624641168a1ff5ea51d71e53ca2e7f07cf2bcb3b5` |

`spec.md` `48f3da5ac64c…` and `plan.md` `ab5ed8cb51ea…` are unchanged since G3; the G3 check passes (**Observed**).

## 2. Summary in five lines

1. 88 tasks in 11 phases. The count above the cap of 40 is accepted (feedback 1).
2. All five blocking findings and the "worth fixing" points of feedback 1 are in the task text.
3. **FR-031 and SC-011 are not met:** F-023 registers no Home card (OI-F023-12).
4. The risk type marker is an icon tile plus the word Risk (DEC-F023-15). F-051's design system and Home files are not changed.
5. F-051 is not in this checkout yet; screen tasks use its parts as they are after the merge.

## 3. Trace coverage

`check_traceability.py --feature 023 --stage tasks` → **TRACEABILITY PASSED** (**Observed**). FR-031 is on a note task
only (T005), so the implement-stage check will report it with no test.

## 4. Review results

Analysis: **0 Critical**; open: H1 (merge), H3 (waiver record), H4 (FR-031 not met), L3 to L5.
The independent review of the first version (`reviews/tasks-review.md`) had 5 blocking findings. This version has not
been independently reviewed yet.

## 5. Please note when deciding

| Point | Detail |
|---|---|
| Open item number | The feedback said OI-F023-10; that number is taken in `plan.md`, so it is **OI-F023-12**. |
| FR-031 | The spec says MUST. Approving G4 accepts it as not met; a person corrects the spec wording. |
| Answer-key schema | T014 changes it during the build, so that this gate does not make G3 stale. |
| Two parts swapped | `RecordHeader` and `ViewToggle` on `sdd/F-051` do not fit a risk; the tasks use `TitleRow`, `SensitivityBadge` and `FilterPills`. |
| "No F-051 file" | Applied to the Home card and design system. T045 and T079 (approved CRs) may touch files F-051 also edited. |

## 6. Changes since last approval

First G4 approval. Changes since the first pack: see `specs/023-risk-and-escalation-register/review/impact.md`.

## 7. Agent self-check

- Written: `tasks.md`, `traceability.md`, `analysis.md`, `analysis-report.md`, `review/impact.md`, this pack. No human-owned file, `spec.md`, `plan.md` or contract changed. Nothing committed.
- No build or test was run: no F-023 code exists yet.
- Stop events: none. Injection suspects: none.

## 8. Recommendation (agent's recommendation, not a decision)

Merge `sdd/F-051`, check that the parts named in T044 and T053 are still there, then approve.
