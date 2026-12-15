# Research: Theme across every screen (F-051)

**Ready for review.** Phase 0 of `/speckit.plan`, revised after plan feedback 1 (7 Dec 2026). Every decision is labelled **Source** (with id), **Assumption** or **Proposal**. No `NEEDS CLARIFICATION` remains: each gap is decided here (most restrictive, cheapest-to-reverse option) or listed as an open item with an owner and a gate (`checklists/open-items.md`). The research of the moved-out families (work record, feed, command bar, Ask pane frame) went with them (`review/moved-out.md`; git history at `e90b42d`).

Code facts below were **Observed** by reading the files in this checkout (hashes in "Sources used").

## R-01 Scope and the 40-task cap (FR-045)

- **Source**: plan feedback 1 section 1: theme across every screen is about 35 tasks; with the six family stories it is over 40. **Decision**: F-051 keeps Story 0 (expanded) and the proof; everything else moved out (`review/moved-out.md`). The estimate is 38 tasks (`plan.md`).
- **Alternatives**: keep the families and cut screens (the owner said no compromises); merge test and build tasks (breaks "tests first, one task per commit").

## R-02 Sentence case: an owner decision, no longer an open conflict (FR-032)

- **Observed**: `tokens.ts` sets `"button.primary.case": "uppercase"`; `SAFE_VALUE` allows only `^uppercase$`; F-050's contract fixes `const: "uppercase"` and says a later CR may change it.
- **Source**: plan feedback 1 section 7: the capitals in FS §9.2, §9.5 and S1 describe how the baseline mock-ups were drawn; the product owner, who owns the baseline content, chose sentence case on 7 Dec 2026 and confirmed the theme target the same day. **Decision**: recorded as an owner decision; OI-F051-01 is closed. CR-F051-01 changes the token to `none` and adds the secondary, tab and menu twins. ADR-F051-02 keeps it reversible by one token value. A baseline change note for FS §9.2 is the baseline owner's, not a blocker.

## R-03 Type roles and the system font stack (FR-033, FR-053)

