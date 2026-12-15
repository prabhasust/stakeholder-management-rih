# CR-F021-07 — Backend (F-004/F-013 server): commitment route kinds and their body limit

**Status**: Proposed (G3); decision DEC-F021-02 (architect). **Owning features**: the backend server as extended by
F-013, F-016 and F-023 (merged). The same kind of change as CR-F016-05.

## Why
`services/bff/src/server.ts` sends each API path to a route kind (**Observed**):
- the route kinds are listed in the `ApiRoute` union (:238-242), which includes `risk-read` and `risk-write`;
- `apiRouteOf` picks the kind; for risks it calls `riskRouteOf` (:264-265);
- `BODY_ROUTES` (:291), `BODY_NAMING_ROUTES` (:296) and `QUERY_ROUTES` (:300) decide body and query handling;
- the body limit is chosen per kind (:449-451), with `MAX_RISK_BODY_CHARACTERS = 20_000` at :298.

A route kind missing from these lists is refused before its door runs.

## Change
- **Route kinds**: `commitment-read` and `commitment-write` are added to `ApiRoute`, chosen by `commitmentRouteOf` from
  `api/commitment-doors.ts` (base `/api/v1/commitments`).
- **Lists**:
  - `commitment-write` joins `BODY_ROUTES` and `BODY_NAMING_ROUTES`;
  - `commitment-read` joins `QUERY_ROUTES`.
- **Body limit**: `MAX_COMMITMENT_BODY_CHARACTERS = 20_000`, the risk limit reused in value (**Proposal**). A
  commitment body is at most 200 + 2 × 4,000 characters of text plus 40 links and 40 user ids. Over the limit: 413
  `payload_too_large`.
- **Doors that take no body**: `endCommitmentPersonLink` and `restoreCommitment` refuse a body, as F-016's confirm door
  does (:211).
- **Dispatch**: the handler is added beside the risk handler (:599), with `conflictStatus: 412`.

## Tests
- TS-01: each operation routed.
- TS-02: every door reached through the start command.
- TS-33:
  - a body over 20,000 characters is 413 with nothing written;
  - a query on a write route is refused.

## Rollback
Revert with F-021. Commitment paths are again unknown routes.
