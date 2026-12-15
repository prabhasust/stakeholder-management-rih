# Implementation notes — F-022 Issues, positions and message library

Written at tasks feedback 1 to hold the notes that `tasks.md` may not carry. The implementer adds to it; T075 writes the
"How to read this change" section.

## Open items for the owner

### OI-F022-TASKS-01 — 85 tasks against a limit of 40

- **Fact**: `tasks.md` has **85** tasks (75 at the first G4 pack, plus T076 to T085 for the P21 pictures and comparison).
  The limit is 40.
- **Ruling applied** (coordinator, DLG-001, most restrictive): no story is split into a follow-up feature and no scope is
  dropped; moving scope is the owner's decision.
- **What was tried**: tasks that can merge without losing a requirement or the tests-first order were looked for. Almost
  none can. The feature changes 12 earlier-feature artifacts (CR-F022-01 to -12), adds 25 operations, three store
  actions and two tables. Constitution P10 and the AGENTS.md rule need a failing test task before each build task, so the
  work is mostly test and build pairs (about 30 pairs). Merging a pair breaks the order; merging unrelated tasks breaks
  "one task per commit" and "each task names its requirement ids, files and test". The hand-off and document tasks
  (T069, T071, T072, T075) could be joined, which saves at most 3 tasks and would renumber the rest, so it was not done.
- **Result**: the count cannot reach 40 without dropping scope. The full set is kept. **Owner decision needed**: accept 85,
  or choose which stories move to a follow-up feature.

### OI-F022-TASKS-02 — answer-key schema fields

The answer-key schema 1.1.0 has no field for a version number, a next review date or a service identity. T021 adds an
optional field for each through T002's route, and lists the contract file for re-approval at the code gate.
**PROPOSAL**: `expectedPage.currentVersionNumber`, `expectedPage.nextReviewDate`, `action.identity`.

### OI-F022-TASKS-03 — design-system viewports (closed at tasks feedback 2)

Tasks feedback 1 used 1280, 1024 and 375 px. `design/design-system.md` §11 names 1440 × 900 and 390 × 844, with 1024 × 768 as a
sanity pass. At tasks feedback 2 the coordinator ruled to use the design-system widths: **1440, 1024 and 390 px**. Changed in
`plan.md` (P21 screen list), `contracts/issues-positions-ui.md`, `test-strategy.md` (T-A11Y-01, T-PIC-01) and `tasks.md`
(the picture-task preamble, T065 and T085). Dark and contrast are now taken at 1440 and 390. There is no longer a difference to
record as a decision at T085.

### OI-F022-TASKS-04 — reading level

T065 checks each screen message with the Flesch-Kincaid grade formula (at most grade 8). The reading of whole screens stays a
manual G5 review item.

## How to read this change

(Written by T075.)

## Tasks feedback 2 — what changed

- Widths now 1440, 1024 and 390 (above). `plan.md` P21 row now says "pending G3 re-approval" for the screen list.
- T076 to T084: `[P]` removed (one shared spec file); each names its failing test `S1 pictures` to `S9 pictures`.
- T066 and T068: re-run the pictures and update the T085 table. T021: names the contract file and the route; says which T020
  tests wait for it.
- Also re-approval needed at G3 (changed again): `plan.md`, `contracts/issues-positions-ui.md`, `test-strategy.md`.
- OI-F022-TASKS-01 (85 tasks against 40) is left open for the owner; the count and scope are unchanged.

## Plan documents updated at tasks feedback 1 (for re-approval at G3)

- `plan.md` — Constitution Check against 1.6.0, P10 answer-key rule, P21 row, "P21 screen list".
- `contracts/issues-positions-ui.md` — re-checked against `design/design-system.md`.
- `test-strategy.md` — row T-PIC-01 (not on the G3 record's list).
