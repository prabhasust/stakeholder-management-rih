# CR-F023-04 — Navigation catalogue (F-010): the "Risks" item is built

**Status**: Approved (plan feedback 1, 7 Dec 2026, coordinator under DLG-001; DEC-F023-05). **Owning feature**: F-010
(merged). One value.

## Change
`packages/navigation-catalogue/navigation-catalogue.ts:86`: `{ groupKey: "engagement", itemKey: "risks", title: "Risks",
path: "/risks", built: false }` → `built: true`. The page is registered with `registerFeaturePage("risks", {ownsSubPaths:
true, render})` (CR-F014-03's mechanism, unchanged).

## Tests
TS-02 (the started system serves `/risks` and its sub-paths), F-010's navigation tests updated for the one value.
