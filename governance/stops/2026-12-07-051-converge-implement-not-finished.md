# Stop note: F-051 converge, build not finished and G5 not approved (G01)

**Blocked**

- **Feature:** 051-design-system-families-for, branch `sdd/F-051`
- **Stage:** converge (role B09)
- **Date:** 7 Dec 2026

## What I was doing

Running `/speckit-converge` (non-interactive, "report and append tasks as usual"). It first needs a passing G4 check and
every G5 PR for the feature merged by a person. The core step also needs implement to have finished the task list.

## What blocked me (Observed in this session)

- `check_gate.py --feature 051 --gate G4`: **passed**. `check_gate.py --baseline`: **passed**.
- `check_gate.py --feature 051 --gate G5`: **failed**, no approval record. There is no G5 pack either.
- `tasks.md` has 14 of 40 tasks ticked. Open: T010 to T015, T018, and T020 to T038 (26 tasks).
- Amendment A holds phase 1b and phase 2 until `review/owner-acceptance.md` records the product owner's acceptance of
  the first screen. That file does not exist.

I did not append a Convergence phase. Almost every gap it would find is already an open task, so it would list the same
work twice, go past the 40-task cap, and make G4 stale with new task text.

## State of the work (from the files; no build or test run here)

| Part | State |
|---|---|
| Phase 1a: pack, tokens, components, shell, screen list, stakeholder list and panel (T001 to T009, T016, T017, T019, T039, T040) | Ticked |
| T018, person page | Not ticked. The coordinator's seven review fixes are described as done in `evidence/phase1/defects.md` (R1 to R7); the code is uncommitted. Not checked by me |
| Sign-in, count read, Home (T010 to T015) | Not started, waiting for acceptance |
| Other screens and the proof (T020 to T038) | Not started, waiting for acceptance |
| 2 count-door tests in `tests/contract/families-contracts.test.ts` | Reported failing until T013 (`implementation-notes.md`) |

## To fix before the next converge

1. **Requirement ids are used twice in `spec.md`.** SC-019 and SC-020 each have two meanings (Amendment A or B, and
   "Success Criteria"). FR-063 is Amendment A's browser review, but T038 lists FR-063 as moved out. Traceability cannot
   tell them apart. The spec owner should renumber.
2. **Working tree.** Four tracked files under `test-results/` show as deleted. `implementation-notes.md` says browser
   runs empty that folder. Restore them before a commit.
3. Vitest and Playwright runs were active in this worktree while I looked, so the files may still be changing.

## Options

1. **Finish the build, then converge** (recommended).
   - Confirm T018 (run its tests and screenshot spec, then tick it).
   - The product owner looks at the stakeholder list, a selected row and the person page (`npm run start:local`), and
     records the result in `specs/051-design-system-families-for/review/owner-acceptance.md`.
   - Run implement for T010 to T015 and T020 to T038, take it through G5, then run converge.
2. **Converge on phase 1a only, now.** Needs a written human decision that waives the G5 and finished-build conditions
   for this run (G10). It would not support G6.
3. **Split the feature.** Ship the first screen alone and move the rest to a new feature. Needs a change request and
   re-approval.

## Who decides

The product owner for the screen acceptance (Amendment A). The tech lead or product owner for options 2 and 3.

## Branch state and last safe state

- This run wrote only this note. `tasks.md`, `spec.md`, `plan.md` and code are unchanged by it. No `uat.md` and no G6
  pack were written.
- Last commit: `41f285b` (`wip(F-051): snapshot at 12:15`), with later work uncommitted in the working tree.
