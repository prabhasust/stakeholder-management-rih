Ready for review

# G4 pack: F-052 Theme version 3, light slate theme on every screen (prepared by agent for human review)

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/052-theme-version-3-light/tasks.md` | `85c7568a2002a219cc7d553008a750aed743c3d6471a9f4a249f9960f950e086` |
| `specs/052-theme-version-3-light/traceability.md` | `84f386f065bf2ced2765d40dc495ceaab07d5c4b9796cc514da053eb9141797e` |
| `specs/052-theme-version-3-light/analysis.md` (copy: `governance/packs/052-theme-version-3-light/analysis-report.md`) | `d7d79480f05a314079327ece7446a48ad63e0103f7350530df269e1fc8d84dc8` |

Inputs, unchanged since their approval: `spec.md` `fef2170da7a6…`; `plan.md` `da6822c0957f…`;
`governance/approvals/052-theme-version-3-light/G3.yaml` `240e17c3d821…` (untracked in git on this branch).

**Not pinned by G3, but the tasks build from them** (analysis finding G1). The approver is asked to pin these at G4:

| File | SHA-256 |
|---|---|
| `test-strategy.md` | `8aa9481ab87fb17bf564f96c389d227b12b8611028a9e80bd9884eba8eb2e2a3` |
| `architecture/ADR-F052-01-version-3-theme-as-token-values.md` | `c3d34e271d155a0d3cd09d67ac76969b22f13b0ca37980b9f8cc8046b9e1bafd` |
| `architecture/ADR-F052-02-text-size-is-not-a-profile-setting.md` | `57d5ecf48a713f95792b3dfe16e4e19ba0856daf8b728c66a932c9e86934a8d2` |
| `architecture/CR-F052-01-token-profile-and-contrast-contracts.md` | `da97ec571317dd0e219ca098f3b99103efc136209c3e7a638dc6746e5850698e` |
| `architecture/CR-F052-02-ui-contracts-current-item-and-theme-text.md` | `b495e5e43245e4983a84a7a98418d4b8b4e98987965ffd4e22906b262cf50f88` |

## 2. Summary in five lines

1. 33 tasks, numbered as the plan's 33 rows. Phase 1 (T001 to T018) themes the shell, Home, the list with its panel and the person page.
2. **Stop after T018** for the coordinator's comparison with the target (FR-024). Phase 2 (T019 to T033) covers every other screen and the G5 evidence.
3. The screen list and `before.json` come before any style change; text-relative sizes are pinned and tints re-coloured before any token value changes.
4. Both points carried by G3 are in the tasks: OI-F052-04 option (a), and the selected timeline entry in body text.
5. No new dependency, door, service or speed run.

## 3. Trace coverage

`check_traceability.py --feature 052 --stage tasks`: **PASSED** (Observed). Requirements without tasks: none. Tasks without
ids: none. Ids not in the spec: none. FR-037, FR-038, FR-043, FR-044, FR-056, FR-057 and FR-063 in the report belong to
F-013 and F-051; `spec.md` cites them as sources.

## 4. Review results

`/speckit.analyze` ran on 8 Dec 2026 (`analysis.md`). **Critical Issues Count: 0**, High 0, Medium 2, Low 6 (C1 and C2 closed). Every requirement and every buildable success criterion has a task, and no task contradicts the plan or the constitution.

Two Medium findings need a decision at G4:

- **I1**: FR-020 and SC-004 ask for 6 pictures per screen. The plan gives the More panel only its 3 phone pictures, because the panel exists only under 768 px. Please record this exception as a decision.
- **G1**: G3 does not pin the ADR files, the CR files or `test-strategy.md`. Please pin them using the hashes in §1.

The open Low findings (A1, F1 to F4, U1) can be handled during the build and recorded in `implementation-notes.md`.

Independent review pass 1 (`reviews/tasks-review.md`) found 2 blocking and 7 smaller points. All are answered under tasks feedback 1 (§6). Pass 2 confirmed those fixes and found 1 new blocking point (N1), answered under tasks feedback 2 (§6). No third review pass has been made yet.

## 5. Choices the task list adds to the plan, and open items

**Proposals (the plan does not name them)**:
- npm scripts for the layout, screenshot and name-check runs (`package.json`; no new package), because inline environment variables and `npx` may be refused in unattended runs.
- New test files: `tests/unit/compare-layout.test.ts`, `check-evidence-names.test.ts`, `theme-v3-design-document.test.ts`, so that each script and the design document edit has a failing test first.
- A release note, `docs/release-notes/f052.md` (T032), which the plan does not list (analysis F3).
- Merged look assertions are updated by the task that breaks them (mostly phase 1), not all at plan task 27, so the phase-1 run is meaningful. T027 checks the whole list.
- Tasks are ordered by dependency with a story label on each, not grouped into one phase per story.

**Open items**: OI-F052-01 (baseline change note, product owner, G7). OI-F052-03 (screens merged before G5, coordinator,
G5; handled in T029). The base branch `chore/sdd-factory-setup` is one commit ahead of this branch: `1ca4c2e8`, which extends DLG-001 to 11 Dec and changes only `governance/decisions/agent-delegation.yaml`. It adds no screen, so OI-F052-03 is not triggered (Observed at analyze, analysis F4).

**Risk**: if a screen reaches the base before G5, its "before" measurement on the rebased base may not be possible inside the
worktree; T029 then stops and asks the coordinator.

## 6. Changes since last approval

No G4 approval exists yet. Changes under tasks feedback 1 (8 Dec 2026), still 33 tasks:

- **B1**: the risk grid and the progress track now read the new colour roles, with a failing test first (T011, T016, T017).
- **B2**: every FR-003 row on the base is asserted, colour included, and so are the bottom bar and sidebar colours (T014, T016, T017).
- **Smaller points**: sidebar focus-ring assertion (T015, T025, CR-F052-01 D); V3 checks under the second brand (T026); refusal of bad values in the five new colours (T010); compact-density layout capture (T003, T029); cast check over `target.html` (T030); secondary button (T016); breakpoints (T028).
- **Found at the author's self-check**: `design-polish.spec.ts` expects the current item at weight 700, and no task or CR row named it (T016, CR-F052-01 D). `design-shell-theme.spec.ts` expects a serif title, now named in T014.
- **Differs from G3-approved text**: research R-06 and data model §6 describe a comfortable-only capture (`review/impact.md`).

Change under tasks feedback 2 (8 Dec 2026), T016 and T017 only:

- **N1**: the risk count keeps its own base line box, in a new measure `--line-box-risk-count`. T016 reads it from the planted grid, with the cell's base text size restored because T011 has already changed it, and asserts it.
- **Differs from G3-approved text**: the risk grid row of `theme-v3-ui.md` §2 names `--line-box-number`, and data model §3 does not list the new measure (`review/impact.md`).

## 7. Agent self-check

- G3 checked before and after writing: **GATE CHECK PASSED** (Observed). The before-tasks hook's check is that same command.
- The tasks list of `prompts/author-self-check.md` was applied.
- After tasks feedback 1: `check_traceability.py --feature 052 --stage tasks` **PASSED**, 33 tasks (Observed). The gate check was not re-run, as `prompts/apply-feedback.md` says.
- After tasks feedback 2: `check_traceability.py --feature 052 --stage tasks` **PASSED** (Observed); `analysis.md` still holds.
- `setup-tasks.sh` was not run (no permission); paths and templates were read by hand.
- No human-owned file edited. No application code changed. No tests, build or lint run: this stage writes documents only.
- No stop event. No injection suspect.

## 8. Recommendation (the agent's, not a decision)

Approve G4. In the approval, record the More panel exception (I1) and pin the five files listed in §1 (G1). After that, `/speckit-implement` may start.