- **Observed**: semantic tokens `font.family`, `font.size.small|body|title.1|title.2|title.3`, `font.weight.regular|strong`, `font.numeric`, `line.height.body|title` exist (ADR-F050-01 tiers).
- **Decision**: component tokens per role (`component.type.page-title|heading|body|label|number.*`) refer to semantic ones; add `font.weight.medium` (`500`); refine `font.family` to `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` (the target's stack; the contract pattern needs "Segoe UI" and ≤ 120 characters). The page title is `font.size.title.1`, which is 24 px (**to confirm when CR-F051-01 is built**: if `title.1` is not 24 px the task sets it, one value). No `@font-face`, no font service.

## R-04 Theme tokens from the design target (FR-046 to FR-054)

- **Observed**: `tokens.ts` already has `color.brand.primary`, `color.brand.dark`, `color.brand.onPrimary`, `color.surface`, `color.surface.alt`, `color.border`, `color.status.*`, `color.avatar.background`, `radius.card` (`8px`), `elevation.1..3` and the chart palette. It has no accent, canvas, light tint, light line, hairline or kind colours.
- **Decision**: add the semantic colours `color.brand.accent`, `.light`, `.line`, `color.canvas`, `color.border.hairline`, `color.kind.interaction|commitment|issue|risk`, and component tokens for the sidebar, header, card, title, badge, strip, input, toggle (`data-model.md` §1). Change `radius.card` to `10px`. The target's hex values are the light defaults; each token has a dark and a contrast value in the base tier, checked by the contrast report (CR-F051-01 lists the pairs). The default brand is the deep teal `#0F6E56` (the target's value; was F-050's `base.accent.60`; **the value change is in CR-F051-01** and the second-brand profile continues to override it).
- **Alternatives**: component CSS values (against FE-26); a second CSS file per brand.

## R-05 Outline icons for items and badges (FR-046, FR-050; A-10)

- **Observed**: `shared/components/Icon.tsx` draws 17 icons as text characters in a `Record<IconName, string>`; `icon-name.ts` names them. None is a navigation icon. The target's own icons are emoji and text glyphs used as placeholders.
- **Decision (Assumption, tech lead at G3)**: extend the same `Icon` component with outline icons drawn as inline vector paths in a new `icon-paths.ts` (stroke `currentColor`, 24 by 24 view box, hidden from screen readers, always beside a word). 22 new names (`contracts/families-ui.md` §3.4). No package, no font, no image file, nothing fetched. Text-character icons stay for the old names.
- **Alternatives**: an icon package (new dependency, ADR and G3 change request, against ADR-F050-04); emoji (inconsistent across systems; not outline).

## R-06 Sidebar (FR-016, FR-038, FR-046)

- **Observed**: `Navigation.tsx` draws each group as `<section>` + `<h2>` + list; `useNavigationCollapse` collapses the whole menu (F-010 FR-023, mark `srih.navigationCollapsed`); the current item has `aria-current="page"`, a bar mark and bold text. It already shows icons only from 768 to 1199 px and when the person collapses the menu, but its "icon" is the item's first letter drawn from `data-icon` (`itemIcon(item.title)`, `shell.css`), not a real icon. `Shell.tsx` places it left of the main area.
- **Decision**: restyle `Navigation` as the full-height brand sidebar; each group heading becomes a disclosure button (`aria-expanded`, `aria-controls`), state in `srih.navGroups` (catalogue keys only, cleared at sign-out); each item gets its icon (data-model §2.7). 768 to 1199: icons only (F-010's existing rule in `shell.css`, with the real icon replacing the first-letter mark); under 768 the sidebar becomes the header's menu button and an overlay dialog (reusing `useModalDialog`; the existing "Collapse menu" control stays at 1200 and wider). The product mark and name move from the header to the sidebar top (FR-034, FR-046).

## R-07 Header, search box and the phone width (FR-035, FR-036, FR-047)

- **Observed**: `Header.tsx` draws the logo image, `shell.appName`, a status strip, four reserved places (`search`, `ask`, `capture-inbox`, `notifications`) and the user menu; `BottomBar.tsx` keeps reserved places for Capture, Ask and Search under 768 px (F-010 FR-009, FR-023). `CommandPalette.tsx` is a native `<dialog>` named "Go to a page", opened by Ctrl+K.
- **Decision**: the header is white with a 3 px bottom border in `component.header.accent`; the page title moves into the header area through the `Page` component (the frame holds the title slot), in the brand colour. The `search` place becomes the search box ("Search", "Ctrl K") that opens the existing palette with no change to it. **Under 768 px the search entry is an icon button in the header opening the same palette** (plan feedback 1 section 7); the bottom bar's Search place stays reserved as F-010 has it, so the entry is not drawn twice at 375 px: the bottom bar's reserved place is empty today and stays empty. The Ask place and the capture count are registries (R-11).
- **Reviewer note (spec review pass 2: capture inbox count switch)**: fixed: the count is absent until F-018 registers it (FR-036).

## R-08 SIMULATED DATA tag (FR-048)

- **Observed**: the tag is F-050's `SimulatedDataMarker.tsx`, drawn as a block in the shell. It keeps its accessible name (F-050 FR-016).
- **Decision**: restyle only: small, `component.type.label.*`, `color.text.muted`, no fill, above the page title, visible in all sets. Danger: a quiet tag could be missed. Control: the contrast pair (≥ 4.5:1), the DOM presence check on every route (TS-15), the threat T-51-10.

## R-09 Page, card and section-title components (FR-021, FR-049 to FR-051, FR-058)

- **Observed**: `shared/components/Card.tsx` (F-050) is a plain card; `Tile.tsx`, `StatusChip.tsx`, `PrimaryButton.tsx`, `SecondaryButton.tsx`, `Tabs.tsx` exist; F-013's `RecordHeader` and `RecordList` draw their own surfaces.
- **Decision**: new `shared/theme-components/` holds `Page`, `Card` (builds on the F-050 `Card`), `SectionTitle`, `DonutChart`; the existing `shared/records/ViewToggle.tsx` is restyled, not rebuilt; F-050 primitives are restyled through tokens, not forked (FR-021). `Card` with `kind` draws the strip and the kind word and icon; a title needs an icon (TypeScript). Every screen is rewrapped in `Page` and `Card`; behaviour and DOM text are kept (FR-043).

## R-10 Product mark and sign-in (FR-034, FR-037)

- **Observed**: `Header.tsx` shows `<img src={shell.logo.path} alt={shell.logo.altText.value}>`; the second-brand profile changes `appName` and the alt text and overrides `color.brand.primary`. `SignInPage.tsx` holds an `h1`, any message and the button.
- **Decision**: `ProductMark.tsx` is a rounded square in CSS, brand fill, first letter of `shell.appName`; keeps `data-testid="shell-logo"`, `role="img"` and the accessible name. The sign-in page is a centred card on the canvas with the mark, the existing `h1`, one sentence and the button. **Assumption (OI-F051-09, default)**: `appName` is not loaded before sign-in on every path, so the sign-in mark letter uses `appName` when loaded, else "S".

## R-11 Header controls registry (FR-036)

- **Observed**: no Ask or capture switch exists in `web-settings.ts`. **Decision** (G2 condition 3): `header-controls.ts` registry with places `ask` and `capture-inbox` only (ADR-F051-01); F-028 registers Ask, F-018 the count; `notifications` is not registrable (F-032 by CR).

## R-12 User menu behind an initials avatar (FR-035)

- **Observed**: `UserMenu.tsx` shows `view.displayName` on its button; the menu holds name, roles, density ("Spacing") and Sign out. **Decision**: the button shows F-050's `Avatar` with initials only and keeps its accessible name; the menu is unchanged.

## R-13 Home: "My work" (FR-039 to FR-042, FR-055)

- **Observed**: `HomePage.tsx` shows `SHELL_MESSAGES.homeEmpty` with the action "Open the menu". `feature-pages.ts` registers a feature's page against a navigation item.
- **Greeting** (Q6, A-07): hour in Australia/Sydney time from F-013 `format/date-time.ts` with an injectable `now()`; before 12 morning, 12 to 16 afternoon, 17 on evening; first name = first word of `displayName`; none if absent. It is the page title.
- **Tiles**: tied to navigation items by `itemKey` and shown only when the key is allowed and a feature page is registered (data-model §2.3). With the merged features only "Find a stakeholder" can show.
- **Layout**: the target's panel 1: tiles, then a left column of four cards and a right column of "Open risks" and the two donuts, each titled with a badge. The help line is one quiet line below (FR-042 reviewer note).
- **Empty states**: one sentence per card, words in `contracts/families-ui.md` §5; no count, record or link.
- **Summary line** (A-06): absent; the supplying features are F-018 (meetings to confirm) and F-021 (commitments due this week); each fills its part through a Home card.
- **Open risks card**: the grid is a summary of a card the owning feature registers (F-023); F-051 builds the grid component and its empty state. The full matrix is F-023's (`review/moved-out.md`).

## R-14 Home cards: a registry, with one rule for refusals (FR-041; A-08)

- **Decision**: `home-card-registry.ts` (ADR-F051-01). One outcome rule (data-model §2.2): refused read (403, 404) draws nothing and no text, the row shows its empty state if no card is left; unavailable read shows F-013's general message in that row only; trust facts come from the reply. This settles the plan-review item where TS-08 and T-51-02 said "404 absent" while the contract said "message".
- **Public interface change?** Additive; A-08 asks for ADR-F051-01 and CR-F051-03, both for decision at G3.

## R-15 The count read for the donuts (FR-041; A-04)

- **Observed**: `GET /api/v1/register/stakeholders` returns at most 100 cards per page; `StakeholderCard` holds `organisation: { id, name }` and `organisationStatus`, not the type; `OrganisationRecordView` holds `organisationType`.
- **Decision**: no existing door fits (unbounded paging, an extra read per card, counting rule in the browser). Add one read-only door (ADR-F051-03, CR-F051-04, contract `families-ui.md` §6.2). **DEC-F051-14, decided 7 Dec 2026 (tasks feedback 1)**: a capped page walk over the list door's read, as the user; cap setting `register.countRecordCap` (default 5,000 rows per kind); `count_limit_reached` above it. No aggregate: none was found in the connectors, the backend or the records mock (tasks review pass 1).

## R-16 Pack and answer key (FR-029 to FR-031)

- **Observed**: pack 2.9.0 already holds `DS-NAME-*`, `DS-ROLE-1`, `DS-FEED-1/2`, `DS-CAP-1..4`, `DS-BOARD-1..6`, `DS-RISK-1..10`, `DS-CONV-1`, `DS-MASK-1` (`design-system-plan.json`).
- **Decision**: new config `data/synthetic/config/families-plan.json` and generator modules `families-items.ts`, `families-answer-key.ts` and `theme-sample.ts`, adding only the cases of data-model §4 (`FAM-HOME-*`, `FAM-HDRCTL-1`, `FAM-ORGTYPE-*`, `FAM-KIND-1`). The answer key is `families-answer-key.json` (valid against its schema; `kind` fixes the shape of `expected`); the style-guide sample gains a `theme` block. New invented text under WVR-002, logged and screened; people from the cast only. **Pack version**: the next free minor at build time (OI-F051-06).
- **Story 0 users**: the tile sets come from existing seeded users plus test registrations of feature pages; "none" is the `no-register` profile (stop with a named error if absent).

## R-17 Proof (FR-024, FR-025, FR-044, FR-057)

- Reuse F-050's harness: `tests/e2e/design-screens.ts`, the screenshot, accessibility and performance specs, `npm run test:perf:themed`, `npm run tokens:contrast`, `scripts/check-token-use.ts` (now in fail mode over `apps/web/src`).
- **Route list**: `plan.md` "Screens" is the list; `scripts/list-routes.ts` reads the routing table and fails if a route is missing from it (TS-14), so a screen that reaches the base is never silently unthemed.
- **"Matches the target"** (FR-044): no pixel threshold. The coordinator checks items S, H, C, B, K, T, F (`contracts/families-ui.md` §7) at the phase-1 stop and at G5; the G5 pack places each screenshot beside `design/target.html` and lists what matches.

## R-18 Earlier spec-review items, answered (plan feedback 1 section 6)

| Item (spec review pass) | Answer |
|---|---|
| Board move targets (1) | **Moved out** with the board (F-021) |
| Cancelled commitments (1) | Moved out with the work-record family (F-021: `isClosed` comes from the owner) |
| Drawer "key facts" undefined (1) | Moved out with the drawer (F-021, F-022) |
| Notification text (1) | Moved out with the feed (F-035; one preview-text function) |
| Board move under reduced motion (1) | Moved out with the board |
| "Go to record" in the command bar (1) | Not touched: the palette stays as F-010 has it |
| BRU-14 wider than the baseline (1) | Moved out with the composer (F-035, F-025) |
| "in the F-013 framework" (1, advisory) | Fixed: the components live in `shared/theme-components/`, in the framework's shared folders (ADR-F050-04) |
| Board and matrix conditional (2) | Fixed: moved out whole, listed in `review/moved-out.md` |
| "A visible change" (2) | Fixed: replaced by the target match and items S, H, C, B, K, T, F, checked by the coordinator (FR-044) |
| Capture inbox count switch (2) | Fixed: absent until F-018 is merged and switched on (FR-036, R-11) |
| FR-032 CSS names (2, advisory) | Carried in CR-F051-01 and `contracts/families-ui.md` §2 |
| FR-042 changed tests (2) | Listed in CR-F051-02 and the G5 pack |
| FR-040 tiles in the answer key (2) | `FAM-HOME-TILES-*` entries for each seeded user (data-model §4) |
| Plan review: TS-08 and T-51-02 against the contract on a refused read | Fixed: one rule (R-14) |
| Plan review: `HomeCardItem.trust` supplied by the registering feature | Fixed: from the reply (R-14, T-51-04) |
| Plan review: answer-key `kind` not tied to `expected` | Fixed: `allOf` `if/then` per kind; TS-01 |
| Plan review: contracts not machine-parsed | Both schemas parse as JSON (checked by the reviewer); ajv compile is TS-01, a test |
| Plan review: phone-width search | Fixed: R-07 and TS-05 at 375 px |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | revised after plan feedback 1 | recorded in the G3 pack |
| `specs/051-design-system-families-for/design/target.html` | design target | `e8b004dd6bbc` |
| `specs/051-design-system-families-for/review/plan-feedback-1.md` | Plan feedback 1 | `5f57798b88f6` |
| `specs/051-design-system-families-for/reviews/spec-review.md`, `reviews/plan-review.md` | pass 2, pass 1 | recorded in the G3 pack |
| `governance/baseline/functional-spec.md` | v1.5 (§9.1, §9.2, §9.3, §9.4 S1, §9.5, §9.7) | `40af607252ed` |
| `governance/baseline/design-reference.md` | draft 30 Nov 2026 | `52f9b07ea5d1` |
| `specs/050-design-system-and-modern/plan.md` | F-050 plan | `70e7e881c8bd` |
| `specs/050-design-system-and-modern/contracts/design-tokens.schema.json` | 2.0.0 | `b0c6991bd199` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | F-014 | recorded in the G3 pack |
| `packages/design-tokens/tokens.ts` | as merged | `a601766fd4d1` |
| `packages/navigation-catalogue/navigation-catalogue.ts` | as merged | recorded in the G3 pack |
| `apps/web/src/shared/components/Icon.tsx`, `icon-name.ts` | as merged | recorded in the G3 pack |
| `apps/web/src/features/shell/components/Header.tsx`, `CommandPalette.tsx`, `pages/HomePage.tsx` | as merged | `10e1456e5074`, `8ee286accb64`, `d7e8b965f664` |
| `apps/web/src/shared/records/quick-create-registry.ts`; `apps/web/src/shared/shell/feature-pages.ts` | as merged | `841375264c1a`, `a442be2672db` |
| `data/synthetic/config/design-system-plan.json` | pack 2.9.0 | `5b8a75dc4309` |
