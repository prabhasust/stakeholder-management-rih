# Stop note (G01): converge run before implement finished

**Blocked.**

- **Feature / stage:** F-027, converge (B09).
- **Checked (Observed, 2026-12-10):**
  - `check_gate.py --feature 027 --gate G4`: PASSED.
  - Governance step 2 (all G5 PRs merged): FAILS. `governance/packs/027-dashboards-and-role-based/` holds G2, G3, G4 and the analysis report only. There is no G5 pack and no merged PR.
  - `tasks.md`: 12 of 71 tasks ticked. Phases 5 to 12 are not started. T002 and T013 are unticked.
- **Why converge stops:** converge runs only after implement has run on the current `tasks.md`. Implement stopped after T015 on its own G01 note (`specs/027-dashboards-and-role-based/implementation-notes.md`, "STOP NOTE (G01)"). That cause is still true: `directory-review-GEN-022.yaml` and `change-records-review-GEN-009-R12.yaml` do not exist under `governance/approvals/`. Every unticked task is already in `tasks.md`, so a Convergence phase would only duplicate them. I appended nothing and `tasks.md` is unchanged.
- **Options:**
  1. A person writes the two review records (hashes are in the implement stop note). Then implement re-runs from T016 to T069, then G5, then converge. Recommended.
  2. Run converge now anyway. It would list nearly all of the spec as `missing` and add no information.
- **Decides:** the tech lead, or whoever owns the seed review records.
- **Last safe state:** commit `4d45c2880f` (wip snapshot 07:11). The build is not clean: started-system tests fail with "The seed GEN-022 has no review record yet".
