# Stop note: F-014 converge, implement still running and G5 not approved (G01)

**Blocked.**

- **Feature:** 014-stakeholder-register-and-organisation
- **Branch:** `sdd/F-014`
- **Stage:** converge (role B09)
- **Date:** 2026-12-06

## What I was doing

Running `/speckit-converge` for F-014 (non-interactive). Before the core step, the skill runs two governance checks:
1. The G4 check.
2. Confirm that people have merged every G5 PR for the feature.

## What has changed since the stop of 2026-12-05

The earlier stop note was `2026-12-05-014-converge-before-g5.md`. I re-checked it against the repository now (AGENTS.md: a stop note is history):

- **Resolved.** The GEN-012 review is in place: `governance/approvals/004-sign-in-with-entra/directory-review-GEN-012.yaml` (commit `7beb4a1`). The implement stage has resumed.
- **Still true.** Implement is not finished and G5 is not approved. Details below.

## What blocked me (Observed in this session)

- `check_gate.py --feature 014 --gate G4` failed only because G3 is STALE for `plan.md` and `threat-model.md`. T002 told the implementer to edit both files, so this is the expected staleness. On its own it would not stop converge.
- `check_gate.py --feature 014 --gate G5` reports `no approval record at governance/approvals/014-stakeholder-register-and-organisation/G5.yaml`. No person has approved G5 or merged a G5 PR. **This is the reason for the stop.**
- `tasks.md` has T001 to T015 ticked and T016 to T040 open.
- The latest commits are builder snapshots: `566ad11 wip(F-014): snapshot at 12:27 (builder running)`.
- The working tree has uncommitted builder output: `implementation-notes.md` and `test-results/` files for T015 and T016. The builder appears to be working on T016 right now.

The converge skill says it "MUST run only after `/speckit-implement` has run on the current `tasks.md`". If I ran a convergence pass now, it would list T016 to T040 again as `missing`. Those tasks would duplicate open tasks and tell nobody anything new. A G6 pack and `uat.md` written now would describe a feature that is only 15 of 40 tasks built.

## Options

1. **Let implement finish, then converge** (recommended).
   - The builder completes T016 to T040.
   - A person reviews and approves G5, and merges.
   - Then run converge again.
   - Consequence: converge assesses the whole feature, and any tasks it appends are real gaps. Nothing is lost, because no other step is waiting on this converge run.
2. **Run converge anyway on the partial build.**
   - Needs a written human decision that waives the G5 precondition for this run.
   - Consequence: the Convergence phase would duplicate T016 to T040.
3. **Descope F-014.**
   - Needs a change request (G03 / replanning) and re-approval of the spec, plan and tasks.

## Who decides

- The product owner or tech lead decides the stage order and approves G5.

## Branch state and last safe state

- This run changed one file: this stop note. It did not touch `tasks.md`, `spec.md`, `plan.md` or any code.
- It did not touch the builder's uncommitted files.
- I did not run a build or tests in this run, so I make no claim about whether the branch builds.
- Last safe state: commit `566ad11` (`wip(F-014): snapshot at 12:27`).
