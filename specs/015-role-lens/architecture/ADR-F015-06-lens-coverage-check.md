# ADR-F015-06 — One automated check that every list of the six types carries the lens

**Status**: Built at the implement stage (11 Dec 2026); was Proposed at plan stage. Thirteen list doors of other features are named as pending, a decision for a person (SC-005). Approval stays with its approvers at G5. **Source**: FR-005, SC-005, Story 3 sc. 7; research R-13; `contracts/role-lens-ui.md` §8.

## Context
Most lists of the six types are built by later features (F-021 to F-024, F-026). FR-005 asks for a check that fails
when such a list has no lens, excludes form pick lists and the Ask sources list by name, and passes a list that has the
lens with its own role filter. A test cannot tell from a contract what an unmarked reply holds.

## Decision
`tests/system/role-lens-coverage.test.ts`, in `npm test`:
1. contract part over the served contracts: **every** read door (each `get`, and each `post` not declared
   `x-srih-door-kind: write`) carries `x-srih-role-lens` = `required` | `served-by:<operationId>` | `not-a-list` (with a
   reason) | `no-six-type-records`. No marker fails. Existing doors: CR-F015-02 part C;
2. screen part over the route inventory, rendered in simulated mode with a recording client: a page that calls a
   `required` door shows `data-testid="role-lens"`;
3. `LENS_EXCLUDED_SURFACES` names each exclusion with its reason;
4. fixtures prove the check fails on a door with no marker and on a page without the lens, and passes with lens plus
   own filter.

## Options considered
1. **A marker on every read door + rendered routes (chosen)**: a new door fails until its author says what it returns.
2. A marker only on doors whose reply holds six-type records: an unmarked list looks the same as an exempt door.
3. A source-code scan for list components: misses a list built from plain markup, and false hits on pick lists.
4. A manual checklist: not automated (FR-005 asks for an automated check).

## Consequences
Every new read door of any feature adds one marker line. A door wrongly marked `no-six-type-records` is not caught by
the test; the line is reviewed with the contract. The served-contract and route inventories are reused (F-013).
