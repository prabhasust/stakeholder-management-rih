# ADR-F014-01 — Register doors over F-006's read and change operations

**Status**: Proposed (G3). **Owner**: architect. **Source**: FR-001 to FR-027; research R-01.

## Context
The register screens need joined views (owners, last contact, Roles seen, visible tree, organisation roll-up) and the
hub's first business-record writes. F-013's generic doors are one-table reads; F-006 holds the access decision and the
change sequence (`access-changes.ts`) with no route (**Observed**).

## Decision
One contract, `contracts/register-bff.openapi.yaml` (`/api/v1/register/…`), served by the backend-for-frontend:
`services/bff/src/api/register-doors.ts` (HTTP, input limits, problem mapping) → `services/bff/src/register/*`
(domain rules: owners, duplicates, visible organisation, Roles seen; no vendor import, BE-04) → F-006
`access-reads.ts` and `access-changes.ts` → CON-08. Every door follows F-013's conventions RDC-01 to RDC-13 and is
checked by F-013's convention test. Every read door is registered with the access probe.

## Options
1. **Register doors over F-006 (chosen)**: one place for access, logging and masking; readable handlers.
2. Joins in the browser over the generic doors: many calls per page; the browser would hold hidden ids; breaks FR-020.
3. A new service: BE-01 says prefer the existing platform; no requirement needs it.

## Consequences
Twenty operations to contract-test; F-013's conventions apply unchanged; GAP-F013-01 is closed by the first register
write door repeating F-013 Story 4 scenarios 2 to 11 (TS-26).
