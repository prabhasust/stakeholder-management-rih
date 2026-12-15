# CR-F021-03 — Stakeholder register (F-014): commitments list with overdue and "open" filter, Commitments tab

**Status**: Proposed (G3); decision DEC-F021-04 (product owner). **Owning feature**: F-014 (merged). F-014 FR-003
hands "which values count as open" to F-021 to F-024; F-023 did the same for risks with CR-F023-03.

## Why
FR-026 and Story 6 sc. 5 need three things on person and organisation pages:
- each commitment carries the overdue marking (icon and word);
- an "open" filter shows only Open and In progress commitments;
- a "Commitments" tab and the "Next steps" quick link show the open commitments.

What exists today (**Observed**):
- **Backend list**: reads `title`, `status` and `dueDate` and returns the stored status word
  (`services/bff/src/register/register-facts.ts:52`).
- **Web list**: shows the stored status and has no commitments filter. Only risks have one ("Open risks only",
  `apps/web/src/features/register/LinkedRecordsSection.tsx:39-50`).
- **Person page**: builds its tabs by hand (`PersonRecordPage.tsx:190`).
- **Organisation page**: builds Summary plus Interactions (`OrganisationRecordPage.tsx:109`). Neither page reads
  `slots.tabs`.

## Change
- **`register-facts.ts`**:
  - the commitment row also reads `state`;
  - it returns `dueState` and the status word from `packages/commitment-rules`;
  - removed commitments are left out (FR-011).
  - The other three tables are unchanged.
- **`LinkedRecordsSection.tsx`**:
  - commitments get a `LinkedCommitments` list with a checkbox "Open commitments only" (on by default);
  - each item carries the overdue icon and the word "Overdue" when `dueState` is `overdue`;
  - the title becomes a link to `/my-commitments/<id>` (the T017 assumption at :4 is met for commitments).
- **Tabs**:
  - `PersonRecordPage.tsx` and `OrganisationRecordPage.tsx` add the tabs registered through F-013's
    `registerRecordPageSlots(table, {tabs})`, in `RECORD_TAB_ORDER` (`record-page-slots.ts:22`, which already names
    `commitments`).
  - F-021 registers a "Commitments" tab for `person` and `organisation`, listing their open commitments.
- **Quick link**: `OrganisationRecordPage.tsx` shows the `QuickLinkRow`, as the person page does
  (`PersonRecordPage.tsx:179`), so "Next steps" appears on both (CR-F021-09).
- **F-014's own documents**: its data model and UI contract say the same.

## Tests
TS-25 (lists, filter, overdue marking, tabs and quick link as each seeded user, from the answer key); TS-04 (no hidden
commitment counted or named); TS-38 (F-014's suites).

## Rollback
Revert with F-021. The pages fall back to F-014's lists without the filter and without the tab.
