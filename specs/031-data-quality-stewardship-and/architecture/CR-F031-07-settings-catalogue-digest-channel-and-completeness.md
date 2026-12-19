# CR-F031-07 — F-034 settings catalogue: digest default channel and the completeness lists

**Status**: Proposed; approver the product owner (F-034 owner) (DEC-F031-07). **Owner feature**: F-034 (merged).
Additive.

## Change

- `packages/settings-catalogue/definitions/notifications.ts` gains `notification.digest.defaultChannel`: kind
  `channel`, limits `allowed: ["teams", "email"]`, `fsDefault: "teams"`, `change: "here"`, `ownedBy: "F-031"`.
- A new file `definitions/data-quality.ts` with `dataQuality.completeness.person`, `.organisation`, `.issue`,
  `.position`: kind `list`, `itemKind: "text"`, `minItems: 1`, `maxItems: 5`, `allowed` = the type's field codes
  (`data-model.md` §2), `fsDefault` as FR-014, `change: "here"`, `ownedBy: "F-031"`.
- `kinds.ts` `checkedList`: when `limits.allowed` is given for text items, every item must be one of them and items are
  distinct (refused on save otherwise). Reading stored text is unchanged (a stored unknown code still reads; F-031 then
  treats the list as unusable, A-10).
- The generator writes the five new rows in `admin-items.ts` `NEW_SETTINGS` (CR-F031-10).

## Reused, not changed

`review.months.personAndOrganisation`, `review.months.position`, `stale.days`, `notification.digest.dayAndTime`
(**Observed**). The admin doors (`listAdminSettings`, `changeAdminSetting`, `readSetting`), their logging and their
"no cache" rule.

## Note

Five is F-034's stored list limit (`MAX_STORED_ITEMS`). The person list is exactly five today; a longer list would need
F-034 to raise the limit (hand-off, no change now).

**Evidence**: TS-34 (a change applies with no release; an unknown field code is refused on save).
