# ADR-F013-02 — Three record read doors over F-006's read operations

- **Status**: Proposed (F-013 plan; a person accepts at G3)
- **Requirements**: FR-012, FR-017, FR-019, FR-020, FR-030 to FR-032, FS-ACC-08 (G2 condition 1), constitution P3, P6, P7

## Context

F-005 deliberately added no HTTP route; F-006 built the access-controlled read operations
(`services/bff/src/access/access-reads.ts`: `readOne`, `listRecords`, `searchRecords`) and left the HTTP routes to
F-013 (Observed). G2 requires each read door to run F-006's read sequence and logging, with no second logging path.

## Options

1. Thin route handlers in `services/bff/src/api/record-doors.ts` that check input limits, call F-006's read
   operations through `createAccessRequest`, and shape the reply (`maskedFields`, `allowedActions`, `state`,
   `sensitivity`).
2. A new records service behind the backend.
3. Handlers that call the connector directly and re-implement masking and logging.

## Decision

Option 1, with: search as `POST …/{table}/search` so the keyword stays out of addresses and logs (FE-17, BE-20); an
opaque cursor bound to its query by an HMAC with a per-start key, carrying no query text (G2); connector failures
mapped to F-006's problem types in one helper (`record-door-problems.ts`), adding no type (FR-031); query strings
allowed on these paths only, under the same input limits step that `server.ts` applies today.

## Consequences

- Every access rule, the second check, masking and the access-log write come from F-006's merged code (P3, P7);
  a defect there is fixed once.
- Option 2 adds a service with no requirement (P3). Option 3 duplicates F-006's control (refused by G2).
- Sort and one-table search need CR-F013-01 on F-005.
