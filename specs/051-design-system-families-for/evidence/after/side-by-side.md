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

## Differences, and why

| Target | Built | Why |
|---|---|---|
| Home shows meetings, a digest and more counts | Empty cards that say what will appear | No merged feature supplies them; no number is invented |
| Donut charts (`contracts/families-ui.md` §7) | Labelled bar rows with a total | Version 2 of the design replaced the donut |
| A risk grid on Home | Not shown | F-023 is not merged |
| Interaction timeline on a record page | Not shown | F-016 is not merged (design-system.md 12.1, "Before F-016 is merged") |

## Not on the base

F-016's interaction screens and F-028's Ask pane (rows 25 and 26 of the plan's "Screens" table) are not on this branch's
base, so they have no picture.
