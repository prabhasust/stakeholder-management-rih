# F-051 implementation notes

Branch `sdd/F-051`. Nothing is committed or pushed by the builder (implement guardrails). Evidence is **Observed** (run in this
session) unless marked **Inferred** or **not run**.

## Progress

| Task | Time (7 Dec 2026) | Command and result |
|---|---|---|
| T001 | 08:20 | `npm test -- tests/contract/families-contracts.test.ts`: schema block passes; token block red until T005; count-door block red until T013 (phase 1b), as the task says |
| T002 | 08:20 | `npm test -- tests/unit/families-pack.test.ts`: first run 7 failed, 6 passed (no generator wiring) |
| T003 | 08:20 | `npm run generate`, `validate`, `reconcile` pass; pack test 13 passed |
| T004 | 08:24 | `npm test -- packages/design-tokens`: first run 33 failed. Browser part (`tests/e2e/design-theme.spec.ts`) runs with the end-to-end suite at T019 |
| T005 | 08:24 | `npm test -- apps/web/src/shared packages/design-tokens tests/unit/records tests/unit/shell`: 791 passed. Both contrast reports, `npm run lint` and `npm run type-check` pass |
| T006 | 08:26 | `npm test -- apps/web/src/shared/theme-components ViewToggle Icon.test ProductMark`: first run 5 files failed |
| T007 | 08:29 | `npm test -- apps/web/src tests/unit scripts packages`: 3,639 passed; lint and type check pass |

## Decisions taken by default

- ASSUMPTION: **`Page` has no title prop.** The shell's one `h1` is the page title (F-010 FR-003), so `Page` holds the
  description, the actions and the content.
- ASSUMPTION: **The existing list search and filter bar are built from the new `SearchField`, `FilterSelect` and
  `FilterChips`**, so there is one set of controls and every list gets removable chips. The "Showing: …" sentence stays
  for screen readers.

- ASSUMPTION: **The pack version stays 2.9.0** (T003 says to raise it). F-051 adds no item and no seed row, so the pack's
  records are byte for byte the same. A raised version would need a person's identity-generation review before the suites
  pass, and F-050's sample schema only accepts 2.7 to 2.9. OI-F051-06 stays open for a person.
- ASSUMPTION: **The theme sample is its own file**, `data/synthetic/generated/theme-sample.json`, not a `theme` block inside
  `style-guide-sample.json` (`families-sample.schema.json` describes the latter). F-050's sample schema refuses undeclared
  properties. The new file matches `families-sample.schema.json` exactly. The contract test reads this path.
- ASSUMPTION: **Colour choices made while building the theme** (design-system.md 6; G3 decisions 1 to 3). Sidebar group
  titles use `color.brand.light` (the paler tint), not `color.brand.line`. Input borders use `color.border`, because the
  hairline `#E3E6E8` is below 3:1; the hairline is used only for dividers inside cards. The product mark is a white square
  with a brand letter, as in the target (the data model had it the other way round).
- ASSUMPTION: **Base values changed to pass contrast, same hue**: muted text, avatar grey `#E8EBED`, status good `#3B7F22`,
  cooling `#A96A12`; the second brand's light avatar is `#F4EAE3`.
- ASSUMPTION: **Extra tokens** beyond `data-model.md` §1: status tint pairs, the number size, `space.xs` and `space.sm`.
- ASSUMPTION: **The environment-profile schema changed** (the change request says it does not): it had to name the new colour
  overrides, and `button.primary.case` is now only `"none"`.
- ASSUMPTION: **In the dark set the sidebar is a mid teal with dark text**, because it follows `color.brand.primary`.
  Point for the coordinator's screenshot review.
- The token-use check was already in fail mode; `scripts/check-token-use.test.ts` already proves a planted literal is found,
  so no second `tests/unit/token-use.test.ts` was written.
