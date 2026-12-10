# Research: F-052 Theme version 3, light slate theme on every screen

**Stage**: plan (Phase 0) | **Date**: 2026-12-08 | **Spec**: [spec.md](./spec.md) (G2 approved 8 Dec 2026)

Every Technical Context unknown is settled below (R-16 and R-17 were added by plan feedback 1). Each item is labelled **Source** (with its id), **Assumption** or
**Proposal**. Nothing here changes the spec. The G2 record carried three "Worth fixing" points from the spec review
(`reviews/spec-review.md`); R-02, R-03 and R-05 settle them. `review/impact.md` asked for two plan items; R-03 and R-07
settle them.

## R-01 Where the version 3 look lives: token values first, then the shared CSS

- **Decision (Proposal)**: change the theme in three places only, in this order: (1) base and semantic token values in
  `packages/design-tokens/` (FR-007); (2) a small number of component token re-points (FR-006, FR-015); (3) the shared CSS
  in `apps/web/src/shared/` (`theme/`, `shell/`, `theme-components/`, `records/`, `components/`, `timeline/`) for type sizes,
  weights and line boxes. Feature CSS (`features/*/*.css`) changes only where it reads a v2 size token for a role that
  FR-003 maps differently (for example `register.css` reading `--font-size-title-1` for the record name). No screen gains a
  value of its own (FR-014).
- **Rationale**: ADR-F050-01 (three tiers, one package) and ADR-F051-02 (type roles and theme colours are token values).
  FR-014 and NFR-UX-07 require one place. 70 `font-size` declarations exist today, all token-based (**Observed**, grep of
  `apps/web/src/**/*.css`, 8 Dec 2026), so the type change is enumerable.
- **Alternatives**: a second "v3" stylesheet layered over v2 (two definitions; against P3); restyling each screen (against
  FR-014).

## R-02 New colour roles (G2 carried point 1, impact item 1)

- **Decision (Proposal)**: five new semantic colour tokens, each overridable by a profile (hex only, as every semantic colour):

  | Token | Light | Dark | Contrast | Why it is new |
  |---|---|---|---|---|
  | `color.text.heading` | `#465469` | `#E4E9F2` | `#FFFFFF` | FR-007 "a new role"; FR-010 gives the contrast value |
  | `color.sidebar.current.bar` | `#B7785D` | `#E3A081` | `#000000` | FR-005, FR-010: the bar keeps today's contrast colour (today it is `currentColor` = `color.sidebar.current.text`, `#000000`) while light and dark take the warm accent (R-03) |
  | `color.progress.track` | `#E8EEF2` | `#232B3C` | `#0A0A0A` | FR-007 row; today the track is drawn with `component.table.header` (`theme-components.css` line 185), which becomes `#ECEFF5`. Contrast value is today's (spec review) |
  | `color.band.ink` | `#000000` | `#101A33` | `#000000` | FR-007 "Ink for a count on a meaning band (good, warning)". Today `color.brand.onPrimary` (`home.css` line 95). Contrast value is today's |
  | `color.band.ink.risk` | `#FFFFFF` | `#101A33` | `#000000` | FR-007, risk band. Contrast value is today's |

  One new non-colour semantic token: `font.size.input.touch` = `16px` (FR-026; not overridable, FR-027).
- **Rationale**: the spec review asked that every new role be listed in the ADR and change request with its contrast value.
  These five are all FR-007 needs beyond existing roles (**Inferred** from the FR-007 table against `base.ts`, `tokens.ts`,
  `component-tokens.ts` on the base commit).
- **Alternatives**: re-use `color.table.header` for the track (FR-007 gives them different values); re-use
  `color.brand.onPrimary` for the ink (its dark value becomes `#101A33` but light stays white, while good and warning bands
  need black in light).

## R-03 One theme, different mappings per set: the selected-item bar (impact item 2)

- **Source**: FR-005 (bar `#B7785D`), FR-010 ("The selected-item bar keeps today's contrast colour"), FR-015 ("Accent (warm
  by default): the selected-item bar and the notification dot only").
