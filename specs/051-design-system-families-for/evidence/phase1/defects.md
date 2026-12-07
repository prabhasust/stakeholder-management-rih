# Phase 1a: defects found and how each was fixed

Found by looking at the pictures in this folder and by running the browser tests, 7 Dec 2026. Synthetic data only.

| # | Defect | Fix |
|---|---|---|
| 1 | The toolbar wrapped untidily: two filters per line beside the search box, with a large gap | Search, "Include archived" and the view toggle share the first line; the four filters have the second |
| 2 | With the panel open the table was cut off and scrolled sideways | Beside the panel the table shows name, organisation and status; the rest is in the panel |
| 3 | The panel's close cross took a line of its own | It sits in the top right corner, level with the name |
| 4 | Cards showed a stray "·" when a record had no position | The dot is drawn only between a position and an organisation |
| 5 | Card names were underlined blue-green links, unlike the table | Bold names, underlined on hover |
| 6 | "No stakeholders yet" and "No match" were loose lines of text | Centred in a card, like the error message |
| 7 | A person page said "Person" twice above the name, and its sections touched each other | The second label is kept for screen readers only; sections are spaced |
| 8 | Phone: the detail sheet was cut off on the left | The panel's padding is inside its width |
| 9 | Phone: four full-width filters pushed the list off the first screen | Two filters to a line |
| 10 | Tablet (1024): the table scrolled sideways | Values and headings wrap below 1280 |
| 11 | Accessibility: the two account buttons showed words that their names did not hold (WCAG 2.5.3) | The initials are drawn by the stylesheet; the sidebar button's name includes the role |
| 12 | Organisation page: tabbing out of the Move or Confirm dialog landed on a link that opened a preview, so Escape seemed not to close | The actions follow the details again, as before the redesign |

## Coordinator review fixes (T018 reopened)

From `review/coordinator-review-phase1.md`, 7 Dec 2026. Pictures: `person-page-light-1440.png`, `person-page-light-390.png`,
`organisation-page-light-1440.png`, `person-page-scrolled-1440.png`.

| # | Review item | Fix |
|---|---|---|
| R1 | Record header was a band with a rule under the name, the status chip loose below it, Edit loose further down | One header card (`RecordPageHeader`, shared by the person and organisation pages): 96 px mint circle; serif name with the status chip beside it; one muted line "position title · organisation link"; "Relationship owner: <name or No primary owner>"; Edit as a secondary button at the top right. No primary button: "Log interaction" comes with F-016. No rule |
| R2 | A loose Edit button between the roles line and the tabs | The roles line is inside the header card, across its bottom; Edit, Archive and Confirm record sit in the header's top right. The Edit form opens under the header card |
| R3 | Trust strip and key facts in the header | A "Key facts" card in the right column, directly above Owners: the facts the header does not show (person: last contact; organisation: part of, last contact), then the trust strip |
| R4 | "Person" shown above "Back to Stakeholders" | The page heading is kept for screen readers only on the two record pages; the breadcrumb says "Workspace / Person" |
| R5 | "Commitments" overflowed its count tile | In the right column each tile is as wide as its label, and the tiles share the rest; numbers stay serif |
| R6 | Footer: two lines with "Placeholder" after every value | "Help · <support contact> · Privacy notice · Version local", then the Acknowledgement of Country and one muted note "Placeholder text; the client sets these." Each value keeps its "Placeholder" mark for a screen reader only |
| R7 | The sidebar looked short on long pages | `person-page-scrolled-1440.png`: one 1440 × 900 screen at the foot of the page; the sidebar fills the left edge (it is sticky, full height) |

Notes for the reviewer:
- **Support contact kept (F-010 FR-022).** The review asked for the word "Support" on the line. F-010 FR-022 (from FS §9.3)
  says the footer MUST show the support contact, and F-010's footer spec checks its value. The line shows the profile's
  support contact in that place, as before. The UST profile's own values begin with "Placeholder", so that word still
  appears inside them; a client profile's values will not.
- **One F-050 locator changed.** `tests/e2e/design-people-directory.spec.ts` looked for the four header facts inside the
  header band. "Last contact" is now in the Key facts card, so the spec looks for them on the person page. Its assertions
  (each fact shown once, "Hidden" when masked) are unchanged.
- **Organisation actions stay after Details** (defect 12 above). The organisation header has no buttons; Move, Archive and
  Confirm keep their own width there now instead of stretching across the column.
- No prop of `RecordHeader`, `RecordList` or `ViewToggle` changed. `HeaderBand` and `ProfileBand` are unchanged and still
  serve the style guide.
- The list pictures at 1440 and 390 were taken again in the same run, so their footers show the new footer.
- Follow-up from the coordinator: on a phone the header's "position · organisation" line wrapped and left the "·" at the
  start of the second line. The dot is now drawn only between facts on the same line (`person-page-light-390.png`).

## Known and left as they are

- The unticked "Include archived" box is white in the dark and contrast sets (the browser's own drawing).
- "Include archived" is a large 32px box: the hub's minimum target size.
- On a phone the table view scrolls sideways inside its card, as before. The card view does not.
- In the full-page pictures the sidebar ends at the first screen height, and the phone's bottom bar appears mid-page. Both
  are how a full-page picture is taken; in the browser they stay in place.
- On a phone the footer's first line wraps, and a "·" can end or start a wrapped line ("Help ·"). The header line no
  longer does this; the footer is left for a later pass because its Privacy notice is a button and needs its own fix.

## Home and sign-in (phase 1b, 1440 and 390)

- Fixed: the bar rows of a type chart started and ended at different places, because the number column was as wide as
  its own number. The shared `StatusBar` now gives that column one width.
- Fixed: a user with one shortcut tile saw it stretched across the page. The tile keeps a tile width.
- Left: the large numbers use the display font's old-style figures, so "35" and "28" sit at slightly different heights. It
  is the approved font, as on the first screen.

## Phase 2: shell pages, organisations, forms, dialogs, style guide and proving pages (1440, 1280 and 390)

- Fixed: at 1280 the last column of both list tables was cut off. Values now wrap below 1440.
- Fixed: a long page name pushed the account button onto a second line of the top bar.
- Fixed: the style guide's page title was drawn as the small record-page label, because the page shows a title row as a
  sample.
- Fixed: the proving list's search and filters sat loose on the canvas. They are in a card now.
- Fixed: the privacy notice, the duplicate warning and the style guide's headings used the browser's default sizes.
- Fixed: at 375 the style guide scrolled sideways (its radio groups and sample preview card).
- Fixed: in forced colours the current menu item lost its underline.
- Left: dates read "Sept", "June" and "July" (the browser's Australian short month).
