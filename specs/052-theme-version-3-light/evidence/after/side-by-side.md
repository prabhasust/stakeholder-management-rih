# Pictures beside the target (F-052 T030; FR-020, FR-025)

**Ready for review.** 8 December 2026. Every screen of the list is pictured, the F-023 risk screens included (taken
after the base merge `0c66553e`). Four visible matters stay for the owner to look at (below). F-041 changes no screen.

**Taken before the merge:** the pictures of every other screen. The merge brought F-023's changes to Home and to some
register screens; those screens were not pictured again, and the standing theme checks ran on them after the merge.
The six `shell-not-ready-risks-*` pictures show a page the merge replaced with the risk register: they are out of date
and are not in the screen list.

**How to find a picture.** `<screen>-<set>-<width>.png` in this folder: set `light`, `dark` or `contrast`; width `1440`
or `390`. The More panel has its three phone pictures only. Open `../../design/target.html` beside it. Each
`*.names.json` lists who the picture shows; `npm run evidence:names` checks them (83 screens, 0 problems, observed).

The light pictures are the ordinary browser frame. Dark and contrast are chosen through the Teams frame, as F-051 did,
so they have no product name, search box or "Create".

## Screens against the target

Items T1 to T8 are in `contracts/theme-v3-ui.md` §7. "Met" means seen on the pictures of that row. T8 (nothing moved) is
measured, not seen: `../layout/compare.md` and `../layout/triage.md`.

| Plan row | Screens | Target panel | T1 to T7 | Open matter |
|---|---|---|---|---|
| 1 | `shell-sign-in`, `sign-in-*` | §0 values | Met: T1, T4, T5 | A |
| 2 | `shell-home` | 1, 2 | Met: T1 to T5, T7 | B |
| 3 | `shell-cannot-find`, `shell-cannot-open` | §0 values | Met: T1, T3, T5 | B |
| 4 | `shell-not-ready-*` (10) | §0 values | Met: T1, T3, T5 | B |
| 5 | `shell-hub-unavailable`, `shell-privacy-notice` | §0 values | Met: T4, T5 | — |
| 6 | `shell-more-panel`, `shell-user-menu`, `shell-command-palette` | 2, 4 | Met: T3, T7 | B, C |
| 7 | `register-stakeholder-*` | 3, 4, 4b | Met: T1 to T7 | B |
| 7 | `attention-pill` (extra picture: the list filtered to "Moved") | 3 | Met: T6, the pale amber pill | — |
| 8 | `register-organisation-list`, `-cards` | 3, 4 | Met: T1 to T7 | B |
| 9 | `register-person-page`, `-details`, `-roles-seen` | 5, 6 | Met: T1 to T6 | A, B |
| 10 | `register-organisation-page` | 5, 6 | Met: T1 to T6 | A, B |
| 11 | `register-new-*-form`, `-error` | 4 (inputs) | Met: T4, T5, T7 (16 px inputs, for example `register-new-person-form-light-390.png`) | B |
| 12 | `register-*-dialog`, `register-duplicate-warning`, `register-owner-picker` | §0 values | Met: T4, T5 | The move dialog is pictured while its list is still loading |
| 13 | `interactions-home`, `-engager` | 3 | Met: T1, T3, T5 | B |
| 14 | `interaction-new-form*` | 4 (inputs) | Met: T4, T5, T7 | B |
| 15 | `interaction-page`, `interaction-edit-form*`, `interaction-remove-confirmation` | 5 | Met: T1 to T7 | A, B |
| 16 | `interaction-removed-list`, `-empty` | 3 | Met: T1, T5 | B |
| 17 | `interaction-source-panel`, `-error` | §0 values | Met: T4, T5 | — |
| 18 | `interaction-not-found` | §0 values | Met: T1, T5 | B |
| 19 | `person-history*`, `organisation-history` | 5 | Met: T1 to T7 | B |
| 20 | `ask-pane`, `ask-pane-answer` | §0 values | Met: T4, T5, T7 | — |
| 21 | `style-guide`, `framework-*` | 3, 5 | Met: T1, T4 to T6 | D |
| 27 | `risk-register-table` (F-023) | 3, 4 | Met: T1 to T7 | B |
| 27 | `risk-page` | 5, 6 | Met: T1 to T6 | A, B |
| 27 | `risk-new-form` | 4 (inputs) | Met: T4, T5, T7 (16 px inputs at 390) | B |
| 27 | `home-risk-matrix`: Home scrolled to the 5 x 5 matrix; 20 px counts, 11 px band words, in the tint inks | 1, §0 values | Met: T4, T5 | — |

## Open matters

| | Seen on | What | Why it is not changed here |
|---|---|---|---|
| A | 390 px: record names and the sign-in title that take two lines | The two lines sit far apart: the text is smaller and the line box keeps its old height | FR-011 pins line boxes so nothing moves. For the owner to look at on G5 |
| B | 390 px, light: every signed-in screen | The avatar wraps to a second line of the top bar (phase 1 review item 4) | The same as F-051. Keeping one line needs a size or spacing the owner fixed to change |
| C | `shell-command-palette-*-390.png` | The palette runs off the right edge of a phone | Its fixed width is unchanged since F-051 (`shell.css`, `.command-palette`). Proposal: `max-width: 100%` with `box-sizing: border-box`; it narrows a container on a phone, so the coordinator decides |
| D | `framework-organisation-page-*-1440.png` (a proving page) | The history columns are narrow and a table heading is cut | Widths are unchanged since F-051 (no width difference in `compare.md`) |

Also seen, and as before this feature: wide tables scroll sideways inside their card at 390; unchecked boxes and radios
are drawn white by the browser in dark and contrast.

## Defects found and fixed while taking the pictures

| Defect | Fix |
|---|---|
| The privacy notice and the "remove interaction" confirm step shrank with the smaller text | Their widths are kept (`../layout/triage.md`) |
| The loading list had no card behind it | `register.css` |
| A date field showed no focus ring while one of its parts had focus | `component-tokens.css` |
| In forced colours the selected row had no mark | `register.css` |
