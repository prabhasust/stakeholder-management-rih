# Data model: F-052 Theme version 3

**Stage**: plan (Phase 1) | **Date**: 2026-12-08

F-052 adds no business entity, field, table or door (spec "Key Entities"). Its "data" is configuration: the design tokens
(F-050 three tiers, ADR-F050-01), the layout measures, the contrast pair list, and test evidence files. Every colour value
below is FR-007 (owner's values from FR-001, FR-005, FR-006; the rest are proposals the owner saw at G2). Names are spelled
as in the token package; `contracts/theme-v3-ui.md` and the change requests use the same names.

## 1. Semantic tokens (tier 2) with their base tokens (tier 1)

Columns: the semantic token, the base token that holds its value, then light, dark and contrast. **Bold** = changes in that
set; "=" = unchanged from the base commit. Contrast values never change for an existing token (FR-010).

### 1.1 Text

| Semantic token | Base token | Light | Dark | Contrast |
|---|---|---|---|---|
| `color.text.heading` (**new**) | `base.text.heading` (new) | **`#465469`** | **`#E4E9F2`** | **`#FFFFFF`** (new token; FR-010) |
| `color.text` | `base.grey.90` | **`#596779`** | **`#C3CCDB`** | = `#FFFFFF` |
| `color.text.muted` | `base.grey.70` | **`#667085`** | **`#A3AEC1`** | = `#E6E6E6` |

### 1.2 Surfaces and edges

| Semantic token | Base token | Light | Dark | Contrast |
|---|---|---|---|---|
| `color.canvas` | `base.grey.3` | **`#F2F6FC`** | **`#111620`** | = `#000000` |
| `color.surface` | `base.grey.0` | = `#FFFFFF` | **`#1A2130`** | = `#000000` |
| `color.surface.alt` | `base.grey.5` | **`#EDF0F6`** | **`#232B3C`** | = `#0A0A0A` |
| `color.border.hairline` | `base.grey.10` | **`#E6E9EF`** | **`#333D52`** | = `#8C8C8C` |
| `elevation.1` (the card's 1 px ring) | `base.shadow.1` | **`0 0 0 1px #E6E9EF`** | **`0 0 0 1px #333D52`** | = `none` |
| `color.border` (control edge) | `base.grey.50` | **`#7A8499`** | **`#7C879D`** | = `#FFFFFF` |
| `color.table.header` | `base.table.header` | **`#ECEFF5`** | **`#232B3C`** | = `#0A0A0A` |
| `color.avatar.background` (and skeleton) | `base.grey.15` | **`#E8ECF4`** | **`#2F394E`** | = `#262626` |

### 1.3 Brand and accent

| Semantic token | Base token | Light | Dark | Contrast |
|---|---|---|---|---|
| `color.brand.primary` | `base.accent.60` | **`#28375D`** | **`#A9BCEB`** | = `#FFFF66` |
| `color.brand.onPrimary` | `base.accent.0` | = `#FFFFFF` | **`#101A33`** | = `#000000` |
| `color.brand.dark` | `base.accent.80` | **`#1C2745`** | **`#C3D1F2`** | = `#FFD400` |
| `color.brand.light` | `base.accent.10` | **`#E3ECF7`** | **`#26334D`** | = `#1F1F00` |
| `color.brand.line` (drawn nowhere) | `base.accent.30` | **`#C5D3EA`** | **`#1C2745`** | = `#000000` |
| `color.link` | `base.link.50` | **`#28375D`** | **`#A9BCEB`** | = `#8CD9FF` |
| `color.focus.ring` | `base.focus.50` | **`#28375D`** | **`#A9BCEB`** | = `#FFFF66` |
| `color.brand.accent` (bar default, notification dot) | `base.amber.50` | **`#B7785D`** | **`#E3A081`** | = `#FFC857` |
| `color.brand.accentHover` (drawn nowhere) | `base.amber.60` | **`#A5694F`** | **`#EDB79E`** | = `#FFD98A` |
| `color.brand.onAccent` (drawn nowhere) | `base.amber.ink` | **`#000000`** | **`#101A33`** | = `#000000` |

### 1.4 Sidebar

| Semantic token | Base token | Light | Dark | Contrast |
|---|---|---|---|---|
| `color.sidebar.background` | `base.side.background` | **`#F1F6FB`** | **`#151C29`** | = `#000000` |
| `color.sidebar.text` | `base.side.text` | **`#596779`** | **`#C3CCDB`** | = `#FFFFFF` |
| `color.sidebar.muted` | `base.side.muted` | **`#667085`** | **`#A3AEC1`** | = `#E6E6E6` |
| `color.sidebar.hover` | `base.side.hover` | **`#E9F0F9`** | **`#1F2839`** | = `#262626` |
| `color.sidebar.rule` | `base.side.rule` | **`#E6E9EF`** | **`#2A3346`** | = `#8C8C8C` |
| `color.sidebar.current.background` | `base.side.current` | **`#E3ECF7`** | **`#26334D`** | = `#FFFF66` |
| `color.sidebar.current.text` | `base.side.current-text` | **`#465469`** | **`#E4E9F2`** | = `#000000` |
| `color.sidebar.current.bar` (**new**) | `base.side.current-bar` (new) | **`#B7785D`** | **`#E3A081`** | **`#000000`** (today's bar colour: `currentColor` of the contrast current text) |

### 1.5 Tiles, chips and meaning colours

| Semantic token | Base token | Light | Dark | Contrast |
|---|---|---|---|---|
| `color.tile.background` | `base.tile.background` | **`#EDF0F6`** | **`#2A3346`** | = `#000000` |
| `color.tile.icon` | `base.tile.icon` | **`#465469`** | **`#C3CCDB`** | = `#FFFF66` |
| `color.tint.good.background` | `base.tint.good` | **`#EDF0F6`** | **`#2A3346`** | = `#000000` |
| `color.tint.good.text` | `base.tint.good-text` | **`#465469`** | **`#D5DCE8`** | = `#66FF8C` |
| `color.tint.neutral.background` | `base.tint.neutral` | **`#EDF0F6`** | **`#2A3346`** | = `#000000` |
| `color.tint.neutral.text` | `base.tint.neutral-text` | **`#465469`** | **`#D5DCE8`** | = `#FFFFFF` |
| `color.tint.warn.background` | `base.tint.warn` | **`#FBF1D7`** | **`#3A2D14`** | = `#000000` |
| `color.tint.warn.text` | `base.tint.warn-text` | **`#6B4A0B`** | = `#F6D29B` | = `#FFC857` |
| `color.status.good` | `base.status.good` | **`#53955B`** | **`#7CC686`** | = `#66FF8C` |
| `color.status.cooling` (warning) | `base.status.cooling` | **`#B07D36`** | **`#F5BC66`** | = `#FFC857` |
| `color.status.steady` (neutral) | `base.status.steady` | **`#7F8895`** | **`#9BA6B6`** | = `#CCE0F5` |
| `color.progress.track` (**new**) | `base.progress.track` (new) | **`#E8EEF2`** | **`#232B3C`** | **`#0A0A0A`** (today's: the table header) |
| `color.band.ink` (**new**; good and warning bands) | `base.band.ink` (new) | **`#000000`** | **`#101A33`** | **`#000000`** (today's: `color.brand.onPrimary`) |
| `color.band.ink.risk` (**new**) | `base.band.ink-risk` (new) | **`#FFFFFF`** | **`#101A33`** | **`#000000`** (today's) |

**Kept exactly as today in all three sets** (FR-007): `color.status.risk`, `color.alert.overdue`, `color.ai`,
`color.tint.bad.*`, the eight `color.chart.category.*`, the five `color.chart.sequence.*`, the four `color.kind.*`,
`elevation.2`, `elevation.3`.

### 1.6 Type and other non-colour tokens (same in every set)

| Semantic token | Base commit | F-052 | Overridable by a profile |
|---|---|---|---|
| `font.size.body` | `15px` | **`12px`** | **No** (was yes; FR-027) |
| `font.size.small` | `14px` | **`11px`** | No |
| `font.size.chip` | `13px` | **`11px`** | No |
| `font.size.title.3` | `16px` | **`12px`** | No |
| `font.size.title.2` | `20px` | **`13px`** | No |
| `font.size.title.1` | `40px` | **`18px`** | No |
| `font.size.number` | `32px` | **`20px`** | No |
| `font.size.input.touch` (**new**) | — | **`16px`** | No |
| `font.family.display` | serif stack | **the interface stack** (same as `font.family`) | No |
| `font.family` | interface stack | = | Yes (unchanged) |
| `font.weight.strong` | `600` | = (drawn nowhere after F-052) | No |
| `line.height.body`, `line.height.title` | `1.47`, `1.2` | = (drawn nowhere after F-052; §3) | No |

### 1.7 Derived default (R-03)

| Token | Default source | Rule |
|---|---|---|
| `color.sidebar.current.bar` | `color.brand.accent` | In a set where a profile sets `color.brand.accent` and not `color.sidebar.current.bar`, the bar takes the profile's accent. Otherwise the bar's own value (override or package). One function, `resolveColour(set, name, overrides)`, in `packages/design-tokens/tokens.ts`, used by `apply-tokens.ts` and `contrast.ts`. |

## 2. Component tokens (tier 3): re-points and additions

Each is `{ ref: <semantic> }` in every set (ADR-F050-01). Unlisted component tokens are unchanged.

| Component token | Base commit ref | F-052 ref | Why |
|---|---|---|---|
| `component.button.primary.background` | `color.brand.accent` | **`color.brand.primary`** | FR-006, FR-015 |
| `component.button.primary.background-dark` | `color.brand.accentHover` | **`color.brand.dark`** | FR-006 hover |
| `component.button.primary.foreground` | `color.brand.onAccent` | **`color.brand.onPrimary`** | FR-006 white label (dark set: `#101A33`, Q6) |
| `component.button.secondary.foreground` | `color.text` | **`color.text.heading`** | FR-003, DEC-F052-01 |
| `component.title.text` | `color.brand.primary` | **`color.text.heading`** | FR-015 heading role |
| `component.avatar.text` | `color.text` | **`color.text.heading`** | FR-003 avatar initials |
| `component.sidebar.current.bar` | `color.sidebar.current.text` | **`color.sidebar.current.bar`** | FR-005, R-03 |
| `component.mark.text` | `color.brand.accent` | **`color.brand.primary`** | FR-015 "the product mark is drawn in brand primary" |
| `component.nav.current.background` | `color.surface.alt` | **`color.sidebar.current.background`** | FR-005 More panel current item on the pale tint |
| `component.type.page-title.weight` | `font.weight.strong` | **`font.weight.medium`** | FR-001 |
| `component.type.heading.weight` | `font.weight.strong` | **`font.weight.medium`** | FR-001 |
| `component.type.label.size` | `font.size.small` | **`font.size.body`** | FR-003 (labels, table header, tabs, buttons: 12 px / 500). Its five users on the base are all metadata and **move to `component.type.meta.size`** (below) |
| `component.type.meta.size` (**new**) | — | `font.size.small` | FR-003 metadata rows (11 px) |
| `component.type.meta.weight` (**new**) | — | `font.weight.regular` | FR-003 |
| `component.type.input.touch` (**new**) | — | `font.size.input.touch` | FR-026 |
| `component.progress.track` (**new**) | — (drawn with `component.table.header`) | `color.progress.track` | FR-007 |
| `component.band.ink` (**new**) | — (drawn with `color.brand.onPrimary`) | `color.band.ink` | FR-007 |
| `component.band.ink.risk` (**new**) | — | `color.band.ink.risk` | FR-007 |

**Users of `component.type.label.size` on the base** (each moves to `component.type.meta.size`, 11 px, in plan task 17):
`.simulated-data-marker` (`base.css`), `.list-row-secondary` and `.kpi dt` (`theme-components.css`), `.home-caption, .home-help`
(`home.css`), `.panel-facts dt` (`register.css`). The "Simulated data" pill's colour also moves from
`component.toggle.selected.text` (brand primary) to `color.text` (FR-008; plan task 7).

Counts after F-052 (**Inferred** from the base files): semantic 106 + 6 = 112; component about 114 + 6 = 120; catalogue about
232. The schema limits (catalogue 260, components 150) hold, so they do not change.

## 3. Layout measures (`apps/web/src/shared/theme/layout.css`; structure, not overridable)

| Custom property | Value | Why |
|---|---|---|
| `--size-current-bar` (**new**) | `15px` | FR-011: today the bar's height is `var(--font-size-body)` (`shell.css` line 153), which becomes 12 px; the size keeps its value |
| `--line-box-body` (**new**) | base measurement (expected 22.05 px) | FR-004 (R-05) |
| `--line-box-small` (**new**) | base measurement (expected 20.58 px) | FR-004 |
| `--line-box-chip` (**new**) | base measurement (expected 19.11 px) | FR-004 |
| `--line-box-heading` (**new**) | base measurement (expected 24 px) | FR-004 |
| `--line-box-row-title` (**new**) | base measurement | FR-004 |
| `--line-box-number` (**new**) | base measurement (expected 38.4 px) | FR-004 |
| `--line-box-page-title` (**new**) | base measurement (expected 48 px; 38.4 px under 768 px) | FR-004 |
| `--margin-text` (**new**) | base measurement (expected 15 px) | R-16: block margin of `p`, `ul`, `ol`, `dl`, today the browser's `1em` |
| `--margin-heading-2`, `-3`, `-4` (**new**) | base measurement (expected 18.675, 17.55, 19.95 px) | R-16: block margin of an `h2`, `h3`, `h4` that no rule sizes today |
| `--margin-privacy-title` (**new**) | base measurement (expected 16.6 px) | R-16: bottom margin of the privacy notice `h2`; also the style guide `h2` |
| `--margin-guide-subtitle` (**new**) | base measurement (expected 16 px) | R-16: the style guide `h3` |
| `--size-status-count` (**new**) | base measurement of the `11ch` column | R-16, FR-011 "fixed column widths" (`theme-components.css` line 171) |

A line box belongs to the **element**, not to its new role: where one element's base height differs from its role's usual one
(the detail panel name keeps 24 px at 12 px type), `layout.css` holds that value under its own name. Every value is read from
`evidence/layout/before.json`.

Every other measure (`--size-sidebar` 264 px, `--size-rail` 72 px, `--size-header`, `--size-gutter`, `--size-panel`,
`--size-tile`, `--size-icon*`, `--size-avatar*`, `--size-touch`, `--density-*`, spacing and radius tokens) is unchanged
(FR-011). The breakpoints (767/768 px, 1199/1200 px) are unchanged.

## 4. Contrast pairs (`packages/design-tokens/token-pairs.ts`; FR-018)

Kinds: **text** 4.5:1 (7:1 in the contrast set), **part** (interface part or control edge) 3:1. Every pair is computed in 3
sets × 2 densities through `resolveColour`.

| Foreground | On | Kind |
|---|---|---|
| `color.text.heading` | `color.surface`, `color.canvas`, `color.surface.alt`, `color.table.header`, `color.brand.light`, `color.avatar.background` | text |
| `color.text` | `color.surface`, `color.canvas`, `color.surface.alt`, `color.table.header`, `color.brand.light`, `color.avatar.background` | text |
| `color.text.muted` | `color.surface`, `color.canvas` | text (FR-008: only where drawn; the sidebar's secondary text is `color.sidebar.muted`) |
| `color.sidebar.text` | `color.sidebar.background`, `color.sidebar.hover` | text |
| `color.sidebar.muted` | `color.sidebar.background` | text |
| `color.sidebar.current.text` | `color.sidebar.current.background` | text |
| `color.link` | `color.surface`, `color.canvas`, `color.surface.alt` | text |
| `color.status.risk` (field and form error text, 12 px) | `color.surface`, `color.canvas` | text |
| `color.brand.onPrimary` | `color.brand.primary`, `color.brand.dark` | text |
| `color.brand.primary` | `color.brand.light` (selected toggle and pill words) | text |
| `color.brand.dark` | `color.brand.light` (initials on the brand tint) | text |
| `color.tint.good.text`, `.warn.text`, `.bad.text`, `.neutral.text` | their own `*.background` | text |
| `color.border` | `color.surface`, `color.canvas`, `color.surface.alt` | part |
| `color.focus.ring` | `color.surface`, `color.canvas`, `color.surface.alt`, `color.brand.light`, `color.sidebar.background` | part |
| `color.sidebar.current.bar` | `color.sidebar.current.background` (all sets); `color.sidebar.background` (light and dark only) | part |
| `color.brand.primary` | `color.brand.light` (selected row bar), `color.sidebar.background` (product mark) | part |
| `color.tile.icon` | `color.tile.background` | part |
| `color.status.good`, `.steady`, `.cooling`, `.risk`, `color.alert.overdue`, `color.ai` | `color.surface`, `color.surface.alt` | part |
| `color.status.good`, `.cooling`, `.steady` | `color.progress.track` | part |
| `color.band.ink` | `color.status.good`, `color.status.cooling` | text (see note) |
| `color.band.ink.risk` | `color.status.risk` | text (see note) |
| `color.chart.category.1`…`.8`, `color.chart.sequence.1`…`.5` | `color.surface` | part |

**Note on the band counts**: FR-018 says no version 3 text is large. The counts on meaning bands are 20 px / 500, so they are
**text** pairs (4.5:1; 7:1 in contrast). The plan lists them as `text`. Expected (**Inferred**): black on `#53955B` about 5.8,
black on `#B07D36` about 5.8, white on `#C93B3A` about 4.9; dark `#101A33` on the dark bands well above 4.5; contrast `#000000`
on `#66FF8C`, `#FFC857`, `#FF9494` above 7. If one fails, FR-009 applies (nearest passing value in the same hue, added to the
plan's list).

**Removed pairs** (FR-017 change, listed for the code owners; removed only **after** plan task 7 has re-coloured every place of
research R-17): `color.text.muted` on `color.surface.alt`, `color.table.header`,
`color.brand.light`, `color.avatar.background` (FR-008: not drawn); `color.sidebar.current.background` on
`color.sidebar.background` (now decorative, FR-005); `color.brand.onAccent` on `color.brand.accent` and
`color.brand.accentHover` (the button no longer uses the accent); `color.brand.primary` text on `color.surface` and
`color.canvas` (titles now use the heading role); `color.brand.onPrimary` on the three status bands (replaced by the band ink).

**Not checked, with the reason** (the report's new `notChecked` list, CR-F052-01 part C):

| Pair | Reason |
|---|---|
| `color.border.hairline` on `color.surface` and `color.canvas` | decorative: card borders and dividers; the card is also a white surface on the canvas |
| `color.sidebar.rule` on `color.sidebar.background` | decorative: groups are also named in words |
| `color.sidebar.current.background` on `color.sidebar.background` (1.09:1) | decorative: the owner's two values; the bar, the weight and `aria-current` identify the item (FR-005) |
| `color.brand.line`, `color.brand.accentHover`, `color.brand.onAccent`, `color.kind.*` | drawn nowhere |
| `color.focus.ring` on `color.sidebar.current.background` | not drawn: the ring is offset 2 px outside the item, on `color.sidebar.background` (in the contrast set ring and fill are both `#FFFF66`) |
| `color.sidebar.current.bar` on `color.sidebar.background`, **contrast set only** | not drawn: the bar lies wholly on the current item's fill (in the contrast set bar and sidebar are both `#000000`) |
| `color.status.risk` as text on `color.surface.alt` (light about 4.41:1) | not drawn: error text sits on cards and the canvas only, proved by V3-F (OI-F052-04) |
| Disabled controls (opacity 0.7 over any pair) | exempt: WCAG 2.1 1.4.3 inactive controls; the `disabled` state and words are the signal |

### Second-brand test profile (FR-015; DEC-F052-09)

Changes to `tests/fixtures/environment-profiles/second-brand.json`. It keeps its own dark sidebar. Ratios are **Inferred**
(WCAG formula by hand); the report is the proof.

| Set | Token | Today | F-052 | Binding ratios |
|---|---|---|---|---|
| light | `color.sidebar.background` | `#5A2200` | `#3D1A00` | see the note |
| light | `color.sidebar.hover` | `#7A2E00` | `#5A2200` | sidebar text 10.9 |
| light | `color.sidebar.text` | not set | `#FBEBE0` | 13.4 on the sidebar |
| light | `color.brand.primary` (button, product mark) | `#7A2E00` | `#B0541A` | white label 5.0; 3.0 on the sidebar |
| light | `color.brand.light` | `#F6E7DD` | `#FFF4EC` | brand primary words 4.6 |
| light | `color.focus.ring` | `#7A2E00` | `#B0541A` | 3.0 on the sidebar; 4.4 on `color.surface.alt` |
| light | `color.sidebar.current.bar` | not set | `#2A7F9E` | 3.7 on the current item; 3.4 on the sidebar |
| contrast | `color.sidebar.current.bar` | not set | `#000000` | without it the bar takes the accent `#80FFFF` on `#FFFF66` (about 1.1) |

Dark set: no change (the package sidebar texts and the derived bar pass). Kept in light: sidebar muted `#F0C7AC` and the current
item pair `#F6E7DD` / `#5A2200`.

**Reviewer note** (plan feedback 1, B4): the sidebar becomes a deeper shade of its own hue. On `#5A2200` no brand primary can
pass: 3:1 for the product mark needs a relative luminance of at least 0.199, and 4.5:1 for brand-primary words on a selected
pill allows at most 0.183, even on white.

## 5. Version 2 values (FR-007 check; R-14)

- **List (a)**: for light and dark, each token of §1 marked **bold**, with its base-commit value (from `base.ts` at
  `0f299759`). A token still holding its base-commit value fails. Tokens marked "=" in light or dark are not in list (a)
  (notably dark `color.tint.warn.text` `#F6D29B`, light `color.surface` and `color.brand.onPrimary` `#FFFFFF`).
- **List (b)**: `#0E3B2E`, `#164C3C`, `#DCEFE3`, `#E3EDE6`, `#E4EEE7`, `#F2A93B`, `#F6F4EE`: none may be a value of any base or
  semantic token in any set.

## 6. Evidence files (test material, synthetic only)

| File | Shape | Written by |
|---|---|---|
| `evidence/layout/before.json`, `after.json` | `{ commit, capturedAt, viewport, route, elements: [{ selector, kind, text, box: {width, height}, lineBox, padding, margin, gap, radius, fontSize }] }` per route × viewport; `elements` is in document order and `text` is the element's own text | `tests/e2e/f052-layout-capture.spec.ts` (`F052_LAYOUT=before|after`) |
| `evidence/layout/compare.md` | per route: 0 px or the list of differences, each marked "declared size" (fails), "words or order" (fails, FR-012) or "content-sized" (allowed by FR-011) | `scripts/compare-layout.ts` |
| `evidence/phase1/*.png`, `evidence/phase1/review.md` | 1440 × 900 and 390 × 844, light; the coordinator's dated comparison (FR-024) | `theme-v3-screenshots.spec.ts` (`THEME_V3_SHOTS=phase1`); coordinator |
| `evidence/after/<screen>-<set>-<width>.png`, `evidence/after/side-by-side.md` | 6 per screen of FR-013 | `THEME_V3_SHOTS=after` |
| `test-results/contrast-report.json` | `contrast-report.schema.json` 1.2.0 | `npm run tokens:contrast` |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/052-theme-version-3-light/spec.md` | G2 approved | `fef2170da7a6` |
| `packages/design-tokens/base.ts` | base commit `0f299759` | `7831b6abf10e` |
| `packages/design-tokens/tokens.ts` | base commit | `8d58e3603e19` |
| `packages/design-tokens/token-pairs.ts` | base commit | `aec616d78409` |
| `packages/design-tokens/component-tokens.ts`, `semantic-names.ts`, `contrast.ts` | base commit | see G3 pack |
| `apps/web/src/shared/theme/layout.css`; `apps/web/src/shared/shell/shell.css` | base commit | `b4d72914e60e`; `2607d916e996` |