- **Decision (Proposal, DEC-F052-02)**: the bar reads its own semantic token `color.sidebar.current.bar` (R-02), whose package
  values are light `#B7785D`, dark `#E3A081`, contrast `#000000`. The accent `color.brand.accent` takes light `#B7785D`, dark
  `#E3A081`, contrast unchanged `#FFC857`. **Derived default**: when a profile sets `color.brand.accent` for a set and does not
  set `color.sidebar.current.bar` for that set, the bar takes the profile's accent. One function in the package,
  `resolveColour(set, name, overrides)`, holds this rule; `apply-tokens.ts` and the contrast report both call it, so what is
  drawn is what is proved.
- **Rationale**: ADR-F050-01 says a component token refers to one semantic token in every set, so a per-set re-point is not
  allowed. A separate token keeps the contrast set's bar `#000000` on `#FFFF66` (21:1 is not needed; 3:1 is), and the derived
  default keeps FR-015 true: changing the accent changes the bar with no code change.
- **Alternatives**: point the bar at `color.brand.accent` (the contrast bar would become `#FFC857` on `#FFFF66`, about 1.1:1:
  fails FR-018); a CSS rule under a contrast-set selector (a per-set mapping outside the tokens; against FR-014).

## R-04 Type: sizes, weights, the face and the phone inputs

- **Decision (Proposal)**:
  - Semantic size values: `font.size.title.1` 40→**18px** (page title, record name), `font.size.title.2` 20→**13px** (card,
    section, panel, dialog titles), `font.size.title.3` 16→**12px** (row titles), `font.size.number` 32→**20px** (KPI and count
    tiles, risk-grid counts, large avatar initials), `font.size.body` 15→**12px**, `font.size.small` 14→**11px** (metadata),
    `font.size.chip` 13→**11px**. New `font.size.input.touch` **16px** (R-02).
  - Component type roles (`data-model.md` §2): page title and heading take `font.weight.medium` (500); new
    `component.type.meta.*` (11 px / 400 / muted) and `component.type.label.*` re-pointed to `font.size.body` (12 px) /
    `font.weight.medium` for table headers, form labels, tab labels and button labels (FR-003 rows 3 and 4).
  - Weights: every `var(--font-weight-strong)` use (28, **Observed**) and all seven `font-weight: bold` literals move to
    `font.weight.medium` (**Observed**: `shell.css` lines 70, 146 and 705, `register.css` lines 12 and 17, `primitives.css`
    lines 209 and 242). `strong`, `b` and `th` take medium in `base.css`, so no
    browser default bold remains (FR-003: every weight is 400 or 500). `font.weight.strong` stays in the contract (removing it
    breaks the schema's required list) and is drawn nowhere after F-052 (DEC-F052-07).
  - Face: `font.family.display` takes the interface stack (the same value as `font.family`). The token stays (DEC-F052-06);
    no component can draw a serif face because no token holds one (FR-002).
  - Phone inputs (FR-026): under 768 px, `input`, `select`, `textarea` and search fields read `font.size.input.touch`. Their
    height and line box are unchanged (R-05). `.command-palette input { font: inherit }` (`shell.css` line 685) outranks an
    element rule, so it gets its own phone rule; V3-G checks every field on every route.
  - Three sizes read no font-size token, so R-01's rule does not find them (**Observed**): the phone `h1` (`base.css` line 38,
    `var(--space-4)`) reads `component.type.page-title.size`; the phone record name (`register.css` line 165, the number
    size) reads `font.size.title.1`; the collapsed menu button (`shell.css` line 515, `var(--space-1)`, 8 px) reads
    `component.type.meta.size`. Each keeps its base line box.
- **Rationale**: FR-001, FR-002, FR-003, FR-026. The FR-003 table is the rule the implementer applies at each of the 70
  declarations; the FR-021 checks and the layout comparison find any miss.
- **Alternatives**: new size tokens per role (duplicates existing sizes; ADR-F051-02 rejected it); keeping the serif token
  value (invites misuse; the version 2 check would have to special-case it).

## R-05 Line boxes stay the same height (FR-004, SC-002)

