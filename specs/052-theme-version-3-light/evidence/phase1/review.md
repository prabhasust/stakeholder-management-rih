# F-052 phase 1 review (coordinator, under DLG-001)

**Ready for review.** Date: 8 December 2026, 20:10 AEDT. Reviewer: Coordinator agent (claude-coordinator), product owner delegate under DLG-001 (F-052 is named in `features_named`). This review is the condition in T018 and FR-024 for starting phase 2.

## What I compared

- **Observed:** I opened `shell-home-light-1440.png`, `shell-home-light-390.png`, `register-stakeholder-panel-light-1440.png` and `register-person-page-light-1440.png`.
- I compared them with `design/design-system.md` section 0 (theme version 3, owner values) and the owner's reference image.
- I read `defects.md` for all 11 images.

## Outcome: phase 2 may start

The look is version 3 on every image I opened:

| Section 0 value | Seen |
|---|---|
| Light blue-grey canvas, white cards, cool grey borders | Yes |
| Pale sidebar; current item pale blue with the warm edge bar; no green in the frame | Yes |
| Page title small, medium weight, slate; section headings slate; body and table text smaller and muted | Yes (Home, Stakeholders, person page) |
| Navy primary button with white label; white outlined secondary | Yes ("Log an interaction", "New person", "Edit") |
| Quiet slate chips; grey table header | Yes |
| Sizes and positions as before (typography-only) | By eye, yes. The measured comparison is still open (below) |

## Carried into phase 2 (fix before G5)

1. **T029:** sort and close the 239 layout differences. Any "words or order" entry that is a seeded count difference must be shown to be one, not assumed.
2. **T021:** close the 10 browser failures first seen on the unchanged product.
3. **T030:** the final pictures must include an amber attention pill and a form input at 390 px, which phase 1 did not show.
4. **Phone top bar (visible on `shell-home-light-390.png`):** the avatar wraps onto a second line. `defects.md` says F-051 looked the same. If T020 can keep it on one line without changing any size the owner fixed, do so; otherwise record it in `implementation-notes.md` as a follow-up.
5. Re-run the whole browser suite once at the end (T031), since it was not repeated after the two late style fixes.

## Decision on the open question

**Product name colour on a dark client sidebar:** accepted as built. The name takes the heading colour on the package sidebar, and the sidebar's own text colour when a profile sets `color.sidebar.background`, because slate on a dark sidebar fails WCAG 1.4.3. This decision is recorded here; no change request is needed, since it only applies when a client profile changes the sidebar.

No speed runs (WVR-PERF-01).
