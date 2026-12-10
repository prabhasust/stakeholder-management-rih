# Independent review: tasks gate

Blocking findings: 0

Pass: 4. Reviewed the uncommitted change to `tasks.md` (4 lines: T004, T006, T039, T040), `implementation-notes.md` and `review/tasks-feedback-3.md`. The G3 gate check and the tasks traceability check passed (**Observed**). No test suites were run.

## Earlier findings

| Finding | State |
|---|---|
| B6 T039 loading states fail F-051's theme check | **Fixed:** T039 now adds every state of rows 1 to 6 except loading to `design-screens.ts`, says CR-16 is not widened and `design-theme-checks.spec.ts` is unchanged, and says `admin-screenshots.spec.ts` still pictures loading in light, dark and contrast (P21) |
| Worth fixing: `ADMIN_SHOTS=1` set by hand on the command line | **Not fixed.** The feedback told the author to change nothing else, so this is accepted. Other picture runs in `package.json` are npm scripts (for example `test:e2e:shots-risks`). Consider `test:e2e:shots-admin` at build time |
| Worth fixing: "Status scale" label against approved term "Status rating scale" | **Not fixed**, unchanged. Confirm the label in the G4 note |
| B1 to B5, base merge | Still fixed |

## What the base merge changed
- T004, T040(b): "architecture §15" became "§22". **Observed:** `docs/architecture/architecture.md:5367` is "22. F-034 Administration"; §15 is now F-016 (line 3209) and F-023 (line 3935). Correct.
- T006 now says to change the plan's "architecture §15" references to §22. **Observed:** `plan.md` lines 132, 145 and 411 to 418 still say §15, which matches the notes. S-numbers (S1 to S10) sit under §22, so the sequence labels stay valid.
- `implementation-notes.md` lists each change. No other task text changed (diff is 4 lines).

## Blocking
None.

## Worth fixing
- **`tasks.md` T039, `ADMIN_SHOTS=1 npm run test:e2e -- admin-screenshots`:** not fixed since pass 3. If the agent policy refuses a variable set by hand, the picture run cannot be done by the build agent. Add a `package.json` script and name `package.json` in T039's file list.
- **T023 / CR-17 label "Status scale":** the baseline term is "Status rating scale" (see pass 3). Confirm it when approving.

Assumed defaults and decisions for the approver: as in pass 3 (CR-17, "Status scale" label, analysis U2 that G3 accepted the ADRs, the G5 pack step copying T039's table). Nothing new.

## Checked and found sound
- T039's loading exclusion is consistent with the theme check's skeleton wait (pass 3, **Observed**), and P21 still covers loading through the screenshots spec.
- The tasks, spec and plan hashes were not changed by this round; only task text and the notes file changed.
- Traceability reports no gap.