- **Decision (Proposal, DEC-F052-05)**: line boxes become fixed **pixel lengths** in `apps/web/src/shared/theme/layout.css`
  (`--line-box-*`), structure values like `--size-sidebar`, not brand and not overridable. Every declaration that sets a
  `font-size` from a token also sets `line-height` from the paired line box. The values are the base commit's computed
  line heights, read from the layout capture (R-06), not from arithmetic. The expected values (**Inferred** from the base
  tokens: size × inherited factor) are:

  | Line box | Base computation | Expected |
  |---|---|---|
  | `--line-box-body` | 15 px × 1.47 | 22.05 px |
  | `--line-box-small` (metadata, labels on the base) | 14 px × 1.47 | 20.58 px |
  | `--line-box-chip` | 13 px × 1.47 | 19.11 px |
  | `--line-box-page-title` | 40 px × 1.2 (≥ 768 px); 32 px × 1.2 (< 768 px) | 48 px; 38.4 px |
  | `--line-box-heading` | 20 px × 1.2 | 24 px |
  | `--line-box-row-title` | 16 px × 1.2 (where `line-height-title` applies) or × 1.47 | 19.2 px or 23.52 px, by measurement |
  | `--line-box-number` | 32 px × 1.2 | 38.4 px |

- **Rationale**: with unitless line heights, a child inherits the factor and multiplies it by its own (now smaller) size, so
  an 11 px element under a 12 px parent would change height even if the parent's factor were recomputed. Pixel lengths
  paired with each size make every line box explicit. The existing `line.height.body` and `line.height.title` tokens keep
  their values and are drawn nowhere after F-052 (their schema pattern allows only 1.xx, so 48 / 18 = 2.67 could not be
  expressed there anyway).
- **Alternatives**: recomputed unitless factors per role (still needs a declaration per element, with rounding of two
  decimals: 1.84 × 12 = 22.08 px, a 0.03 px drift); changing the `line.height.*` schema pattern (a wider contract change
  for no gain).

## R-06 The layout comparison against `0f299759` (FR-021, evidence only)

- **Source**: FR-021: base commit `0f299759`; evidence attached to G5; not a standing test.
- **Observed**: `git diff --stat 0f299759 HEAD -- apps packages services tests scripts` is empty on `sdd/F-052` (8 Dec 2026):
  the branch's code is the base commit's code.
- **Decision (Proposal, DEC-F052-08)**: the screen list is completed first (plan tasks 1 and 2: tests only), then task 3 adds a capture spec,
  `tests/e2e/f052-layout-capture.spec.ts`, which runs only when `F052_LAYOUT=before|after` is set (skipped otherwise, so it is
  not a standing test and is not counted as a skipped existing test under FR-023). It runs before any style change and writes
  `specs/052-theme-version-3-light/evidence/layout/before.json`. A later task writes `after.json`.
  `scripts/compare-layout.ts` compares them: each element's text and the document order must be the same (FR-012, Story 2
  sc. 5); the declared sizes of FR-011 and every text element's line box must differ by 0 px; widths of content-sized parts (buttons, chips, pills, tabs, automatic table columns) and the heights of cards whose
  height follows their text are reported, not failed (FR-011). Each route of FR-013 is measured at 1440 × 900, 1024 × 768 and
  390 × 844, as the same seeded user, light set, comfortable density, with the clock fixed (`page.clock`, as F-051).
- **At the rebase before G5**: a screen added or changed on the base is measured on the rebased base before F-052's
  styles are re-applied, and the evidence records that commit (FR-021).
- **Alternatives**: exporting the base commit into a second folder (outside this worktree, or a second install; more moving
  parts for the same code).

## R-07 How the contrast report proves FR-018 (impact item 2, FR-010)

- **Decision (Proposal)**: `token-pairs.ts` lists the colour each role actually takes on each surface it is drawn on
  (`data-model.md` §4). The report gains: (a) the threshold 7 for every `text` pair in the contrast set; (b) a `notChecked`
  list (decorative: card border, dividers, sidebar rule, the two pale selected backgrounds against each other; not drawn,
  named for one set where only that set differs; disabled-exempt), each with its reason; (c) pairs resolved through `resolveColour` (R-03). Contract:
  `contrast-report.schema.json` 1.1.0 → **1.2.0** (CR-F052-01 part C). The build fails on any failing row (as today).
