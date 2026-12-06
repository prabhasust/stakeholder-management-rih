# CR-F014-03 — Web app shell (F-010): feature pages and record sub-paths

**Needs input.** Change request on F-010's merged shell and navigation catalogue. Decision **DEC-F014-03**; owner:
product owner (F-010 owner role, WVR-001); decided at G3. Additive.

## Why (Observed)

- `apps/web/src/features/shell/components/Shell.tsx:43-55` (`pageFor`) shows `NotReadyYetPage` for both
  `not_ready_yet` and `item_page`: no built item can show its page.
- `apps/web/src/shared/shell/route-decision.ts:39` makes any sub-path of an item (`/stakeholders/<id>`) `not_found`.
- `packages/navigation-catalogue/navigation-catalogue.ts:80-81`: `stakeholders` and `organisations` are `built: false`.

## Change

| Artifact | Change |
|---|---|
| `apps/web/src/shared/shell/feature-pages.ts` (new, shared) | `registerFeaturePage(itemId, render(path) → {title, content} \| null)`; `featurePageOf(itemId)` |
| `Shell.tsx` `pageFor` | `item_page` → the registered page; none registered → `NotReadyYetPage` (as today) |
| `route-decision.ts` | an allowed item whose registration declares `ownsSubPaths` decides `item_page` for its sub-paths; every other sub-path stays `not_found`; role hiding unchanged |
| `navigation-catalogue.ts` | `stakeholders`, `organisations`: `built: true` |

## Tests

Existing shell suites pass; a registered item shows its page; an unregistered built item still shows "not ready";
a sub-path of an item without `ownsSubPaths` is still not found; a role that may not see the item still gets
`not_found` for its sub-paths.

## Rollback

Revert; the register pages become unreachable, the shell is as before.
