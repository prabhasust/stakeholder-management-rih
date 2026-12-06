# Stop note: F-014 converge, G5 not approved and implement not finished (G01)

**Blocked.**

- **Feature:** 014-stakeholder-register-and-organisation
- **Branch:** `sdd/F-014`
- **Stage:** converge (role B09)
- **Date:** 2026-12-05

## What I was doing

Running `/speckit-converge` for F-014 (non-interactive). The skill's governance checks come before the core step:
1. G4 check.
2. Confirm all G5 PRs for the feature are merged by humans.

## What blocked me

**Observed** in this session:

- `check_gate.py --feature F-014 --gate G4` → FAILED, only for G3 STALE on `plan.md` and `threat-model.md`. T002 told the implementer to edit both files, so this is the expected staleness (AGENTS.md "Stale approvals"). On its own it would not stop converge.
- `check_gate.py --feature F-014 --gate G5` → FAILED: `no approval record at governance/approvals/014-stakeholder-register-and-organisation/G5.yaml`. No G5 approval exists, so no G5 PR has been merged by a person. **This is the reason for the stop.**
- `governance/packs/014-stakeholder-register-and-organisation/G5-pack.md` opens with **Blocked**: 14 of 40 tasks done (T001–T014). `tasks.md` shows T015–T040 unticked.
- The implement stop `governance/stops/2026-12-05-014-seed-review.md` still holds: `governance/approvals/004-sign-in-with-entra/` has no `directory-review-GEN-012.yaml` (reviews exist only up to GEN-010). So `startSystem()` still refuses the seed, and T015–T040 cannot run.

The converge skill also says it "MUST run only after `/speckit-implement` has run on the current `tasks.md`". Implement stopped at T014. A convergence pass now would only list T015–T040 again as `missing`. Those tasks would duplicate existing tasks and add no information.

## Options

1. **Clear the implement blocker first** (recommended).
   - Review GEN-012 and write `directory-review-GEN-012.yaml`, as the earlier stop note asks.
   - Then resume `/speckit-implement` at T015 under G10.
   - After that, approve G5 and merge, then re-run converge.
   - Consequence: converge assesses the finished feature, and any tasks it appends are real gaps.
2. **Run converge anyway on the partial build.**
   - Needs a written human decision to waive the G5 precondition for this run.
   - Consequence: the Convergence phase would duplicate T015–T040 as `missing` tasks. It would also contradict the 40-task, one-CR-per-task rule in the G3 record.
3. **Descope F-014 to T001–T014.**
   - Needs a change request through G03 / replanning.
   - Consequence: spec, plan and tasks change, and that needs re-approval.

## Who decides

- Product owner / tech lead for the stage order and G5.
- Data owner for the F-004 directory review of GEN-012 (as in the earlier stop note).

## Branch state and last safe state

- No file other than this stop note was changed in this run. `tasks.md` was not touched.
- The working tree was clean at the start of this run.
- Last safe state: commit `7396a68` (`wip(F-014): snapshot at 19:26`).
- I did not run a build or tests in this run, so I make no claim about the build state beyond what the G5 pack records.
