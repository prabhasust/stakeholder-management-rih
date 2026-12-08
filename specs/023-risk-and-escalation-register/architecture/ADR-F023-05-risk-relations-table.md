# ADR-F023-05 — Risk to issue and interaction through a relation table

**Status**: Proposed (G3). **Owner**: architect. **Source**: FR-016, FR-019; spec A-05; FS 5.2, FS-RSK-04; research R-09.

## Context
`srih_link` joins a person to an artefact and requires `person` (decision D2). FS-RSK-04 asks for risks linked to issues
and interactions. FS 5.2 has no column for it.

## Decision
New table `srih_riskrelation` (canonical `risk-relation`): `risk`, `relatedTable` (`srih_issue` | `srih_interaction`),
`relatedRecord`. Scope rule `child-of` the risk. Ending a relation archives the row (RS-12). The related record is read
as the user before a relation is made (hidden = unknown, one body, `record_not_found`) and whenever it is shown (a
hidden one is not shown, named or counted). Table class `business` (CR-F023-02 part B). CR-F023-01 part D.

## Consequences
Two reads per risk page (relations, then one `whereIn` per related table). F-016 and F-022 later read the same rows
(raise from an interaction; the issue page's linked risks).

## Alternatives
Dataverse many-to-many through `associate` (needs disassociate and list-associated port operations: three changes
instead of one table); a person-less link (breaks D2).
