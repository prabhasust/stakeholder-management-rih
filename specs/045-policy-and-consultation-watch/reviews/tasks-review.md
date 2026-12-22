# Independent review: tasks gate

Pass: 2
Blocking findings: 0

Reviewed `tasks.md` (113 tasks, 8 human actions), `analysis.md`, `test-strategy.md`, `architecture/change-requests.md` and `review/impact.md` against the Pass 1 review, `review/tasks-feedback-1.md`, E05 and `prompts/author-self-check.md` (Tasks and analyze). I did not run the G4 check. **Observed**: `check_gate.py --feature 045 --gate G3` gives `GATE CHECK PASSED`. **Observed**: `check_traceability.py --feature 045 --stage tasks` gives `TRACEABILITY PASSED` (no requirement without a task, no task without trace ids, no id missing from the spec). **Observed**: `19ea4778` is now an ancestor of HEAD, the Catalogue SYS-006 `acts_as` carries "the policy watch read", and `DEC-F045-P03-CON16` is in `DECISIONS.md`.

## Earlier findings

| Finding | Status | Where |
|---|---|---|
| I1 job refusal entry lacks who and when | Fixed | T083 and `test-strategy.md` T-SRC-01 require the service identity and the time, and fail a line without them. T103 now ends "no payload, receipt id or grant". |
| G1 base not merged; registered path unproved | Fixed | H1 is done and cites 19ea4778f and 7c91569d4a. T002(c) checks it. T046, T094 and T098 prove the registered path through `startSystem()`. "Not registered" is a fixture-only negative case (`tests/fixtures/policy-watch/catalogue-without-watch-read.yaml`). |
| G2 no task closes the privacy conditions | Fixed | T112 fills `privacy-assessment.md` §6 from DEC-F045-P03-CON16, marks P6 and P8 met in `plan.md`, records L6 closed, and lists both files for re-approval. It has a check (no blank Decision cell, `grep` finds both files). |
| G3 no task for the Spectral fixes | Fixed | T113 under CR-F045-13 (added to `change-requests.md`) is the one named exception to the `contracts/` freeze, in Rules line 22. It re-runs T-CTR-01 and lists the contract for re-approval, and H4 and H6 cover the person's part. |
| G4 FR-014 change-history audit untested; T039 misreadable | Fixed | T039 now says "0 entries to the F-006 access log" and checks one `watchItemStored` change-history entry per stored item (T-HIST-01). |
| G5 schedule not tested | Fixed | T-SCHED-01 in T039 covers 2 days against 1 day, and a missing setting. |
| I2 nine test ids without rows | Fixed | All nine rows are in `test-strategy.md` (T-CTR-02, T-CALL-01, T-SET-01, T-PROB-01, T-HARNESS-01, T-NAV-01, T-SLOT-01, T-RCP-UNIT-01, T-KBD-01). |
| I3 spec narrowing unrecorded | Fixed | SCR-F045-01 is in `review/impact.md` and H8 asks the spec approver to re-approve. |
| L1 to L5, coverage row | Fixed | The six ids not in `spec.md` were dropped from task tags, and the traceability script now passes. T013 is tagged FR-001. T058 has the 14-call budget. T041 covers T-LIST-07. T028, T102 and T104 carry "passes when written; say so" wording. The group counts add to 113 (**Observed** by summing the table). |
| Metrics inconsistency | Fixed | The analysis counts first-pass findings and records them as addressed. |

## Blocking
None. Approving the work as it stands builds what the G3 rulings and the spec ask for.

## Worth fixing
- `analysis.md` Metrics still says "Ambiguity count: 1" for the FR-014 audit item that T039 now settles. Update it to 0, or note it as resolved.
- `tasks.md` Coverage, FR-011 row: it lists T077 as a build task, but T077 is tagged FR-010 and FR-014 only. Add FR-011 to T077's tags, or write "none" with the T074 note.
- `tasks.md` T039 carries four test ids and three test files in one task. It is large for "one task per commit". Consider splitting at the build stage, or tell the implementer to commit it per file.
- `test-strategy.md` T-KBD-01 cites NFR-UX-01, which the task tags dropped because `spec.md` does not have it. Cite FR-015 or NFR-UX-04 there so the test and task ids agree.
- T112 sits in Phase 1 and T113 in Phase 10 out of number order. The Format line and Dependencies explain it, so this is fine, but the implementer must follow list order, not numeric order.

## Assumed defaults for the approver
| Item | Default |
|---|---|
| Task size (113 against 40) | A product owner decision held by the coordinator (H7). No build starts before it. Tasks are grouped by story so a split can be named. |
| SCR-F045-01 (CON-16 call cap, receipt id shown to Q4 roles only) | Restrictive choice, raised for spec re-approval at G4 (H8). |
| T113 waits for H4 (Spectral findings) | If H4 has not happened, T113 stays open and goes in the G5 pack. |

## Checked and found sound
- Tests come first in every phase, and each build task names the test task it satisfies. Refusals are paired with grants. Test tasks say what a caller observes.
- No task writes a human-owned file. The `contracts/` exception is named and bounded: additive, no change to any operation id, path, status code or property name.
- The answer-key isolation rule, the zero-count guard, synthetic-data-only and the fake-credential rule are stated.
- No new package, service, Graph scope or region. Changes needing a change request cite CR-F045-nn.
- Every id with no build task is listed with its carrier, and T110 covers the sandbox hand-off.
- Stale G3 for `test-strategy.md`, `change-requests.md`, `privacy-assessment.md`, `plan.md` and the contract is expected and listed for re-approval (H6).
