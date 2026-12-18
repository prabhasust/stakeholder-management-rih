# Coordinator review of phase 1a screenshots, 7 Dec 2026, 11:10

**Blocked:** fix the person page first, before the product owner sees the screen.

The reviewer is the coordinator agent (claude-coordinator) under DLG-001. Images reviewed: `evidence/phase1/*.png`, the snapshot at 11:00. They were compared with `design/target.html` panel 2, `design/design-system.md` §9 and §12.1, and the owner's concept screen "Stakeholder 360". That screen is held outside the repository and its theme is described in §12.1.

## Accepted as they are
- The stakeholder list in table view and card view; the toolbar; the filter pills; the selected row; the detail panel at 1440, 1024 and 390; the loading, empty, no-match and error states; focus; dark and contrast.
- `side-by-side.md` lists differences and explains each. They are accepted: the grouped menu, which the owner confirmed at 09:45 ("Keep grouped menu"); "+ Create"; the four filters; the "More than 25" count; no sorting.

## Reopened: T018, the person page (§12.1 "Before F-016 is merged")
`person-page-light-1440.png` still shows the old layout. Fix the items below, then capture the person page again at 1440 × 900 and 390 × 844. Also capture the organisation page, which has the same header, at 1440 × 900.

1. **Record header (§12.1):** one card, laid out as follows.
   - The 96 px mint initials circle sits on the left.
   - Beside it, in a column: the name as the serif title; then, on one muted line, "<position title> · <organisation>" with the organisation as a link; then the muted line "Relationship owner: <name or No primary owner>".
   - The status chip ("Active") sits in the header, beside or under the name. It does not sit loose below the card.
   - "Edit" is a secondary button at the top right of the header. Any primary action the user may take goes there too, as the amber button.
   - Remove the horizontal rule under the name.
2. **Roles line:** "Roles across linked records" and its chips go directly under the header, inside the header card or just below it. There must be no loose button between it and the tabs.
3. **Trust strip and facts:** the trust strip ("General · People in the first team area can see this · Entered in the hub · Entered by a person") and the key facts (position title, organisation, owner, last contact) move to the right column. They go in a "Key facts" card above the Owners card, as §12.1 says. Facts that are now in the header are not repeated.
4. **Duplicate label:** remove the visible "Person" line above "Back to Stakeholders". The breadcrumb already says "Workspace / Person". Keep the hidden label for screen readers if a test needs it.
5. **Count tiles:** the label "Commitments" overflows its tile at 1440. Make the three labels fit, by sizing the tiles to their content or wrapping the label. Keep the serif numbers.
6. **Footer (cause C10):** show one quiet line, "Help · Support · Privacy notice · Version local", and the Acknowledgement of Country line below it. Show the word "Placeholder" once at most, as a single muted note ("Placeholder text; the client sets these"), not after every item. The FS §9.3 contents stay.
7. **Sidebar on long pages:** `defects.md` says the short sidebar in the full-page pictures comes from how the picture is taken. Add one viewport-size picture of the person page scrolled to the bottom (`person-page-scrolled-1440.png`). It must show the sidebar still filling the left edge.

Rules for this fix:
- Compose with the existing parts and make no prop change to `RecordHeader`, `RecordList` or `ViewToggle`.
- If §12.1 cannot be met without one, you may add one **optional** prop. Change no existing prop, and record the addition in `implementation-notes.md`.
- Behaviour, data, access, masking ("Hidden") and the DOM text that F-014's suites assert stay the same.
- Run the register and person-page tests and the screenshot spec.
- Then tick T018 again and STOP, as T019 says. Do not start phase 1b: `review/owner-acceptance.md` does not exist yet.

## Not a defect
- The tab style (a mint pill with an underline) matches §12.1.
