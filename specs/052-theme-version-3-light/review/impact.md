# Impact of spec feedback 1 on downstream artifacts: F-052

No plan, data model, contracts, checklists for the plan, or tasks exist yet, so none is invalidated. The next stages must
carry these:

| Where | What it must carry |
|---|---|
| Plan | ADR and G3 change request for `specs/010-web-app-shell/contracts/design-tokens.schema.json` and `environment-profile.schema.json` (FR-027, the new heading colour role), and the test changes of FR-017 |
| Plan | How one theme gives different colour mappings where FR-010 needs it (the warm bar keeps today's colour in the contrast set) |
| Plan | Version 3 target on the `#F2F6FC` canvas, with the bottom bar at 390 (FR-016); the G3 pack shows the canvas departure and the 16 px phone inputs (FR-026) |
| Plan, tasks | Bring `design/design-system.md` sections 1, 3, 4, 5, 6, 8, 9, 10, 12 and 13 to version 3 (FR-016) |
| Tasks | Layout comparison as F-052 evidence against `0f299759`, not a standing test (FR-021); version 2 value check as a standing test (FR-007) |
| Tasks | No dedicated speed run; no existing test skipped (FR-023) |

## Impact of plan feedback 1 (8 Dec 2026)

No tasks exist yet, so none is invalidated.

| Where | What it must carry |
|---|---|
| Tasks | The 33 planned tasks in `plan.md`'s order: screen list, then `before.json`, then size pins, then re-colouring, then tokens and the contrast report |
| `spec.md`, `clarifications-pending.md` (not edited at the plan gate) | FR-010 and Q6 still say "assumed - pending review"; the coordinator accepted the default (`checklists/open-items.md`, OI-F052-02) |
| G3 pack | New hashes for the edited files and the re-drawn target (panel 4b) |
| Independent review | Pass 1 is answered; `reviews/plan-review.md` is left as written |

## Impact of tasks feedback 1 (8 Dec 2026)

Still 33 tasks. No task is added, removed or reordered.

| Where | What changed or differs |
|---|---|
| `architecture/CR-F052-01` D (not pinned by G3) | Two rows added: `design-accessibility.spec.ts` (sidebar focus ring) and `design-polish.spec.ts` (current item weight, found at the author's self-check) |
| `research.md` R-06, `data-model.md` §6 (G3 approved, not edited) | They describe a comfortable-density capture only. T003 and T029 also capture the list, record and form screens in compact, and each record names its `density` |
| `analysis.md`, its pack copy, the G4 pack | Findings C1 and C2 are closed; hashes updated |
| `reviews/tasks-review.md` | Pass 1 is answered; the file is left as written |

## Impact of tasks feedback 2 (8 Dec 2026)

Only T016 and T017 change. Still 33 tasks; trace ids and order are unchanged.

| Where | What differs |
|---|---|
| `contracts/theme-v3-ui.md` §2 (G3 approved, not edited) | The risk grid row names `--line-box-number`. The tasks use `--line-box-risk-count`, as the note under that table allows |
| `data-model.md` §3 (G3 approved, not edited) | It does not list `--line-box-risk-count` |
| `analysis.md` | Re-checked: it still holds, with no edit |
| G4 pack | New `tasks.md` hash and a line for this change |
| `reviews/tasks-review.md` | Pass 2 is answered; the file is left as written |

## Impact of convergence feedback 1 (8 Dec 2026)

T019 to T033 are built. No approved document changes. These differ from what is written, or wait for a person:

| Where | What differs or waits |
|---|---|
| T029, T030, T031, T033 (not ticked) | `chore/sdd-factory-setup` holds F-023 (risk screens, Home card) and F-041. It is not merged: the merge needs a person's approval. `risks.css` uses `--font-weight-strong`, which must become medium at the merge |
| T029 ("0 differences"), `evidence/layout/triage.md` | 230 failing differences are left; the coordinator decides on each group. The comparison script is unchanged |
| `contracts/theme-v3-ui.md` §3.3 (G3 approved, not edited) | It names `color.text.heading` for the current item of the bottom bar. The build uses the current item's own text colour, the same value in light and dark and black on the contrast set's yellow, so the checked contrast pair holds |
| `contracts/theme-v3-ui.md` §6 (V3-B) | The sidebar's current item is required only where the sidebar has a link to the page shown (a refused page has none) |
| `design/design-system.md` | The app also changes the detail panel at 1279 px (`register.css`). T028 allows the document to name only 768 and 1200, so the panel is described without a number |
| `data-model.md` §3 (G3 approved, not edited) | It does not list `--size-privacy-notice` and `--size-remove-confirm`, added to keep two widths |
| Phone top bar and command palette | Two layout matters as before F-052, left as follow-ups (`evidence/after/side-by-side.md` B and C) |
| One task per commit | Not kept: the workflow takes snapshot commits and `prompts/apply-feedback.md` says not to commit. `implementation-notes.md` lists the files of each task |

## Impact of convergence feedback 2 (8 Dec 2026)

T029, T030, T031 and T033 are ticked. This closes the first two rows above. No approved document is edited.

| Where | What differs (Reviewer note) |
|---|---|
| `spec.md` FR-002 table and FR-007, `contracts/theme-v3-ui.md` §2 (risk grid row) | They give counts on a meaning band the band ink. F-023's matrix is tinted, not banded, so its words take the tint text colours, which the report checks. The counts keep 20 px and 500 |
| `data-model.md` §2 and §4, `spec.md` FR-018 | `component.band.ink` and `component.band.ink.risk` and their three pairs are removed. The semantic colours stay in the token and profile contracts (CR-F052-01) and are listed as not drawn. Removing them from the contracts would be a new change request; recommendation: leave them |
| `data-model.md` §3 | `--line-box-risk-count` is 29.4px (F-023's count), not 58.8px |
| `tasks.md` T016, T017 (ticked, unchanged) | They describe the three-band grid that no longer exists |
| `scripts/run-e2e-with-profile.ts` (shared test harness, not in a task's file list) | Profile runs now use the settings ports. Without this, no one can sign in during `test:e2e:second-brand` since the base merge |
| `evidence/after/` | Six `shell-not-ready-risks-*` pictures are out of date and could not be deleted in this run |
| One task per commit | Asked for by the feedback, not kept: `git commit` was refused, and a snapshot job commits during the run |
