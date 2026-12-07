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

## Seen and left as it is

- **"Hub user" instead of a name** in several pictures. The local system names internal people only after its directory
  sync has run (F-014's behaviour). Checked at the doors: before the sync they answer "Hub user", after it the person's
  name. Not a fault in these screens.
- **On a phone the register tables scroll sideways** inside their card, as the shared list table does. A card view for
  risks on a phone would be a new pattern for the design-system owner.
- **In the full-page phone pictures the bottom bar appears part way down.** It is fixed to the window; the picture is
  taller than the window.
- **A long "Escalated to Board" pill or sensitivity badge wraps** to a second line in a narrow column.
- **Dialogs sit at the top of the window**, as the shared dialog card does everywhere in the hub.
- **Dark and contrast** are shown by applying the app's own token values: a browser frame draws light only (F-010).
