# CR-F025-05 — Navigation catalogue (F-010): the "Priority map" item is built

**Status**: Proposed (G3). **Owning feature**: F-010 (merged). One value. Decision: DEC-F025-04.

## Change
`packages/navigation-catalogue/navigation-catalogue.ts:82`: `{ groupKey: "relationships", itemKey: "priority-map",
title: "Priority map", path: "/priority-map", built: false }` → `built: true` (**Observed**). The page is registered
with `registerFeaturePage("priority-map", {ownsSubPaths: true, render})` (`apps/web/src/shared/shell/feature-pages.ts:20`,
unchanged). The area `priority-map` (`packages/access-model/areas.ts:10`) and icon `map` already exist.

## Tests
TS-02 (the started system serves `/priority-map` and its sub-paths), F-010's navigation tests updated for the one value.
