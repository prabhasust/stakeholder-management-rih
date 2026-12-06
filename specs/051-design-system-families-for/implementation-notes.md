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
- ASSUMPTION: **The avatar and loading-bar fill is `#E3EDE6`**, one step off the "good" status tint `#E4EEE7`. A brand
  replaces the first and not the second, so the second-brand check could not tell them apart when they were equal.
- ASSUMPTION: **T019 follows Amendment A**: 30 images at 1440 × 900, 390 × 844 and 1024 × 768 replace the 13 images and
  the Home and sign-in shots of the older task text (those screens are phase 1b). Run with
  `npm run test:e2e:shots-families`.

## Not done in this run

- **T016 (screen list) is not built and not ticked.** The task depends on T011 and T015 (themed sign-in and Home), which
  Amendment A moved to phase 1b. `tests/e2e/design-screens.ts` keeps its 12 entries; `tests/unit/design-screen-list.test.ts`
  and `scripts/list-routes.ts` do not exist yet. It should be done straight after T015.
- Phase 1b (T010 to T015) and phase 2 (T020 to T038) are not started, as Amendment A says.

## Tests written after the code

The rule is test first. These three browser specs were written after the code they check, so they were never seen to
fail: `tests/e2e/design-shell-theme.spec.ts` (T008), `tests/e2e/design-register-list.spec.ts` (T039, browser part) and
`tests/e2e/design-register-theme.spec.ts` (T017, person page). The component tests of T039
(`StakeholderListPage.test.tsx`) were written first.

## Existing tests changed (for the code owners)

No `expect` line about roles, allowed keys, 403 or 404 changed (TS-22, checked by diff against `main`).

- `tests/e2e/design-accessibility.spec.ts`: focus ring 2px (was 3px, design-system §9); the ring on sidebar controls is
  the sidebar text colour.
- `tests/e2e/register-accessibility.spec.ts`: the one tab stop on a list row counts as an action; the view toggle is
  pressed with Enter.
- `tests/e2e/shell-colour-signals.spec.ts`: page padding is four space units.
- `tests/e2e/shell-frame.spec.ts`, `shell-responsive.spec.ts`, `design-theme.spec.ts`: the version 2 frame and values.
- `Header.test.tsx`, `shell-theme.test.tsx`, `Card.test.tsx`, `theme-tokens.test.ts`: the version 2 frame, account
  button name and token values.

## Plan documents updated

- `specs/010-web-app-shell/contracts/shell-ui.md` (CR-F051-02). The Home and sign-in parts are left for phase 1b.
- The two design-token schemas (010 and 050) and the environment-profile schema (010): names of the new tokens.

## How to read this change

1. `packages/design-tokens/base.ts` and `component-tokens.ts`: every colour, size and shape of theme version 2.
2. `apps/web/src/shared/theme-components/`: the shared building blocks the screens are made of.
3. The shell: `apps/web/src/features/shell/components/` and `shared/shell/shell.css`.
4. The stakeholder list: start at `features/register/StakeholderListPage.tsx`, then `useRowSelection.ts` (mouse and
   keyboard on a row) and `StakeholderPanel.tsx` (the detail panel). `edit-request.ts` carries "Edit" from the panel to
   the person page.
5. The record pages: `PersonRecordPage.tsx`, `OrganisationRecordPage.tsx` and `register.css`.
6. What it looks like: `evidence/phase1/` (images, `side-by-side.md`, `defects.md`).
