# UI contract: theme version 3 (F-052)

**Status**: Proposed (G3) | **Feature**: F-052 | **Replaces for the look**: F-051 `contracts/families-ui.md` §2 (type values),
§4.1 (current item weight) and §7 (what the review must see), by CR-F052-02. Behaviour, words, doors and access in F-010,
F-013, F-014, F-016, F-028, F-050 and F-051 contracts are **unchanged** (FR-012, FR-017).

No door, operation, request or response is added or changed by F-052, so this contract has no HTTP operations, no input
limits, no 401, 403 or 429 responses and no error bodies of its own. Every screen keeps the doors and refusals of its owning
feature. Token names are those of `data-model.md`.

## 1. Rules for every screen (FR-011, FR-012, FR-014)

1. Look changes only through tokens (`data-model.md` §1, §2), `layout.css` measures (§3 of the data model), the shell and the
   shared components. No screen CSS holds a colour, size, weight, font-family or radius literal (the token-use check, fail mode).
2. No declared size changes: sidebar 264 px (≥ 1200 px), rail 72 px (768 to 1199 px and collapsed), control and row heights,
   icon sizes (18 / 20 / 16 px), padding, margins, gaps, radius and breakpoints. Content-sized widths may follow the smaller text.
3. Every element that sets a font size also sets its line box (`--line-box-*`), so each line box keeps its base height. No
   length is written in a text-relative unit (`em`, `ex`, `ch`, `lh`) or a font-size token, and no margin is left to the
   browser's `em` default (data model §3, research R-16).
4. Words, element order and what each screen shows do not change. The one addition: the bottom bar's Home item gains
   `aria-current="page"` and the current look on Home (§3.3).
5. No serif face, no font file, no font service.

## 2. Text roles (FR-001, FR-003)

| Kind of text | Size token | Weight token | Colour token (light value) | Line box |
|---|---|---|---|---|
| Page title; record name on a record page | `font.size.title.1` (18) | `font.weight.medium` | `color.text.heading` (`#465469`) | `--line-box-page-title` |
| Small `h1` line above a record name | `font.size.small` (11) | `font.weight.regular` | `color.text.muted` (`#667085`) | its base line box |
| Card, section, panel, dialog titles | `font.size.title.2` (13) | medium | `color.text.heading` | `--line-box-heading` |
| Row titles (list row title, first-column name, detail panel name) | `font.size.title.3` (12) | medium | `color.text.heading` | `--line-box-row-title` |
| Table header row, form field labels, tab labels, button labels | `font.size.body` (12) via `component.type.label.size` | medium | `color.text.heading`; on navy `color.brand.onPrimary` | its base line box |
| Input, select, breadcrumb, navigation items, table cells, body | `font.size.body` (12) | regular | `color.text` (`#596779`) | `--line-box-body` |
| Chips and pills | `font.size.chip` (11) | medium | the chip's or pill's text token | `--line-box-chip` |
| Metadata: KPI labels, dates, hints, secondary lines, sidebar group headings, user's role, "Simulated data" pill, tagline, footer, keyboard hint | `font.size.small` (11) via `component.type.meta.size` | regular | `color.text.muted` on `color.surface`, `color.canvas`, `color.sidebar.background`; **`color.text` on any tinted surface** (FR-008) | `--line-box-small` |
| Product name in the sidebar | `font.size.title.2` (13) | medium | `color.text.heading` | its base line box |
| Avatar initials (large record circle: `font.size.number`, 20) | `font.size.small` (11) | medium | `color.text.heading`; on the brand tint `color.brand.dark` | its base line box |
| Field error text and form error messages | `font.size.body` (12) | regular | the error meaning colour, as today | its base line box |
| KPI and count-tile numbers | `font.size.number` (20) | medium | `color.text.heading` | `--line-box-number` |
| Counts on a meaning band (risk grid) | `font.size.number` (20) | medium | `color.band.ink` (good, warning), `color.band.ink.risk` (risk) | `--line-box-number` |
| Chart labels, legends, tooltips | `font.size.small` (11) | regular | `color.text` | its base line box |
| Bottom bar labels (current: medium, `color.text.heading`) | `font.size.body` (12) | regular | `color.text` | its base line box |
| An `h2` or `h3` with no row above (dialog and picker titles, source title) | `font.size.title.2` (13) | medium | `color.text.heading` | its base line box |
| An `h4` with no row above | `font.size.title.3` (12) | medium | `color.text.heading` | its base line box |
| Collapse menu / Expand menu control | `font.size.small` (11) | regular | `color.sidebar.muted` | its base line box |
| Breadcrumb, its current page included | `font.size.body` (12) | regular | `color.text` | its base line box |
| Anything else | supporting text: metadata row; all other: body row | | | |

The "Line box" column names the usual measure; an element whose base height differs keeps its own (data model §3). A selected
tab's label stays `color.text.heading` (its underline and tint mark it). `strong`, `b` and `th` take `font.weight.medium` in
`base.css`, except in the breadcrumb. No text is weight 600 or 700.

## 3. Navigation (FR-005)

### 3.1 Full sidebar (≥ 1200 px) and icon-only rail (768 to 1199 px, and collapsed)

- Background `color.sidebar.background`; items 12 px / regular / `color.sidebar.text`; hover `color.sidebar.hover`; group
  headings, tagline and the user's role `color.sidebar.muted` at 11 px.
- Current item: `aria-current="page"`, background `color.sidebar.current.background`, text `color.sidebar.current.text`, weight
  medium, and the bar: `component.sidebar.current.bar`, 3 px (`--size-accent-line`) by 15 px (`--size-current-bar`), at its
  present position. No second mark.
