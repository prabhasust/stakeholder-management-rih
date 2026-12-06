# ADR-F051-03: One count read, by organisation type, for the two Home charts

**Status**: Proposed (G3) | **Date**: 2026-12-07 | **Deciders**: architect (G3); tech lead; compliance owner (access rule, D14) | **Feature**: F-051

## Context

Plan feedback 1 (section 2 (11)) amends FR-041: the donut charts "Stakeholders by organisation type" and "Organisations by type" are filled now, counting only records the user may open. The plan must name the read: "an existing door with bounded paging if one fits, otherwise a new count door with an ADR, a contract and the same access rule as the list."

**Does an existing door fit? No.** Observed in `register-bff.openapi.yaml` (F-014): `GET /api/v1/register/stakeholders` returns at most 100 cards a page (`pageSize` maximum 100, cursor paging), and `StakeholderCard` carries `organisation: { id, name }` and `organisationStatus`, not the organisation's type. The organisation's type is on `OrganisationRecordView.organisationType`. Counting through existing doors would page every record (unbounded, against FE-12) and read each organisation (one extra read per card), and it would put the counting rule in the browser.

## Decision

1. Add **one read-only door**, `GET /api/v1/register/summary/by-organisation-type`, to the register BFF (F-014 contract, CR-F051-04). It returns the shape in `data-model.md` §3 and the responses in `contracts/families-ui.md` §6.2. It takes no input.
2. **Same access rule as the list**: it runs as the signed-in user through CON-08 and counts only records that user may open (F-006 decision, masking, fail-closed logging), leaving archived records out as the list does. It carries the same access probe as `listStakeholders` (`x-srih-access-probe: records-interface`), so the ring-fencing surface test covers it with a grant case (counts equal the answer key) and a refusal case (a user who may open none gets totals of 0; a user without the register role gets 403).
3. The reply holds counts and organisation-type names only. No record id, name or field is returned, so the counts leak no existence of a record the user may not open.
4. **Counting method (named decision DEC-F051-14, owner tech lead, gate G4)**: the preferred method is one store aggregate run as the user, if CON-08 can do that. PROPOSAL (default if it cannot): the service walks the existing store read as the user in pages of 100, up to 50 pages (5,000 records) per kind, and above that answers `503 unavailable` so the charts show F-013's general message, never a partial count. This is not marked as settled.
5. Both charts read the one reply (one request per Home visit).
6. The new door, its handler and its mock handler are built by the two count-read tasks of phase 1 (plan, "Task estimate": the test task first, then the build task). The connector interface is unchanged (a read as the user); the records mock gains the grouping query (connector-impact.md).

## Consequences

- A public API change on a merged feature's contract (F-014): additive, one operation, decided at this G3 by CR-F051-04.
- The ring-fencing and residency assessment (D14) gains one surface (`ring-fencing-residency.md`); the threat model gains T-51-16 and T-51-17.
- Home's two charts are the first and only counts F-051 adds (FR-041: "No other count is added").

## Alternatives considered

Page the existing list door in the browser (unbounded; counts rule in the browser; needs the type per card); add the organisation type to `StakeholderCard` (changes a widely used contract and every list response, for a count); show the charts empty until a later feature supplies counts (the owner said they are filled now); a generic "counts" door for any field (a larger surface than FR-041 allows).

## Sources

FR-041, A-04 (spec, revised); plan feedback 1 sections 2 and 7; `register-bff.openapi.yaml` (F-014; `listStakeholders`, `StakeholderCard`, `CardPage`); F-014 FR-002, FR-017; FE-12 (frontend standard 2.7.0, `b8e12203c5c5`).
