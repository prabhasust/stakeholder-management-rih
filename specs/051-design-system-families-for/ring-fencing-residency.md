# Ring-fencing and residency assessment (D14): F-051

**Needs input** (compliance owner confirms). Read-only assessment for the surfaces in the spec's governance flags. The plan's defaults are interim: **D14 is taken as confirmed** for the plan, and the compliance owner confirms it at G5 (plan feedback 1, section 7).

## Surfaces where a record can be seen

| Surface | How a record reaches it | Same access rule? | Test |
|---|---|---|---|
| Home donut charts "Stakeholders by organisation type" and "Organisations by type" | The new count door (ADR-F051-03), as the signed-in user, counting only records the user may open | Yes: same decision, masking, archive rule and logging as `listStakeholders`; counts and type names only | TS-09, TS-20 (door added to `tests/security/ring-fencing-surfaces.ts` with grant and refusal) |
| Home cards ("Due soon", "Recent changes", "To confirm", "Needs attention", "Open risks") | `load()` of the registering feature's own door, as the user; none registered in this build | Yes: Home has no data path of its own; a refused read draws nothing and no text; trust facts come from the reply (ADR-F051-01) | TS-08 |
| Home tiles | Allowed keys (`allowedGroups`, F-010 FR-029) and registered pages | Yes: tiles only for what the roles allow; the page's own door decides again | TS-08 |
| Header controls (Ask, capture count) | Registered by F-028 and F-018 later | Theirs to assess | — |
| Every restyled screen | Unchanged: each screen reads what it read before, through the same doors | Yes (no change in what is read or shown) | TS-22 (F-010, F-013, F-014 suites unchanged) |

No surface reads a store directly, caches a record beyond the page, or logs record content. No ring-fence code reaches the browser. The sidebar, header and canvas show no record data.

## Residency

No new region, service, store or processing location. The web app and backend run where F-011 places them, in Australia. Pack, sample and answer key are synthetic and stay on developer workstations and CI. No font, icon or image is fetched from outside.

## For the compliance owner

Confirm: REG-001 applies to the Home counts and cards and is met by the rows above. **Default recorded in the plan: confirmed**, due at G5 (OI-F051-04, moved from G3 by plan feedback 1). REG-003 (opinion fields) is no longer touched: the feed family moved out.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | revised after plan feedback 1 | recorded in the G3 pack |
| `specs/050-design-system-and-modern/architecture/ADR-F050-02-trust-facts-worked-out-by-the-backend.md` | F-050 | `fbc0fd5de29e` |
| `specs/051-design-system-families-for/architecture/ADR-F051-03-count-read-for-the-home-charts.md` | proposed | recorded in the G3 pack |
