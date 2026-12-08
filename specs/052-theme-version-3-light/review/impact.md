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
