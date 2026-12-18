# CR-F026-04 — Access probe, ring-fencing surfaces and served contracts: register F-026's doors

**Status**: Proposed (G3); decision DEC-F026-02 (security lead for the probe and surfaces; architect for the served
list). **Owning features**: F-043 (`mocks/ring-fence-probe/door-registry.ts`), F-006 (`tests/security/ring-fencing-surfaces.ts`),
F-013 (`scripts/local-system/served-contracts.ts`). Each is an additive list that F-023 and F-021 extended the same way
(**Observed**: `door-registry.ts:83-87`, `ring-fencing-surfaces.ts:103-122`, `served-contracts.ts:39-42`).

## Why
FR-010 and FR-017: every surface and route this feature adds goes into the ring-fencing test pack and the canary sweep,
is served by the one start command, and every route that returns records is run by the access probe (constitution P10).

## Change
- **Probe**: door ids `accountability-list`, `accountability-board`, `accountability-owners`, each with its request
  (`/api/v1/accountability?status=all&pageSize=100`, `/api/v1/accountability/board?status=all`,
  `/api/v1/accountability/owners`).
- **Surfaces**: `builtBy` gains `"F-026"`. New surfaces: `accountability-list`, `accountability-board`,
  `accountability-board-table`, `accountability-owner-choices`, `accountability-stakeholder-filter`,
  `accountability-role-filter`, each with its role rule and `checkedBy: tests/security/accountability-ring-fence.test.ts`.
- **Served contracts**: `specs/026-accountability-view/contracts/accountability-bff.openapi.yaml`, served by the backend,
  feature F-026.

## Tests
TS-03 (the probe runs the three doors as every seeded user and finds nothing outside scope or clearance); TS-04 (canary
sweep and ring-fence test over every surface); TS-02 (the served-contract check).

## Rollback
Revert with F-026; the three lists lose their F-026 rows.
