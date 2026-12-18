# ADR-F042-03: Two backend routes for reference data, answering "not available" within 1.5 seconds

**Status**: Proposed (G3). **Owner**: architect. **Date**: 2026-12-08. **Feature**: F-042. **Change request**: CR-F042-02 (new public interface).

## Context

US2 needs a signed-in user's request for reference data to reach the backend-for-frontend:
- US2-7 refuses one with no user;
- US2-4 answers within 1.5 seconds when the database is slow (P-05);
- US2-9, US2-10 and US2-12 filter each row by the user's scope and sensitivity (FR-007a).

The page that shows reference data belongs to a later feature. NFR-INT-06 and IA-01 (row "warehouse, database or reporting tool") give the pattern BFF + connector. AGENTS.md requires an ADR and a G3 change request for a public interface change.

## Decision

1. Add `GET /api/v1/reference-data/{table}?after=` and `POST /api/v1/reference-data/queries/{name}` (contract `contracts/reference-data-bff.openapi.yaml` 1.0.0). They are added to `services/bff/src/server.ts` the same way as the existing routes, and run the shared request steps (request id, rate limit, input limits, token check, body check).
2. The handler `api/reference-data.ts` calls `reference-data-gateway.ts`. The gateway calls CON-25 with `{maxAttempts: 1, timeoutMilliseconds: 1000}`, so the request is aborted at the limit and nothing retries behind the answer, then filters every row with `canSee`. The user's database-audience token is used, never the sign-in token. A page holding ring-fenced rows is written to the access log before the reply.
3. Problems with the database (slow, down, throttled, malformed, breaker open, blocked by the catalogue) are answered 200 `not_available` with a reason code. A cursor the database no longer recognises gives `incomplete`. A page that loads reference data can therefore still load (IT-82). The hub's own refusals stay HTTP problems: 400, 401, 403, 429 and 503.
4. No cache (IA-12 names none), no store and no row content in logs (FR-008).

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Two read routes (chosen)** | Proves US2-4 and US2-7 at the real entry point, and the ring-fence probe can call it (P10) | A new public interface (this ADR, CR-F042-02) |
| B. In-process gateway only, like F-007 | No route | US2-7 "not signed in" and the 1.5-second answer could only be shown with a hand-wired test, which P10 reports as a gap |
| C. Retry inside the 1.5 seconds | One more chance on a blip | Two 1,000 ms attempts do not fit in 1,500 ms. A shorter attempt would cut normal reads. Retries stay on CON-25's other callers (FR-014) |

## Consequences

- F-047 and the later page that shows reference data use these routes. Adding a table or a named query is an additive change to the contract and the connector's list.
- The 1,000 ms and 1,500 ms values are Proposals for the architect (P-05). Their full measurement under load belongs to the end-to-end pass before F-036. This feature runs a quick check (R-20).
