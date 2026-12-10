# CR-F016-04 — Web shell (F-010) and record-door fields (F-013) for interactions

**Status**: Proposed; decision DEC-F016-04 (product owner as F-010 owner; architect as F-013 owner). Additive.

| Part | Change | Why |
|---|---|---|
| A | `packages/navigation-catalogue/navigation-catalogue.ts`: item `interactions` becomes `built: true`; F-016 calls `registerFeaturePage("interactions", {ownsSubPaths: true, …})` from `Shell.tsx` (the F-014 pattern) for `/interactions`, `/interactions/<id>`, `/interactions/<id>/edit`, `/interactions/new`, `/interactions/removed` | FR-018, FR-013, FR-035 |
| B | `services/bff/src/records/record-door-fields.ts`: `interactionType` stays filterable; its values are now codes from `interaction.types` (no code change beyond the comment); `removal` is not filterable or sortable on the generic doors (removed rows never appear there) | FR-026, FR-035 |
| C | F-013's quick-create registry gains "Log an interaction" (class business, `create`) | FR-025 |

**Tests**: TS-05 (routing, role hiding of sub-paths), TS-02 (door inventory).
