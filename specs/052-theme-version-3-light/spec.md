# Feature Specification: Theme version 3, light slate theme on every screen

**Feature Branch**: `sdd/F-052` (folder `specs/052-theme-version-3-light`)

**Created**: 2026-12-08

**Status**: Draft, for G2.

**Input**: User description: "Feature F-052 - Theme version 3, light slate theme on every screen. [...] Apply the product owner's theme version 3 (design/design-system.md section 0, 8 Dec 2026) to every screen: the shell, Home and the screens of every merged feature. [...] Out of scope: Layout, spacing or size changes; new business behaviour; any client's or other product's brand." The full brief is the F-052 entry in `features.yml` (`depends_on: [F-051]`).

## Why this feature exists

**Source: product owner decision, 8 Dec 2026, about 14:20**, recorded by the coordinator in `design/design-system.md` section 0. The owner supplied a third concept screen ("Relationship overview") and a typography and colour brief, and decided that **every screen follows this theme**. It replaces the look of version 2 (deep green sidebar, amber primary button, large serif titles) that F-051 delivered. The owner wants calmer, smaller, muted slate text inside the **same** layout: the smaller text gives more breathing room within the existing panels.

The owner's reference is held outside the repository because it shows a real organisation's name and logo. Only its theme is taken, never its name, logo or wording (design-system.md §0.1; F-051 FR-027; design reference §2).

## Clarifications

### Session 2026-12-08 (specify, then spec feedback 1)

Five questions were raised at specify (`clarifications-pending.md`). The coordinator, product owner delegate under DLG-001, settled them in spec feedback 1 (`review/spec-feedback-1.md`).

- Q1: Text the owner did not size → A: every other text is mapped to one of the owner's five roles by the table in FR-003 (decided - coordinator under DLG-001, 8 Dec 2026).
- Q2: The owner's secondary colour `#667085` falls under 4.5:1 on the tinted surfaces → A: on those surfaces secondary text takes the owner's body colour `#596779`; the owner's values are never changed (decided - coordinator under DLG-001, 8 Dec 2026). Applied in FR-008.
- Q3: Dark and contrast sets (the reference shows light only) → A **for the dark set only**: derived from the light roles in the same slate and navy family. The contrast set stays high contrast: its colours are unchanged and only its type follows version 3 (decided - coordinator under DLG-001, 8 Dec 2026). Applied in FR-010.
- Q4: Review in the middle of the build → A: the coordinator reviews the first themed screens against the version 3 target, with no wait for the owner; the owner reviews at G5 (decided - coordinator under DLG-001, 8 Dec 2026). Applied in FR-024.
- Q5: When the version 3 design target is drawn → A: in the plan stage, so it is in the G3 pack before any screen changes (decided - coordinator under DLG-001, 8 Dec 2026). Applied in FR-016.

One question was found while applying the feedback. Its default is applied and is not a person's decision.

- Q6: The label on the primary button in the dark set → A: the dark set's primary button is a light navy-blue fill with a dark label, as today's dark set inverts its button; white labels on navy hold in the light set (assumed - pending review). Applied in FR-010.

### Decisions from spec feedback 1 (decided - coordinator under DLG-001, 8 Dec 2026)

- Text sizes are no longer set by a client profile; the owner's sizes apply to every client (FR-027).
- The version 3 values are the defaults and profiles may override colours as today. Navy is the brand primary colour; headings use their own text role; the accent is the warm selected-item bar and the notification dot (FR-015).
- The canvas is `#F2F6FC` (FR-007, OI-F052-01).
- The selected-item bar is darkened until it passes 3:1 and stays warm; no second mark is added (FR-005, FR-009).
- On phones (under 768 px) form inputs keep 16 px text (FR-026).
- `design/design-system.md` is brought to version 3 in this feature (FR-016).

### Product owner decisions, 8 Dec 2026 (Source, not assumed)

**Source:** `design/design-system.md` §0.2 and §0.3; `features.yml` F-052. These are decisions, not defaults:

- The five text roles, their sizes, weights and colours (FR-001).
- Page titles and KPI numbers use the interface (sans-serif) face (FR-002).
- Sidebar `#F1F6FB`, selected menu item `#E3ECF7`, navy primary buttons with white labels (FR-005, FR-006).
- A typography-only refinement: no container shrinks, no spacing tightens, nothing is scaled (FR-011, FR-012).
- All screens follow the theme (FR-013).
- No speed test is run in this feature (FR-023; WVR-PERF-01).

**Departures from the baseline (OI-F052-01).**

- **Owner-decided.** FS §9.2 lists `font.size.body` as "14–16 px" and `color.text` as "Near-black". The owner's own brief of 8 Dec 2026 (design-system.md §0.2) sets body text to 12 px in `#596779`. This is the owner's decision.
- **Canvas.** FS §9.2 lists `color.surface`, the page background, as "White". The page background becomes the light blue-grey `#F2F6FC` of the owner's picture (design-system.md §0.1); cards stay white (decided - coordinator under DLG-001, 8 Dec 2026). The G3 target shows it.

A baseline change note for FS §9.2 is the baseline owner's and is not a blocker.

## User Scenarios & Testing *(mandatory)*

