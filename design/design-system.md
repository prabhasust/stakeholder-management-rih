# SRIH design system

**Status:** version 2, a draft for the product owner's acceptance (F-051, 7 Dec 2026). After acceptance, this file is the
design reference for every feature that changes a screen.

**Version 2 (about 08:30, 7 Dec 2026):** the product owner supplied a second reference and decided it is the theme ("take
this theme for F-051"). It replaces the theme of version 1 (teal sidebar, amber header line, round title badges, kind strips).

**Version 3 (8 Dec 2026, about 14:20):** the product owner supplied a third reference and a typography and colour brief,
and decided that **every screen follows this theme**. Section 0 records it. Where section 0 differs from **any** other
section (including the serif titles, amber buttons, mint and deep green in sections 4, 8, 9, 12 and 13, and the version 2
target in section 1), section 0 wins. Feature F-052 applies it (see section 0.4) and brings those sections to version 3.

**Owner of the decisions:** the product owner. The coordinator agent drafted this file from the owner's brief and
references.

## 0. Theme version 3 (owner, 8 Dec 2026)

### 0.1 Reference

- A concept screen, "Relationship overview", supplied by the product owner.
- **Held outside the repository**, because it shows a real organisation's name and logo. We take only its theme and
  layout patterns, never its name, logo or wording (F-051 FR-027 still applies).
- **What it shows:**
  - a light, barely blue sidebar with outline icons and a pale blue selected item;
  - a very light blue-grey canvas (sampled `#F2F6FC`) and white cards with thin cool-grey borders;
  - a **sans-serif** page title (no serif display face);
  - a **navy** primary button with white text, and white outlined secondary controls;
  - pill role filters;
  - a KPI strip in one card, divided by hairlines;
  - quiet grey role chips, and pale amber status pills;
  - a table with a pale grey header row;
  - green, amber and grey progress bars for status counts.

### 0.2 The owner's values (exact)

| Text | Size | Weight | Colour |
|---|---:|---:|---|
| Page title | 18px | 500 | `#465469` |
| Section headings | 13px | 500 | `#465469` |
| Body, navigation and tables | 12px | 400 | `#596779` |
| Supporting details (metadata) | 11px | 400 | `#667085` |
| KPI numbers | 20px | 500 | `#465469` |

| Surface | Value |
|---|---|
| Sidebar background | `#F1F6FB` |
| Selected menu item background | `#E3ECF7` |
| Primary button | navy fill, white label |

### 0.3 The owner's rules (exact intent)

- **Typography-only refinement of the existing layout.**
  - Keep card dimensions, column widths, sidebar width, row heights, padding, margins, button dimensions and icon sizes.
  - Do not shrink containers, tighten spacing, reduce row heights or scale the whole interface.
  - The smaller text gives more breathing room **within** the existing panels.
- **Muted slate text:** `#465469` for headings, `#596779` for body and `#667085` for secondary text.
- **White labels on navy buttons.**
- **All screens** follow this theme, including the shell, Home and every merged feature's screens.
- **No speed test** is run for this change until the end-to-end pass (owner, 8 Dec 2026; WVR-PERF-01).

### 0.4 What F-052 settles (not given by the owner)

- **Values the owner did not give:** the exact navy value, the canvas and border values, and the dark and contrast sets.
  - Each is sampled from the reference or derived from it, and shown to the owner in the spec.
  - Each is proved by the contrast report: AA for 11px and 12px text, and for white on navy.
- **Values sampled from the reference by the coordinator (PROPOSAL, 8 Dec 2026).** The owner's values in 0.2 win over
  these. F-052's spec shows them to the owner.

  | Role | Sampled value |
  |---|---|
  | Primary button (navy) | `#28375D` (hover derived darker) |
  | Canvas | `#F2F6FC` |
  | Card | `#FFFFFF` |
  | Card border and dividers | `#E6E9EF` |
  | Table header row | `#ECEFF5` |
  | Role chip background | `#EDF0F6` |
  | Selected filter pill | `#E3ECF7` (the owner's selected value; the reference shows `#DDE7F3`) |
  | Selected menu item edge | a thin warm accent bar, `#DF9271` |
  | Attention status pill background | `#FBF1D7` (text colour derived for contrast) |
  | Progress bars: good, warning, neutral, track | `#64B46E`, `#FAB14D`, `#9BA6B6`, `#E8EEF2` |
- **Line heights:** keep each text's row height. Line-height tokens change only where a smaller size needs it to hold
  the same row height.
- **Brand:** the brand setting may still change the brand and accent colours. The product mark stays the placeholder.

### 0.5 Palette revision (owner, 9 Dec 2026; FU-F052-06)

The owner's revised palette: a navy summary strip, one orange primary action and a pale-blue sidebar, the rest calm.
**Where it differs from 0.2 to 0.4, this wins** (light set only). The owner's rule: change background, text, border and
icon colours through tokens only; keep all content, font sizes, weights, component sizes, spacing and layout; keep
orange on the primary action and small navigation accents.

| Element | Owner's value | Token (light set) |
|---|---|---|
| Page background | `#F6F8FB` | `color.canvas` |
| Sidebar | `#EFF5FC` | `color.sidebar.background` |
| Selected menu item | `#DDEAF8` | `color.sidebar.current.background` |
| Header and cards | `#FFFFFF` | `color.surface` (the top bar now takes it too) |
| KPI strip (Home) | `#20365D` | `color.brand.primary` |
| KPI numbers / labels | `#FFFFFF` / `#CCD9EB` | `color.brand.onPrimary` / `color.brand.line` |
| Primary button | `#F47721` with `#141C4E` text | `color.brand.accent` / `color.brand.onAccent` |
| Headings / body text | `#405473` / `#5D6D83` | `color.text.heading` / `color.text` (and the sidebar text) |
| Card borders | `#D9E3EE` | `color.border.hairline` |

**Values the coordinator set (PROPOSAL, not given by the owner):**
- Primary button hover `#E0661A` (dark navy text on it is 4.66 to 1).
- Selected menu item bar `#D35D0E`: a deeper orange, because `#F47721` on the selected fill is 2.29 to 1 and an
  interface part needs 3 to 1 (3.22 to 1 at this value).
- Pale brand tint `#E8EFF8` (was `#E3ECF7`) and avatar background `#EBEEF5` (was `#E8ECF4`), so the owner's body text
  keeps 4.5 to 1 on them.
- **Dark and contrast sets are unchanged**, apart from two effects of the shared tokens: the primary button takes the
  accent (peach in dark), and the Home strip takes the dark brand colour (pale blue with dark text). A dark navy strip
  in the dark set needs its own tokens, which is a token contract change (ADR and plan gate), so it is left for later.

### 0.6 Darker sidebar (owner, 9 Dec 2026; replaced by 0.7)

*Replaced the same day by 0.7; kept as history.* The owner asked for the left sidebar's background to be **two shades darker** than in 0.5. **This wins over 0.5 and
section 6 for the sidebar** (light set only). Future changes keep the sidebar at this depth: do not lighten it back
towards the page colour.

A shade here is one step of 0.015 in OKLab lightness, with the hue kept. The other sidebar colours moved with the
background so the sidebar still reads the same and still passes contrast. Nothing outside the sidebar changed.

| Sidebar colour | Was (0.5) | Now | Token (light set) | Why it moved |
|---|---|---|---|---|
| Background | `#EFF5FC` | `#E5EBF2` | `color.sidebar.background` | the owner's request: two shades darker |
| Hover | `#E9F0F9` | `#DFE6EF` | `color.sidebar.hover` | two shades darker too, so hover still shows |
| Selected item | `#DDEAF8` | `#D3E0EE` | `color.sidebar.current.background` | two shades darker too, so it still stands out |
| Divider | `#E6E9EF` | `#DCDFE5` | `color.sidebar.rule` | two shades darker too, so it still shows |
| Labels | `#5D6D83` | `#56667C` | `color.sidebar.text` | 4.5 to 1 on the darker fill (4.88; hover 4.66) |
| Secondary text | `#667085` | `#5E687D` | `color.sidebar.muted` | 4.5 to 1 on the darker fill (4.66) |
| Selected-item bar | `#D35D0E` | `#CD5702` | `color.sidebar.current.bar` | 3 to 1 on the darker selected item (3.16) |

The selected item's text (`#405473`, 5.73 to 1) is unchanged. The product mark's tile takes the sidebar background,
so it darkens with it. The sidebar's labels are now a little darker than the body text in 0.5; that is intended.

### 0.7 Slate sidebar (owner, 9 Dec 2026; words replaced by 0.8)

*The owner rejected the dark navy words the same day: 0.8 replaces the sidebar colours below. The two rules at the end
still hold.* The owner set the left sidebar's background to **`#8491A5`** (slate). **This wins over 0.5, 0.6 and section 6 for the
sidebar** (light set only). Future changes keep this sidebar colour; change it only on the owner's word.

White words on `#8491A5` reach only 3.19 to 1, so the sidebar's words are dark navy. The selected item keeps the
owner's pale fill from 0.5, which now stands out clearly against the slate. Nothing outside the sidebar changed.

| Sidebar colour | Now | Token (light set) | Why |
|---|---|---|---|
| Background | `#8491A5` | `color.sidebar.background` | the owner's value |
| Labels, icons and product name | `#091D3C` | `color.sidebar.text` | dark navy: 5.25 to 1 on the slate, 5.88 on hover |
| Secondary text (group names, tagline, role) | `#1C263B` | `color.sidebar.muted` | 4.73 to 1 on the slate |
| Hover | `#8D9AAE` | `color.sidebar.hover` | one step lighter than the slate, so the dark words gain contrast |
| Divider | `#727F93` | `color.sidebar.rule` | one step darker than the slate, so it shows (decorative) |
| Selected item | `#DDEAF8` | `color.sidebar.current.background` | the owner's 0.5 value, back from 0.6 |
| Selected item's words | `#405473` | `color.sidebar.current.text` | unchanged; 6.29 to 1 on the pale fill |
| Selected-item bar | `#D35D0E` | `color.sidebar.current.bar` | the 0.5 value, back from 0.6; 3.22 to 1 on the pale fill |

Two rules changed with it:
- **Product name:** it now always takes the sidebar's text colour (`apps/web/src/shared/theme/apply-tokens.ts`). The
  heading colour it used before is chosen for white cards and reads at 2.47 to 1 on the slate.
- **Selected-item bar:** the contrast report checks it on the selected item's fill only, in the light set as already in
  the contrast set, because the bar lies wholly on that fill (`shell.css`, `.nav-current-mark`). On the slate itself it
  would be 1.23 to 1, which is never drawn.

The product mark's tile, in the sidebar and on the sign-in page, takes the sidebar colour; its navy letter and edge
read at 3.76 to 1.

### 0.8 Slate sidebar with white words (owner, 9 Dec 2026; colours replaced by 0.9)

*The owner moved the sidebar to the brand navy the same day: 0.9 replaces the colours below. The rule of light words,
the white product mark and the white focus ring still hold.* **Rule: the sidebar is a slate with light words, never dark words on a dark fill.** The owner found dark navy words on
the slate unreadable to the eye, and chose a slightly deeper slate so that white words pass 4.5 to 1 (white on the
0.7 slate `#8491A5` is 3.19 to 1). **This wins over 0.5 to 0.7 and section 6 for the sidebar** (light set only).
Future changes keep a slate sidebar with white words; change it only on the owner's word.

| Sidebar colour | Now | Token (light set) | Why |
|---|---|---|---|
| Background | `#66748A` | `color.sidebar.background` | the owner's choice: one step deeper than `#8491A5`, same blue-grey |
| Labels, icons and product name | `#FFFFFF` | `color.sidebar.text` | 4.74 to 1 on the slate |
| Secondary text (group names, tagline, role) | `#FFFFFF` | `color.sidebar.muted` | 4.74 to 1; no lighter grey passes on the slate, so size marks them |
| Hover | `#5F6D81` | `color.sidebar.hover` | one step deeper, so white words gain contrast (5.26 to 1) |
| Divider | `#7A899F` | `color.sidebar.rule` | one step lighter than the slate, so it shows (decorative) |
| Selected item | `#DDEAF8` | `color.sidebar.current.background` | unchanged: a pale pill on the slate (3.88 to 1 against it) |
| Selected item's words | `#405473` | `color.sidebar.current.text` | unchanged; 6.29 to 1 on the pale fill |
| Selected-item bar | `#D35D0E` | `color.sidebar.current.bar` | unchanged; 3.22 to 1 on the pale fill |

Two more parts follow the white words, because navy reads at about 2.5 to 1 on the slate:
- **Product mark** (`component.mark.text`): the letter and edge take the sidebar text colour, in the sidebar and on
  the sign-in page, where the tile also takes the sidebar colour.
- **Focus ring inside the sidebar** (`shell.css`, `.shell-sidebar :focus-visible`): it takes the sidebar text colour.
  The user menu's white panel keeps the navy ring.

The contrast report checks both through the sidebar text pair. It no longer lists the navy ring and navy mark on the
sidebar (F-052 data-model.md section 4 lists them; that model predates this decision).

### 0.9 Navy sidebar (owner, 9 Dec 2026)

The owner set the left sidebar's background to **`#20365D`**, the brand navy of the Home summary strip. **This wins
over 0.5 to 0.8 and section 6 for the sidebar** (light set only). Future changes keep the navy sidebar with light
words; change it only on the owner's word. The rule of 0.8 stands: light words on the dark fill, never dark words.

| Sidebar colour | Now | Token (light set) | Why |
|---|---|---|---|
| Background | `#20365D` | `color.sidebar.background` | the owner's value |
| Labels, icons and product name | `#FFFFFF` | `color.sidebar.text` | 12.02 to 1 on the navy |
| Secondary text (group names, tagline, role) | `#CCD9EB` | `color.sidebar.muted` | 8.41 to 1; the same pale blue as the labels on the Home strip |
| Hover | `#2F466F` | `color.sidebar.hover` | a lighter navy, so hover shows; white is 9.43 to 1 on it |
| Divider | `#3A517A` | `color.sidebar.rule` | a lighter navy, so it shows (decorative) |
| Selected item | `#DDEAF8` | `color.sidebar.current.background` | unchanged: a pale pill on the navy |
| Selected item's words | `#405473` | `color.sidebar.current.text` | unchanged; 6.29 to 1 on the pale fill |
| Selected-item bar | `#D35D0E` | `color.sidebar.current.bar` | unchanged; 3.22 to 1 on the pale fill |

The product mark (white letter and edge) and the white focus ring inside the sidebar are as in 0.8.

## 1. Visual references

1. **Theme reference (owner, 8 Dec 2026, version 3).** Section 0.1 describes it. It is held outside the repository, and
   we take only its theme and patterns, never its name, logo, wording or exact layout (F-051 FR-027).
2. **Layout patterns kept from the version 2 reference (owner, 7 Dec 2026):** a full-height sidebar with the product mark,
   a short tagline, icon-and-label navigation and the signed-in user at the bottom; a top bar on the canvas; pill filters; a
   KPI strip in one card divided by hairlines; list rows with an icon tile, chips, initials avatars, status pills and a
   chevron; progress bars for status counts. Version 3 changes their type and colour, not their size or place.
3. **Design target:** `specs/052-theme-version-3-light/design/target.html`. Open it in a browser. It shows Home, the
   stakeholder list with its detail panel and the person page, at 1440 and 390 px wide, built only from the synthetic
   pack's invented cast. This is the acceptance picture. Where a detail of the picture and section 5 differ, section 5 wins.

## 2. Why the app looks bare today (found 7 Dec 2026)

| # | Cause | Where |
|---|---|---|
| C1 | **No real icons.** The icon set is Unicode characters (✓ ● ▲ ⌂ ✉ ☷), so the navigation, buttons and cards have no icons. | `apps/web/src/shared/components/Icon.tsx` |
| C2 | **No brand surfaces.** The brand colour is a muted placeholder slate (#3F5B73), used only on button fills. The sidebar, header and page are white or near-white, so nothing has visual weight. | `packages/design-tokens/base.ts`, `shell.css` |
| C3 | **Upper-case buttons, locked in code.** `button.primary.case` is "uppercase", and the token validator accepts only that value. | `packages/design-tokens/tokens.ts` (`SAFE_VALUE`) |
| C4 | **No type hierarchy.** Navigation group headings are as large as page titles. There are two weights only, no display face, and no medium weight. | `tokens.ts`, `shell.css` |
| C5 | **Pages are not composed.** Content sits on the canvas with no page header, card container or section title. Home is one sentence and a button. | `HomePage.tsx`, `features/register/*` |
| C6 | **Undifferentiated surfaces.** Header, sidebar and cards are white with 1 px grey borders on a near-white page. | `shell.css`, `primitives.css` |
| C7 | **Shell spacing is patched.** `body` padding is cancelled by a negative margin on `.shell`. | `base.css`, `shell.css` |
| C8 | **Header clutter.** "Mode: simulated", a large dark SIMULATED DATA block and a large upper-case name button; no page title. | `Header.tsx`, `base.css` |
| C9 | **Plain lists.** No toolbar, no visible result count, no row selection, no detail panel, and no designed loading, empty or error state. | `StakeholderListPage.tsx`, `records.css` |
| C10 | **Footer placeholders.** Two lines of placeholder text on every page. | `Footer.tsx` |

## 3. Foundation decision

- **Keep and extend the existing foundation.** F-050's token package covers three sets (light, dark, contrast) and two
  densities, with a contrast report that fails the build, a token-use lint in fail mode and 30 primitives. The new theme is
  values and composition, not a rewrite.
- **shadcn/ui: evaluated, not adopted.** It needs Tailwind CSS (the owner decided "not now" on 7 Dec 2026) and Radix UI. It
  would also add a second, competing component set that bypasses the token package, the contrast report and the lint. A
  consistent foundation already exists.
- **Real icons, with no new package.** An in-house set of outline SVG icons (`icon-paths.ts`, `icon-name.ts`) sits behind the
  existing `Icon.tsx`.
  - Grid and stroke: 24 px grid and a 1.75 px stroke.
  - Sizes: 18 px in navigation, 20 px in icon tiles, 16 px inline.
  - Accessibility: decorative (`aria-hidden`) unless an icon is a button's only content, which then gets an accessible name.
  - New icons: a new icon is added to this set, never drawn inside a feature.
- **No font file.** Every text, titles included, uses the system interface stack (§5). F-050 FR-012 holds.

## 4. Layout

- **Sidebar (pale blue-grey, full height):**
  - Width: 264 px at 1200 px and over. At 768 to 1199 px, or when collapsed, it shows icons only (72 px), with names as
    tooltips and accessible names. Under 768 px a bottom bar (Home, Ask, More) replaces it, and "More" opens a panel with
    the same navigation.
  - Top: the product mark (drawn in brand primary) and app name (from the profile), with the tagline "Relationship
    intelligence".
  - Middle: the navigation groups from FS §9.3. Each item is an icon and a label. The current item sits on a pale blue
    fill in medium weight, with a thin warm bar (3 by 15 px) at its left edge, and carries `aria-current`.
  - Foot: "Reports" and "Settings" where the role has them, above a divider. At the very bottom, the user block: the
    initials avatar, name and role, which opens the user menu (sign out, and any theme or density choice the shell offers).
- **Top bar** (on the canvas, no fill, 64 px):
  - Left: a breadcrumb ("Workspace / <page>").
  - Right: the search field ("Search people, records and topics", with the Ctrl K or ⌘K hint) that opens the existing
    palette; the "Simulated data" pill (the SIMULATED DATA marker, restyled, always visible in simulated mode); the
    notifications button only when its feature exists; the avatar.
- **Page:**
  - A page header: the page title (§5), a muted subtitle line, and the page's controls on the right (a period select, one
    navy primary button).
  - Under the header, optional pill filters.
  - Then the content in cards. Gutters are 32 px on a wide screen, and 16 px under 768 px. Gaps between cards are 24 px.
- **Master and detail (lists):** where the list's own stylesheet finds room for both, the list takes about 60% and the
  detail panel about 40%. Where it does not, the panel overlays the list from the right, 440 px wide. Under 768 px the
  panel is a full-screen sheet with a back button.
- **Home:** a KPI strip across the top, then two columns at 1200 px and over (left about 60%, right about 40%). One column
  under 1200 px.

## 5. Typography

- **Interface stack:** `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
  It is a system font, so no file is loaded. Page titles use the same stack.

| Role | Size | Weight | Colour (light) |
|---|---|---|---|
| Page title and record name | 18 px | 500 | heading slate `#465469` |
| KPI and count-tile number | 20 px | 500 | heading slate |
| Card, section, panel and dialog title | 13 px | 500 | heading slate |
| Row title | 12 px | 500 | heading slate |
| Table header, field label, tab and button label | 12 px | 500 | heading slate (white on navy) |
| Body, navigation, table cell, input | 12 px | 400 | text `#596779` |
| Secondary line and metadata | 11 px | 400 | muted `#667085`; text colour on any tinted surface |
| Chip and pill | 11 px | 500 | the chip's text colour |
| Input, select and text area under 768 px | 16 px | 400 | text, so a phone does not zoom into the field |

- **Weights:** 400 and 500 only. Nothing is 600 or 700.
- **Line boxes:** the smaller text keeps each line's former height (`layout.css`), so no row, card or control moves.
- **Case:** sentence case everywhere. `button.primary.case` becomes "none", and the validator accepts "none".
- **Voice:** words follow FS §9.6.

## 6. Colour (default light set; the brand setting may change brand and accent)

| Role | Value | Use |
|---|---|---|
| Navy (brand primary) | #28375D | primary button fill, links, product mark |
| Navy hover | #1C2745 | primary button under the pointer |
| Label on navy | #FFFFFF | primary button text |
| Heading slate | #465469 | titles, labels, numbers |
| Text | #596779 | body, navigation and table text |
| Muted text | #667085 | secondary lines and metadata, on white, canvas and sidebar only |
| Canvas | #F2F6FC | page background |
| Card | #FFFFFF | cards, panels, inputs |
| Card border | #E6E9EF | card edges and row dividers |
| Control edge | #7A8499 | inputs and selects |
| Sidebar | #F1F6FB (hover #E9F0F9) | sidebar fill |
| Selected | #E3ECF7 | current navigation item, selected filter pill, selected row |
| Warm bar | #B7785D | the current item's bar, notification dot |
| Table header | #ECEFF5 | table header row |
| Icon tile | #EDF0F6 background, #465469 icon | row icons |
| Role chip | #EDF0F6 background, #465469 text | role and kind chips |
| Status pill, attention | #FBF1D7 background, #6B4A0B text | "Due soon", "Review", "Follow up" |
| Status good, warning, neutral | #53955B, #B07D36, #7F8895 | status dots and progress bars, always with a word |
| Progress track | #E8EEF2 | the unfilled part of a bar |
| Focus ring | #28375D, 2 px, offset 2 px | every control |

Dark and contrast values are worked out in the plan and proved by the contrast report. Colour is never the only signal
(NFR-UX-04).

## 7. Shape, spacing, elevation and density

- **Spacing:** the 8 px grid. Steps 4 (inside chips), 8, 12, 16, 24, 32, 40 px.
- **Radius:**
  - cards: 16 px;
  - buttons, inputs and selects: 10 px;
  - icon tiles: 12 px;
  - navigation item: 12 px;
  - chips and pills: full pill.
- **Elevation:** cards are white with a 1 px card border and no shadow. Open panels, menus and the palette take
  `elevation.2` (a soft shadow).
- **Density:**

  | | Comfortable (default) | Compact |
  |---|---|---|
  | List row | 72 px for rows with a title and a secondary line | 48 px |
  | Table row | 44 px | 36 px |
  | Card padding | 24 px | 16 px |
  | Control height | 44 px | 36 px |

  The touch target is at least 44 px on touch widths.

## 8. Shared components (every screen composes these; none is restyled inside a feature)

| Component | Purpose |
|---|---|
| `AppShell`, `Sidebar`, `SidebarUser`, `TopBar`, `Breadcrumb`, `HeaderSearch`, `SimulatedPill` | the frame on every signed-in page |
| `Page` | page title, subtitle, controls, optional filter pills, then content |
| `Card` | white bordered card with an optional plain title and a right-aligned link ("View all interactions ›") |
| `KpiStrip` | up to four large numbers with labels in one card, divided by hairlines; a figure appears only where its feature supplies it |
| `ListRow` | icon tile, title and secondary line, chips, avatar and name, status pill, chevron; the whole row is the link |
| `IconTile` | pale slate rounded square holding an outline icon |
| `FilterPills` | single-select pills ("All", then values); the selected pill is pale blue |
| `RoleLens` | the role lens (Built by F-015): "All contexts", then two labelled groups, "Internal role" and "External role", each "Any" and one `FilterPills` pill per role; shows under the record tabs and above a list of the six record types |
| `AiSuggestedMark` | "AI suggested" text chip beside a role the hub filled in from a suggestion (Built by F-015); the words carry the meaning, never colour alone |
| `PrimaryButton` (navy, white label), `SecondaryButton` (white, outlined), `GhostButton`, `IconButton` | buttons; one primary per view |
| `Select` | white outlined select with a chevron (for example a period) |
| `Toolbar`, `SearchField`, `FilterSelect`, `FilterChips` | list search and filters, with "Clear filters" |
| `DataTable` | light grey header row, hairline rows, sortable columns, row selection, keyboard movement, paging |
| `CardGrid` | the card view of the same list |
| `ViewToggle` | the existing component, restyled as joined icon buttons |
| `DetailPanel` | master and detail panel: header, trust strip, key facts, sections, actions |
| `RoleChip`, `StatusPill`, `StatusBar`, `Avatar`, `Tabs`, `TrustStrip` | existing primitives, restyled; `StatusBar` is a labelled progress bar with its count |
| `BandPanel` | the panel Home is made of: a header band with a navy icon tile, a small area word over the title, and room on the right for a control; the content sits flush under it (12.7) |
| `HeaderCard` | the first card of a record page: icon, name, the kind of record in a chip, up to four labelled facts, and the page's actions on the right (12.7) |
| `RecordTable`, `NameCell` | one record a row: icon tile and name, then the details; on a phone each row stacks (12.7) |
| `FactList`, `Fact` | labelled facts in as many columns as fit |
| `Skeleton`, `EmptyState`, `ErrorState` | loading, empty (with an action), error (with "Try again") |

A new visual pattern is added only to this file and this component set, never inside a feature.

## 9. First screen: the stakeholder list (contacts) and the record detail panel

This screen is built first. It is reviewed in the browser by the coordinator and then by the product owner before the design
reaches any other screen.

- **Page header:**
  - Title "Stakeholders".
  - Subtitle "People and organisations you can open".
  - On the right, the navy primary action "New person" (only where the role allows it).
- **Filter pills:** "All", "People", "Organisations".
- **Toolbar:**
  - search by name;
  - filters for organisation, owner and status, plus "role seen" where the list door already supports it;
  - active filters as removable chips, with "Clear filters";
  - the result count ("64 stakeholders"), counted only over records the user may open;
  - the view toggle.

  Filters use only what the existing list door accepts. No new door is added for filtering.
- **Table view:**
  - Columns: name (with the initials avatar), position, organisation, status pill, last contact, owner.
  - Light grey header, sortable by every column shown, paged as F-013 pages lists.
- **Card view:** `ListRow` cards with the person icon tile, name, position and organisation, the status pill and the owner's
  avatar.
- **Selection:**
  - Selecting a row (click, or Up and Down then Enter) opens the detail panel.
  - The selected row is pale blue with a 3 px navy bar on its left edge, and has `aria-selected`.
  - There is no bulk selection, because there is no bulk action.
- **Detail panel:**
  - Header: avatar, name (row-title size), position and organisation, the status pill and the sensitivity badge.
  - The trust strip.
  - Key facts in a two-column list: owner, last contact, roles seen, organisation.
  - Linked counts (commitments, issues, risks), counted only over records the user may open.
  - Actions: "Open full record" (secondary) and "Edit" where the backend allows it.
  - Escape closes the panel and returns focus to the row. The panel reads only the fields it shows, through the existing door.
- **States:**
  - Loading: skeleton rows and a skeleton panel.
  - Empty: "No stakeholders yet", with "New person" where allowed.
  - No match: "No stakeholders match these filters", with "Clear filters".
  - Error: the hub cannot be reached, with "Try again".
  - Masked field: "Hidden", with a lock.
- **Focus:** the 2 px navy ring with a 2 px offset on every control. The table is reachable by Tab, and arrow keys move
  within it. The panel traps focus while it overlays the list.
- **Data:** the synthetic pack's invented cast only.
- **Kept as it is:** everything the list does today. Search, card and table views, paging, links to records and create forms
  keep working, and the behaviour tests keep their assertions.

## 10. Home (phase 1b, after the first screen is accepted)

- **Page header:**
  - Title: the greeting, by Canberra time ("Good morning, <first name>").
  - Subtitle: the app name and "Your overview".
  - Controls on the right: the period select and the primary action where the role allows it.
- **Filter pills:** the role lens (`RoleLens`, F-015) is not on Home. Home and its cards stay out of the lens until a card of
  one of the six record types exists to filter (OI-F015-02; F-023's Home card is the first that may fill one).
- **KPI strip:** only the figures whose features are merged, for example "Active stakeholders" now; "Recent interactions",
  "Open commitments" and "Due this week" when F-016 and F-021 supply them.
- **Left column:** "Needs your attention" (`ListRow`s registered by features) and "Recent interactions" (a table, from F-016).
- **Right column:**
  - "Upcoming engagement" and "Weekly digest", filled by their features;
  - "Stakeholders by organisation type", as status bars with counts;
  - "Open risks" (F-023).
- **Before a feature is merged:** a card whose feature is not merged shows a designed empty state, or is absent where the
  spec says so. Never an invented number.

## 11. Browser review

- **Viewports:** desktop **1440 × 900** and narrow **390 × 844**. A sanity pass at **1024 × 768**.
- **What is captured for the first screen:** at both viewports, in light, with the list and the panel also in dark and
  contrast:
  - the list in table view and in card view;
  - a selected row with the panel open;
  - the loading, empty, no-match and error states;
  - keyboard focus on a row and inside the panel;
  - the person page.
- **Who reviews:**
  1. The implementer captures the set and fixes the defects it finds (`evidence/phase1/defects.md`).
  2. The coordinator compares every picture with the target and this file.
  3. The product owner reviews the working screen in the browser and records acceptance.

## 12. Screen patterns (owner concept screens, 7 Dec 2026)

The product owner supplied three more concept screens in the same theme ("and this for where appropriate"). They are held
outside the repository, for the same reason as reference 1. Each pattern below is the design to follow wherever that kind of
screen is built. F-051 builds the parts its own screens use, and the owning feature builds the rest into the shared set.

### 12.1 Record page ("stakeholder 360"): F-051 person and organisation pages; F-016 adds the history

- **Record header:**
  - a large pale blue initials circle (96 px);
  - the name as the page title;
  - the position and organisation on one muted line;
  - "Relationship owner: <name>" below.
  - On the right: the secondary action ("Create briefing", where the briefing feature exists) and the navy primary action
    ("Log interaction", where F-016 is merged).
- **Roles line:** "Roles across linked records", then one chip per role seen, with its count ("Policy setter · 8").
  - The roles are those held on the links (D2), counted only over records the user may open.
  - The info icon explains this.
  - On the far right: the relationship status pill ("Owner-assessed: On track"), only when the feature that holds it (F-025)
    is merged.
- **Tabs:** "Overview", "Interactions", "Commitments", "Documents" (a tab only where its feature is merged). The selected tab
  is a pale blue pill with a navy underline.
- **Role lens pills:** "All contexts", then one pill per role. They filter the person's linked activity. They arrive with
  F-015.
- **Two columns:**
  - **Left, "Interaction history" (card title).** A vertical timeline. Each entry has:
    - a date block (day number, month);
    - an icon node on the line (meeting, email);
    - the title, the type and duration, and a two-line summary;
    - each participant with the role held in that interaction as a chip;
    - footer chips (linked commitment, notes) and "Open source".
    - The selected entry is tinted. Built by F-016 into the shared set (`Timeline`, `TimelineItem`).
  - **Right, "Selected interaction".** The date and title, then:
    - "Participants and roles" as a table (participant, organisation, role in this interaction), noting "Roles apply to this
      interaction";
    - a linked commitment card (responsible person, due date, status pill);
    - a related position card (approved pill).
  - Below the columns, a "Record stewardship" card: reviewed date, steward, and "Request correction" where the
    data-quality feature exists.
- **Before F-016 is merged:** F-051's person page uses the header, the roles line, the tabs and the two-column frame. The left
  column holds the existing sections as cards. The right column holds the key facts card, the owners card and the trust
  strip.

### 12.2 Briefing with a message guard: F-019 and F-030

- **Page header:** a headline (page title), a version badge, the briefing's title, date and time, and a draft status pill
  ("Draft · Human review required"). On the right: "Preview" (secondary) and "Export draft" (primary).
- **Three columns:**
  - **"In this brief":** a section navigation, with the current section on a pale blue band and a navy left bar.
  - **The briefing document:** in a card, with a card title and the sections Purpose, People and role context, Key talking
    points, Open commitments (a table) and Sources.
    - Each talking point carries a "From records" chip and a numbered citation link.
    - An AI-drafted point sits on an attention-tinted row with an "AI draft" chip, and "Confirm" and "Remove" buttons.
      Nothing AI-drafted shows as confirmed (NFR-AI-06).
  - **"Message guard" panel:**
    - an attention banner ("1 item needs review");
    - side-by-side boxes "Draft statement" and "Approved position [n]", with "Use approved wording";
    - "Evidence review" (statements from records, AI statements to confirm);
    - "Source preview" (the source card with its approved pill and "Open source").

### 12.3 Capture and review: F-018

- **Page header:** a headline (page title) and a muted subtitle. An attention pill "AI suggestion · Not saved" on the right.
- **Stepper:** "Source", "Review", "Save". The done step shows a tick, the current step a filled navy circle on a pale blue
  pill.
- **Two cards:**
  - **"Original email":** a "Source" chip, the subject, sender, recipient and time, and the body, with the parts the
    suggestion used highlighted in the attention tint. Then the attachment row and "Open in Outlook", and the line "Source remains
    linked to the saved record".
  - **"Review suggested record":** an "AI-generated" chip, then a form:
    - title, type select, date field;
    - a summary text area with citations;
    - "People and role context", with a role select for each person;
    - topics as removable chips;
    - an attention callout for a possible follow-up, with "Add manually".
- **Action bar:** fixed at the foot, reading "Nothing is saved until you confirm", with "Review source", "Discard"
  (secondary) and "Confirm and save" (primary).

### 12.4 Form pattern (every form, including F-051's new person and organisation forms)

- **Fields:**
  - each label sits above its field;
  - inputs, selects and date fields are white with the card border, 10 px radius and 44 px height;
  - a text area grows to its content;
  - removable chips are used for multi-values.
- **Grouping:** sections are separated by a hairline and a section title (13 px, §5).
- **Errors:** an error message under the field in the danger colour, with an icon.
- **Actions:** in a footer bar (secondary, then navy primary). Long forms use the fixed action bar of 12.3.

### 12.5 Components these patterns add to §8

| Component | Built by |
|---|---|
| `RecordHeader` (large circle, name as page title, meta, actions) | F-051 |
| `RoleCountChips` | F-051 |
| `PillTabs` | F-051 |
| `FormField`, `TextInput`, `SelectField`, `DateField`, `TextArea`, `RemovableChip` | F-051 |
| `Callout` (attention and info) | F-051 |
| `ActionBar` | F-051 |
| `Timeline`, `TimelineItem`, `SelectedItemPanel` | F-016 |
| `Stepper`, `SourceCard`, `HighlightedText` | F-018 |
| `DocSectionNav`, `CitationLink`, `AiDraftRow`, `CompareBoxes`, `Banner` | F-019 / F-030 |
| `RoleLens`, `AiSuggestedMark` | F-015 |

Each is added to §8 when it is built, and reviewed in the browser like the first screen.

**Feed and light social patterns (F-035; CR-F035-06, accepted as written by the product owner delegate, DEC-F035-04).**
All four use existing tokens in light, dark and contrast, except the one component token named in item 2. None shows a
count, a score, a rank or an opinion.

1. **Feed card** (`FeedCard`, built by F-035). A §8 `Card` holding, in this order: the actor (`Avatar` and name, "You"
   for the signed-in user, or "System"), one sentence with a link to the record, the sensitivity badge (lock icon and
   level name), the relative time (the exact date and time show on hover and on keyboard focus), the trust strip (the
   same facts as the record page), an actions row, and "Noted by" when it applies. There is no summary text: the sentence
   comes from `feed-words.ts` and never from the record's own words.
2. **System entry.** The same card with the surface `component.feed.system.background` (→ `color.surface.alt`), the
   system icon and the word "System", and no avatar. This is the one new component token
   (`packages/design-tokens/component-tokens.ts`).
3. **Noted toggle and Follow.** Toggle buttons with an icon and a word, and `aria-pressed`. "Noted" shows a tick and the
   word; "Follow" shows the follow icon, and "Following" after it is on. No toast, no count and no other
   acknowledgement. State is never by colour alone.
4. **Colleague picker** (`ColleaguePicker`). A combobox with a search field and removable chips (`RemovableChip`); at
   most 10 colleagues. Arrow keys move through the list, Enter picks, Backspace and the chip's remove button take one
   away; the list is announced to a screen reader.

### 12.6 Scatter map and count grid (F-025; CR-F025-06, accepted for build at G3 on 9 Dec 2026)

Two patterns for the relationship screens. Both show status by icon and word, never by colour alone, and both have a
table twin so no information is only in a picture.

1. **Scatter map** (priority map; design reference §1.6 without rings). A square plot inside a §8 `Card`. Two axes with
   numbered steps and axis words. Each point is a round button sized in five steps (`space` tokens) and drawn in the
   category chart colour (`color.chart.category.1`), with a status marker beside it in the status pill style (icon and
   word). Points that share a place merge into one button that says how many they are. Arrow keys move between points.
   A "Show as a table" toggle swaps to a sortable table with the same content; under 768 px the table shows first. The
   legend is in words.
2. **Count grid** (heat map; the pattern F-023's risk matrix already follows). Rows are records (organisations), columns
   are statuses. Each cell is a button with the count in words ("1 person", "3 people", "No people"). A cell with a count
   of 1 or more is filled with its column's status tone; a cell with none, and every "Not assessed" cell, uses the
   neutral card colour. Arrow keys move between cells, empty ones included. A "Show as a table" toggle swaps to a table
   with the same content; under 768 px the table shows first.

The relationship status words and tones come from one mapping, `RELATIONSHIP_STATUS_TONES` in
`apps/web/src/shared/components/status-tones.ts` (strong is `good`, steady is `steady`, cooling is `cooling`, at-risk is
`risk`), so the pill, chip, marker and heat cell never differ.

### 12.7 The Home look on every page (owner, 23 Dec 2026)

Every page sits on Home's grey (`color.surface.alt`, set once in `shell.css`), so a new page has it with nothing to do. The
content is always inside a white panel, never loose on the grey. The parts are in §8; their styles are in
`apps/web/src/shared/theme-components/home-look.css`.

1. **List page.** `Page` with a one-line description and the page's main button; a `BandPanel` that holds the filters; then a
   `RecordTable`. A list with no filters is one `BandPanel` with the table inside it. Empty, loading and error words sit
   inside the panel.
2. **Record page.** A `HeaderCard`, then `Card`s in one or two columns (`page-stack`, `page-columns`). A label and its value
   are a `FactList`; several short records are a `line-list`, with a hairline between them and their buttons at the end.
3. **Form and settings.** A `Card` for each group, its fields in a `form-stack` with one even gap. Tick boxes and radio
   buttons are `form-choices`.
4. **Buttons** in a row, a band or a card are the compact size on a computer and a full touch target on a phone. A filled
   button in a panel asks for it with `button-compact`.
5. **Muted text** goes on white only. On the grey it is under 4.5 to 1, so words there use the body colour.
6. **Ask pane.** The pane sits on the same grey as the page. Its suggestions and its question box are `BandPanel`s, and each
   question with its reply is a card.

## 13. Rules for every later screen (after acceptance)

1. Read this file and the design target before planning any screen.
2. Compose the shared components of §8. Do not restyle them inside a feature, and do not add a pattern without adding it
   here first.
3. Use tokens only (the token-use lint fails otherwise).
4. Capture screenshots at both review viewports. The coordinator reviews them in the browser before G5, and the G5 pack
   shows them next to the target.
