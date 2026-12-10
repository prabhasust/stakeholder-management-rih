# CR-F024-04 — Record pages give the Documents tab a place; the quick link opens it

**Status**: Proposed (G3; DEC-F024-04). **Owning features**: F-014 and F-051 (person and organisation pages), F-016
and F-018 (interaction page slot), F-021 (commitment page), F-023 (risk page), F-050 (quick link row). **Additive.**
**Source**: FR-013; F-050 FR-055, UI-27; F-021 CR-F021-09 (the precedent); research R-07, R-14.

## Part A — Person and organisation pages
`apps/web/src/features/register/PersonRecordPage.tsx` (tabs at :193-199) and `OrganisationRecordPage.tsx` (:113-117)
render a `documents` tab last (`RECORD_TAB_ORDER` already ends with `documents`, **Observed**
`record-page-slots.ts:24`), filled from `registerRecordPageSlots("contact" | "account", {tabs: {documents}})`; the tab is
drawn only when a feature registered it. F-014's `LinkedRecordsSection` "Documents" list stays (CR-F024-06 links its
rows to the page).

## Part B — Interaction, commitment and risk pages
- Interaction: the existing `documents` slot (`InteractionRecordPage.tsx:217`) renders every registration, F-018's
  attachment card and F-024's Documents tab, in that order.
- `CommitmentRecordPage.tsx` and `RiskRecordPage.tsx` render the `documents` slot below their related lists, the same
  way (they do not use `RecordTabs`, **Observed**).

## Part C — Quick link
`apps/web/src/shared/records/QuickLinkRow.tsx` gains `onDocuments?: () => void`. "Documents" is drawn only when it is
given, as a button that opens the page's Documents tab (the CR-F021-09 rule for "Next steps"). F-024 does **not**
register a page under `documents` for `/documents/for/{id}`, which would collide with the page address
`/documents/{driveId}/{itemId}` (R-07). Each page that has the tab passes `onDocuments`.

## Tests
Existing page and quick-link tests still pass; new tests: the tab appears on the five pages for a user who may open the
record, and the quick link opens it.

## Rollback
Revert; the pages lose the tab and the quick link is not drawn.
