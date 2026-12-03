# Stop note: F-007 converge run before G5 is reviewed and merged

**Blocked.** Feature 007-document-store-connector, stage converge, branch `sdd/F-007`. Written under G01.

## What I was doing

Running `/speckit-converge` for F-007 (non-interactive run).

Governance step 1 (G4 check) passes under the AGENTS.md rule for stale approvals during implement and converge (**Observed**):
- `check_gate.py --feature 007 --gate G4` reports only `G3: STALE — plan.md changed after approval`.
- The `plan.md` changes are the ones approved tasks asked for: the spec hash line (T001, G3 approval note "Carry into tasks") and "DS-01 to DS-09" → "DS-01 to DS-10" at lines 14, 63 and 208 (G4 approval note, decision 3; recorded in `implementation-notes.md`). A person re-approves `plan.md` at the code gate.

## What blocked me

Converge governance step 2 requires all G5 PRs for the feature to be merged by humans. That is not true (**Observed**):

- `governance/approvals/007-document-store-connector/` holds G2, G3 and G4 only. There is no G5 decision.
- `governance/packs/007-document-store-connector/G5-pack.md` opens with **Needs input**. It says nothing is committed, pushed or merged. The last commit is `949e66d` (wip), and the implement work is still uncommitted in the worktree.
- `tasks.md` has 92 of 95 tasks ticked. T027, T068 and T092 are open on decisions only a person can make:
  - T027 waits on G02-F007-01 (SYS-010 drive layout).
  - T068 waits on OQ-F007-DCF (no contract carrier for kept metadata fields).
  - T092 waits on H-F007-01 (GEN-005 identity seed review record) and G02-F007-01.

The skill says: if any governance check fails, stop and do not run the core step. Converging now would also only restate those three open tasks under new IDs. I did not run the assessment. I changed no file except this note. `tasks.md` is unchanged, and I wrote no `uat.md` and no `G6-pack.md`: a G6 pack before G5 would claim evidence that has not been reviewed.

## Options

1. **Settle the three blockers, finish T027, T068 and T092 with `/speckit-implement`, then review the G5 pack and merge the G5 PR(s). Run `/speckit-converge` after that (recommended).**
2. Make a written decision that converge may run before G5 for this feature, as a status check. Findings would mostly repeat the three open tasks. The G6 pack would rest on unreviewed code. Not recommended.

**Decider:** the product owner (who also holds the tech lead role under WVR-001), with F-008's and F-048's owners for G02-F007-01 and the person named by F-004 for H-F007-01.

## State of the branch

- **Last safe state:** commit `949e66d`, plus the uncommitted implement work listed in the G5 pack section 1. None of it is mine.
- **Building:** not run in this session. The G5 pack records (**Observed** by the implement run, 2026-12-03) that `npm test` has 5 files failing (7 tests), all on the known blockers G02-F007-01 and H-F007-01, and that `start:local` fails on H-F007-01.

## To restart (G10)

1. Written decisions on G02-F007-01, OQ-F007-DCF and H-F007-01.
2. `/speckit-implement` for F-007.
3. A person reviews G5 and merges.
4. `/speckit-converge`.
