# ADR-F045-03: A receipt is read only for a viewer whose sight of the consultation is decided first; CON-16 keeps its listed identity

**Status**: Proposed (security lead decides, G3). **Date**: 2026-12-18. **Feature**: F-045. **Decisions**:
DEC-F045-03, DEC-F045-04, DEC-F045-07, DEC-F045-08.

## Context

FR-010 and spec feedback 2 ruling 1: the receipt status is read through CON-16 on behalf of the user who opens the
watched consultation, with that user's own access, and never with no user present. **Observed**: CON-16 acts only as
`MOCK-PORTAL-SERVICE-PERSONA`; the portal mock refuses every other persona with 403 (`portal-mock.md` PP-01,
`mocks/sys-023-consultation-portal/routes.ts:79-80`, ADR-F037-02); the Catalogue lists SYS-023 `acts_as: "service"`. A
real portal has no hub users.

## Decision

- `readReceiptForViewer` takes a `DecidedSight` value that only F-006's read sequence for the signed-in caller can
  make. It is called only from `getWatchItem`, `listWatchItems` (at most 10 CON-16 calls per request, whatever the number of rows) and `recordReceipt`. No job, schedule
  or `tick` path can build a `DecidedSight`, so none can call CON-16.
- CON-16 then reads by receipt id as its listed service identity; only the receipt id is sent (F-037 FR-010).
- The fresh status is stored, as the caller, only when the caller holds the Q4 right; otherwise it is shown with
  `statusStored: false` (P6). The receipt id is returned only to Q4 callers.
- A failed read returns the stored status and `lastCheckedAt` with `receiptCheck: failed` (FR-012).

## Consequences

- "With that user's own access" is met on the hub side (sight, what is shown, what is stored, who is recorded); the
  portal call itself uses the Catalogue-listed CON-16 identity. The security lead confirms this reading (DEC-F045-03);
  if refused, the alternative is a change request to F-037 and the Catalogue, out of this feature.

## Alternatives considered

1. Portal accepts the hub user's token: reverses ADR-F037-02; no real portal knows hub users.
2. A no-user refresh job: forbidden by FR-010 and US3-7.
3. Store the status as a service identity for read-only viewers: P6.