- **Pairs removed**: the list in `data-model.md` §4 "Removed pairs", for example `color.text.muted` on the tinted surfaces
  (FR-008: secondary text on a tint takes the body colour, so no screen draws them) and `color.sidebar.current.background` on
  `color.sidebar.background` (decorative, FR-005). Each is listed as an FR-017 change.
- **Ratios**: the spec's early check (A-04) and the reviewer's hand checks cover the key pairs. This plan hand-checked a
  further set (**Inferred**, WCAG formula, not run as a script in this session): heading on the selected item about 6.4:1;
  body on the selected item about 4.8:1; body on the table header about 5.0:1; secondary on white about 4.9:1 and on the
  sidebar about 4.5:1; dark body on the dark selected item about 7.8:1; dark label on the dark primary about 9.1:1; dark warm
  bar on the dark selected item about 5.8:1; black ink on the good and warning bands about 5.8:1. The build's report is the
  proof (FR-018).

## R-08 Profiles may no longer set text size (FR-027)

- **Decision (Proposal; ADR-F052-02, CR-F052-01 part B)**: remove `font.size.body` from the profile schema's
  `tokenOverrides` (so the loader's schema validation refuses a profile that sets it, as for any unknown token), remove it from
  `SAFE_VALUE` in `tokens.ts` (the apply step also ignores it), mark it `overridable: false` in the token catalogue, and fix its
  token-document value to `const: "12px"`. Add the five new colour tokens to `tokenOverrides`. No profile in the repository
  sets `font.size.body` (**Observed**, grep of `tests/fixtures/`, `data/`, `infra/`, 8 Dec 2026), so no fixture breaks.
- **Version**: profile `schemaVersion` values are unchanged (precedent: F-051 added overridable colours under 1.4.0 without
  a bump). The change is recorded in the schema's description and CR-F052-01.
- **Alternatives**: keep the property and constrain it to `12px` (a setting that cannot change is noise, and "refused" in
  Story 5 sc. 4 would be false).

## R-09 The token-use check covers weights and faces (FR-014, SC-008)

- **Decision (Proposal)**: extend `scripts/check-token-use.ts` (fail mode) to refuse literal `font-weight` values (`bold`,
  `bolder`, numbers) and literal `font-family` values outside `packages/design-tokens/` and `apps/web/src/shared/theme/`, in
  addition to colours, lengths and durations today. It must find 0 after F-052; a planted `font-weight: 600` fails it.
- **Rationale**: FR-014 lists "weight, font" among the values a component may not hold; today the check does not look at them
  (`shell.css` line 146 holds `bold`, **Observed**).

## R-10 The automated look checks (FR-021)

- **Decision (Proposal)**: rewrite F-051's `tests/e2e/design-theme-checks.spec.ts` for version 3 over the route list in
  `tests/e2e/design-screens.ts`. **F-051's checks stay**: no capitals by style; no colour, text size or radius outside the
  tokens; at least one card per screen; card titles with no badge (their weight assertion becomes 500). The version 3 checks,
  V3-A at 1440 and at 390: (a) page title or record name: 18 px, 500, `color.text.heading`, a sans-serif family; (b)
  sidebar `#F1F6FB` (resolved through the token, so the second brand still passes), current item `#E3ECF7` with
  `aria-current`, weight 500 and the bar; at 390 the bottom bar and its Home item on Home; (c) primary button fill
  `color.brand.primary` with a white label (light); (d) no element with a serif computed family; (e) the "Simulated data" pill
  visible with its name (FR-022). These are checks V3-A to V3-E of `contracts/theme-v3-ui.md` §6. Each has a planted bad
  example (serif title, wrong sidebar, dark label, hidden pill) that must make it fail and name the route (Story 1 sc. 11).
  V3-F (no secondary or error text on a tint) and V3-G (16 px fields at 390) complete the set.
- **Route list** (done first, plan tasks 1 and 2): `design-screens.ts` lacks many FR-013 states (**Observed**: four F-016
  entries; the stakeholder list only in table and card views). The plan's "Screens" table names every state to add;
  `tests/unit/design-screen-list.test.ts` fails while one is missing; `scripts/list-routes.ts` keeps failing when a route has
  no row (F-051).

## R-11 Screenshots and the side-by-side page (FR-020, FR-024)

- **Decision (Proposal)**: reuse F-051's screenshot harness pattern (`families-after-screenshots.spec.ts`) in a new
  `tests/e2e/theme-v3-screenshots.spec.ts` with `THEME_V3_SHOTS=phase1|after`. Phase 1 captures the shell, Home, the
  stakeholder list with its panel and the person page at 1440 × 900 and 390 × 844 in light (FR-024). After captures every
  FR-013 screen × light, dark, contrast × 1440, 390 (6 each). `evidence/after/side-by-side.md` places each beside the nearest
  target panel (or the §0 values) and lists what matches. A cast check (`scripts/check-evidence-names.ts`) reads the visible
  person names in each screenshot's DOM snapshot and compares them with the pack's cast (FR-025).

## R-12 No speed test (FR-023, WVR-PERF-01)

- **Source**: owner, 8 Dec 2026; `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md`.
- **Decision**: no `test:perf:*` run is planned. `npm test` (including `tests/performance/bundle-size.test.ts`, the store-call
  budgets, the planted-delay tests and the no-font-file check) and `npm run test:e2e` run in full. A task checks the diff for any
  new `.skip` or `test.fixme` in existing tests (FR-023: none skipped).

## R-13 `design/design-system.md` to version 3 (FR-016)

- **Decision (Proposal)**: one implementation task rewrites sections 1, 3, 4, 5, 6, 8, 9, 10, 12 and 13 to version 3: section 1
  names `specs/052-theme-version-3-light/design/target.html`; section 4 states the real breakpoints (full sidebar from
  1200 px, rail 768 to 1199 px, bottom bar under 768 px, **Source**: `shell.css` lines 441, 492, 562); sections 5 and 6 take the
  R-02 and R-04 values; sections 8, 9, 10 and 12 lose "serif", "amber", "mint" and "deep green". `design/` is not a human-owned
  path (`AGENTS.md`). A review step greps the file for those words (quickstart step 9).

## R-14 Version 2 value check (FR-007, G2 carried point 2)

- **Decision (Proposal, DEC-F052-04)**: a standing unit test, `packages/design-tokens/version-2-values.test.ts`. (a) holds the
  base-commit value of every role whose FR-007 value **differs** from it, for light and dark, and fails if a role still holds
  it. Roles whose FR-007 value equals the base value are not in (a): the dark attention pill text `#F6D29B`, the light card
  `#FFFFFF` and the light label on brand primary `#FFFFFF` (spec review "Worth fixing" 2). (b) fails if any of `#0E3B2E`,
  `#164C3C`, `#DCEFE3`, `#E3EDE6`, `#E4EEE7`, `#F2A93B` or `#F6F4EE` is a value in any of the three sets, base tier included.
  Each failure names the role and the set; a planted value proves it (Story 3 sc. 6).

## R-15 Which role the other `#465469` texts take (G2 carried point 3)

- **Decision (Proposal, DEC-F052-01)**: every text FR-003 colours `#465469` reads `color.text.heading`: page titles, record
  names, section and card titles, row titles, KPI and count-tile numbers, **and** table headers, form field labels, tab labels,
  secondary button labels, avatar initials and the product name. A profile that sets `color.text.heading` changes all of
  these together. Chip ink, tile icons and the sidebar's current text have the same default value but read their **own**
  tokens (`color.tint.*.text`, `color.tile.icon`, `color.sidebar.current.text`), so they do not follow it. The label on a
  navy button stays `color.brand.onPrimary`.

## R-16 Sizes that follow the text size (FR-004, FR-011; plan feedback 1, B2)

- **Observed** (grep of `apps/web/src`, 8 Dec 2026): one length is written in `ch` (`theme-components.css` line 171, `11ch`),
  one in a text-size token (`shell.css` line 153, the current bar), and none in `em`, `ex` or `lh`. `shared/theme/` has no
  margin reset, so the browser's own `em` margins apply to paragraphs, lists and headings.
- **Decision (Proposal, DEC-F052-10)**, applied before any token value changes (plan tasks 4 and 5):
  1. the `11ch` column becomes `--size-status-count`;
  2. `base.css` gives `p, ul, ol, dl` the `--margin-text` block margin (nested lists stay 0) and `h2`, `h3`, `h4` the
     `--margin-heading-2`, `-3`, `-4` margins. These are element rules, so every rule that sets a margin today still wins.
     The privacy notice and style guide headings, sized today but with the browser's margin, get their own value;
  3. every `h2` to `h4` has a role: `base.css` gives `h2` and `h3` the section-heading role (`component.type.heading.*`) and
     `h4` the row-title role (12 px / 500), each with its base line box; a class rule gives another role where FR-003 does
     (`.nav-group-title`: metadata; `.panel-name`: row title; `.title-row-name`, `.record-header-name`: record name). This
     covers the headings no rule sizes today (`DuplicateWarning`, `OwnerPicker`, `MoveOrganisation`, the "Secondary owners"
     and "Earlier owners" `h4`s, and `SourcePanel` outside a card);
  4. any other element whose margin `before.json` shows to follow its text size is pinned in the same task.
- **Alternatives**: finding these at the layout comparison (late, one at a time); a full CSS reset (changes more than F-052
  may).

## R-17 Where secondary text can sit on a tint (FR-008; plan feedback 1, B3)

**Observed** from the stylesheets on the base. "Tint" means the selected, hover, header and pill fills.

| Place | Fill | Today | F-052 (plan task 7) |
|---|---|---|---|
| Selected card: `.people-grid-line`, `.people-grid-facts` (`primitives.css` lines 228, 229) | `color.brand.light` | muted | `color.text` |
| Table header row `.list-table thead th` (`records.css` line 57) | `color.table.header` | muted | `component.title.text` (FR-003: a header row takes the heading colour) |
| Participants header `.timeline-participants thead th` | `color.table.header` | body | `component.title.text` (FR-003) |
| "Simulated data" pill (`base.css`) | `color.brand.light` | brand primary | `color.text` |
| Selected timeline entry, its date and type line (`timeline.css` lines 63 to 65) | `color.brand.light` | brand primary | `color.text` |
| Register table row, selected or hovered | `color.brand.light`, `color.table.header` | no secondary text in a cell | none; V3-F watches it |
| Sidebar hover | `color.sidebar.hover` | only links take it, in `color.sidebar.text` | none |
| Chips, other pills, command palette option, callout | their own tints | their own ink | none |

**Reviewer note**: the feedback asks for `color.text` in every place. The two header rows take the heading colour instead,
because FR-003 says so; it is a darker slate than `color.text`, so contrast is higher.

TS-19 opens a selected card and checks each re-coloured place; V3-F then checks every route.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/052-theme-version-3-light/spec.md` | G2 approved 8 Dec 2026 | `fef2170da7a6` |
| `specs/052-theme-version-3-light/reviews/spec-review.md` | pass 2 | see G3 pack |
| `specs/052-theme-version-3-light/review/impact.md` | spec feedback 1 | see G3 pack |
| `design/design-system.md` | version 3 section 0 | `55dee2c4789c` |
| `packages/design-tokens/base.ts`, `tokens.ts`, `component-tokens.ts`, `token-pairs.ts`, `contrast.ts` | base commit `0f299759` | see G3 pack |
| `apps/web/src/shared/theme/apply-tokens.ts`, `base.css`, `layout.css`; `apps/web/src/shared/shell/shell.css` | base commit `0f299759` | see G3 pack |
| `specs/010-web-app-shell/contracts/design-tokens.schema.json`, `environment-profile.schema.json`, `contrast-report.schema.json` | published | see G3 pack |
| `specs/050-design-system-and-modern/architecture/ADR-F050-01-three-token-tiers-in-one-package.md` | F-050 | `0d3518be7f87` |
| `specs/051-design-system-families-for/architecture/ADR-F051-02-sentence-case-and-type-roles-as-tokens.md` | F-051 | see G3 pack |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | 7 Dec 2026 | `a67fcde47a33` |
