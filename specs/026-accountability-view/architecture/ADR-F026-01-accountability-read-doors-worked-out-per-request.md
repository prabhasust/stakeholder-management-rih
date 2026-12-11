# ADR-F026-01 — Accountability view: three read doors, worked out per request, never stored

**Status**: Proposed (G3). **Owner**: architect. **Feature**: F-026.

## Context
FR-001 puts issues, commitments and risks on one screen, grouped by owner (FR-004), as a board (FR-007), with four
filters (FR-005). FR-010 asks that every row, card, column, total and filter value be worked out only over records the
user may open, by every route. Each existing door reads one table: F-021's commitments, F-023's risks, F-013's generic
record doors (**Observed**). None groups by owner across tables, and none applies the open, overdue and column rules of
three types together.

## Decision
- One contract, `contracts/accountability-bff.openapi.yaml`, served by `services/bff`:
  - `listAccountabilityItems` (GET `/api/v1/accountability`): the list grouped by owner (`arrange=owner`) or the board's
    table (`arrange=column`, with an optional `column`);
  - `getAccountabilityBoard` (GET `/api/v1/accountability/board`): four columns, 25 cards each, with totals;
  - `listAccountabilityOwners` (GET `/api/v1/accountability/owners`): the owner filter's choices.
- Each request reads the issue, commitment and risk tables (and links, people and organisations for the filters) with
  F-006's read sequence as the signed-in user, at most 1,000 rows per table, and works out everything from what came
  back. Nothing is stored or cached between requests.
- Layers (BE-03): `services/bff/src/api/accountability-*.ts` (HTTP, input limits) → `services/bff/src/accountability/`
  (rules, filters, order; no vendor import) → `packages/commitment-rules` and F-006 reads → CON-08.
- No write operation is declared. Any other method on the paths is 404 from the router (research R-09).

## Consequences
- No new table, field, setting, connector operation or mock rule (A-05 holds).
- Every number is a count of returned rows, so a hidden record cannot add to it (P7).
- Up to three table reads per request: bounded by the 1,000-row cap per table and checked by the store-call budgets
  (data-model §8, TS-24).
- F-022 later replaces one function (`issueIsOpen`, ADR-F026-02) and registers its page; nothing else here changes.

## Alternatives considered
1. The web app calls F-021's, F-023's and F-013's doors and joins the results: totals, owner choices and role matches
   would be worked out in the browser from three paged replies (rejected; FR-010, NFR-PERF-02).
2. A store view or a summary table: a schema change and a second copy of records (rejected; A-05, P20).
3. A cache of the joined rows: a kept reply must be decided again per caller (P7); no requirement needs it (rejected).

## Sources
Spec FR-001 to FR-017; research R-01, R-09, R-10; constitution 1.6.0 P3, P6, P7, P20; backend standard BE-03.
