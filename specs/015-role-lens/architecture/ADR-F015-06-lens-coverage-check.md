# ADR-F015-06 — One automated check that every list of the six types carries the lens

**Status**: Proposed (plan stage, for G3). **Source**: FR-005, SC-005, Story 3 sc. 7; research R-13; `contracts/role-lens-ui.md` §8.

## Context
Most lists of the six types are built by later features (F-021 to F-024, F-026). FR-005 asks for a check that fails
when such a list has no lens, excludes form pick lists and the Ask sources list by name, and passes a list that has the
lens with its own role filter.

## Decision
`tests/system/role-lens-coverage.test.ts`, in `npm test`:
1. contract part over the served contracts: each read door whose reply holds six-type records carries
   `x-srih-role-lens` = `required` | `served-by:<operationId>` | `not-a-list` (with a reason);
2. screen part over the route inventory, rendered in simulated mode with a recording client: a page that calls a
   `required` door shows `data-testid="role-lens"`;
3. `LENS_EXCLUDED_SURFACES` names each exclusion with its reason;
4. fixtures prove the check fails without the lens and passes with lens plus own filter.

## Options considered
1. **Contract marker + rendered routes (chosen)**: catches a new door at contract time and a new page at render time.
2. A source-code scan for list components: misses a list built from plain markup, and false hits on pick lists.
3. A manual checklist: not automated (FR-005 asks for an automated check).

## Consequences
Every later list contract adds the marker; the check names any that forgets it. The served-contract inventory and the
route inventory are reused (F-013), not copied.
