# After: every screen beside the target

Pictures: this folder, `<entry id>-light.png` at 1280 by 800 for every entry of `tests/e2e/design-screens.ts`, and
`-dark.png` and `-contrast.png` for `shell-home`, `shell-sign-in`, `register-stakeholder-list` and
`register-person-page`. Target: `design/target.html` and `design/design-system.md` version 2 (Amendment B). The list
and person page are also compared point by point in `../phase1/side-by-side.md`.

## The items, as version 2 reads them

| Item | What is checked |
|---|---|
| S | Deep green full-height sidebar, light text, an icon per item, mark and name, groups, mint current item |
| H | Top bar with breadcrumb, search with "Ctrl K", "Simulated data" pill, initials; large serif page title |
| C | Warm canvas; white cards with a thin border and a large radius |
| B | Plain bold card titles; rows start with an icon tile (version 2 replaced the round title badge) |
| K | A kind shows as an icon tile with its word (version 2 replaced the coloured strip) |
| T | Sentence case; one amber action, quiet outlined buttons, joined icon toggle, rounded status chips |
| F | System fonts only; no font file is requested |

## Screen by screen

"-" means the screen has no such part.

| Entries | S | H | C | B | K | T | F |
|---|---|---|---|---|---|---|---|
| `shell-home` | yes | yes | yes | yes | - | yes | yes |
| `shell-sign-in`, `sign-in-*` (11) | no sidebar | no top bar; tag top left | centred card | - | - | amber sign-in button | yes |
| `shell-not-ready-*`, `shell-cannot-open`, `shell-cannot-find` | yes | yes | message card | - | - | yes | yes |
| `shell-hub-unavailable` | no sidebar | tag top left; no title (the message is the screen) | message card | - | - | yes | yes |
| `shell-privacy-notice` | no sidebar | the notice's own title | modal and card | - | - | amber "I understand" | yes |
| `shell-more-panel`, `shell-user-menu`, `shell-command-palette` | yes | yes | themed panel | - | - | yes | yes |
| `register-stakeholder-list`, `register-organisation-list`, `-cards` | yes | yes | toolbar and table cards | yes | - | yes | yes |
| `register-person-page`, `-details`, `-roles-seen`, `register-organisation-page` | yes | record name in the header card | yes | yes | - | yes | yes |
| `register-new-person-form`, `register-new-organisation-form` | yes | yes | one card, two sections | yes | - | Cancel then amber Save | yes |
| `register-archive-dialog`, `-confirm-`, `-move-`, `-duplicate-warning`, `-owner-picker` | yes | yes | modal card | - | - | yes | yes |
| `style-guide` | yes | yes | yes | yes | yes, in "Use the theme" | yes | yes |
| `framework-list`, `framework-record`, `framework-organisation-page` | yes | yes | yes | yes | - | yes | yes |
| `ask-pane`, `ask-pane-answer` | yes | yes | cards in the pane | - | - | amber send only | yes |

## Differences, and why

| Target | Built | Why |
|---|---|---|
| Home shows meetings, a digest and more counts | Empty cards that say what will appear | No merged feature supplies them; no number is invented |
| Donut charts (`contracts/families-ui.md` §7) | Labelled bar rows with a total | Version 2 of the design replaced the donut |
| A risk grid on Home | Not shown | F-023 is not merged |
| Interaction timeline on a record page | Not shown | F-016 is not merged (design-system.md 12.1, "Before F-016 is merged") |
| A row's status chips on one line | A pair is on one line from 1280 px. A row with three marks wraps below 1440 px | Three marks are wider than the column can be on a laptop without pushing a column out of view |
| A wide search box in the top bar | Narrower beside a long page name, so its words can end in "…" (the framework proving pages most) | The page name is kept in full; the search box gives up its width first |
| Two columns on Home | One column while the Ask pane is open, below 1600 px | The right column was too narrow to read |

## Not on the base

F-016's interaction screens (row 26 of the plan's "Screens" table) are not on this branch's base, so they have no
picture.

## The Ask pane (row 25, F-028)

Pictures: `ask-pane-light.png` and `ask-pane-answer-light.png` (1280 by 800), and `ask-pane-*-1440x900.png` and
`ask-pane-*-390x844.png`. The pane is a column on the right from 1200 px and covers the page below that, as F-028 built
it. It has a serif title, white cards for the suggestions, the question and each exchange, mint chips for sources, and
one amber button: the one that sends the question. The button that opens it is quiet and outlined, beside "+ Create".

## How the dark and contrast pictures are made

They show the **standard browser frame**. The app draws the dark and contrast sets only inside a Teams tab, so the
picture spec applies that set's token values to the browser page with the app's own `applyTokens`. A person cannot reach
this state in a browser today. No Teams-frame picture is kept; the accessibility and brand checks still run in the Teams
frame.

## Data these pictures were taken on

Pack **2.10.0** (approved: GEN-016, GEN-009-R6). At 2.11.0 the system does not start until GEN-017 and GEN-009-R7 are
recorded. The two versions differ only in version and review-id fields.
