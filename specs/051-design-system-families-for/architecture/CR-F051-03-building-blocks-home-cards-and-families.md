# CR-F051-03: F-013 building blocks: Home card registry, work-record and social-feed families, preview text

**Status**: Proposed (decided at this G3) | **Changes**: `specs/013-record-screens-framework/contracts/building-blocks-ui.md` (F-013, merged), adding to its "Registries" and building-block lists | **Owner of the changed artifact**: F-013 tech lead | **ADR**: ADR-F051-01

## Patch (additive only)

| Section | Added | Requirement |
|---|---|---|
| Registries | `registerHomeCard({ row, id, load })` with the rows `to-confirm`, `due-soon` and `needs-attention`. `load` calls the registering feature's own door as the user, and Home shows only what it returns (`families-ui.md` §2.7) | FR-041 |
| Building blocks | `pinOrder` (`shared/records/pinned-order.ts`), the one definition of the pinned groups (FR-007) | FR-007 |
| Families | `shared/families/work-record/`: `WorkRecordHeader`, `RelatedList`, `SavedViewsPlace`, `QuickViewDrawer`, `highlight-facts.ts`. `shared/families/social-feed/`: `FeedCard`, `CapturedItem`, `SystemEntry`, `Acknowledgements`, `Composer`, `NotesThread`, `feedPreviewText`, and a re-export of `ConversationList` | FR-001 to FR-003, FR-006, FR-008 to FR-014, FR-021 |
| Rule | A notification or preview built from a feed entry uses `feedPreviewText` only | FR-013 |

Nothing existing in `building-blocks-ui.md` changes. No HTTP contract changes.

## Rollback

Revert the merge. No feature uses these yet.

## Sources

Spec FR-001 to FR-014, FR-021, FR-041 (`e8e1218eda3d`); `building-blocks-ui.md` (`080c4e2ff05f`).
