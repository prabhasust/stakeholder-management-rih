# F-033 pictures compared with design/design-system.md (T098, TS-38)

Observed by looking at the pictures taken by `npm run test:e2e:shots-migration` (246 pictures: 41 screens and states × light, dark and contrast × 1440 and 390 px). Every screen has a row. "none" means the picture matches the design system's colours, type, spacing, buttons and chips in all three sets. A difference is described and is not fixed in this round; it is for the product owner to accept or send back. Each picture is a screen the migration specs reach through the real web app, so the shell around it (menu, header, footer) is F-010's.

Differences seen in more than one picture:

- **D1** The page title and the first heading repeat each other on UI-01, UI-03, UI-07 and UI-08 ("Migration review" twice; "Knowledge session" over the session title is fine). Minor.
- **D2** UI-04: an exception card lists its fields as a bare definition list (default bullet and indents), not the design system's card layout. The words and buttons are right and keyboard reachable.
- **D3** UI-08: "Attach the transcript" is the browser's own file control, not the design system's field. "Add records yourself" repeats the end of the line above it.
- **D4** At 390 px the whole-page pictures show the fixed bottom bar part-way down the page. This is how a full-page capture draws a fixed bar, not a fault of the screen.
- **D5** At 390 px a dialog opens against the top edge and covers the header. The dialog is the shared one of the shell, not F-033's.

| Screen | Compared | Differences |
|---|---|---|
| ui01-loaded | yes | D1 |
| ui01-loading | yes | D1 |
| ui01-empty | yes | D1 |
| ui01-error | yes | D1 |
| ui02-dialog | yes | D5 |
| ui02-staging | yes | D5 |
| ui02-staged | yes | D5 |
| ui02-not-in-shape | yes | D5 |
| ui03-staged | yes | D1 |
| ui03-loading | yes | D1 |
| ui03-error | yes | none |
| ui03-step-running | yes | D1 |
| ui03-refused-spreadsheet-first | yes | D1 |
| ui03-refused-exceptions-open | yes | D1 |
| ui03-refused-batch-closed | yes | D1, D2 |
| ui04-exceptions | yes | D2 |
| ui04-masked | yes | D2 |
| ui04-empty | yes | none |
| ui03-all-rows | yes | D4 |
| ui03-conflicts | yes | D4 (the table scrolls inside its own box at 390 px) |
| ui03-loaded-reconciliation | yes | none |
| ui05-notebooks | yes | D5 |
| ui05-loading | yes | D5 |
| ui05-empty | yes | D5 |
| ui05-error | yes | D5 |
| ui05-summary | yes | D5 |
| ui07-list | yes | D1 |
| ui07-loading | yes | none |
| ui07-empty | yes | none |
| ui07-error | yes | none |
| ui07-plan-dialog | yes | D5 |
| ui08-planned | yes | D3 |
| ui08-held-ai-unavailable | yes | D3 |
| ui08-error | yes | none |
| ui08-not-available-yet | yes | D3 |
| ui09-button | yes | none |
| ui09-working | yes | none |
| ui09-result-left-out | yes | none |
| ui09-error | yes | none |
| ui09-too-many-rows | yes | none |
| ui10-replace | yes | D5 |
