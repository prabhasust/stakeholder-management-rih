# CR-F026-03 — Backend routing: an `accountability-read` route kind, GET only

**Status**: Proposed (G3); decision DEC-F026-02 (architect). **Owning feature**: backend routing in `services/bff/src/server.ts`
(F-004, extended by F-014, F-023 and F-021 the same way).

## Why
The server picks a door family from the method and path in `apiRouteOf` (**Observed**, `server.ts:270-310`) and answers
404 for any request no family claims (`server.ts:457`). F-026's three doors need a family.

## Change
- `accountabilityRouteOf(method, path)` in `services/bff/src/api/accountability-doors.ts` returns the operation for
  GET `/api/v1/accountability`, `/api/v1/accountability/board` and `/api/v1/accountability/owners`, and `undefined`
  for every other method or path.
- `apiRouteOf` returns `"accountability-read"` when it matches, placed with the commitment and risk families.
- The handler builds the same services as the commitment doors (access, cursor key, settings reader, diagnostics) and
  passes the call to `serveAccountabilityDoor`. No idempotency store and no body: these doors take neither.
- Any POST, PUT, PATCH or DELETE under `/api/v1/accountability` is not claimed, so the existing 404 answers it with no
  store call (FR-008).

## Tests
TS-02 (each door answers through `startSystem`); TS-10 (every other method on each path is 404 and the store is
unchanged); the existing routing tests pass.

## Rollback
Revert with F-026; the family is removed and the paths answer 404 again.
