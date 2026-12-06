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
- ASSUMPTION: **Theme version 2 colours** (Amendment B). Input borders are darker (`#8A877B`) than the design's hairline,
  which is below 3:1. The warning status colour stays `#A96A12` for the same reason. A card's thin border is the elevation
  token drawn as a 1px ring (none in the contrast set).
- ASSUMPTION: **Extra tokens** beyond `data-model.md` §1: sidebar, table header and tile colours, the amber hover and its
  text, the display font, chip size, tile radius and list row heights. The two token schemas and the environment-profile
  schema name them (top-level limit 200 raised to 260). The second brand overrides them too. The four "kind" colours are
  no longer drawn.
- ASSUMPTION: **The dark set keeps a deep green sidebar.**
- ASSUMPTION: **F-010's frame rules win where the design differs**: under 768px the bottom bar and "More" stay (the design
  shows a drawer); the sidebar becomes a rail below 1200px (design: 1280); Reports and Settings stay in the catalogue's
  groups; "Mode: simulated" is kept for screen readers and not drawn.
- ASSUMPTION: **The search box says "Search people, records and topics"** as the design does. It opens F-010's palette,
  which today finds pages and records on screen only. **Point for the owner.**
- ASSUMPTION: **No column sorting** on the stakeholder list: the list door takes no sort, and no new door is allowed.
  Sorting only the page shown would mislead. **Point for the owner.**
- ASSUMPTION: **The count line says "More than 25 stakeholders"** while there are further pages: the list door gives no
  total, and no extra requests are made to count.
- ASSUMPTION: **Beside the open panel the table shows name, organisation and status**; position, last contact and owner
  are in the panel. On a phone the table still scrolls sideways inside its card, as before; the card view does not.
- ASSUMPTION: **Cards keep the person's initials circle** (not the design's person icon tile), and the owner is a name
  without a second circle, so a card has one avatar as F-050's tests expect.
- ASSUMPTION: **Person and organisation pages**: the key facts and trust strip stay in the header band, where F-050 puts
  them; the right column holds the linked counts and owners. Owners are now visible on every tab.
- ASSUMPTION: **The checkbox stays 32px**: `density.css` sets that minimum target size.
- The token-use check was already in fail mode; `scripts/check-token-use.test.ts` already proves a planted literal is found,
  so no second `tests/unit/token-use.test.ts` was written.
