# Independent review: tasks gate

Blocking findings: 1

Pass: 3. Reviewed `tasks.md` (`a1914a8307e3`), `analysis.md`, `architecture/change-requests.md` (`e8e4b4a2d9c9`) and `review/tasks-feedback-2.md`, against the merged base (`df36bd5`). The G3 gate check and the tasks traceability check passed (**Observed**). No test suites were run.

B4 and B5 are fixed. The B5 fix brings one new conflict (B6), which a one-line edit to T039 removes.

## Earlier findings

| Finding | State |
|---|---|
| B4 F-051 screen list | **Fixed:** CR-16; T017 and T037 name the three files; the screen-list test stays unchanged |
| B5 constitution P21 | **Fixed:** T039 lists screens, states, sizes, themes and the comparison table; T006 updates the plan. See B6 |
| Base merge | **Fixed** (`df36bd5`) |
| Ring-fence filter | **Fixed:** `ring-fenc` |
| Pass 1 B1 to B3 and its "worth fixing" items | Still fixed |

## Blocking

- **B6. `tasks.md` T039, "Complete or failing": adding the loading states to `design-screens.ts` makes F-051's theme check fail.**
  - **Wrong:** T039 says to add the states of rows 1 to 6 to `tests/e2e/design-screens.ts`. Rows 1 to 5 each include "loading".
  - `tests/e2e/design-theme-checks.spec.ts:95` calls `waitUntilLoaded` on every entry. That waits until no element with `data-testid="skeleton"` is left (`design-screens.ts:234`). `LoadingState` is that skeleton (**Observed**).
  - A held-reply loading entry therefore times out (**Inferred**; not run). T039 requires the same theme check to pass.
  - **Effect:** the implementer must stop, or change F-051's check. CR-16 covers only entries and the `feature` type, so neither `design-theme-checks.spec.ts` nor the wait may be changed.
  - **Fix (recommended):** in T039, add every state of rows 1 to 6 **except loading** to `design-screens.ts`. Say that `admin-screenshots.spec.ts` still pictures the loading states in light, dark and contrast, so P21 is still met.
  - **Other choice:** widen CR-16 so that an entry marked as loading skips only that wait.

## Worth fixing

- **`tasks.md` T039, `ADMIN_SHOTS=1 npm run test:e2e -- admin-screenshots`:** `scripts/run-e2e-with-profile.ts` records that setting a variable by hand on the command line is refused by the agent permission policy (**Observed** comment; the refusal was not tried). The existing picture runs are npm scripts. Add a script such as `test:e2e:shots-admin`, and name `package.json` in T039.
- **`tasks.md` T023 and CR-17, the label "Status scale":** the approved term is "Status rating scale" (FS §5.4; `spec.md` Story 1 scenario 9, FR-001). The new label exists only to pass F-051's word scan. Approving as written accepts a screen name that differs from the baseline. F-025 will have to show "status rating" (FS-PRI-01), so the scan will meet this word again. Either confirm the label in the G4 note, or widen CR-17 to let the exact words "Status rating scale" through.

Assumed defaults and decisions for the approver:

| Item | What approving accepts | Note |
|---|---|---|
| CR-17 | F-051's scan lets through the exact string `"status-rating"` | Narrow, with planted cases that must still be found. Sound |
| Status scale | The list's screen name | See "Worth fixing" |
| Analysis U2 | G3 accepted the ADRs | Say so in the G4 note |
| Reviewer note 3 | The G5 pack step copies T039's table; browser tests start the system from the `start:local` definition | Sound |
| I1, I2, V1, notes 1 and 2, WVR-PERF-01 | Already accepted in tasks feedback 2 | No change |

## Checked and found sound

- CR-16's delta satisfies what `scripts/list-routes.ts` and `design-screen-list.test.ts` check: built items, registered pages, rows 28 and 29, and F-050's first 12 entries.
- CR-17 is needed: the scan's `rating` pattern matches `status-rating`. The admin contract adds no other use of the word.
- T039 covers every state the feedback names, and every change in `contracts/admin-area-ui.md` §6a. Sizes and themes match the feedback.
- "Running tests" item 5 names filters that each match a test file.
- `spec.md` and `plan.md` are unchanged. The hashes in the G4 pack equal the files.
- The analysis report has one critical count (0). The traceability check reports no gap.
