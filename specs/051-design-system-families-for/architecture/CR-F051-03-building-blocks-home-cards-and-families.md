# CR-F051-03: F-013 building blocks: Home card registry and the page, card and section-title components

**Status**: Proposed (decided at this G3) | **Changes**: `specs/013-record-screens-framework/contracts/building-blocks-ui.md` (F-013, merged), adding to its "Registries" and building-block lists | **Owner of the changed artifact**: F-013 tech lead | **ADR**: ADR-F051-01

The file name keeps its first words for history. The work-record and feed families of the first plan moved out (`review/moved-out.md`).

## Patch (additive only)

| Section | Added | Requirement |
|---|---|---|
| Registries | `registerHomeCard({ row, id, load })` with the rows `due-soon`, `recent-changes`, `to-confirm`, `needs-attention` and `open-risks`. `load` calls the registering feature's own door as the user, and Home shows only what it returns, with the trust facts of the reply (`families-ui.md` §5.1). A refused read draws nothing | FR-041 |
| Building blocks | `Page`, `Card` and `SectionTitle` (`shared/theme-components/`): every screen is a `Page` of `Card`s, every titled card has a badge icon, and a card for a kind of item takes `kind` | FR-021, FR-049 to FR-051, FR-058 |
| Building blocks | `RecordHeader`, `RecordList` and the framework's page frames take their surfaces from these components (no change to their props) | FR-056 |

Nothing existing in `building-blocks-ui.md` changes in meaning. No HTTP contract changes.

## Rollback

Revert the merge. No feature uses the registry yet.

## Sources

Spec FR-021, FR-041, FR-049 to FR-051, FR-056, FR-058 (revised); `building-blocks-ui.md` (`080c4e2ff05f`).
