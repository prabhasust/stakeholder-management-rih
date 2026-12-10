# F-024 screen review (T097, T098)

**Ready for review.** Reviewed 10 December 2026 by the builder, from the pictures in `screens/` (synthetic data) and the
running app, against `design/design-system.md` theme v3 (§0), §8 shared components, §9 list pattern, §12.1 record page,
§12.4 form pattern and §13, and against `contracts/document-screens-ui.md`. This is the builder's own review, not an
independent one: the coordinator and the product owner judge the screens.

Pictures are named `<screen>-<set>-<width>.png`: every screen and named state in light at 1440 × 900, 1024 × 768 and
390 × 844, and UI-01 and UI-02 also in dark and contrast (117 pictures). A page is taken whole, the Documents section of a
long record page as the section alone, and a dialog as the window shows it. Take them again with
`npm run test:e2e:shots-documents`.

## Which pictures were opened

- **Before the fixes, 1440:** UI-01 interaction section (light, dark), person tab, empty, error, loading, incomplete; UI-02
  page (light, dark); UI-03 empty form; UI-04; UI-05 A, B, C; UI-06; UI-07 soft delete.
- **After the fixes, 1440:** UI-01 interaction section, error; UI-02 page, label not applied, file missing (before and after
  D10), archived, executive, moving (M-19), M-02; UI-03 M-04, M-23; UI-05 A and A with M-13.
- **1024 and 390, opened only where the layout changes or a defect showed:** before the fixes UI-01 interaction section at
  1024 and 390, UI-02 page at 390, UI-03 empty form at 390; after the fixes UI-02 page at 1024 and 390, UI-01 interaction
  section at 390, UI-05 A with M-13 at 390.
- **Not opened:** the rest (the other refusals of UI-03, which differ only in the words under a field; the contrast pictures;
  the dialogs at 1024). The file list is in `screens/`.

## Found and fixed (each with a browser check that failed first: `tests/e2e/document-screen-review.spec.ts`)

| # | What was wrong | Rule | Fix |
|---|---|---|---|
| D1 | The document page put all seven actions in its header, so the title wrapped into two tall lines and the four facts stacked down the card | UI-02 "Action bar"; §12.1 header (one primary, few actions) | The header keeps Open, Download and "Edit in Microsoft 365"; Change details, Link a record, Link a person, Hand over and Soft delete or Archive sit in an action bar under it (`DocumentPage.tsx`, `documents.css`) |
| D2 | Details and Labels showed each value indented under its name (the browser's own list style) | §12.1; the commitment and risk pages' details | Name and value side by side in two columns (`documents-facts`) |
| D3 | A tab row ran the title and its type and date together on one line, the type icon touching the title | §8 `ListRow`: title over a muted second line | The title over the second line, as `ListRow` draws them (`DocumentsTab.tsx`) |
| D4 | "Document date from" and "to" had their label beside the box; every other filter has it above | §8 `FilterSelect` | The label above its box, linked by `htmlFor` (`DateFilter`) |
| D5 | The Labels section had no "Try the label again", though UI-02 and quickstart scenario 4 ask for it (the door was built at T066; the button was never added) | UI-02 Labels; FR-003 | The button for a user the backend allows (`retryLabel`); labelled → the page is read again; still not → M-25 in the section (`DocumentLabels.tsx`) |
| D6 | The link dialogs' title was body text, and their buttons put the main action before Cancel | §12.4 (footer: secondary, then primary); F-052 FR-003 (dialog title is a heading) | `SectionTitle` and `ActionBar`, as the upload, change and removal dialogs already do (`LinkDialogs.tsx`) |
| D7 | A tab with no documents, or none matching, said so in a bare line | F-051 `EmptyNote` (the designed empty state inside a card) | `EmptyNote` with the document icon |
| D8 | On a phone a tab row squeezed its title between the "Document" chip and the marks, one or two words a line | FS 9.7 (under 768 px); §8 list row | Under 768 px the row wraps: the chip, then the title across the row, then the marks (`documents.css`) |
| D9 | On a phone a linked person's role chip ("Policy setter") and "End link" broke onto two lines | as F-023 defect 6 | Under 768 px chips and buttons in a row keep one line; the row wraps around them |
| D10 | The page said "This file can't be found…", "This document is archived…" and the words after an upload as a bare line between the cards; after D1 the action bar also touched the header card | §12.5 `Callout`; the card spacing of the record page | The messages sit in the shared `Callout` (amber for a problem, info otherwise); the action bar keeps the cards' spacing |

## Seen and left as it is

- **The responsible person, and the author of each History entry, read "Hub user".** The pack's document owners have no
  internal person record the F-014 name read finds, even after the internal-people sync (tried for the picture run; it
  changed nothing). The F-021 pictures show the same placeholder. A data matter for the pack, not a screen defect.
- **The main action is orange, not navy.** §0.2 asks for a navy primary button; the shared `PrimaryButton` in this build is
  the accent orange on every merged screen (the F-021 and F-023 pictures too). Not restyled inside a feature (§13 rule 2).
- **A page title that wraps has a tall line gap** (phone). It is the shared `WorkRecordHighlights` name style; not restyled.
- **The hand-over dialog puts Save before Cancel.** It is F-014's shared `OwnerPicker`, used as it is (UI-06).
- **"Stored here" shows the `source` icon (an arrow).** The shared icon set has no better one and no document icon
  (T036 ASSUMPTION); a person may add icons to the design system.
- **Upload and Link a document are secondary buttons.** The record page around the tab already has its one primary action
  (§8: one primary per view).
- **In the whole-page phone pictures the bottom bar appears part way down.** It is fixed to the window; the picture is
  taller than the window (as F-023 recorded).
- **The label names read "placeholder-label-general" and "placeholder-retention-a".** They are the synthetic settings; the
  client sets the real names (OI-F024-10).
- **The page being moved (M-19) is the words and a Back link only,** as UI-02 says. The backend does not answer `moving`
  yet (FR-020, owner decision of 10 Dec); the picture replaces the reply in the browser.
- **M-02 after an upload sits in an info callout,** like M-01 and M-26: the page is handed only the words, not their kind.
- **A refusal above a dialog's buttons (M-13, M-23) is plain text.** It is F-014's shared `FormProblem`, as on every form.
- **At 1024 a long label name breaks inside the narrow Labels card** ("placeholder-label-" / "general"); synthetic names.
- **On a phone a tab row takes three lines** (chip, title, marks). Chosen over a one-word-a-line title (D8).
- **Date boxes show the browser's own "dd/mm/yyyy" and calendar button.** Native date input, as the shared `DateField`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `design/design-system.md` | version 2 with theme v3 §0.1 to §0.9 | `6f085aed772e` |
| `specs/024-documents-and-correspondence/contracts/document-screens-ui.md` | G3, viewport line corrected at T097 | `ed50d6453054` |
