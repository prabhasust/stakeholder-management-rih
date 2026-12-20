# Run book: theme version 3 (F-052)

For the person who checks, releases or rolls back the light slate theme. It changes type and colour only: no door, data,
access rule or word of any screen.

## Check the theme

| What | Command | Passes when |
|---|---|---|
| Colours are readable | `npm run tokens:contrast` | exit 0, no failing pair |
| A client's colours are readable | `npm run tokens:contrast -- --profile <profile.json>` | exit 0 |
| Every screen wears the theme | `npm run test:e2e -- design-theme-checks.spec.ts` | all pass; a failure names the screen and the check (V3-A to V3-G) |
| A second brand still works | `npm run test:e2e:second-brand` (ports 5173 and 3101 must be free) | all pass |
| No value written outside the theme | `npm run lint` | `token-use: 0 findings` |

## A client profile that sets the text size

A profile may no longer set `font.size.body` (ADR-F052-02). The profile is refused when it is loaded and the app does not
start with it. Remove the `font.size.body` line from the profile's `shell.theme` and load it again. Check a profile before
release with `npm run check:profile`.

## A client profile with a dark sidebar

The product name then takes the sidebar's own text colour instead of the heading slate, so it stays readable. Nothing to
set.

## Monitoring

Nothing new: no request, log, metric or alert is added.

## Rollback

Revert the merge of F-052 and deploy the previous build. The token contract returns to 2.1.0 and the contrast report to
1.1.0, and a profile may set `font.size.body` again. There is no data migration and no pack change.
