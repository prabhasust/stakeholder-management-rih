# CR-F026-02 — Navigation (F-010): the Accountability item is built

**Status**: Proposed (G3); decision DEC-F026-02 (product owner). **Owning feature**: F-010 (merged).

## Why
The item exists but is not built:
`{ groupKey: "engagement", itemKey: "accountability", title: "Accountability", path: "/accountability", built: false }`
(**Observed**, `packages/navigation-catalogue/navigation-catalogue.ts:87`). FR-011 asks for "Accountability" under
Engagement. The environment profiles already give the item to the six roles of FR-011 (**Observed**,
`tests/fixtures/environment-profiles/simulated-local.json:142`), so no setting changes.

## Change
- `built: true`. Title, group, key and path unchanged.

## Tests
TS-11 (the six roles see "Accountability" under Engagement; the three others do not, and a direct visit shows the
shell's refusal); TS-02 (the started system serves `/accountability`). F-010's navigation tests that expect `built:
false` for this item are updated in the same task (`tests/unit/shell/navigation-catalogue.test.ts`).

## Rollback
Revert with F-026; the item returns to `built: false` and the shell shows "not ready yet".
