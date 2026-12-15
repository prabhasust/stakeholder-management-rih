# ADR-F026-02 — One item rule per type, reusing F-021's commitment rules; the issue rule kept apart for F-022

**Status**: Proposed (G3). **Owner**: architect. **Feature**: F-026.

## Context
FR-002 and FR-003 give each type its own open, closed, overdue and due-soon rule, and FR-007 its board column.
F-021 FR-012 says other features MUST use its overdue rule, and `packages/commitment-rules` already defines
`isOpenStatus`, `dueState` and `boardColumn` (**Observed**). F-022 will define issue statuses later; until then an issue
is closed only when its stored status is `closed` (Q1).

## Decision
- `services/bff/src/accountability/accountability-rules.ts` exports `accountabilityItemOf(type, row, today)`, giving
  `open`, `dueState` and `boardColumn` (data-model §3, §4):
  - commitments call `isOpenStatus`, `dueState` and `boardColumn` from `packages/commitment-rules`; F-021's column
    `done` is returned as `closed`, and `null` (Cancelled) stays `null`;
  - risks: open unless `closed`; column `open` or `closed`; `dueState` `none`;
  - issues: `issueIsOpen(status)` from `services/bff/src/accountability/issue-state.ts`; column `open` or `closed`;
    `dueState` `none`.
- `issue-state.ts` holds only that one function and says in its header that F-022 replaces it.
- "Today" is `canberraDateOf(now)` once per request (`packages/commitment-rules`), as on F-021's doors.

## Consequences
- One overdue rule in the hub (P3). A change to F-021's rule changes this view the same day.
- F-022's change is one file. FR-002's "no change to this view's other rules" is checked by TS-05 (the rules test does
  not import `issue-state.ts` for commitments or risks).

## Alternatives considered
1. A new `packages/accountability-rules`: only the backend uses these rules; a package adds a folder with one user
   (rejected; simplicity check).
2. Copying F-021's rules into the module: a second definition (rejected; P3, F-021 FR-012).

## Sources
Spec FR-002, FR-003, FR-007, Q1, Q2, Q4; F-021 FR-012, FR-019, ADR-F021-03; research R-02.