Terms are as F-050 and F-051 define them: **token** (a named theme value held in one place), **shell** (the sidebar, top bar and frame on every signed-in page), **shared component** (a part every screen composes, design-system.md §8), **brand setting** (the setting F-050 proved with a second brand), **design target** (the feature's own acceptance picture). In addition: a **text role** is one of the five kinds of text the owner sized (FR-001); a **tinted surface** is any background other than white, the canvas and the sidebar (the selected item, table header row, chips, pills and filter pills); the **version 3 target** is the picture of FR-016. (src: F-051 spec "Terms"; design-system.md §0, §8)

### User Story 1 - Every screen shows the version 3 type and colours (Priority: P1)

**Source**: design-system.md §0.2, §0.3 (owner, 8 Dec 2026).

A signed-in user opens any screen of the hub. The sidebar is a light, barely blue panel with the current item on a pale blue band. Page titles are small, medium-weight and sans-serif. Body text, navigation and tables are 12 px in muted slate. Supporting details are 11 px in a lighter slate. KPI numbers are 20 px, sans-serif. Primary buttons are navy with white labels. In the light and dark sets nothing on the screen is in the old deep green, mint, warm off-white, amber button or serif.

**Why this priority**: It is the owner's decision and the reason the feature exists. The owner judges the feature by opening the app and looking.

**Independent Test**: Run simulated mode as a seeded user. On each screen of FR-013, read the computed styles of the page title, a section heading, body text, a navigation item, a table cell, a metadata line, a KPI number, the sidebar, the current menu item and the primary button, and compare them with FR-001 to FR-006.

**Acceptance Scenarios**:

1. **Given** any screen with a page title, **When** it is shown in light, **Then** the title is 18 px, weight 500, colour `#465469`, in the interface (sans-serif) face. **Source**: FR-001, FR-002.
2. **Given** any card, section or panel title, **When** it is shown in light, **Then** it is 13 px, weight 500, colour `#465469`. **Source**: FR-001, FR-003.
3. **Given** body text, a navigation item or a table cell, **When** it is shown in light, **Then** it is 12 px, weight 400, colour `#596779`. **Source**: FR-001.
4. **Given** a metadata line (a date, a hint, a secondary line under a row title) on white, the canvas or the sidebar, **When** it is shown in light, **Then** it is 11 px, weight 400, colour `#667085`. **Source**: FR-001, FR-008.
5. **Given** Home's KPI strip, **When** it is shown in light, **Then** each number is 20 px, weight 500, colour `#465469`, in the interface face. **Source**: FR-001, FR-002.
6. **Given** any screen, **When** the computed font family of every element is read, **Then** none is a serif face, and the browser requests no font file and no font service. **Source**: FR-002.
7. **Given** any signed-in screen at 768 px or wider (the icon-only rail to 1199 px, the full sidebar from 1200 px), **When** it is shown in light, **Then** the sidebar background is `#F1F6FB`, the current item's background is `#E3ECF7`, and the current item carries `aria-current` and the warm bar. **Given** Home under 768 px, **Then** the bottom bar is white with 12 px `#596779` labels and its Home item is on `#E3ECF7` at weight 500 in `#465469`, with `aria-current` and the warm bar. **Source**: FR-005.
8. **Given** a primary button, **When** it is shown in light, **Then** its fill is the navy of FR-007 and its label is white `#FFFFFF`; on hover the fill is a darker navy; the label stays white. **Source**: FR-006.
9. **Given** any text this scenario list does not name (a button label, a chip, a form label, a table header), **When** it is shown, **Then** its size, weight and colour are those the FR-003 table gives its kind. **Source**: FR-003.
10. **Given** simulated mode, **When** any page is shown, **Then** the "Simulated data" pill is visible in the top bar and keeps its accessible name. **Source**: FR-022.
11. **Given** the automated look checks of FR-021, **When** a test build plants a serif face on one page title, a wrong sidebar background or a primary button with a dark label, **Then** the check fails and names the route; **When** the planted change is removed, **Then** it passes on every route. **Source**: FR-021.
12. **Given** a record page (a person, an organisation, an interaction), **When** it is shown in light, **Then** the record name is 18 px, weight 500, `#465469`, and the small `h1` line above it is 11 px, weight 400, `#667085`. **Source**: FR-001.
13. **Given** a form at 390 × 844, **When** a text input, select or text area is read, **Then** its text is 16 px; **Given** the same form at 1440 × 900, **Then** it is 12 px. **Source**: FR-026.

---

### User Story 2 - Nothing moves, shrinks or is scaled (Priority: P1)

**Source**: design-system.md §0.3 (owner, 8 Dec 2026): "Typography-only refinement of the existing layout."

A user who knew the screens before F-052 finds every panel, card, column, row, button and icon in the same place and at the same size. Only the text is smaller and calmer, so each panel has more room around its words.

**Why this priority**: The owner ruled out every layout change. A theme that shrinks containers or tightens spacing breaks the owner's instruction even if the colours are right.

**Independent Test**: On the base commit of FR-021 and on the F-052 branch, at 1440 × 900 and 390 × 844 (and 1024 × 768 for the rail), measure the declared sizes FR-011 names on every screen of FR-013 and compare them.

**Acceptance Scenarios**:

1. **Given** each screen of FR-013, **When** the declared sizes of FR-011 (sidebar and rail width, fixed column widths, row heights, control heights, button heights and padding, icon sizes, padding, margins, gaps and radius) are measured before and after F-052, **Then** every one is equal (0 px difference). **Given** a button, chip, pill, tab or automatic table column, **Then** its width may differ only because its text is a different size or weight. **Source**: FR-011.
2. **Given** a card whose height is fixed by the layout, **When** it is measured before and after, **Then** its width and height are equal. **Given** a card whose height follows its text, **Then** its width is equal and its height differs only because its text now wraps onto fewer lines. **Source**: FR-011.
3. **Given** a text whose size changed, **When** its line box is measured, **Then** it is the same height as on the base commit. **Source**: FR-004.
4. **Given** any screen, **When** the page zoom and any scale applied to the whole interface are read, **Then** there is none: the interface is not scaled. **Source**: FR-011.
5. **Given** each screen of FR-013 for the same seeded user, **When** its visible words and the order of its elements are compared before and after F-052, **Then** they are identical. **Source**: FR-012.

---

### User Story 3 - The values the owner did not give are shown and proved (Priority: P1)

**Source**: design-system.md §0.4; `features.yml` F-052 ("Values the owner did not give [...] are sampled from the owner's reference and shown to the owner in the spec. All are proved by the contrast report.").

The owner sees, in this spec, every colour that was sampled from the reference or derived from it, beside the owner's own values. The contrast report proves every text and interface pair in light, dark and contrast. Any sampled value that fails is moved to the nearest value that passes, and the owner sees both.

**Why this priority**: Small 11 px and 12 px text in muted slate is close to the contrast limit. The owner asked for the proof.

**Independent Test**: Run the contrast report; compare every pair with FR-018; compare the values in use with the table in FR-007 and the adjustments list of FR-009.

**Acceptance Scenarios**:

1. **Given** the contrast report, **When** it runs, **Then** it lists the colour each role actually takes on each surface it is drawn on, in the light, dark and contrast sets and in both densities, each with its ratio and threshold, and 0 pairs fail. **Source**: FR-018.
2. **Given** secondary text on a tinted surface (the selected item, a table header row, a chip, a pill), **When** it is shown in light, **Then** its colour is `#596779`, not `#667085`. **Source**: FR-008.
3. **Given** a sampled value that fails its threshold, **When** FR-009 is read, **Then** it shows the sampled value, the value used and both ratios, and the values in use are the used ones. **Source**: FR-009.
4. **Given** the dark set, **When** each screen is shown, **Then** every colour role has its FR-007 dark value. **Given** the contrast set, **Then** every colour value that exists today is unchanged and no text pair is under 7:1. **Source**: FR-010, FR-018.
5. **Given** the light set, **When** each colour role is read, **Then** it has its FR-007 light value. **Source**: FR-007.
6. **Given** the version 2 value check of FR-007, **When** it runs over the three sets, **Then** it passes; **When** one version 2 value is planted back in any set, **Then** it fails and names the role and the set. **Source**: FR-007.

---

### User Story 4 - The theme is proved by screenshots beside the target (Priority: P1)

**Source**: `features.yml` F-052 ("The proof is screenshots of every merged screen in light, dark and contrast, at 1440 and 390, beside the version 3 target, plus the contrast and accessibility checks."); F-051 FR-025, FR-044.

Before G5 the reviewer opens one page that shows every merged screen in light, dark and contrast, at 1440 and 390 wide, each beside the version 3 target, with what matches listed. The contrast report and the accessibility results sit beside them, and every earlier behaviour test still passes.

**Why this priority**: The owner judges by the visible result. The screenshots are the evidence the owner reads.

**Independent Test**: Count the screenshots against FR-013 × 3 sets × 2 widths; open the side-by-side page; run the accessibility checks and the behaviour suites in simulated mode.

**Acceptance Scenarios**:

1. **Given** the list of screens in FR-013, **When** the G5 evidence is opened, **Then** every screen has 6 screenshots (light, dark and contrast, at 1440 × 900 and 390 × 844), each placed beside the version 3 target with what matches listed. **Source**: FR-020.
2. **Given** each screen of FR-013, **When** the accessibility checks run, **Then** each passes the keyboard walk-through, screen-reader names, visible focus, reduced motion, 200% zoom and 320 CSS pixels wide with no loss of content or function. **Source**: FR-019.
3. **Given** the behaviour tests of every merged feature, **When** they run on the themed app, **Then** each passes with no change to what it asserts about behaviour, data, access rules or words, and the only changed assertions are those FR-017 lists. **Source**: FR-017.
4. **Given** the G5 pack, **When** it is read, **Then** it states that no dedicated speed run or load test was made, cites WVR-PERF-01 and the owner's decision of 8 Dec 2026, and shows that no existing test in `npm test` or `test:e2e` was skipped. **Source**: FR-023.
5. **Given** the G3 pack, **When** it is opened, **Then** it holds the version 3 target with panels for Home, the stakeholder list with its detail panel and the person page, at 1440 and 390 wide, in light, on the `#F2F6FC` canvas; every person in it is from the invented cast, and it shows no name, logo or wording from the owner's reference; and the pack shows the canvas departure and the 16 px phone inputs. **Source**: FR-016, FR-015, FR-026.
6. **Given** the build has themed the shell, Home, the stakeholder list with its panel and the person page, **When** the coordinator's review is read, **Then** it compares their 1440 × 900 and 390 × 844 light screenshots with the version 3 target, lists any defect, and is dated before the proof of the other screens. **Source**: FR-024.
7. **Given** every screenshot and the target, **When** each person's name in them is checked against the synthetic pack's cast, **Then** 100% are from the cast and none was written by hand. **Source**: FR-025.

---

### User Story 5 - Later features inherit the theme without restyling (Priority: P2)

**Source**: `features.yml` F-052 ("Change the design tokens [...] and the shell. Screens compose the shared components and are not restyled one by one. [...] Features that merge later inherit the theme through the tokens."); NFR-UX-07.

A developer building a later feature composes the shared components and gets the version 3 look with no styling of their own.

**Why this priority**: It keeps every later screen in the theme at no extra cost. It is P2 because a user sees it only when a later feature merges.

**Independent Test**: Read the F-052 change set; confirm that no screen-specific style was added; render a style-guide sample made of shared components and compare it with FR-001 to FR-007.

**Acceptance Scenarios**:

1. **Given** the F-052 change set, **When** it is reviewed, **Then** the look changes only through the shared theme values, the shell and the shared components, and no screen gains its own colour, size, weight or font value. **Source**: FR-014.
2. **Given** the token-use check in fail mode, **When** it runs over the web app, **Then** it finds 0 colour, size, radius or font literals outside the shared theme values. **Source**: FR-014.
3. **Given** the brand setting switched to the second brand, **When** any screen is shown, **Then** the primary button, links, focus ring and selected-item bar take the second brand's colours with no code change, headings stay `#465469` unless the profile sets the heading text role, the product mark stays the placeholder, and no client's or other product's name, logo or colours appear. **Source**: FR-015.
4. **Given** an environment profile that sets `font.size.body`, **When** it is loaded, **Then** it is refused, and body text stays 12 px under every accepted profile. **Source**: FR-027.
5. **Given** the finished change set, **When** `design/design-system.md` is read, **Then** no section tells a later screen to use a serif face, an amber button, mint, a deep green surface or a breakpoint the app does not have, and section 1 points to the version 3 target. **Source**: FR-016.

---

### Edge Cases

- **A page title too long for its line at 18 px**: it is shortened with the full title on focus and to a screen reader, as today (F-013 FR-037). The title's box does not grow.
- **Under 768 px there is no sidebar**: the bottom bar takes its place, and the More panel lists the menu; both use the version 3 colours and type (FR-005). On a page other than Home, no bottom bar item is marked current.
- **Secondary text on a tinted surface**: it takes `#596779` (FR-008), so no 11 px text falls under 4.5:1.
- **A disabled control**: it keeps its present non-colour signal (the `disabled` state and its words); its colours are in the contrast report as disabled pairs, recorded with the reason they are exempt from the text threshold (WCAG 2.1 1.4.3, inactive controls).
- **Error, warning and status words** (for example "Due soon", an error under a form field): they keep their meaning colours, re-proved against the new surfaces (FR-018), and keep their icon and word (NFR-UX-04).
- **Forced colours (Windows high contrast)**: the current menu item, selected row and status pills stay readable because each has a mark, an icon or a word, not colour alone.
- **200% zoom and 320 CSS pixels wide with 11 px text**: text reflows with no loss and no horizontal scroll for reading (FR-019).
- **A profile overrides a surface but not the text on it** (for example a dark sidebar over the new slate sidebar text): the profile's contrast report fails and names the pair, as today (FR-015, FR-018).
- **A screen reaches the base after this spec** (another feature merges before F-052's G5): it is added to FR-013 at the rebase before G5, themed through the shared components, screenshotted like the others and measured against the rebased base (FR-021).
- **A screen that composes no shared component** (found during the build): it is listed in `implementation-notes.md` and brought onto the shared components; it is not styled on its own.

## Requirements *(mandatory)*

### Functional Requirements

**Type and colour (product owner, 8 Dec 2026)**

- **FR-001**: Every screen MUST use the owner's five text roles, at every width, in the light set:

  | Text role | Size | Weight | Colour |
  |---|---:|---:|---|
  | Page title | 18 px | 500 | `#465469` |
  | Section headings | 13 px | 500 | `#465469` |
  | Body, navigation and tables | 12 px | 400 | `#596779` |
  | Supporting details (metadata) | 11 px | 400 | `#667085` |
  | KPI numbers | 20 px | 500 | `#465469` |

  On a record page the **record name** is the visible page title and takes the page title role; the small `h1` line above it takes the metadata role.

  (src: design-system.md §0.2 @ 8 Dec 2026, owner decision; departs from FS §9.2 `font.size.body` "14–16 px" and `color.text` "Near-black" @ Functional Specification v1.5, OI-F052-01; record pages: spec feedback 1)
- **FR-002**: Page titles and KPI numbers MUST use the interface (sans-serif) face. No text on any screen MAY use a serif face. No font file and no font service MAY be loaded (F-050 FR-012 holds). (src: design-system.md §0.1, §0.2 @ 8 Dec 2026; F-050 FR-012)
- **FR-003**: Every other text MUST take one of the owner's sizes, weights and colours, by this mapping (Q1; decided - coordinator under DLG-001, 8 Dec 2026). The one exception to the sizes is FR-026. No text MAY keep a version 2 size (for example the 40 px page title, the 32 px KPI number, the 20 px card title, the 16 px row title or the 15 px body).

  | Kind of text | Size | Weight | Colour (light) |
  |---|---:|---:|---|
  | Card, section, panel and dialog titles | 13 px | 500 | `#465469` |
  | Row titles (list row title, name in a table's first column, detail panel name) | 12 px | 500 | `#465469` |
  | Table header row, form field labels, tab labels, button labels | 12 px | 500 | `#465469` (white on a navy button) |
  | Input text, select text, breadcrumb, navigation items, table cells | 12 px | 400 | `#596779` |
  | Chips and pills | 11 px | 500 | the chip's or pill's own text colour |
  | KPI labels, dates, hints, secondary lines, sidebar group headings, the user's role, the "Simulated data" pill | 11 px | 400 | `#667085` (FR-008 on tinted surfaces) |
  | Product name in the sidebar | 13 px | 500 | `#465469` |
  | Product tagline; footer; keyboard hint; the small `h1` line on a record page | 11 px | 400 | `#667085` (FR-008) |
  | Avatar initials (the large record circle: 20 px) | 11 px | 500 | `#465469` |
  | Field error text and form error messages | 12 px | 400 | the error meaning colour, as today |
  | Count-tile numbers (a tile with a status keeps today's rule: its words say the status) | 20 px | 500 | `#465469` |
  | Counts on a meaning-colour band (the risk grid) | 20 px | 500 | the band ink of FR-007 |
  | Chart labels, legends and tooltips | 11 px | 400 | `#596779` |
  | Bottom bar labels (current item: weight 500, `#465469`) | 12 px | 400 | `#596779` |
  | **Anything not in this table or FR-001**: supporting text is metadata; all other text is body | 11 px or 12 px | 400 | `#667085` or `#596779` |

  (src: design-system.md §0.2, §0.3 @ 8 Dec 2026; Q1; spec feedback 1)
- **FR-004**: Every line box MUST keep the height it has on the base commit (FR-021), so no row moves when its text gets smaller. A line height value changes only as far as that needs. (src: design-system.md §0.4 @ 8 Dec 2026)
- **FR-005**: The navigation MUST use these values at the app's own breakpoints, which do not change:
  - **Full sidebar** (from 1200 px) and **icon-only rail** (768 to 1199 px, and the collapsed sidebar): background `#F1F6FB`; items 12 px / 400 `#596779`; the current item on `#E3ECF7`, weight 500, `#465469`.
  - **Bottom bar** (under 768 px, where there is no sidebar): background white with the card border above it; labels 12 px / 400 `#596779`. Its current item (Home, when Home is open) is on `#E3ECF7`, weight 500, `#465469`, with the warm bar and `aria-current`. The bar's height, items and order do not change.
  - **More panel**: the same type and colours; its current item on the pale tint.

  The current item MUST be marked by more than colour: `aria-current`, the heavier weight and the **warm bar**. The bar is the only drawn mark; no second mark is added. It keeps its present size (3 px wide, 15 px tall) and is darkened from the sampled `#DF9271` to `#B7785D`, which reaches 3:1 against both its neighbours (FR-009; decided - coordinator under DLG-001, 8 Dec 2026). The two pale backgrounds `#E3ECF7` and `#F1F6FB` differ by only 1.09:1; they are the owner's values and are listed as decorative, because the bar identifies the item (FR-018). (src: design-system.md §0.2 @ 8 Dec 2026; FS §9.7 @ Functional Specification v1.5; NFR-UX-03, NFR-UX-04 @ Non-Functional Specification v1.5; F-051 FR-038; the app's shell styles for the breakpoints)
- **FR-006**: Primary buttons MUST be filled with navy (`#28375D`) and carry a white label. On hover the fill is the darker navy `#1C2745` and the label stays white. One primary button per view, as today. Secondary buttons stay white and outlined. (The dark and contrast sets: FR-010.) (src: design-system.md §0.2, §0.3 @ 8 Dec 2026; FS §9.2 rule "White text on the brand [...] must pass contrast" @ Functional Specification v1.5)
- **FR-007**: **Every colour role** of the theme MUST have a version 3 value in the light, dark and contrast sets. The owner's values (FR-001, FR-005) win. Every other value below is a **PROPOSAL** sampled or derived from the owner's reference, except the canvas (decided - coordinator under DLG-001, 8 Dec 2026). The contrast column of this table is "unchanged" (FR-010).

  | Role (today's value in light, where it changes) | Light | Dark |
  |---|---|---|
  | **Text roles** | | |
  | Heading text (a **new** role: page titles, section headings, row titles, KPI numbers) | `#465469` | `#E4E9F2` |
  | Body text (`#1E2A25`) | `#596779` | `#C3CCDB` |
  | Secondary text (`#5E6862`) | `#667085` | `#A3AEC1` |
  | **Surfaces and edges** | | |
  | Canvas, the page background (`#F6F4EE`) | `#F2F6FC` | `#111620` |
  | Card, panel, input | `#FFFFFF` | `#1A2130` |
  | `surface.alt`: menu hover and current, alternate fills (`#F2F1EB`) | `#EDF0F6` | `#232B3C` |
  | Card border and dividers, and the card's 1 px ring (`#E6E2D8`) | `#E6E9EF` | `#333D52` |
  | Control edge: inputs, chips (`#8A877B`) | `#7A8499` | `#7C879D` |
  | Table header row (`#EEF0EC`) | `#ECEFF5` | `#232B3C` |
  | Avatar and skeleton fill (`#E3EDE6`) | `#E8ECF4` | `#2F394E` |
  | **Brand and accent** | | |
  | Brand primary: primary button, tabs indicator, selected row bar (`#0E3B2E`) | `#28375D` | `#A9BCEB` |
  | Label on brand primary | `#FFFFFF` | `#101A33` |
  | Brand dark: button hover, initials on the brand tint (`#164C3C`) | `#1C2745` | `#C3D1F2` |
  | Brand light: selected row, selected filter pill, selected toggle, "Simulated data" pill (`#DCEFE3`) | `#E3ECF7` | `#26334D` |
  | Brand line, drawn nowhere (`#A9C3B7`) | `#C5D3EA` | `#1C2745` |
  | Links (`#0E3B2E`) | `#28375D` | `#A9BCEB` |
  | Focus ring, 2 px with 2 px offset, in the sidebar too (`#0E3B2E`) | `#28375D` | `#A9BCEB` |
  | Accent: the warm selected-item bar and the notification dot (`#F2A93B`) | `#B7785D` | `#E3A081` |
  | Accent hover and label on accent, drawn nowhere after FR-015 (`#E39A2C`, `#1E2A25`) | `#A5694F`, `#000000` | `#EDB79E`, `#101A33` |
  | **Sidebar** | | |
  | Background (`#0E3B2E`) | `#F1F6FB` | `#151C29` |
  | Item text (`#E7F0EB`) | `#596779` | `#C3CCDB` |
  | Muted text: group headings, tagline, user's role (`#A9C3B7`) | `#667085` | `#A3AEC1` |
  | Hover (`#164C3C`) | `#E9F0F9` | `#1F2839` |
  | Rule (`#2C5A4B`) | `#E6E9EF` | `#2A3346` |
  | Current item background; its text (`#DCEFE3`; `#0E3B2E`) | `#E3ECF7`; `#465469` | `#26334D`; `#E4E9F2` |
  | **Tiles and chips** | | |
  | Icon tile background; outline icon (`#E6F0EA`; `#1F5A45`) | `#EDF0F6`; `#465469` | `#2A3346`; `#C3CCDB` |
  | Role chip and "good" chip: background; text (`#E4EEE7`; `#23463A`) | `#EDF0F6`; `#465469` | `#2A3346`; `#D5DCE8` |
  | Neutral chip: background; text (`#ECEFF1`; `#37474F`) | `#EDF0F6`; `#465469` | `#2A3346`; `#D5DCE8` |
  | Attention (warning) pill: background; text (`#FCE7B3`; `#5A3B00`) | `#FBF1D7`; `#6B4A0B` | `#3A2D14`; `#F6D29B` |
  | **Meaning colours that stay as meanings**, with version 3 values (section 0.4, adjusted by FR-009) | | |
  | Status good: dots, bars, chip edges (`#3E9A57`) | `#53955B` | `#7CC686` |
  | Status warning (`#A96A12`) | `#B07D36` | `#F5BC66` |
  | Status neutral (`#546E7A`) | `#7F8895` | `#9BA6B6` |
  | Progress bar track (the surface the bars are checked on) | `#E8EEF2` | `#232B3C` |
  | Ink for a count on a meaning band (good, warning; risk) | `#000000`; `#FFFFFF` | `#101A33` (all three) |

  **Kept exactly as today, in all three sets** (each carries a meaning or is not drawn, and none is part of the version 2 look): status risk, overdue, the AI colour, the "bad" chip pair, the eight chart category colours, the five chart steps, the four kind colours, and the two floating shadows.

  A **version 2 value check** MUST run in the normal suite and fail the build if (a) in the light or dark set, a role this table changes still holds its value at the base commit, or (b) any of `#0E3B2E`, `#164C3C`, `#DCEFE3`, `#E3EDE6`, `#E4EEE7`, `#F2A93B` or `#F6F4EE` is in any of the three sets.

  (src: design-system.md §0.1, §0.4 @ 8 Dec 2026; FS §9.2 @ Functional Specification v1.5; the token package's values on the base commit; spec feedback 1)
- **FR-008**: The owner's secondary colour `#667085` MUST be used only where it reaches 4.5:1 (on white, the canvas and the sidebar). On a tinted surface, secondary text MUST take the owner's body colour `#596779` (Q2; decided - coordinator under DLG-001, 8 Dec 2026). The owner's values MUST NOT be changed. (src: design-system.md §0.2, §0.4 @ 8 Dec 2026; NFR-UX-03 @ Non-Functional Specification v1.5; FS §9.2 `color.text.muted` "contrast ≥ 4.5:1")
- **FR-009**: A sampled or derived value that fails its threshold MUST be moved to the nearest value in the same hue that passes, and the owner sees both. The four that fail today are:

  | Role | Sampled | Ratio | Used (light) | Ratio | Needed |
  |---|---|---:|---|---:|---:|
  | Warm bar on `#E3ECF7` (on `#F1F6FB`) | `#DF9271` | 2.07 | `#B7785D` | 3.00 (3.29) | 3 |
  | Good bar on the track | `#64B46E` | 2.16 | `#53955B` | 3.08 | 3 |
  | Warning bar on the track | `#FAB14D` | 1.56 | `#B07D36` | 3.07 | 3 |
  | Neutral bar on the track | `#9BA6B6` | 2.10 | `#7F8895` | 3.06 | 3 |

  A value the contrast report later fails is handled the same way and added to the plan's list. (src: design-system.md §0.4 @ 8 Dec 2026; NFR-UX-03; ratios computed with the contrast report's own function)
- **FR-010**: The **dark** set MUST take the FR-007 dark values, derived from the light roles in the same slate and navy family (Q3; decided - coordinator under DLG-001, 8 Dec 2026). Its primary button is a light navy-blue fill with a dark label (Q6, assumed - pending review). The **contrast** set MUST stay high contrast (decided - coordinator under DLG-001, 8 Dec 2026): every colour value it has today is unchanged, and only its type follows version 3. Its text ratios MUST never be lower than today's, and never under 7:1. Where this feature points a part at a different role (primary button, page title and record name, the heading role), the part takes that role's contrast value (the heading role is `#FFFFFF`), and its ratio is not lower than today's. The selected-item bar keeps today's contrast colour. (src: design-system.md §0.4 @ 8 Dec 2026; F-050 FR-004 sets; NFR-UX-03; spec feedback 1)

**Layout kept (product owner, 8 Dec 2026)**

- **FR-011**: F-052 MUST NOT change any **declared size**, in either density: the sidebar width (264 px from 1200 px) and rail width (72 px from 768 to 1199 px), fixed column widths, row heights, control heights, icon sizes (18 px in navigation, 20 px in icon tiles, 16 px inline), padding, margins, gaps and radius, and every breakpoint. A button's "size" means its height and padding. It MUST NOT shrink a container, tighten spacing, reduce a row height or scale the whole interface. A size that happens to be written in terms of a text size (the current-item bar's 15 px height) keeps its present value. **Widths set by content** (buttons, chips, pills, tabs, automatic table columns and other content-sized parts) MAY follow the smaller text, and a card whose height follows its text MAY become shorter only because its text wraps onto fewer lines. (src: design-system.md §0.3 @ 8 Dec 2026; sizes and breakpoints from the app's layout and shell styles on the base commit; FS §9.7; spec feedback 1)
- **FR-012**: The words, the order of elements and what each screen shows MUST NOT change. The one addition is not a word or an element: the bottom bar's Home item gains `aria-current` and the current-item look (FR-005). (src: design-system.md §0.3 "Typography-only refinement"; `features.yml` F-052 out of scope)

**Every screen**

- **FR-013**: The theme MUST be on every screen on the base when F-052 reaches G5. Today that is:
  - **Sign-in**: the sign-in page and every message state (not signed in, cancelled, sign-in down, identity unavailable, not allowed, session timed out, slow notice, throttled, time limit, bad data, access refused).
  - **Shell**: Home; cannot find; cannot open; "not ready yet" for every menu item whose feature is not built (accountability, administration, briefings, capture inbox, dashboards, data quality, issues, my commitments, positions, priority map, risks); hub unavailable; privacy notice; the more panel; the phone bottom bar; the user menu; the command palette.
  - **Stakeholder register (F-014, F-051)**: the stakeholder list in table and card views with the detail panel and its loading, empty, no-match and error states; the organisation list in table and card views; the person page and its sections (details, roles seen); the organisation page; the new person and new organisation forms; the archive, confirm, move-organisation, duplicate-warning and owner-picker dialogs.
  - **Interactions (F-016)**: the interactions home (and its engager view); the log form with its error, refused and foot states; the interaction page; the edit form and its error state; the remove confirmation; removed interactions and its empty list; the source panel and its error state; interaction not found; the history on the person page (with its empty, error and no-match states) and on the organisation page.
  - **Ask pane**: the pane and an answer.
  - **The style guide** and **the framework proving pages** (list, record, organisation page).

  At the rebase before G5, any other screen then on the base is added. (src: `features.yml` F-052 "the shell, Home and the screens of every merged feature"; design-system.md §0.3; F-051 FR-056; F-051 and F-016 evidence lists)
- **FR-014**: The look MUST change only through the shared theme values (design tokens), the shell and the shared components. No screen MAY be restyled on its own, and no component MAY hold a colour, size, weight, font or radius that is not a shared theme value (the token-use check in fail mode). Later features inherit the theme by composing the shared components. (src: `features.yml` F-052; NFR-UX-07 @ Non-Functional Specification v1.5; FE-26 @ frontend standard 2.7.0; F-051 FR-021)
- **FR-015**: The version 3 values are the **defaults**; an environment profile MAY override any colour role as today, the new heading role included, with no code change (decided - coordinator under DLG-001, 8 Dec 2026). What drives each part:
  - **Brand primary** (navy by default): the primary button, whose hover is brand dark.
  - **Links and focus ring**: their own colour settings, as today, whose default is the same navy.
  - **Heading text role** (`#465469` by default), not the brand colour: page titles, record names, section headings, row titles and KPI numbers.
  - **Accent** (warm by default): the selected-item bar and the notification dot only (no notification button is on the base). The product mark is drawn in brand primary.

  The second-brand test profile MUST be completed where it relies on a version 2 default (for example it sets a dark sidebar but not the sidebar text), so its contrast report passes. The product mark stays the placeholder. No client's or other product's name, logo, colours or wording MAY appear, including the owner's reference. (src: design-system.md §0.1, §0.4 @ 8 Dec 2026; NFR-UX-07 @ Non-Functional Specification v1.5; BI-02 @ Business intent 1.0; design reference §2, §3; FS §9.1 caution 2, §9.2 `color.link` @ Functional Specification v1.5; F-051 FR-027; spec feedback 1)

  *Reviewer note:* feedback B5 says navy is the brand primary for the primary button, links and focus ring. Links and the focus ring have their own settings today. They keep them (the least change), with navy as the default, so a profile changes them as it does today.

**Design target**

- **FR-016**: A version 3 design target MUST be drawn as this product's own picture, from the owner's values (FR-001, FR-005, FR-006) and the values of FR-007, with panels for Home, the stakeholder list with its detail panel, and the person page, in light, at 1440 and 390 wide. It MUST use only the synthetic pack's invented cast, and no name, logo or wording from the reference. It is drawn in the plan stage and is in the G3 pack (Q5; decided - coordinator under DLG-001, 8 Dec 2026), on the `#F2F6FC` canvas. It replaces the version 2 target as the acceptance picture for this feature and later ones.

  This feature MUST also bring `design/design-system.md` to version 3: sections 1 (naming the version 3 target), 4, 8, 9, 12 and 13, so later features are not told to use the old look; §4 states the app's real breakpoints (decided - coordinator under DLG-001, 8 Dec 2026). (src: `features.yml` F-052 "Redraw the design target for version 3"; design-system.md header, §0.1, §1 item 2; F-051 FR-027; spec feedback 1)

  *Reviewer note:* sections 3, 5, 6 and 10 also still describe a serif face, deep green or amber. They are brought to version 3 in the same edit, so the file does not contradict itself.

**Behaviour kept**

- **FR-017**: Behaviour, data, access rules and the words on screen MUST NOT change. Every merged feature's behaviour tests MUST pass with no change to what they assert about behaviour, data, access rules or words. Tests that assert the version 2 look or the old size setting MUST be updated to version 3 and listed for the code owners. Known today:
  - a profile may set body text to 14 to 16 px, and the size is in that range (profile token and design token unit tests): now refused, and 12 px (FR-027);
  - version 2 values, serif titles, 40 px titles, the amber button and the brand-coloured sidebar and titles (theme token tests and the design theme browser specs);
  - card titles at weight 600 or more (the screen list checks): now 500;
  - the current menu item at weight 700 (F-010's non-colour signal check): now 500, with `aria-current` and the bar still asserted;
  - the secondary-text-on-tint pairs and the pale-background-against-sidebar pair of the contrast report (FR-018);
  - the second-brand test profile (FR-015).

  (src: `features.yml` F-052 out of scope "new business behaviour"; F-051 FR-043, FR-057)

**Proof**

- **FR-018**: The contrast report MUST check **the colour each role actually takes on each surface** it is drawn on (including each text role on white, the canvas, the sidebar and the tinted surfaces where it appears; the label on navy and on its hover; the focus ring; control edges; the warm bar; counts on meaning bands; status pills and progress bars), in the light, dark and contrast sets and both densities. Text MUST reach at least 4.5:1 (no version 3 text is large: none is 24 px or larger, nor 18.66 px bold), interface parts including control edges at least 3:1, and every text pair in the contrast set at least 7:1. Card borders, dividers, the sidebar rule and the two pale selected-item backgrounds are decorative and are listed as such with the reason. A pair no screen draws (secondary text on a tint) is not listed. The build MUST fail if any pair fails. (src: NFR-UX-03 @ Non-Functional Specification v1.5; design-system.md §0.4 "AA for 11px and 12px text, and for white on navy"; F-051 FR-024)
- **FR-019**: Every screen of FR-013 MUST pass the accessibility checks: keyboard walk-through, screen-reader names and announcements, visible focus, reduced motion, 200% zoom and 320 CSS pixels wide with no loss of content or function; WCAG 2.1 level AA. (src: NFR-UX-01, NFR-UX-05, NFR-UX-06 @ Non-Functional Specification v1.5; FE-27, FE-29 @ frontend standard 2.7.0)
- **FR-020**: The G5 evidence MUST hold, for every screen of FR-013, a screenshot in light, dark and contrast, at 1440 × 900 and at 390 × 844 (6 per screen). The G5 pack MUST place each beside the version 3 target (the nearest panel; a screen with no panel beside design-system.md §0 values) and list what matches. (src: `features.yml` F-052; design-system.md §11 viewports)
- **FR-021**: Automated checks, run in the normal suite, MUST check on every route of FR-013: the page title's (on a record page, the record name's) computed size, weight, colour and face (FR-001, FR-002); the sidebar, bottom bar and current item (FR-005); the primary button's fill and label colour (FR-006); and no serif face on any element (FR-002).

  The **layout comparison** of FR-011 and FR-004 is F-052 evidence, run for this feature and attached to the G5 pack; it is not a standing test, so a later feature may change a layout on purpose. Its base is commit `0f299759`. A screen added or changed on the base by the rebase before G5 is measured against the rebased base commit, which the evidence records. (src: `features.yml` F-052; F-051 FR-057 updated for version 3; spec feedback 1)
- **FR-022**: The "Simulated data" pill MUST stay visible on every page in simulated mode and keep its accessible name. (src: SIM-PRN-08 @ Integration Simulation Specification v1.5; FE-30 @ frontend standard 2.7.0; design reference §1.1)
- **FR-023**: No dedicated speed run or load test MUST be made for this feature (owner, 8 Dec 2026); this is stricter than WVR-PERF-01, which would also allow new quick speed checks. Existing tests inside `npm test` and `test:e2e` MUST NOT be skipped, including the store-call budgets, the planted-delay tests, the no-font-file check and the bundle size check. The G5 pack MUST say both and cite WVR-PERF-01 and the owner's decision. The approved speed budgets do not change; they are measured in the end-to-end pass before F-036. (src: design-system.md §0.3 @ 8 Dec 2026; WVR-PERF-01; NFR-PERF-02, NFR-PERF-11 @ Non-Functional Specification v1.5)
- **FR-024**: After the shell, Home, the stakeholder list with its detail panel and the person page are themed, the build MUST capture them at 1440 × 900 and 390 × 844 in light, and the coordinator MUST compare them with the version 3 target before the proof of the other screens is collected. The owner reviews the working screens at G5. The owner is not waited for in the middle of the build (Q4; decided - coordinator under DLG-001, 8 Dec 2026). (src: design-system.md §11 "Who reviews"; F-051 FR-063 pattern)
- **FR-025**: Every screenshot and test MUST use the existing synthetic pack and its invented cast. No pack change is needed and no data MAY be written by hand. (src: NFR-SEC-D07 @ Non-Functional Specification v1.5; SIM-PRN-08; AGENTS.md "No real data")

**Phones and client profiles**

- **FR-026**: Under 768 px, the text in form inputs, selects, text areas and search fields MUST be 16 px, so that phones (including Teams mobile on iOS) do not zoom when a field takes focus. Control heights and line boxes do not change. All other text follows FR-001 and FR-003 (decided - coordinator under DLG-001, 8 Dec 2026). The G3 pack shows this. (src: NFR-UX-02 @ Non-Functional Specification v1.5; spec feedback 1)
- **FR-027**: A client profile MUST NOT set a text size: the owner's sizes apply to every client (decided - coordinator under DLG-001, 8 Dec 2026). A profile that sets `font.size.body` is refused, as any setting that cannot be overridden is. Profiles keep their colour settings (FR-015) and their other settings as today. This changes the published design-token and environment-profile contracts, so the plan MUST record an ADR and a G3 change request covering both schemas and the test changes of FR-017. (src: design-system.md §0.2, §0.3 @ 8 Dec 2026; NFR-UX-07; AGENTS.md "public API changes need an ADR and a G3 change request"; spec feedback 1)

### Non-Functional Requirements

- **NFR-001**: Every screen of FR-013 MUST meet WCAG 2.1 level AA, work by keyboard with a visible focus, never use colour as the only signal, and follow FS §9.7. (src: NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06 @ Non-Functional Specification v1.5; FS §9.7 @ Functional Specification v1.5)
- **NFR-002**: All test data MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10 @ Non-Functional Specification v1.5)

### Key Entities

- **Theme values (design tokens)**: the text roles, surface colours, navy and accent, in the light, dark and contrast sets. Configuration of the existing theme, not business data.
- **Version 3 design target**: the feature's acceptance picture (FR-016), drawn with the invented cast only.
- **Contrast report, screenshots and side-by-side page**: evidence for G5. Test material only.

No business table, field or door is added.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On 100% of the screens of FR-013, the page title (on record pages, the record name) is 18 px, weight 500, `#465469`, sans-serif (light); 0 elements use a serif face; the app requests 0 font files and 0 font services. (src: FR-001, FR-002, FR-021)
- **SC-002**: On 100% of the screens of FR-013, at 1440 and 390 wide (and 1024 for the rail), the declared sizes of FR-011 and every line box differ by 0 px from the base commit of FR-021. (src: FR-004, FR-011, FR-021)
- **SC-003**: The contrast report lists 100% of the pairs FR-018 names, in 3 sets and 2 densities, with 0 failing; 0 version 2 values remain by the FR-007 check. (src: FR-007, FR-018)
- **SC-004**: 100% of the screens of FR-013 have 6 screenshots (3 sets × 2 widths), each beside the version 3 target with what matches; 0 screens rejected by the coordinator at G5. (src: FR-020, FR-024)
- **SC-005**: The product owner opens the working app and records that every screen follows theme version 3. (src: design-system.md §0.3 "All screens"; FR-024)
- **SC-006**: 100% of merged features' behaviour tests pass with 0 changes to what they assert about behaviour, data, access rules or words; every changed look assertion is listed. (src: FR-017)
- **SC-007**: 100% of the screens of FR-013 pass the accessibility checks of FR-019. (src: FR-019, NFR-001)
- **SC-008**: 0 colour, size, weight, font or radius literals outside the shared theme values; 0 screen-specific style overrides added by F-052. (src: FR-014)
- **SC-009**: With the second brand switched on, brand and accent change on 100% of the screens of FR-013 that draw them, with 0 code changes. (src: FR-015)
- **SC-010**: 0 dedicated speed runs or load tests and 0 skipped existing tests, stated in the G5 pack with WVR-PERF-01. (src: FR-023)
- **SC-011**: At 390 wide, 100% of form fields have 16 px text; 0 accepted profiles can change a text size. (src: FR-026, FR-027)

## Assumptions

- **A-01 — Built on F-051 (Observed)**: F-051 (`16097cfb`) and F-016 (`9a1d42d8`) are merged into this checkout. Their tokens, shell, shared components, contrast report, token-use check, style guide and screenshot harness exist and are changed, not rebuilt.
- **A-02 — Screens on the base (Observed)**: the screen list of FR-013 is read from F-051's and F-016's evidence folders and `apps/web/src/features/` on 8 Dec 2026. The rebase before G5 adds any screen merged later.
- **A-03 — Sampled and derived values are proposals (Source: design-system.md §0.4)**: the owner sees them in FR-007 and FR-009.
- **A-04 — Ratios are an early check (Observed)**: the proposed light and dark values of FR-007 were run through the contrast report's own function and today's pair list on 8 Dec 2026. The only failures were pairs FR-018 removes or lists as decorative (secondary text on a tint; the pale current background against the sidebar). Today's lowest contrast-set text ratio is 9.91:1. The new pairs are proved by the report in the build.
- **A-05 — No new dependency, no new door (Assumption)**: `features.yml` F-052 tech approach: "No new dependency". The contracts do change (FR-027 and the new heading role).
- **A-06 — The change fits the first-load size budget (Assumption)**: the bundle size check runs (FR-023).
- **A-07 — Default Q6 (assumed - pending review)**: see Clarifications and `clarifications-pending.md`.

## Out of scope

Layout, spacing, size or breakpoint changes (FR-011); new business behaviour, data, doors or words (FR-012, FR-017); any client's or other product's brand, including the name, logo and wording of the owner's reference (FR-015); speed tests (FR-023, WVR-PERF-01); Power BI and Teams tab themes (NFR-UX-07's other surfaces: their own features); a new font; new icons; pack changes. (src: `features.yml` F-052 out of scope)

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | Not applicable: no AI behaviour |
| 2 — Pilot on mocks and synthetic data; no connector live | NFR-002; no connector is touched |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | Not applicable: no new invented content (FR-025); the target uses the existing cast |
| 5 — Names screened against a test list only | The target and screenshots use only the screened cast |
| 6 — Pilot in a UST Azure environment in Australia | No new hosting or service |

## Scope coverage (governed-sdd)

| Baseline ID | Source doc @ version | Spec section | Status (in / out / deferred) |
|---|---|---|---|
| FS §9.2 design tokens (`font.size.body`, `color.text`, `color.text.muted`, `color.link`, `color.surface`, white on brand rule) | Functional Specification v1.5 | FR-001, FR-003, FR-006 to FR-008, FR-015, FR-027; Story 1 sc. 1 to 9; Story 3 sc. 2, 5; Story 5 sc. 4 | **In, with departures** (OI-F052-01): "14–16 px" and "Near-black" (owner); page background "White" (coordinator) |
| NFR-UX-02 (Teams mobile: no zoom on field focus only) | Non-Functional Specification v1.5 | FR-026; Story 1 sc. 13 | In for field focus. The browser and device matrix: **deferred** to F-036 |
| FS §9.1 caution 2 (brand from settings) | Functional Specification v1.5 | FR-015; Story 5 sc. 3 | In |
| FS §9.3 application shell (look only) | Functional Specification v1.5 | FR-005, FR-013; Story 1 sc. 7 | In (look). Behaviour: F-010, unchanged |
| FS §9.7 responsive | Functional Specification v1.5 | FR-005, FR-011, NFR-001; Story 1 sc. 7; Story 2 sc. 1 | In (breakpoints and widths kept) |
| NFR-UX-01 | Non-Functional Specification v1.5 | FR-019, NFR-001; Story 4 sc. 2 | In. Independent audit: F-036 |
| NFR-UX-03 | Non-Functional Specification v1.5 | FR-005, FR-008, FR-009, FR-018; Story 3 sc. 1 to 3 | In |
| NFR-UX-04 | Non-Functional Specification v1.5 | FR-005, NFR-001; Story 1 sc. 7; Edge cases | In |
| NFR-UX-05, NFR-UX-06 | Non-Functional Specification v1.5 | FR-019, NFR-001; Story 4 sc. 2 | In |
| NFR-UX-07 | Non-Functional Specification v1.5 | FR-014, FR-015; Story 5 sc. 1 to 3 | In for the web app. Power BI and Teams tab: their features |
| NFR-PERF-02, NFR-PERF-11 | Non-Functional Specification v1.5 | FR-023; Story 4 sc. 4 | **Deferred** to the end-to-end pass before F-036 (WVR-PERF-01, owner 8 Dec 2026) |
| NFR-SEC-D07, NFR-INT-09, NFR-INT-10 | Non-Functional Specification v1.5 | FR-025, NFR-002 | In |
| SIM-PRN-08 | Integration Simulation Specification v1.5 | FR-022 | In |
| Design reference §1.1 (current item clearly marked; SIMULATED DATA marker in the top bar) | design-reference draft 30 Nov 2026 | FR-005, FR-022 | In |
| Design reference §2 (no product's name, logo, colours, wording or exact layout) | design-reference draft 30 Nov 2026 | FR-015, FR-016 | In |
| Design reference §3 (light theme, white cards, one accent, tokens) | design-reference draft 30 Nov 2026 | FR-007, FR-014 | In |
| BI-02 (client-neutral; client specifics are settings) | Business intent 1.0 | FR-015 | In |
| FE-26, FE-27, FE-29, FE-30 | frontend standard 2.7.0 | FR-014, FR-019, FR-022 | In |
| FE-31 to FE-33 | frontend standard 2.7.0 | FR-023; Story 4 sc. 4 | FE-31, FE-32 **deferred** (WVR-PERF-01); FE-33 size check runs (FR-023) |

Every id above is claimed only through the requirement and scenario named in its row.

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Every signed-in hub user (the nine FS §2.2 roles) | Sees every screen in theme version 3 | Unchanged: what F-006, F-010, F-013, F-014, F-016 and F-051 already allow |
| Product owner | Reviews the sampled values here (FR-007), the target at G3 and the working screens at G5 | None in the app beyond their role |
| Developers of later features | Compose the shared components and inherit the theme | Synthetic data only |

No role gains or loses a right. No screen shows anything it did not show before (FR-012).

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Theme values (design tokens) | general (configuration) | Existing, values changed | No |
| Version 3 design target, screenshots, contrast report | general; synthetic, test and demonstration only | New | Shows invented people from the cast only |

No business table or field is added. (src: Data Classification and Privacy Standard v2.4.0)

## Integration touchpoints

None. F-052 changes how screens look; it reads and writes no backend beyond what each screen already does. No `SYS-…` or `CON-…` entry is added or changed. (src: `governance/semantics/integration-catalogue.yaml`, unchanged)

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-UX-01, 03, 04, 05, 06 | Accessibility, contrast of small muted text, colour never alone, keyboard, responsive |
| NFR-UX-02 | 12 px inputs would make phones zoom on focus |
| NFR-UX-07 | The theme lives in one place; screens are not restyled; brand is settings |
| NFR-PERF-02, NFR-PERF-11 | Deferred under WVR-PERF-01; budgets unchanged |
| NFR-SEC-D07, NFR-INT-09, NFR-INT-10 | Synthetic data; mocks with no tenant |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | No | Existing screens are restyled; none shows a record it did not show before (FR-012) |
| Scores, ranks, profiles or records opinion about a person | No | — |
| Uses any backend in the integration catalogue (Microsoft 365 included) | No | No connector or mock changes |
| Needs live use of a system the catalogue marks `not_approved` | No | — |
| The web app would call a service directly, not through the backend-for-frontend | No | — |
| Sends anything to a person or system outside the organisation | No | — |
| Adds an AI behaviour, source or agent | No | Nothing in the hub or a mock is written, decided or suggested by AI. The coding agent drafts code and the target under the normal review; no generated content enters the pack (FR-025) |
| Adds a licence, service or usage charge | No | No dependency, licence or service. The cost model (D13) states zero, with the reason |
| Touches a regulatory obligation | No | No new surface, data or flow. The compliance owner decides applicability; the agent does not |
| Changes a public interface or contract | **Yes** | The design-token and environment-profile schemas (text size no longer settable; the new heading colour role) and the FR-017 test changes: ADR and G3 change request (FR-027) |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption (Observed) | F-051 and F-016 are merged; their parts are reused | Tech lead | G3 |
| A-02 | Assumption (Observed) | The screen list of FR-013 is complete for the base of 8 Dec 2026 | Coordinator | G5 (rebase) |
| A-03 | Proposal | The sampled and derived values of FR-007 and FR-009 | Product owner or delegate | G2 |
| A-04 | Assumption (Observed) | The early ratio check; the build's contrast report is the proof | Tech lead | G5 |
| A-05 | Assumption | No new dependency or door | Architect | G3 |
| A-06 | Assumption | The change fits the bundle size budget | Tech lead | G5 |
| OI-F052-01 | Baseline departure | FS §9.2: 12 px and `#596779` (owner-decided); page background `#F2F6FC`, not white (coordinator under DLG-001). Baseline change note is the baseline owner's | Product owner (baseline owner) | G7 |
| Q6 | Assumed default - pending review | Dark set primary button: dark label on light navy-blue | Product owner or delegate | G2 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Token, shell, shared component, brand setting, design target | **Proposed for the glossary** by F-050 and F-051; owner: glossary owner |
| Text role, tinted surface, version 3 target | **Proposed for the glossary**; defined in this spec's Terms paragraph |
| Stakeholder, organisation, interaction, role | Glossary 2.2.0 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-052 brief, 2026-12-08 | Not a file |
| `AGENTS.md` | Repository instructions | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1 to 6 | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/baseline/business-intent.md` | 1.0, 30 Nov 2026 | `4062d4989d2c` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | 7 Dec 2026 | `a67fcde47a33` |
| `features.yml` | Backlog (F-052 entry) | `3b3e0837f49a` |
| `design/design-system.md` | version 3 section 0 (base merge `0f299759`), 8 Dec 2026 | `55dee2c4789c` |
| `governance/decisions/agent-delegation.yaml` | DLG-001 | `88c69a5ac365` |
| `specs/052-theme-version-3-light/review/spec-feedback-1.md` | 8 Dec 2026 | `f0c9bee37219` |
| `specs/052-theme-version-3-light/reviews/spec-review.md` | Pass 1 | `9996b9675820` |
| `packages/design-tokens/tokens.ts` | Base commit `0f299759` | `8d58e3603e19` |
| `packages/design-tokens/token-pairs.ts` | Base commit `0f299759` | `aec616d78409` |
| `apps/web/src/shared/shell/shell.css` | Base commit `0f299759` | `2607d916e996` |
| `apps/web/src/shared/theme/layout.css` | Base commit `0f299759` | `b4d72914e60e` |
| `specs/010-web-app-shell/contracts/design-tokens.schema.json` | Published contract | `f9c1c30dfa2a` |
| `specs/010-web-app-shell/contracts/environment-profile.schema.json` | Published contract | `900d8af6fdef` |
| `prompts/apply-feedback.md` | Feedback protocol | `9f8c6b47dc2b` |
| `specs/051-design-system-families-for/spec.md` | F-051 spec (merged) | `bc2126e91d5f` |
| `specs/051-design-system-families-for/design/target.html` | Version 2 target (replaced by FR-016) | `cc6ae39ba3ba` |
| `packages/design-tokens/base.ts` | Base commit `0f299759` | `7831b6abf10e` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record)
