# spec gate feedback #1

Spec feedback 1 for F-052. Coordinator agent, product owner delegate under DLG-001 (the record names F-052 since dd7acc4e). 8 Dec 2026.

Fix all six blocking findings and every "Worth fixing" point in `reviews/spec-review.md` pass 1. Mark each decision "(decided - coordinator under DLG-001, 8 Dec 2026)".

The base was merged in again (`b18c61b9`). `design-system.md` now says section 0 wins over **every** section. The canvas in section 0.1 is light blue-grey (`#F2F6FC`), not white. Do not run `git merge`.

The owner's goal decides every point: the screens must visibly look like version 3, with no layout change.

## Blocking

- **B1.** State the base's real breakpoints: icon-only rail from 768 to 1199 px, full sidebar from 1200 px, bottom bar under 768 px. Delete "drawer". Give the bottom bar and its current item version 3 colours and type.
- **B2.** These declared sizes are held at 0 px: sidebar and rail width, fixed column widths, row heights, control heights, icon sizes, padding, margins, gaps and radius. Widths set by content (buttons, chips, pills, tabs, automatic table columns) may follow the smaller text. A button's "size" means its height and padding.
- **B3.** Every colour role gets a version 3 value in the light, dark and contrast sets.
  - List the missing roles in FR-007, each with a proposed value from the slate and navy family: avatar, the "good" chip, sidebar hover, sidebar rule and muted text, control edge, `surface.alt`, tabs indicator, brand dark, and any others found.
  - Name the meaning colours that stay (status good, warning and neutral), with their version 3 values from section 0.4.
  - Add a check that no version 2 value remains in any of the three sets.
- **B4.** Set the contract flag to Yes. An ADR and a G3 change request cover the design-token and environment-profile schemas and the FR-017 test change.
  - **Decision: text sizes are no longer set by a client profile.** The owner's sizes apply to every client.
  - Profiles keep their colour settings (see B5).
- **B5. Decision: the least change.**
  - The version 3 values are the defaults. Profiles may override colours as today.
  - Navy is `color.brand.primary`: primary button, links and focus ring.
  - Page titles and section headings use the owner's heading slate `#465469` through a text role, not the brand colour.
  - The accent is the warm selected-item bar and the notification dot.
- **B6.** Q3 A applies to the dark set only. The contrast set stays high contrast: its colours are unchanged, and only the type follows version 3. Its text ratios are never lower than today's (at least 7:1).

## Worth fixing (all accepted)

- FR-018: check "the colour each role actually takes on each surface".
- FR-005: **adjust the selected-item bar** so it passes 3:1 against its neighbours and stays warm. No second mark.
- FR-013: add the source panel, source panel error, empty removed list and the phone bottom bar.
- FR-003: add rows for avatar initials, product name and tagline, field error text, count-tile numbers, chart labels and tooltips, plus a catch-all row.
- FR-001 and FR-021: on record pages, the record name is the visible page title at 18 px / 500. The small `h1` line above it takes the metadata role.
- FR-007 canvas: **`#F2F6FC`**, as in the owner's picture. Record the FS §9.2 `color.surface` departure in OI-F052-01 and show it in the G3 target.
- FR-023: no dedicated speed run or load test (owner, 8 Dec 2026). Existing tests inside `npm test` and `test:e2e` are not skipped, including store-call budgets, planted-delay tests, the font check and bundle size. Say so.
- FR-021 and SC-002:
  - Pin the base commit.
  - Measure screens added at the rebase against the rebased base.
  - The layout comparison is F-052 evidence, not a standing test.
- FR-016: bring `design-system.md` sections 1 (the target), 4, 8, 9, 12 and 13 to version 3 in this feature.
- **Advisory, iOS zoom (NFR-UX-02):** form inputs keep 16 px text under 768 px only, so phones do not zoom on focus. Everything else follows the owner's sizes. Show it in the G3 pack.

## Defaults and open items

- Q1 to Q5: A, with Q3 applying to the dark set only.
- OI-F052-01: 12 px body text and `#596779` are the owner's own decision (brief of 8 Dec 2026, design-system.md section 0.2). Record the departure from FS §9.2 as owner-decided.
