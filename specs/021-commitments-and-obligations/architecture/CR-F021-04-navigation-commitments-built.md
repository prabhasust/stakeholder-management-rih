# CR-F021-04 — Navigation (F-010): the commitments item is built and titled "Commitments"

**Status**: Proposed (G3); decision DEC-F021-05 (product owner). **Owning feature**: F-010 (merged).

## Why
The navigation item for commitments exists but is not built:
`{ groupKey: "my-work", itemKey: "my-commitments", title: "My commitments", path: "/my-commitments", built: false }`
(**Observed**, `packages/navigation-catalogue/navigation-catalogue.ts`, the `my-work` group, item key at :38).

FR-017 lists **every** commitment the user may open, not only their own, so the title "My commitments" would mislead.

## Change
- `built: true`.
- `title: "Commitments"` (**Proposal**; DEC-F021-05 option A).
- `itemKey` and `path` are unchanged, so the Home tile (`HomeTiles.tsx:14`) and the icon mapping
  (`navigation-icons.ts:8`) keep working.

Option B keeps the title and opens the list with the "Owner: me" filter set. It is not recommended, because FR-017 asks
for everything the user may open.

## Tests
TS-02 (the started system serves `/my-commitments`); TS-28 (the navigation shows "Commitments"); TS-38 (F-010's
navigation tests, with their expected titles updated in the same task).

## Rollback
Revert with F-021. The item returns to `built: false`, and the shell shows "not ready yet".
