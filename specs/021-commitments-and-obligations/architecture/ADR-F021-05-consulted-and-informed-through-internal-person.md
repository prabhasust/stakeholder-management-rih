# ADR-F021-05 — Consulted and informed through the existing relationships to the hub user's internal person

**Status**: Proposed (G3). **Owner**: architect; security lead consulted (Q5). **Source**: FR-006; Story 2 sc. 3 to 6;
Q5 (confirmed at G2); F-005 schema title "consulted and informed are associations, not fields"; research R-06.

## Context
F-005 already maps two many-to-many relationships on a commitment:

| Relationship | Store name | Target set |
|---|---|---|
| `consulted` | `srih_commitment_consulted` | `contacts` (the person table) |
| `informed` | `srih_commitment_informed` | `contacts` |

**Observed**: `connectors/record-store/mapping.ts:418-419`, `port.ts:224`, `mocks/record-store/operations.ts:21,24`.

A hub user is held as an internal person whose `hubUser` field is the hub user's id (**Observed**
`packages/canonical-model/schemas/person.schema.json:25`). F-023's `OwnerPicker` already offers internal people
through F-014's `listStakeholders`.

## Decision
- **Requests carry hub user ids**, as `owner` does.
- **Resolving a name**: the backend reads, as the user, the internal person with that `hubUser`. Internal people are
  readable hub-wide (F-014 FR-023).
- **Checking a name**: F-014's `accessOfNamedUser` and `mayOpen` check that the named user may open the commitment.
- **Refusals**: an id with no internal person, an unknown id and a hidden one all get the **same** reply:
  `name_not_allowed`, 400, naming the list.
- **Writing**: `changeConsultedAndInformed` associates and disassociates in one change set.
- **Reading**: the page reads the lists with `listRelated` for commitments (CR-F021-01 E). It leaves out names the
  viewer may not open.

## Consequences
- **No new table.**
- **Naming gives no access**: F-006's decision does not read associations.
- **A named user who later loses access** stays named, but is not shown to viewers who may not see them and is not
  reminded.

## Alternatives
- **A new user-to-commitment table**: duplicates the relationships F-005 already defines.
- **Hub user ids in a text field**: the store cannot check them, and it breaks P20.
