# Stop note: F-014 converge, G5 not approved (G01)

**Blocked.**

- **Feature:** 014-stakeholder-register-and-organisation
- **Branch:** `sdd/F-014`
- **Stage:** converge (role B09)
- **Date:** 2026-12-06

## What I was doing

Running `/speckit-converge` for F-014 (non-interactive). The skill first runs two governance checks: the G4 check, and confirming that people have merged every G5 PR for the feature.

## What changed since the earlier stop (`2026-12-06-014-converge-implement-in-progress.md`)

- **Resolved:** implement has finished its list. `tasks.md` now has all 40 tasks (T001 to T040) ticked and no open tasks (Observed: `grep` count 40 ticked, 0 open). The GEN-012 review record exists.
- **Still true:** nobody has approved G5.

## What blocked me (Observed in this session)

- `check_gate.py --feature F-014 --gate G4` failed only because G3 is STALE for `plan.md` and `threat-model.md`. T002 told the implementer to edit both, so this is the expected case and on its own would not stop converge.
- `check_gate.py --feature F-014 --gate G5` reports `no approval record at governance/approvals/014-stakeholder-register-and-organisation/G5.yaml`. **This is the reason for the stop.** No person has approved G5 and I found no evidence of a merged G5 PR. G5 is not covered by the stale-approval carve-out in AGENTS.md.
- The only G5 pack (`governance/packs/014-stakeholder-register-and-organisation/G5-pack.md`) is out of date. It reports 14 of 40 tasks and **Blocked**. It does not cover T015 to T040.
- The working tree has uncommitted output: `implementation-notes.md` (a "verification failure triage" section) and two files in `test-results/`.
- That triage section reports failing tests that need a person: F-009 GEN-009-R2 byte checks (F-009 owner), `f009-every-change-kind` and `f009-joiner` JNR-02, and `records-offline` timeouts (not diagnosed). It also notes that lint and type check were `not run` earlier because `node_modules/.bin` is missing. Source: that section, not re-run here.

I ran no build or tests in this run. I make no claim that the branch builds or passes.

## Options

1. **Review and approve G5, then converge** (recommended).
   - Regenerate the G5 pack for T001 to T040, resolve or accept the triage items, then a person approves G5 and merges.
   - Re-run converge. It assesses the whole built feature, so any appended tasks are real gaps.
2. **Run converge now, on a written human decision.**
   - A person records that the G5 precondition is waived for this run (G10).
   - Consequence: converge findings may overlap the unresolved test failures. Merge and G5 stay open.
3. **Descope or replan.** Needs a change request and re-approval.

## Who decides

The tech lead or product owner decides whether to approve G5 or waive it for converge. The F-009 owner decides the GEN-009-R2 test question.

## Branch state and last safe state

- This run wrote only this stop note. It did not touch `tasks.md`, `spec.md`, `plan.md`, code, `uat.md` or a G6 pack.
- `tasks.md` is byte-for-byte unchanged.
- Last safe state: commit `5fcf903` (`wip(F-014): snapshot at 16:43`).
