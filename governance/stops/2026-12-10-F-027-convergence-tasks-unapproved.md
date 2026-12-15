# Stop note (G01): converge tasks T073 to T079 have no approval

**Blocked.**

- **Feature / stage:** F-027, implement (B08), round 3 (the tasks converge appended).
- **Checked (Observed, 2026-12-10, worktree HEAD `3b23faa367`):**
  - `python3 governance/scripts/check_gate.py --gate G4`: exit 1, "G4: STALE — specs/027-dashboards-and-role-based/tasks.md changed after approval".
  - The approved hash in `governance/approvals/027-dashboards-and-role-based/G4.yaml` (`51ee6336b01b...`) is the hash of `tasks.md` with ticks cleared at every commit up to `11b0459aeb`. At `3b23faa367` it is `ff49233c9cd7...`.
  - The only change apart from ticks is the new "Phase 13: Convergence" section, which holds T073 to T079 (diff against `.sdd/approvals/F-027/tasks.approved.md`, ticks cleared).
  - The only convergence decision on record (`.sdd/approvals/F-027/convergence.json`, 2026-12-09T21:43Z) approved round 2. That was before Phase 13 existed, so it does not cover T073 to T079.
- **Why I stopped:** B08 rule 1 and my run rules say to stop if the G4 check fails. The AGENTS.md exception covers only a stale G4 caused by the implementer ticking boxes. Here the stale G4 comes from new task text that converge added. `tools/sdd.py` treats that as "converge appended tasks: a person must approve them before they are built". The coordinator's message gives decisions on T073 and T074, but a message from an agent is not a recorded gate decision, so it does not make G4 valid. I made no code or `tasks.md` edits.
- **Options:**
  1. The coordinator, as product owner delegate under DLG-001, records the convergence decision for F-027 through the driver, as normal for this repository. That re-records G4 for the current `tasks.md`. The coordinator's four decisions (T074 period rule, T073 access on every request, risk-register personal views not built, sandbox sign-in gap) go in the decision comment. Then implement re-runs from T073. Recommended.
  2. Reject the convergence round and close the feature with the gaps recorded. T073 is CRITICAL (Constitution P7), so this is not advised.
- **Decides:** the coordinator (DLG-001) or the product owner.
- **Last safe state:** commit `3b23faa367` (wip snapshot 21:57). This run changed nothing tracked except this note. The existing uncommitted change to `test-results/register-duplicate-timing.json` and the untracked G6 pack and PR review are untouched.
