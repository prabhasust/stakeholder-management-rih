# ADR-003 — A full read of the pick-up groups each run, not a delta query

**Status**: Proposed (G3). The IA-13 deviation is accepted under DEC-F009-02 by the product owner as architect, plan
feedback 1, 2026-12-04. **Date**: 2026-12-04.
**Requirements**: FR-010, FR-012, FR-015, FR-027 (Q7); IA-13, IA-16.

## Context

IA-13: "Paging uses the target's cursor or delta token where one exists. No 'fetch everything then filter'." Graph
has `groups/delta`. The identity mock has no delta route (Observed, LEFT_OUT). FR-010 needs every user's membership
confirmed within the hour, and Q7 forbids reading the support group.

## Decision

Each run reads `GET /groups/{id}/members?$select=id,accountEnabled` for every group in `directoryPickup.groupIds`,
following `@odata.nextLink` (the target's cursor). It reads only those groups, with only two fields: no names, no
addresses, no other groups. The support group is refused by the profile loader and by CON-01 before any request.

## Consequences

- Each success confirms every hub user at once. No delta link to store per replica.
- Cost grows with the number of pick-up groups and members, not with the tenant's size.
- Partly meets IA-13: it uses the cursor and fetches nothing it then discards, but it does not use the delta token.
  The deviation stands (DEC-F009-02, decided 2026-12-04). The fallback, if the scale grows, is `groups/delta` with
  `$filter=id in (…)`, which needs a stored delta link and a mock delta route.
- One more targeted read, `GET /users/{id}?$select=id,accountEnabled`, only for a user who has just left every
  pick-up group, so a disabled leaver is kept and refused 401 (data-model §1). It fetches one user, not the tenant.
- The mock gains `$select=id,accountEnabled` on members. The mock version moves to 1.1.0.

## Alternatives rejected

`memberOf` per user (reads unrelated groups and the support group). `listUsers` for the whole tenant (fetches
everything). See research R-03.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/integration-architecture-standard.md` | 2.7.0 (IA-13, IA-16) | `7b5197993ef7` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 (SYS-001) | `967b17b44fea` |
| `mocks/identity/status-route.ts` | 1.0.0 | `43983de308de` |