- Product mark: border and letter in `color.brand.primary`, on the sidebar and on the sign-in card (the letter colour that
  `sign-in.css` sets today is removed); product name per §2.
- Focus ring: `color.focus.ring`, in the sidebar too (FR-007, FR-015). The override in `shell.css` (lines 48 to 51) that
  draws it in the sidebar text colour is removed.

### 3.2 More panel

Same type and colours. Current item on `component.nav.current.background` (= `color.sidebar.current.background`) with the bar.

### 3.3 Bottom bar (< 768 px)

- Background `color.surface`, top border `component.card.border`; labels 12 px / regular / `color.text`.
- On Home only, the Home item has `aria-current="page"`, background `color.sidebar.current.background`, text
  `color.text.heading`, weight medium and the bar. On any other page no bottom-bar item is current. Height, items and order
  unchanged.

## 4. Buttons (FR-006)

| Button | Fill | Label | Hover |
|---|---|---|---|
| Primary (one per view) | `component.button.primary.background` → `color.brand.primary` (light `#28375D`; dark `#A9BCEB`; contrast `#FFFF66`) | `component.button.primary.foreground` → `color.brand.onPrimary` (light `#FFFFFF`; dark `#101A33`; contrast `#000000`) | fill `color.brand.dark`; label unchanged |
| Secondary | `color.surface`, edge `component.button.secondary.border` | `color.text.heading`, 12 px / medium | as today |

## 5. Phone inputs (FR-026)

Under 768 px: `input`, `select`, `textarea` and the search fields, the command palette's included, use
`component.type.input.touch` (16 px). Control heights
(44 px comfortable, 36 px compact) and line boxes are unchanged. At 768 px and wider they are 12 px.

## 6. Automated checks (FR-021; standing, in `npm run test:e2e`)

Over every route of `tests/e2e/design-screens.ts` (which must list every screen of FR-013):

| Id | Check | Planted failure that must make it fail and name the route |
|---|---|---|
| V3-A | **At 1440 and at 390.** The title is the record name on a record page (`.record-page-name`, `.record-header-name` or `.title-row-name`), else the page's `h1`: computed size 18 px, weight 500, colour = resolved `color.text.heading`, no serif face. The privacy notice's title is a dialog title (13 px); the hub-unavailable screen has no title | a serif family on one title |
| V3-B | Sidebar background = resolved `color.sidebar.background`; current item background = resolved `color.sidebar.current.background`, `aria-current`, weight 500, bar present with resolved `color.sidebar.current.bar`; at 390 on Home the bottom bar Home item likewise | a wrong sidebar background |
| V3-C | Primary button (where the view has one): fill = resolved `color.brand.primary`, label = resolved `color.brand.onPrimary` | a dark label |
| V3-D | No element on the page has a computed family that resolves to a serif face | a serif family on any element |
| V3-E | The "Simulated data" pill is visible with its accessible name in simulated mode (FR-022) | pill hidden |
| V3-F | No text in the resolved secondary colour, and no error text, has a nearest background that is a tint (brand light, table header, avatar fill, `surface.alt`, sidebar hover or current, tile, chip tints) (FR-008) | a secondary line on a selected card |
| V3-G | At 390, every `input` (tick boxes and radios aside), `select` and `textarea` on the route has computed size 16 px (FR-026, SC-011) | one field at 12 px |

"Resolved" means read from the page's own custom property, so the second-brand run (FR-015) passes the same checks. F-051's
checks in the same spec stay: no capitals by style; no colour, text size or radius outside the tokens; at least one card; card
titles with no badge (weight 500).

## 7. What the reviewer checks against the version 3 target (FR-016, FR-020, FR-024)

For each screenshot, beside the nearest panel of `design/target.html` (or the §0 values where no panel fits):
**T1** sans-serif page title, small and medium weight, in heading slate; **T2** body, navigation and table text small, in muted
slate, with the 11 px metadata lighter; **T3** pale sidebar with the pale blue current item, the warm bar and no green;
**T4** navy primary button with a white label, white outlined secondary controls; **T5** `#F2F6FC` canvas, white cards with
cool-grey borders; **T6** quiet slate chips, pale amber attention pills, grey table header row; **T7** at 390, 16 px inputs and
the bottom bar; **T8** nothing moved or resized against the F-051 evidence. A screen that misses an item is listed as a defect.

Where a detail of the picture and the §2 table differ, §2 (the approved FR-003) wins. Three are known, all in the desktop
frame, which is kept as drawn (plan feedback 1: panel 1 matches the owner's reference): the picture draws the breadcrumb's
current page heavier and darker (build: 400, body colour), "Collapse menu" at 12 px (build: 11 px metadata) and the product
mark's letter at 13 px (build: 12 px).

## 8. Brand switch (FR-015)

With `tests/fixtures/environment-profiles/second-brand.json`: the primary button, links, focus ring (sidebar included) and the
bar (its own override in light and contrast, through the accent in dark) take the second brand's colours; headings stay
`color.text.heading` unless the profile sets it; the product mark stays the placeholder. The profile keeps its own dark sidebar
and sets its own focus ring, product mark colour (brand primary), selected bar and sidebar text values so that every pair passes
(values: data model §4).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/052-theme-version-3-light/spec.md` | G2 approved | `fef2170da7a6` |
| `specs/051-design-system-families-for/contracts/families-ui.md` | F-051 | see G3 pack |
| `specs/010-web-app-shell/contracts/shell-ui.md` | F-010 | see G3 pack |
| `design/design-system.md` | version 3 section 0 | `55dee2c4789c` |
