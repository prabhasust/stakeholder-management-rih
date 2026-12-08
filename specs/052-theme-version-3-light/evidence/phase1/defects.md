# Phase 1 image check (F-052 T018)

Checked on 8 December 2026 by the implementer: the 11 images in this folder beside `design/target.html`, against
theme-v3-ui §7 (T1 to T8). The coordinator's own review (`review.md`) is separate.

## Result

No defect that needed a code change was found in the 11 images. They are light only and in comfortable spacing; the
whole browser run found two defects they could not show:

| Defect | Found by | Fix |
|---|---|---|
| Contrast theme: the current "Home" in the phone bottom bar was white text on yellow (1.06 to 1) | `shell-closing-verification.spec.ts`, `design-accessibility.spec.ts` | `shell.css`: it takes the current item's text colour (same slate in light and dark, black in contrast) |
| Compact spacing: a card's "Open" link was 30 px wide, under the 32 px target | `design-motion-density.spec.ts` | `density.css`: a link outside running text is at least the minimum target wide |

Both fixes leave the light, comfortable look of the images as it was, so they were not taken again.

| Item | What was looked for | Seen in the images |
|---|---|---|
| T1 | Page title sans-serif, small, medium, slate | Yes (Home, Stakeholders, person, sign-in) |
| T2 | Small muted body, menu and table text; lighter 11 px metadata | Yes |
| T3 | Pale sidebar, pale blue current item, warm bar, no green in the frame | Yes (sidebar, bottom bar, More panel) |
| T4 | Navy primary button with white label; white outlined secondary | Yes |
| T5 | `#F2F6FC` canvas, white cards, cool grey borders | Yes |
| T6 | Quiet slate chips, pale amber attention pills, grey table header | Chips and header yes. No image holds an amber pill, so that part is not shown here |
| T7 | At 390: 16 px inputs and the bottom bar | Bottom bar yes. No 390 image holds a form input; the 16 px size is checked by the browser tests only |
| T8 | Nothing moved or resized | Positions match the F-051 images by eye. The measured comparison still has open items (below) |

## Differences from the target picture that are not defects

- The breadcrumb's current page, "Collapse menu" and the product mark letter follow the UI contract, which wins over the
  picture.
- "Ask" in the top bar and the Home buttons came from later features than the screens the picture was drawn from.
- The underlined phone menu links, the avatar wrapping to a second line at 390 and the darker rule under the detail
  panel's heading look the same in the F-051 images.
- The navy box round the detail panel is the keyboard focus ring: the screenshot opens the panel with Enter.
- The sign-in title at 390 has wide line spacing, because line boxes are kept as they were (FR-011).
- The two 390 images of the stakeholder panel and the selected card are the same: on a phone the panel covers the list.

## Open for phase 2 (T029)

`evidence/layout/compare.md` has 239 failing differences. Mostly text now wraps onto fewer lines and its containers
follow; others are sub-pixel container heights (0.06 to 0.08 px), dialogs sized to their words, the new radius on the
current bottom-bar item (intended), a margin on a visually hidden heading, and a few "words or order" entries that may
be seeded counts differing between the two captures (not checked).
