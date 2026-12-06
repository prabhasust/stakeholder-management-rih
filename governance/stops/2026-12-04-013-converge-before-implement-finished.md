# Stop note: F-013 converge run before implement has finished

**Blocked.** Feature 013-record-screens-framework, stage converge, branch `sdd/F-013`. Written under G01 by the converge run (role B09) on 2026-12-04.

## What I was doing

I was running `/speckit-converge` for F-013. The G4 gate check passed (**Observed**: `GATE CHECK PASSED`, waiver WVR-001 noted).

## What blocked me

Converge governance step 2 requires every G5 PR for the feature to be merged by a person. The skill also requires `/speckit-implement` to have finished on the current `tasks.md`. Neither is true (**Observed**):

- `specs/013-record-screens-framework/tasks.md` has 13 tasks ticked (T001 to T008, T014, T020 to T023) and 24 unticked (T009 to T013, T015 to T019, T024 to T037).
- There is no `governance/packs/013-record-screens-framework/G5-pack.md` and no G5 approval in `governance/approvals/013-record-screens-framework/`.
- The implement stop `governance/stops/2026-12-04-013-implement-gen-010-review.md` is still open. `governance/approvals/004-sign-in-with-entra/directory-review-GEN-010.yaml` does not exist, and I found no written G10 restart decision. That note blocks T009 to T019, T024 to T031 and T034.

If I appended a Convergence phase now, it would only repeat 24 tasks that are already in `tasks.md`, under new IDs. I did not do that. I changed no file except this note. `tasks.md` is unchanged. I did not write `uat.md` or `G6-pack.md`, because a G6 pack for an unbuilt feature would claim evidence that does not exist.

## Options

| Option | Consequence |
|---|---|
| A (recommended). Close the GEN-010 stop with its option A: the synthetic-data owner writes `directory-review-GEN-010.yaml`, and the F-005 and F-006 owners accept the CR for the 2.4.0 pins, T-DM-13 and T-MCK-02. Then restart `/speckit-implement` at T009 under G10, review and merge the G5 PRs, and then run `/speckit-converge`. | Converge runs on a finished feature, and its findings are real gaps. |
| B. Run converge now anyway as a status check. | Every finding would be `missing` and would repeat an existing task. The G6 pack would have no evidence. Not recommended. |

**Who decides:** the tech lead (product owner under WVR-001) for the order of stages. The owners named in the GEN-010 stop note decide that note.

## State of the branch

- **Last safe state:** `9d635e9`, plus uncommitted edits to `governance/stops/2026-12-04-013-implement-gen-010-review.md` and `specs/013-record-screens-framework/implementation-notes.md`. Those edits came from the implement run, not from me.
- **Checks:** not run in this converge run (build, test, lint, typecheck, scan). The implement stop note records the latest Observed results.

## To restart (G10)

Write a human decision on the GEN-010 stop, run `/speckit-implement` for F-013 from T009, review and merge G5, then run `/speckit-converge`.
