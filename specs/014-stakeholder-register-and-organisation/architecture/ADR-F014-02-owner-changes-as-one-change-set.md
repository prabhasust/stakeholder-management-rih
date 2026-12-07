# ADR-F014-02 — Owner changes as one change set, serialised on the stakeholder's version

**Status**: Proposed (G3). **Owner**: architect. **Source**: FR-012 to FR-014, BRU-08; Story 3 sc. 1, 3, 5; research R-02.

## Context
"At most one primary owner MUST be current at any moment, including when two saves arrive together" (FR-012). The
responsible person must change in the same step (FR-013). CON-08 writes one row per call today (**Observed**).

## Decision
Each primary-owner change is one all-or-nothing change set: update the stakeholder's `responsiblePerson` with
`If-Match` on its version, end the current primary assignment, create the new one. Creating a stakeholder writes the
record and its primary assignment in one change set. Adding or ending a secondary owner is a single assignment write
(any number may be current, FR-012); ending one sends `If-Match` on the assignment's own version. Needs CR-F014-01
part A.

## Options
1. **Change set on the stakeholder's version (chosen)**: the store guarantees all or nothing; the version is the one
   lock; a loser gets 412 and nothing is lost.
2. Separate writes with repair: a crash between writes leaves zero or two primaries.
3. A uniqueness rule in the store on (stakeholder, primary, current): Dataverse alternate keys cannot express "current".

## Consequences
A time-out after sending is `outcome_unknown` (F-013's message asks the user to open the record again). Every owner
change bumps the stakeholder's version, so an open edit form on the same record gets 412 on save (expected; FR-010).
