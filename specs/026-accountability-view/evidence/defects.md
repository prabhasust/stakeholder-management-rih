# F-026 screen review (T056)

Reviewed 10 December 2026 by the builder, from the pictures in `screens/` (synthetic data, pack 2.17.0), against
`design/design-system.md` (theme version 3, section 0; section 9 list pattern) and F-021's board pictures. This is the
builder's own review, not an independent one: the product owner judges the screens.

Pictures are named `<screen or state>-<set>-<width>.png`. To take them again, with the local system's browser set-up of
`tests/e2e/playwright.config.ts`:

```
ACCOUNTABILITY_SHOTS=take npx playwright test --config tests/e2e/playwright.config.ts accountability-screenshots
```

Without `ACCOUNTABILITY_SHOTS=take` every picture test is skipped, so a normal run writes nothing.

## What was taken (29 pictures, UI-08)

| Screen or state | Sizes | Sets |
|---|---|---|
| `list-default` (S-1, engager, stakeholder S1) | 1440, 1024, 390 | light, dark, contrast |
| `board-default` (S-2, Closed column note) | 1440, 1024, 390 | light, dark, contrast |
| `list-nothing-matches`, `list-filter-dropped`, `list-store-busy` | 1440, 390 | light |
| `board-open-and-closed`, `board-show-all` | 1440, 390 | light |
| `board-table-open` (S-3, `column=open`) | 1440 | light |

The six pictures FR-013 names are `list-default-*-1440.png` and `board-default-*-1440.png` in light, dark and contrast.

## Found and fixed

Each fix has a browser check in `tests/e2e/accountability-layout.spec.ts` that failed first.

| # | What was wrong | Fix |
|---|---|---|
| 1 | On the board, each card was drawn as a frame inside a frame: F-021's `Board` frames a card, and the card drew the shared `Card` inside it | The card draws the shared type strip (`KindLabel`, now exported from `Card.tsx`, which `Card` itself uses) inside the board's own frame |
| 2 | At 1024 wide the type word broke into one letter a line ("C o m m i t m e n t"); at 1440 it broke into "Commitmen t" | Fix 1 gives the strip room, and `.kind-chip` no longer wraps (`theme-components.css`): it is one word |
| 3 | A board card's status pill stretched across the whole card | Status and sensitivity sit in one line of marks, as in a row |
| 4 | The stakeholder search sat 30 px higher than the owner, role and status pickers beside it, with a larger label | In a toolbar the search drops its dialog spacing and takes a picker's label size (`.toolbar > .risk-field`, `risks.css`); no dialog is a toolbar, so dialogs are unchanged |

## Recorded, not changed

| # | What is seen | Why it stays |
|---|---|---|
| 5 | Many owners read "Hub user" | The local system names an internal person only after its directory sync, which that person's sign-in sets off. F-021's board pictures show the same. Not an F-026 matter |
| 6 | On a phone (390) the list's table is wider than the screen and scrolls inside its card | The register pattern: a narrow screen scrolls the table inside its card, never the page (`register.css`, F-018 feedback) |
| 7 | On the board, "Show as table" is a full-width button above the columns | The way to the board's table that UI-04 asks for; the owner may want it smaller |
| 8 | On a board card the gap between the type strip and the title is wider than between the other parts | The strip keeps its own margin as on every card of a kind; left as the shared pattern |
| 9 | The board's table (`column=open`) still says "All open items" in the applied-filter line | The status filter is unchanged; the column is named in the table's heading ("Open, 96 items") |
