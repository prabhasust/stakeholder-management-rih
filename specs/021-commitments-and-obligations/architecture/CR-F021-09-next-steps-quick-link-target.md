# CR-F021-09 — Design system (F-050): the "Next steps" quick link opens the record's Commitments tab

**Status**: Proposed (G3); decision DEC-F021-04 (product owner). **Owning feature**: F-050 (merged).

## Why
`QUICK_LINKS` holds `{ label: "Next steps", itemKey: "next-steps", feature: "F-021" }`. The row draws a link only when
`featurePageOf(itemKey)` exists, and the link goes to `/<itemKey>/for/<record id>` (**Observed**
`apps/web/src/shared/records/QuickLinkRow.tsx:12-32`). `next-steps` is not a navigation item key, and nothing
registers it. FR-026 asks for "Next steps" to open the person's or organisation's open commitments. The record page's
"Commitments" tab already shows that list (CR-F021-03), read from F-014's linked list. A second page, or a person
filter on `listCommitments`, would show the same list twice.

## Change
- The "Next steps" entry becomes an in-page link. It is shown when the page has a registered "Commitments" tab
  (`registerRecordPageSlots(table, {tabs})`, CR-F021-03) and the user's role may open commitments. It selects that tab
  and moves focus to its heading. No new route is added, so no `/my-commitments/for/…` path exists to clash with a
  commitment id.
- Its label and its position as the first of the four links stay.
- The style guide's build-state example follows.

## Tests
- TS-25: on the person and the organisation page, the link is shown when the role may open commitments and the tab is
  registered. It selects the tab with the open commitments, and it is absent otherwise.
- TS-38: F-050's quick-link tests updated for the in-page target.

## Rollback
Revert with F-021. The link is hidden again, because nothing registers a commitments tab.
