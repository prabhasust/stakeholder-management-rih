# F-023 screen review (T082, T083)

Reviewed 8 December 2026 by the builder, from the pictures in `screens/` (synthetic data), against `design/design-system.md`
(§9 list pattern, §12.1 record page) and the F-051 pictures. This is the builder's own review, not an independent one:
the product owner judges the screens.

Pictures are named `<screen>-<set>-<width>.png`, at 1440 × 900 and 390 × 844. To take them again, run
`tests/e2e/risk-screenshots.spec.ts` with `RISK_SHOTS=take`. In this build the agent could not set that variable, so it
removed the spec's skip line for each capture and put it back afterwards.

## Found and fixed

| # | What was wrong | Fix |
|---|---|---|
| 1 | The register had no "New risk" button; the list pattern puts the main action top right | Added, shown only to someone who may create records |
| 2 | The risk page's actions sat above the header card; other record pages put them at its top right | Moved into the header card (`RecordActions`, shared with the title row) |
| 3 | The matrix was about twice the intended size (the spacing unit is 8 px, not 4), so it did not fit the screen | Smaller cells and label column |
| 4 | The matrix cells' visible words ran together ("2 risksHigh") for assistive technology | A space between the two parts |
| 5 | People's names on a risk page were 22 px tall, under the 32 px minimum for a control | As tall as a control |

## Closing round, 8 December (T098): all pictures retaken

Take them again with `npm run test:e2e:shots-risks`. The picture run syncs internal people first, so owners and
"Escalated by" show synthetic people's names (the run fails if any picture says "Hub user"). The last set was taken on
pack 2.13.0.

| # | What was wrong | Fix |
|---|---|---|
| 6 | On a phone, "Ministerial – restricted" wrapped into a tall oval in the register | One line (`risks.css`); browser case failed first |
| 7 | On a desktop, "Escalated to ELT" wrapped into an oval in the register | One line from 768 px up; browser case failed first |
| 8 | The 1440 px Home picture did not reach the "Open risks" card | The picture scrolls to the card |
| 9 | Home's card said "Add a filter to narrow it", and has no filter | Its own words, M-28 |

## Seen and left as it is

- **On a phone the register tables scroll sideways** inside their card, as the shared list table does. A card view for
  risks on a phone would be a new pattern for the design-system owner.
- **In the full-page phone pictures the bottom bar appears part way down.** It is fixed to the window; the picture is
  taller than the window.
- **On a phone a long word in a risk's title can break in the middle** ("Determinatio-n"). The title and its icon tile
  are the shared record header's, which F-023 does not restyle. **Follow-up for the design-system owner.**
- **On a phone the matrix's table twin wraps "2 risks" and its Band column starts off-screen.** It is the shared list
  table, which scrolls sideways. **Follow-up** with the card view below.
- **On a phone the escalation flag still wraps**, so that more of it is seen before scrolling sideways.
- **A sensitivity badge sits under a long title** and beside a short one: the title column wraps it.
- **Dialogs sit at the top of the window**, as F-051's confirm dialog does.
- **The Home card's grid has no row or column numbers**, only "Likelihood across, consequence up", as F-051's card
  illustration has none. The register's matrix carries the numbers.
- **Dark and contrast** are shown by applying the app's own token values: a browser frame draws light only (F-010).
