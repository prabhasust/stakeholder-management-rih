# F-025 browser review: differences found and fixed (T088)

**Ready for review.** Pictures: `evidence/screenshots/` (84 files: 1440 × 900 and 390 × 844; light for every screen and state of UI-05; map and heat map also dark and contrast). Taken with `npm run test:e2e:shots-relationships`. Reviewed against `design/design-system.md` and `contracts/relationship-screens-ui.md` (**Observed**: I opened the map, heat map (light and dark), person page, form with field errors and the phone map table; the other pictures were taken and not opened one by one).

| # | Difference | Found by | Fix |
|---|---|---|---|
| 1 | Heat map cells with people were plain white: `.heat-cell` set its background and colour after the shared status-pill class, so the column tone (UI-04) never showed. | Picture `heat-map-loaded-light-1440` | `relationships.css`: the plain card colour is `:where(.heat-cell)`, so the tone class wins. Recaptured; the contrast spec (three themes) is still green. |
| 2 | Assessment history table (8 columns) made the whole page scroll sideways at 375 px. | `relationship-form.spec.ts` (phone) | The table scrolls inside its own focusable region (`AssessmentHistory.tsx`). |
| 3 | The register list is slower for a holder (about 0.5 s a call; five calls at once). Not changed here. | Timing of `listStakeholders` | Recorded in `implementation-notes.md`; T090 measures F-025's own pages. |

Not defects, noted for the reviewer: the phone map table is one long page (89 people); the power axis is a sentence under the map, not ticks beside it.
