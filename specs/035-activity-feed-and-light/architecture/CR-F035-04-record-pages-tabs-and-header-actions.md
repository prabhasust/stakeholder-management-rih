# CR-F035-04 — Record pages (F-013, F-014, F-021): registered tabs and header actions

- **Raised by** the F-035 plan session (agent), 10 Dec 2026. Owners: architect (F-013), product owner (F-014, F-021).
- **What changes** (research R-16):
  - **A. F-013 shared**: new `apps/web/src/shared/records/record-header-actions.ts` with
    `registerRecordHeaderAction(tables, {id, render(record)})` and `recordHeaderActionsOf(table)`; the order of
    registered actions is fixed after a page's own actions. `RECORD_TAB_ORDER` (`record-page-slots.ts:28`) gains
    `activity` after `timeline`.
  - **B. F-014**: `PersonRecordPage.tsx` and `OrganisationRecordPage.tsx` draw the tabs of `recordPageSlotsOf(table).tabs`
    after their own (today they ignore `slots.tabs`, **Observed** `PersonRecordPage.tsx:198-207`,
    `OrganisationRecordPage.tsx:117-121`) and the registered header actions after their own
    (`PersonRecordPage.tsx:157-169`, `OrganisationRecordPage.tsx:129`).
  - **C. F-021**: `CommitmentRecordPage.tsx` gains a tab strip "Details" (today's content) plus registered tabs, and draws
    registered header actions in `RecordActions` (`CommitmentRecordPage.tsx:91-127`).
  - F-035 then registers the "Activity" tab for `person`, `organisation`, `commitment`, `issue`, and the actions "Follow"
    (person, organisation, issue) and "Mention a colleague" (all four), with no F-035 code in those page files. F-022's
    issue page reads the same slots (OI-F035-07).
- **Why:** FR-006, FR-012, FR-015; P3 (one registration path); the pages hard-code tabs and actions today.
- **Impact:** design — additive; a page with nothing registered looks as before (TS-24 compares the F-014 and F-021 page
  screenshots without F-035's registrations); tests — F-014's and F-021's e2e suites unchanged; risk — low.
- **Gates to re-approve:** none if the owning suites pass unchanged.
- **Decision:** pending (architect; product owner), DEC-F035-03.
