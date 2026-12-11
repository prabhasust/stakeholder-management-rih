# ADR-F033-02 — The S&E master spreadsheet loads before ARIA people in a scope

**Status**: Proposed (architect and product owner decide at G3; DEC-F033-07). **Source**: FS-MIG-04; FR-007; A-05.

## Context
FS-MIG-04: the spreadsheet is the primary source; ARIA fills gaps and never overwrites it. A-05: an import never
changes a value already in the hub. If ARIA people loaded first, a later spreadsheet value could not replace an
ARIA value without breaking A-05, and the hub holds no per-field provenance.

## Options considered
1. **Any order; overwrite ARIA-loaded values with spreadsheet values** — needs per-field provenance and breaks A-05.
2. **Any order; whichever loads first wins** — ARIA can win (breaks FS-MIG-04).
3. **Spreadsheet first (chosen)**: an `aria-extract` people batch is refused `spreadsheet_first` (409) until a
   `contacts` batch of the same scope is `loaded` or `signed-off`. Organisation and history batches are not held.

## Decision
Option 3. With this order, "spreadsheet wins", "ARIA fills gaps" and "never change a hub value" all hold. Every
difference is a conflict line naming the kept value (`spreadsheet` or `hub`).

## Consequences
The steward's runbook order is: ARIA organisations → spreadsheet contacts → ARIA people → ARIA history. The pack's
answer key records `loadOrder` per batch (TS-11).

## Reversal
Lift the 409 rule; conflict lines stay.
