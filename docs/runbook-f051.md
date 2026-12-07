# Run book: F-051 theme across every screen

For the people who run the hub. Nothing here deploys anything.

## What it does
- Every screen takes theme version 2 (`design/design-system.md`): a brand sidebar, a quiet header, white cards on a
  warm canvas.
- Home greets the user and shows a stat strip, shortcuts, cards for work still to come and two charts by organisation
  type.
- One new read: `GET /api/v1/register/summary/by-organisation-type`. It changes nothing.

## Change the brand
1. Edit the environment profile: `shell.appName`, `shell.logo` and the colour overrides.
2. Run `npm run tokens:contrast` and read the report it writes. Every pair must pass in light, dark and contrast.
3. Run `npm run test:e2e:second-brand` to see that a different brand reaches every checked screen.

No code changes for a new brand.

## Read the contrast report
Each line names a text colour, the surface behind it, the value set and the ratio. Text needs 4.5 to 1; large text and
control borders need 3 to 1. A failing pair means a profile colour is too close to its surface: change the colour, not
the check.

## If something looks wrong
| What you see | Check |
|---|---|
| The sidebar has no brand colour | The profile's colour overrides are valid hex values; the browser console shows no refused profile |
| No "Simulated data" tag outside live mode | The web and backend modes in the profile. Treat a missing tag as a fault: stop using that environment for demonstrations |
| A chart says "There are too many records to chart here." | A kind has more visible records than the cap. See below |
| A chart says there are no records | The user may open none, or may not open the register. The screen does not say which, on purpose |
| A chart shows the general "Something went wrong" message | The record store or the access log did not answer. No partial count is ever shown |

## The count cap
The backend reads the setting `register.countRecordCap` (a whole number from 1 to 5000; 5000 when unset or not valid).
Above it, the door answers `count_limit_reached` and no number. The same answer is given if more than 50 organisation
types would be returned.

## Monitoring
No new service, so no new metric or alert. The count door is logged like the other register reads, and writes the same
access-log entries as the list.

## Rollback
Revert the F-051 merge. That restores token contract 2.0.0 and the F-010, F-013 and F-014 contract text, and removes
the count door. Run `npm run generate` to rebuild the previous synthetic pack. There is no data migration.
