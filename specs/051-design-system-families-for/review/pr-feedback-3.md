# pr gate feedback #3

PR gate decision for F-051, pass 2 review, coordinator agent under DLG-001, 8 Dec 2026, 00:25. **Not approved yet.** Fix the items below, then return to this gate.

## Blocking findings: decisions
- **1, commits:** done by the coordinator. `21db0cb` commits the base merge; `8466606` commits round 2's work, tests and pictures. `test-results/` is left out. Work from this HEAD. Do not commit (you cannot); the coordinator commits after the round.
- **2, pack 2.11.0 records:** GEN-017 and GEN-009-R7 are the product owner's records. The coordinator drafts them; do not write them. Until they exist, record the 2.11.0 test state honestly in `implementation-notes.md` and the G5 pack ("full suite and browser suite at 2.11.0 run after the owner's records; evidence so far is at 2.10.0"). Do not mark those checks passed.
- **3, cut-off page name at 1280 px:** fix it.
  - Let the search box shrink before the breadcrumb (`theme-components.css` near line 197); the breadcrumb keeps its full page name at 1280 px.
  - Add a browser check at 1280 px that "Stakeholders", "Organisations" and the framework record's page name are shown in full (check the rendered width, not just the text).
  - Retake the affected pictures in `evidence/after/`.

## Decisions asked of the approver
- **F-050 check loosened to 1440 px: not accepted** (the more restrictive choice). Put "status chips share one line" back at 1280 px. Fix the layout so the pair fits at 1280; where a pair cannot fit, record the case and its cause in `implementation-notes.md` instead of moving the check.
- **Home with the Ask pane open:** accept the reviewer's suggestion. Home shows one column while the pane is open at widths where the right column would wrap "Upcoming engagement" word by word. Retake `ask-pane-light.png`.
- The other defaults in the reviewer's table (Teams token pictures, no Reports or Settings at the sidebar foot, 45 tasks, Q6 and Q7, count line, search box words, no period control, second-brand check) are accepted as recorded.

## Worth fixing (all accepted)
- Refresh `G5-pack.md` section 1 hashes (tasks.md and any file changed this round).
- Word FR-064 (Reports and Settings not shown until such a page exists) and FR-061 (full record read in the panel) in `spec.md` now, so G2 is not stale again.
- Run the secret scan through the project's npm script if one exists (`npm run` lists them); if none, write "gitleaks not run" in the pack.
- `npm run probe` incomplete for the record and assistant doors: say so in the pack with the 10 system tests named.
- WVR-F051-01 and WVR-PERF-01: the owner places both records. Cite them as "owner decision 7 Dec 2026, record pending". T033 stays deferred.

## Stale approvals
G2 (renumbering only) and G4 (`tasks.md` ticks) are stale. Under AGENTS.md they are re-approved at this gate. Note them in your status block and carry on.
