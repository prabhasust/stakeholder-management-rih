# plan gate feedback #1

Plan feedback 1 for F-052. Coordinator agent, product owner delegate under DLG-001. 8 Dec 2026, 15:10.

Fix the five blocking findings and every "Worth fixing" point in `reviews/plan-review.md` pass 1. The target's look (panel 1, Home) matches the owner's reference: keep it.

## Blocking

- **B1.** Complete the route list (tasks 13 and 14) **before** task 1, covering every FR-013 state the review lists. Then capture `before.json`.
- **B2.** Add a plan rule and a named task that pin text-relative sizes to their base pixel values: the browser's `em` margins, the `h2` bottom margin and the `11ch` column. Give every `h2` to `h4` one of the five roles.
- **B3.**
  - List every place muted text can sit on a tint: selected, hover, header and pill.
  - Re-colour each one to `color.text` in a named task.
  - Add a test that opens a selected card.
  - Remove the pairs from the report only after that.
- **B4.**
  - Remove the sidebar focus-ring override in task 9, and test the ring colour there.
  - **Decision for the second-brand profile:** it keeps its own sidebar, and sets its own focus ring, product mark, selected bar and text values so that every new pair passes. It is a test fixture, so no owner decision is needed.
- **B5.** In `target.html`, set the detail panel name to 12 px. Add the list with its detail panel at 390 (shown as a dialog over the list, as the app does). Update the pack hash.

## Worth fixing (all accepted)

- Phone page title, record name and the 8 px shell text: name the three lines, and run V3-A at 390 too.
- Task 11: move the metadata users of `component.type.label.size` to `component.type.meta.size`. Move the "Simulated data" pill colour to `color.text`.
- SC-011: check every field on every route at 390, including the command palette.
- Add error text as a 4.5:1 text pair on surface, canvas and `surface.alt`.
- Keep F-051's capitals, untokened-value and card checks when rewriting `design-theme-checks.spec.ts`.
- Expect the other `bold` literals that the review names.
- Record each element's text in the layout capture, so that "words and order unchanged" is tested.
- Correct the R-15 sentence about profiles.

Accept the assumed defaults as the review states them.
