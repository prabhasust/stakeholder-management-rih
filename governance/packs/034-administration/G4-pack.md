# G4 pack — 034-administration — prepared by agent for human review

**Ready for review.** Built from F15 2.0.0. The agent prepared this pack and does not approve it.

## 1. What you are approving

| Path | SHA-256 (12) |
|---|---|
| `specs/034-administration/tasks.md` | `a1914a8307e3` |
| `specs/034-administration/architecture/change-requests.md` (CR-16, CR-17 are new) | `e8e4b4a2d9c9` |
| `specs/034-administration/traceability.md` | regenerated in this round |
| `specs/034-administration/analysis.md` (same text as `governance/packs/034-administration/analysis-report.md`) | see the file |

Unchanged since their approval (**Observed**: no diff in this round): `spec.md` `b3e4a85065f0`, `plan.md` `ceb6d5ddbe74`, `data-model.md` `b157d6b40dd6`.

## 2. Summary in five lines

1. 40 tasks (the cap) in 12 phases. The six G3 conditions come first (T001–T006); T006 also adds P21 to the plan.
2. F-051's screen list: CR-16, with the three files named in T017 and T037. Its test stays unchanged.
3. P21: T039 lists the screens, states, sizes and themes, and records each difference.
4. **New, needs your yes or no: CR-17** (section 5).
5. Analysis: **0 critical**, 2 high (accepted by you), 2 medium, 7 low.

## 3. Trace coverage

- **Observed:** `check_traceability.py --feature 034 --stage tasks` printed `TRACEABILITY PASSED`.
- **In part, as the approved plan states:** FR-003 and FR-005 (assessments and topics), FR-009 (`ai.enabled`), FR-024 (Use target at 100), SC-008 (speed quick check only), and US9 scenario 4 (no F-006 log entry).

## 4. Review results

Pass 2 independent review (`reviews/tasks-review.md`): 2 blocking.

| Finding | Where it is fixed |
|---|---|
| B4 F-051 screen list | CR-16; T017, T037, T039 |
| B5 constitution P21 | T039; T006 |
| Ring-fence test filter | "Running tests" item 4 (`ring-fenc`) |
| Base merge | Done (`df36bd5`) |

**Found by the author's self-check, not by the review:**

| What | Where it is handled |
|---|---|
| F-051's banned-word scan would fail on the list key `status-rating` | CR-17; T020; the list is labelled "Status scale" (T023) |
| `vitest --changed` does not select the checks that read source files as text | "Running tests" item 5 |
| New pages could push the web first load over its size budget | Lazy chunks and `bundle-size` in T017 and T037 |

## 5. Assumptions and open questions

| Item | Owner | When |
|---|---|---|
| **CR-17:** let F-051's scan pass the exact string `"status-rating"`. Recommended: accept. Refusing it means renaming the list key, and G3 again | Product owner | G4 |
| U2: say in the G4 note that G3 accepted the ADRs | Product owner | G4 |
| Reviewer note 3: the G5 pack step, not a task, copies T039's table into the pack; browser tests start the system from the `start:local` definition in their own process | Product owner | G4 |
| DEC-F034-07 retention of usage marks and results; R-34-01, R-34-02 | Compliance owner | Before any sandbox run |
| DEC-F034-14 AI spend cap; DEC-F034-15 AI controls screens | Product owner | Next replanning |

## 6. Changes since last approval

This is still the first G4. Since pass 2: `tasks.md`, `architecture/change-requests.md`, `analysis.md`, `traceability.md`, `review/impact.md`, `analysis-report.md` and this pack.

## 7. Agent self-check

- Checks run (**Observed**): traceability passed; 40 task lines counted.
- Not run: any test suite (planning only, per the feedback); build, lint, type check and scans (no code); the G3 gate check (applying feedback is not a gated stage).
- Under `governance/`, only this pack and `analysis-report.md` were edited.
- Stop events: none. Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Approve G4. In the note, accept CR-17 and confirm U2.
