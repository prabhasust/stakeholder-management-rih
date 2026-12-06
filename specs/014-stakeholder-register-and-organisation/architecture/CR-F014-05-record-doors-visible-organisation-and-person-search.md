# CR-F014-05 — Record doors (F-013): visible organisation references; person search fields

**Needs input.** Change request on F-013's merged record doors and field list (RDC-06). Decision **DEC-F014-09**;
owner: architect (F-013 owner role, WVR-001); decided at G3.

## Why (Observed)

- **Part A (ring fence).** F-013's `getRecord`, `listRecords` and `searchRecords` return any field asked for
  (`fields`, 1 to 30). On a visible unit, `parentOrganisation` returns the id of its parent even when the user may not
  open that parent; on a person, `organisation` does the same. An id that answers 404 still shows that a hidden level
  exists, against FR-020 and FS-ACC-03/04. This is a gap in a merged surface, found while planning F-014.
- **Part B.** Person search covers names only (`services/bff/src/records/record-door-fields.ts:27-63`); FR-001 needs
  position title, branch, work email and work phone.

## Change

| Part | Artifact | Change |
|---|---|---|
| A | `services/bff/src/api/record-doors.ts` | `parentOrganisation` (organisation) and `organisation` (person) values pass through F-014's `services/bff/src/register/visible-organisation.ts` `nearestVisible`: the nearest organisation the user may open, or `null`. Not listed in `maskedFields` (that would show a level is hidden) |
| A | `records-bff.openapi.yaml` | field descriptions say so; no shape change |
| B | `record-door-fields.ts` | person `searchable` adds `positionTitle`, `branch`, `workEmail`, `workPhone` |

## Tests

A visible unit under a hidden organisation, read through each F-013 door, gives the visible ancestor and never the
hidden id; the F-013 suites pass; a person is found by each new field.

## Rollback

Revert; part A's gap returns (record it as a ring-fence finding), person search returns to names only.
