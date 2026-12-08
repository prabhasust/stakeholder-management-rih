# Feature Specification: Theme version 3, light slate theme on every screen

**Feature Branch**: `sdd/F-052` (folder `specs/052-theme-version-3-light`)

**Created**: 2026-12-08

**Status**: Draft, for G2.

**Input**: User description: "Feature F-052 - Theme version 3, light slate theme on every screen. [...] Apply the product owner's theme version 3 (design/design-system.md section 0, 8 Dec 2026) to every screen: the shell, Home and the screens of every merged feature. [...] Out of scope: Layout, spacing or size changes; new business behaviour; any client's or other product's brand." The full brief is the F-052 entry in `features.yml` (`depends_on: [F-051]`).

## Why this feature exists

**Source: product owner decision, 8 Dec 2026, about 14:20**, recorded by the coordinator in `design/design-system.md` section 0. The owner supplied a third concept screen ("Relationship overview") and a typography and colour brief, and decided that **every screen follows this theme**. It replaces the look of version 2 (deep green sidebar, amber primary button, large serif titles) that F-051 delivered. The owner wants calmer, smaller, muted slate text inside the **same** layout: the smaller text gives more breathing room within the existing panels.

The owner's reference is held outside the repository because it shows a real organisation's name and logo. Only its theme is taken, never its name, logo or wording (design-system.md §0.1; F-051 FR-027; design reference §2).

## Clarifications

### Session 2026-12-08 (specify, no person available)

Five questions were raised (`clarifications-pending.md`). Each default below is applied in this spec and marked `(assumed - pending review)`. None is a person's decision. The product owner confirms or changes each one at G2.

- Q1: Text the owner did not size → A: every other text is mapped to one of the owner's five roles by the table in FR-003 (assumed - pending review).
- Q2: The owner's secondary colour `#667085` falls under 4.5:1 on the tinted surfaces → A: on those surfaces secondary text takes the owner's body colour `#596779`; the owner's values are never changed (assumed - pending review). Applied in FR-008.
- Q3: Dark and contrast sets (the reference shows light only) → A: derived from the light roles in the same slate family, one value per role, all proved by the contrast report and listed for the owner (assumed - pending review). Applied in FR-010.
- Q4: Review in the middle of the build → A: the coordinator reviews the first themed screens against the version 3 target, with no wait for the owner; the owner reviews at G5 (assumed - pending review). Applied in FR-024.
- Q5: When the version 3 design target is drawn → A: in the plan stage, so it is in the G3 pack before any screen changes (assumed - pending review). Applied in FR-016.

### Product owner decisions, 8 Dec 2026 (Source, not assumed)

**Source:** `design/design-system.md` §0.2 and §0.3; `features.yml` F-052. These are decisions, not defaults:

- The five text roles, their sizes, weights and colours (FR-001).
- Page titles and KPI numbers use the interface (sans-serif) face (FR-002).
- Sidebar `#F1F6FB`, selected menu item `#E3ECF7`, navy primary buttons with white labels (FR-005, FR-006).
- A typography-only refinement: no container shrinks, no spacing tightens, nothing is scaled (FR-011, FR-012).
- All screens follow the theme (FR-013).
- No speed test is run in this feature (FR-023; WVR-PERF-01).

**Departure from the baseline, raised for the owner (G02 note in the G2 pack, OI-F052-01).** FS §9.2 lists `font.size.body` as "14–16 px" and `color.text` as "Near-black". The owner's decision sets body text to 12 px in `#596779`. The product owner owns the baseline content and decided the values exactly, as on 7 Dec 2026 for sentence case (F-051 OI-F051-01, settled the same way). This spec records the owner's values as the requirement. The owner confirms the departure at G2; a baseline change note for FS §9.2 is the baseline owner's, not a blocker.

## User Scenarios & Testing *(mandatory)*

Terms are as F-050 and F-051 define them: **token** (a named theme value held in one place), **shell** (the sidebar, top bar and frame on every signed-in page), **shared component** (a part every screen composes, design-system.md §8), **brand setting** (the setting F-050 proved with a second brand), **design target** (the feature's own acceptance picture). In addition: a **text role** is one of the five kinds of text the owner sized (FR-001); a **tinted surface** is any background other than white, the canvas and the sidebar (the selected item, table header row, chips, pills and filter pills); the **version 3 target** is the picture of FR-016. (src: F-051 spec "Terms"; design-system.md §0, §8)

### User Story 1 - Every screen shows the version 3 type and colours (Priority: P1)

**Source**: design-system.md §0.2, §0.3 (owner, 8 Dec 2026).

A signed-in user opens any screen of the hub. The sidebar is a light, barely blue panel with the current item on a pale blue band. Page titles are small, medium-weight and sans-serif. Body text, navigation and tables are 12 px in muted slate. Supporting details are 11 px in a lighter slate. KPI numbers are 20 px, sans-serif. Primary buttons are navy with white labels. Nothing on the screen is in the old deep green, amber or serif.

**Why this priority**: It is the owner's decision and the reason the feature exists. The owner judges the feature by opening the app and looking.

**Independent Test**: Run simulated mode as a seeded user. On each screen of FR-013, read the computed styles of the page title, a section heading, body text, a navigation item, a table cell, a metadata line, a KPI number, the sidebar, the current menu item and the primary button, and compare them with FR-001 to FR-006.

**Acceptance Scenarios**:

1. **Given** any screen with a page title, **When** it is shown in light, **Then** the title is 18 px, weight 500, colour `#465469`, in the interface (sans-serif) face. **Source**: FR-001, FR-002.
2. **Given** any card, section or panel title, **When** it is shown in light, **Then** it is 13 px, weight 500, colour `#465469`. **Source**: FR-001, FR-003.
3. **Given** body text, a navigation item or a table cell, **When** it is shown in light, **Then** it is 12 px, weight 400, colour `#596779`. **Source**: FR-001.
4. **Given** a metadata line (a date, a hint, a secondary line under a row title) on white, the canvas or the sidebar, **When** it is shown in light, **Then** it is 11 px, weight 400, colour `#667085`. **Source**: FR-001, FR-008.
5. **Given** Home's KPI strip, **When** it is shown in light, **Then** each number is 20 px, weight 500, colour `#465469`, in the interface face. **Source**: FR-001, FR-002.
6. **Given** any screen, **When** the computed font family of every element is read, **Then** none is a serif face, and the browser requests no font file and no font service. **Source**: FR-002.
7. **Given** any signed-in screen at 1280 px or wider, **When** it is shown in light, **Then** the sidebar background is `#F1F6FB`, the current item's background is `#E3ECF7`, and the current item is also marked by more than colour (it carries `aria-current` and a visible mark that is not colour alone). **Source**: FR-005.
8. **Given** a primary button, **When** it is shown in light, **Then** its fill is the navy of FR-007 and its label is white `#FFFFFF`; on hover the fill is a darker navy; the label stays white. **Source**: FR-006.
9. **Given** any text this scenario list does not name (a button label, a chip, a form label, a table header), **When** it is shown, **Then** its size, weight and colour are those the FR-003 table gives its kind. **Source**: FR-003.
10. **Given** simulated mode, **When** any page is shown, **Then** the "Simulated data" pill is visible in the top bar and keeps its accessible name. **Source**: FR-022.
11. **Given** the automated look checks of FR-021, **When** a test build plants a serif face on one page title, a wrong sidebar background or a primary button with a dark label, **Then** the check fails and names the route; **When** the planted change is removed, **Then** it passes on every route. **Source**: FR-021.

---

### User Story 2 - Nothing moves, shrinks or is scaled (Priority: P1)

**Source**: design-system.md §0.3 (owner, 8 Dec 2026): "Typography-only refinement of the existing layout."

A user who knew the screens before F-052 finds every panel, card, column, row, button and icon in the same place and at the same size. Only the text is smaller and calmer, so each panel has more room around its words.

**Why this priority**: The owner ruled out every layout change. A theme that shrinks containers or tightens spacing breaks the owner's instruction even if the colours are right.

**Independent Test**: On the base before F-052 and on the F-052 branch, at 1440 × 900 and 390 × 844, measure the boxes FR-011 names on every screen of FR-013 and compare them.

**Acceptance Scenarios**:

1. **Given** each screen of FR-013 at 1440 × 900 and at 390 × 844, **When** the sidebar width, column widths, table and list row heights, control heights, button sizes, icon sizes, padding, margins and gaps are measured before and after F-052, **Then** every one is equal (0 px difference). **Source**: FR-011.
2. **Given** a card whose height is fixed by the layout, **When** it is measured before and after, **Then** its width and height are equal. **Given** a card whose height follows its text, **Then** its width is equal and its height differs only because its text now wraps onto fewer lines. **Source**: FR-011.
3. **Given** a text whose size became smaller, **When** its line box is measured, **Then** its row height is the same as before F-052. **Source**: FR-012.
4. **Given** any screen, **When** the page zoom and any scale applied to the whole interface are read, **Then** there is none: the interface is not scaled. **Source**: FR-011.
5. **Given** each screen of FR-013 for the same seeded user, **When** its visible words and the order of its elements are compared before and after F-052, **Then** they are identical. **Source**: FR-012.

---

### User Story 3 - The values the owner did not give are shown and proved (Priority: P1)

**Source**: design-system.md §0.4; `features.yml` F-052 ("Values the owner did not give [...] are sampled from the owner's reference and shown to the owner in the spec. All are proved by the contrast report.").

The owner sees, in this spec, every colour that was sampled from the reference or derived from it, beside the owner's own values. The contrast report proves every text and interface pair in light, dark and contrast. Any sampled value that fails is moved to the nearest value that passes, and the owner sees both.

**Why this priority**: Small 11 px and 12 px text in muted slate is close to the contrast limit. The owner asked for the proof.

**Independent Test**: Run the contrast report; compare every pair with FR-018; compare the values in use with the table in FR-007 and the adjustments list of FR-009.

**Acceptance Scenarios**:

1. **Given** the contrast report, **When** it runs, **Then** it lists every text and interface pair that FR-001 to FR-010 use, in the light, dark and contrast sets and in both densities, each with its ratio and threshold, and 0 pairs fail. **Source**: FR-018.
2. **Given** secondary text on a tinted surface (the selected item, a table header row, a chip, a pill), **When** it is shown in light, **Then** its colour is `#596779`, not `#667085` (assumed - pending review). **Source**: FR-008.
3. **Given** a sampled value from FR-007 that fails its threshold, **When** the plan is read, **Then** it lists the sampled value, the value used, and both ratios. **Source**: FR-009.
4. **Given** the dark set and the contrast set, **When** each screen is shown, **Then** every role of FR-001 to FR-007 has its own value in that set and none is the version 2 deep green or amber. **Source**: FR-010.
5. **Given** the light set, **When** the canvas, cards, card borders, table header row, chips, selected filter pill, attention pill, progress bars, focus ring, links, selected row and icon tiles are read, **Then** each has its FR-007 value, or the value FR-009 lists in its place. **Source**: FR-007, FR-009.

---

### User Story 4 - The theme is proved by screenshots beside the target (Priority: P1)

**Source**: `features.yml` F-052 ("The proof is screenshots of every merged screen in light, dark and contrast, at 1440 and 390, beside the version 3 target, plus the contrast and accessibility checks."); F-051 FR-025, FR-044.

Before G5 the reviewer opens one page that shows every merged screen in light, dark and contrast, at 1440 and 390 wide, each beside the version 3 target, with what matches listed. The contrast report and the accessibility results sit beside them, and every earlier behaviour test still passes.

**Why this priority**: The owner judges by the visible result. The screenshots are the evidence the owner reads.

**Independent Test**: Count the screenshots against FR-013 × 3 sets × 2 widths; open the side-by-side page; run the accessibility checks and the behaviour suites in simulated mode.

**Acceptance Scenarios**:

1. **Given** the list of screens in FR-013, **When** the G5 evidence is opened, **Then** every screen has 6 screenshots (light, dark and contrast, at 1440 × 900 and 390 × 844), each placed beside the version 3 target with what matches listed. **Source**: FR-020.
2. **Given** each screen of FR-013, **When** the accessibility checks run, **Then** each passes the keyboard walk-through, screen-reader names, visible focus, reduced motion, 200% zoom and 320 CSS pixels wide with no loss of content or function. **Source**: FR-019.
3. **Given** the behaviour tests of every merged feature, **When** they run on the themed app, **Then** each passes with no change to what it asserts about behaviour, data, access rules or words. **Source**: FR-017.
4. **Given** the G5 pack, **When** it is read, **Then** it states that no speed test was run in this feature and cites WVR-PERF-01 and the owner's decision of 8 Dec 2026. **Source**: FR-023.
5. **Given** the G3 pack, **When** it is opened, **Then** it holds the version 3 target with panels for Home, the stakeholder list with its detail panel and the person page, at 1440 and 390 wide, in light; every person in it is from the invented cast, and it shows no name, logo or wording from the owner's reference. **Source**: FR-016, FR-015.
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
3. **Given** the brand setting switched to the second brand, **When** any screen is shown, **Then** the brand and accent colours change with no code change, the product mark stays the placeholder, and no client's or other product's name, logo or colours appear. **Source**: FR-015.

---

### Edge Cases

- **A page title too long for its line at 18 px**: it is shortened with the full title on focus and to a screen reader, as today (F-013 FR-037). The title's box does not grow.
- **Under 768 px the sidebar is a drawer**: the drawer uses `#F1F6FB` and the selected item `#E3ECF7`, like the full sidebar (FR-005).
- **Secondary text on a tinted surface**: it takes `#596779` (FR-008), so no 11 px text falls under 4.5:1.
- **A disabled control**: it keeps its present non-colour signal (the `disabled` state and its words); its colours are in the contrast report as disabled pairs, recorded with the reason they are exempt from the text threshold (WCAG 2.1 1.4.3, inactive controls).
- **Error, warning and status words** (for example "Due soon", an error under a form field): they keep their meaning colours, re-proved against the new surfaces (FR-018), and keep their icon and word (NFR-UX-04).
- **Forced colours (Windows high contrast)**: the current menu item, selected row and status pills stay readable because each has a mark, an icon or a word, not colour alone.
- **200% zoom and 320 CSS pixels wide with 11 px text**: text reflows with no loss and no horizontal scroll for reading (FR-019).
- **The brand setting changes brand and accent**: the owner's text colours (FR-001) and sidebar values (FR-005) are not brand values and do not change with it (FR-015).
- **A screen reaches the base after this spec** (another feature merges before F-052's G5): it is added to FR-013 at the rebase before G5, themed through the shared components and screenshotted like the others.
- **A screen that composes no shared component** (found during the build): it is listed in `implementation-notes.md` and brought onto the shared components; it is not styled on its own.

## Requirements *(mandatory)*

### Functional Requirements

**Type and colour (product owner, 8 Dec 2026)**

- **FR-001**: Every screen MUST use the owner's five text roles, in the light set:

  | Text role | Size | Weight | Colour |
  |---|---:|---:|---|
  | Page title | 18 px | 500 | `#465469` |
  | Section headings | 13 px | 500 | `#465469` |
  | Body, navigation and tables | 12 px | 400 | `#596779` |
  | Supporting details (metadata) | 11 px | 400 | `#667085` |
  | KPI numbers | 20 px | 500 | `#465469` |

  (src: design-system.md §0.2 @ 8 Dec 2026, owner decision; departs from FS §9.2 `font.size.body` "14–16 px" and `color.text` "Near-black" @ Functional Specification v1.5, OI-F052-01)
- **FR-002**: Page titles and KPI numbers MUST use the interface (sans-serif) face. No text on any screen MAY use a serif face. No font file and no font service MAY be loaded (F-050 FR-012 holds). (src: design-system.md §0.1, §0.2 @ 8 Dec 2026; F-050 FR-012)
- **FR-003**: Every other text MUST take one of the owner's sizes, weights and colours, by this mapping (Q1, assumed - pending review). No text MAY keep a version 2 size (for example the 40 px page title, the 32 px KPI number, the 20 px card title, the 16 px row title or the 15 px body).

  | Kind of text | Size | Weight | Colour (light) |
  |---|---:|---:|---|
  | Card, section, panel and dialog titles | 13 px | 500 | `#465469` |
  | Row titles (list row title, name in a table's first column, detail panel name) | 12 px | 500 | `#465469` |
  | Table header row, form field labels, tab labels, button labels | 12 px | 500 | `#465469` (white on a navy button) |
  | Input text, select text, breadcrumb, navigation items, table cells | 12 px | 400 | `#596779` |
  | Chips and pills | 11 px | 500 | the chip's or pill's own text colour |
  | KPI labels, dates, hints, secondary lines, sidebar group headings, the user's role, the "Simulated data" pill | 11 px | 400 | `#667085` (FR-008 on tinted surfaces) |

  (src: design-system.md §0.2, §0.3 @ 8 Dec 2026; Q1 default)
- **FR-004**: Line heights MUST keep each text's row height. A line height MAY change only where a smaller size needs it to hold the same row height. (src: design-system.md §0.4 @ 8 Dec 2026)
- **FR-005**: The sidebar background MUST be `#F1F6FB` and the selected menu item's background `#E3ECF7`, in the full sidebar, the icon-only sidebar (768 to 1279 px) and the drawer (under 768 px). The selected item MUST also be marked by more than colour: it carries `aria-current` and a visible mark that is not colour alone, and that mark MUST reach 3:1 against the selected background, or the item MUST carry a second non-colour mark that does. (src: design-system.md §0.2 @ 8 Dec 2026; NFR-UX-03, NFR-UX-04 @ Non-Functional Specification v1.5; F-051 FR-038)
- **FR-006**: Primary buttons MUST be filled with navy (FR-007) and carry a white label. On hover the fill is a darker navy, the label stays white. One primary button per view, as today. Secondary buttons stay white and outlined. (src: design-system.md §0.2, §0.3 @ 8 Dec 2026; FS §9.2 rule "White text on the brand [...] must pass contrast" @ Functional Specification v1.5)
- **FR-007**: The values the owner did not give MUST be the values below, sampled or derived from the owner's reference. Where they differ from the owner's values, the owner's values win. Each is a **PROPOSAL** shown to the owner here, and each is proved by the contrast report (FR-018). The ratios are the agent's hand calculation (**Inferred**); the contrast report is the proof.

  | Role | Value | How it was found | Ratio against its neighbour (Inferred) |
  |---|---|---|---|
  | Primary button (navy) | `#28375D`; hover a darker navy | sampled | white label on it: 11.7:1 |
  | Canvas (page background) | `#F2F6FC` | sampled | body text on it: 5.3:1; secondary: 4.6:1 |
  | Card | `#FFFFFF` | sampled | body: 5.8:1; secondary: 5.0:1; heading: 7.7:1 |
  | Card border and dividers | `#E6E9EF` | sampled | decorative (not a control edge) |
  | Table header row | `#ECEFF5` | sampled | heading text on it: 6.7:1 |
  | Role chip background | `#EDF0F6` | sampled | heading text on it: 6.7:1 |
  | Selected filter pill | `#E3ECF7` | owner's selected value (the reference shows `#DDE7F3`) | body text on it: 4.8:1 |
  | Selected menu item edge | a thin warm accent bar, `#DF9271` | sampled | 2.1:1 on `#E3ECF7`: **fails 3:1**, so FR-005 and FR-009 apply |
  | Attention status pill background | `#FBF1D7`, text colour derived for contrast | sampled | body text on it: 5.1:1 |
  | Progress bars: good, warning, neutral, track | `#64B46E`, `#FAB14D`, `#9BA6B6`, `#E8EEF2` | sampled | 2.2:1, 1.6:1, 2.1:1 on the track: **all fail 3:1**, so FR-009 applies |
  | Focus ring | navy `#28375D`, 2 px, 2 px offset | derived (one accent) | about 11:1 on white and the sidebar |
  | Links | navy `#28375D` | derived (FS §9.2 `color.link`: brand primary if it passes) | 11.7:1 on white |
  | Selected list row | `#E3ECF7` with a navy edge bar | derived from the owner's selected value | navy bar on it: about 9.8:1 |
  | Icon tile | `#EDF0F6` with a `#465469` outline icon | derived from the chip value | icon on it: 6.7:1 |
  | Navigation text; selected item text | `#596779`; `#465469` at weight 500 | owner's body and heading colours | 5.3:1; 6.4:1 on `#E3ECF7` |

  (src: design-system.md §0.4 @ 8 Dec 2026, coordinator proposal; FS §9.2 @ Functional Specification v1.5)
- **FR-008**: The owner's secondary colour `#667085` MUST be used only where it reaches 4.5:1 (on white, the canvas and the sidebar). On a tinted surface, secondary text MUST take the owner's body colour `#596779` (Q2, assumed - pending review). The owner's values MUST NOT be changed. (src: design-system.md §0.2, §0.4 @ 8 Dec 2026; NFR-UX-03 @ Non-Functional Specification v1.5; FS §9.2 `color.text.muted` "contrast ≥ 4.5:1")
- **FR-009**: A sampled or derived value (FR-007) that fails its threshold in the contrast report MUST be moved to the nearest value in the same hue that passes. The plan MUST list each one: the sampled value, the value used and both ratios, for the owner. (src: design-system.md §0.4 ("Each is proved by the contrast report") @ 8 Dec 2026; NFR-UX-03)
- **FR-010**: Every role of FR-001 to FR-007 MUST have a dark value and a contrast value. The reference shows light only, so these are derived from the light roles in the same slate and navy family (Q3, assumed - pending review), not sampled. None MAY be a version 2 value (deep green `#0E3B2E`, amber `#F2A93B`). The plan MUST list each beside its light value, and the G5 screenshots show them. (src: design-system.md §0.4 @ 8 Dec 2026; F-050 FR-004 sets; NFR-UX-03)

**Layout kept (product owner, 8 Dec 2026)**

- **FR-011**: F-052 MUST NOT change card dimensions, column widths, the sidebar width (264 px at 1280 px and over, 72 px from 768 to 1279 px), row heights, control heights, button sizes, icon sizes (18 px in navigation, 20 px in icon tiles, 16 px inline), radius, padding, margins or gaps, in either density. It MUST NOT shrink a container, tighten spacing, reduce a row height or scale the whole interface. A card whose height follows its text MAY become shorter only because its text wraps onto fewer lines. (src: design-system.md §0.3 @ 8 Dec 2026; sizes from design-system.md §3, §4, §7)
- **FR-012**: The words, the order of elements and what each screen shows MUST NOT change. (src: design-system.md §0.3 "Typography-only refinement"; `features.yml` F-052 out of scope)

**Every screen**

- **FR-013**: The theme MUST be on every screen on the base when F-052 reaches G5. Today that is:
  - **Sign-in**: the sign-in page and every message state (not signed in, cancelled, sign-in down, identity unavailable, not allowed, session timed out, slow notice, throttled, time limit, bad data, access refused).
  - **Shell**: Home; cannot find; cannot open; "not ready yet" for every menu item whose feature is not built (accountability, administration, briefings, capture inbox, dashboards, data quality, issues, my commitments, positions, priority map, risks); hub unavailable; privacy notice; the more panel; the user menu; the command palette.
  - **Stakeholder register (F-014, F-051)**: the stakeholder list in table and card views with the detail panel and its loading, empty, no-match and error states; the organisation list in table and card views; the person page and its sections (details, roles seen); the organisation page; the new person and new organisation forms; the archive, confirm, move-organisation, duplicate-warning and owner-picker dialogs.
  - **Interactions (F-016)**: the interactions home (and its engager view); the log form with its error, refused and foot states; the interaction page; the edit form and its error state; the remove confirmation; removed interactions; interaction not found; the history on the person page (with its empty, error and no-match states) and on the organisation page.
  - **Ask pane**: the pane and an answer.
  - **The style guide** and **the framework proving pages** (list, record, organisation page).

  At the rebase before G5, any other screen then on the base is added. (src: `features.yml` F-052 "the shell, Home and the screens of every merged feature"; design-system.md §0.3; F-051 FR-056; F-051 and F-016 evidence lists)
- **FR-014**: The look MUST change only through the shared theme values (design tokens), the shell and the shared components. No screen MAY be restyled on its own, and no component MAY hold a colour, size, weight, font or radius that is not a shared theme value (the token-use check in fail mode). Later features inherit the theme by composing the shared components. (src: `features.yml` F-052; NFR-UX-07 @ Non-Functional Specification v1.5; FE-26 @ frontend standard 2.7.0; F-051 FR-021)
- **FR-015**: The brand setting MUST still change the brand and accent colours with no code change. The owner's text colours (FR-001) and sidebar values (FR-005) are part of the common theme, not the brand. The product mark stays the placeholder. No client's or other product's name, logo, colours or wording MAY appear, including the owner's reference. (src: design-system.md §0.1, §0.4 @ 8 Dec 2026; BI-02 @ Business intent 1.0; design reference §2, §3; FS §9.1 caution 2 @ Functional Specification v1.5; F-051 FR-027)

**Design target**

- **FR-016**: A version 3 design target MUST be drawn as this product's own picture, from the owner's values (FR-001, FR-005, FR-006) and the values of FR-007, with panels for Home, the stakeholder list with its detail panel, and the person page, in light, at 1440 and 390 wide. It MUST use only the synthetic pack's invented cast, and no name, logo or wording from the reference. It is drawn in the plan stage and is in the G3 pack (Q5, assumed - pending review). It replaces the version 2 target as the acceptance picture for this feature and later ones. (src: `features.yml` F-052 "Redraw the design target for version 3"; design-system.md §1 item 2, §0.1; F-051 FR-027)

**Behaviour kept**

- **FR-017**: Behaviour, data, access rules and the words on screen MUST NOT change. Every merged feature's behaviour tests MUST pass with no change to what they assert about behaviour, data, access rules or words. Tests that assert the version 2 look (for example F-051's checks that the sidebar is the brand colour and that page titles are in the brand colour) MUST be updated to the version 3 values and listed for the code owners. (src: `features.yml` F-052 out of scope "new business behaviour"; F-051 FR-043, FR-057)

**Proof**

- **FR-018**: The contrast report MUST include every text and interface pair FR-001 to FR-010 use (including the five text roles on white, the canvas, the sidebar and every tinted surface; white on navy and on its hover; the focus ring; control edges; the selected item's mark; the status pills and progress bars), in the light, dark and contrast sets and both densities. Text MUST reach at least 4.5:1 (all five text roles are normal text: none is 24 px or larger, nor 18.66 px bold), and large text and interface parts, including control edges, at least 3:1. Card borders and dividers are decorative and are listed as such with the reason. The build MUST fail if any pair fails. (src: NFR-UX-03 @ Non-Functional Specification v1.5; design-system.md §0.4 "AA for 11px and 12px text, and for white on navy"; F-051 FR-024)
- **FR-019**: Every screen of FR-013 MUST pass the accessibility checks: keyboard walk-through, screen-reader names and announcements, visible focus, reduced motion, 200% zoom and 320 CSS pixels wide with no loss of content or function; WCAG 2.1 level AA. (src: NFR-UX-01, NFR-UX-05, NFR-UX-06 @ Non-Functional Specification v1.5; FE-27, FE-29 @ frontend standard 2.7.0)
- **FR-020**: The G5 evidence MUST hold, for every screen of FR-013, a screenshot in light, dark and contrast, at 1440 × 900 and at 390 × 844 (6 per screen). The G5 pack MUST place each beside the version 3 target (the nearest panel; a screen with no panel beside design-system.md §0 values) and list what matches. (src: `features.yml` F-052; design-system.md §11 viewports)
- **FR-021**: Automated checks, run in the normal suite, MUST check on every route of FR-013: the page title's computed size, weight, colour and face (FR-001, FR-002); the sidebar and selected item backgrounds (FR-005); the primary button's fill and label colour (FR-006); no serif face on any element (FR-002); and the layout boxes of FR-011 against their values on the base before F-052. (src: `features.yml` F-052; F-051 FR-057 updated for version 3)
- **FR-022**: The "Simulated data" pill MUST stay visible on every page in simulated mode and keep its accessible name. (src: SIM-PRN-08 @ Integration Simulation Specification v1.5; FE-30 @ frontend standard 2.7.0; design reference §1.1)
- **FR-023**: A speed test MUST NOT be run in this feature. The G5 pack MUST say so and cite WVR-PERF-01 and the owner's decision of 8 Dec 2026. The no-font-file check (FR-002) still runs; it is not a speed test. The approved speed budgets do not change; they are measured in the end-to-end pass before F-036. (src: design-system.md §0.3 @ 8 Dec 2026; WVR-PERF-01; NFR-PERF-02, NFR-PERF-11 @ Non-Functional Specification v1.5)
- **FR-024**: After the shell, Home, the stakeholder list with its detail panel and the person page are themed, the build MUST capture them at 1440 × 900 and 390 × 844 in light, and the coordinator MUST compare them with the version 3 target before the proof of the other screens is collected. The owner reviews the working screens at G5. The owner is not waited for in the middle of the build (Q4, assumed - pending review). (src: design-system.md §11 "Who reviews"; F-051 FR-063 pattern)
- **FR-025**: Every screenshot and test MUST use the existing synthetic pack and its invented cast. No pack change is needed and no data MAY be written by hand. (src: NFR-SEC-D07 @ Non-Functional Specification v1.5; SIM-PRN-08; AGENTS.md "No real data")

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

- **SC-001**: On 100% of the screens of FR-013, the page title is 18 px, weight 500, `#465469`, sans-serif (light); 0 elements use a serif face; the app requests 0 font files and 0 font services. (src: FR-001, FR-002, FR-021)
- **SC-002**: On 100% of the screens of FR-013, at both widths, the sidebar width, column widths, row heights, control heights, button sizes, icon sizes, padding, margins and gaps differ by 0 px from the base before F-052. (src: FR-011, FR-021)
- **SC-003**: The contrast report lists 100% of the pairs FR-018 names, in 3 sets and 2 densities, with 0 failing. (src: FR-018)
- **SC-004**: 100% of the screens of FR-013 have 6 screenshots (3 sets × 2 widths), each beside the version 3 target with what matches; 0 screens rejected by the coordinator at G5. (src: FR-020, FR-024)
- **SC-005**: The product owner opens the working app and records that every screen follows theme version 3. (src: design-system.md §0.3 "All screens"; FR-024)
- **SC-006**: 100% of merged features' behaviour tests pass with 0 changes to what they assert about behaviour, data, access rules or words; every changed look assertion is listed. (src: FR-017)
- **SC-007**: 100% of the screens of FR-013 pass the accessibility checks of FR-019. (src: FR-019, NFR-001)
- **SC-008**: 0 colour, size, weight, font or radius literals outside the shared theme values; 0 screen-specific style overrides added by F-052. (src: FR-014)
- **SC-009**: With the second brand switched on, brand and accent change on 100% of the screens of FR-013 with 0 code changes. (src: FR-015)
- **SC-010**: 0 speed tests run in F-052, stated in the G5 pack with WVR-PERF-01. (src: FR-023)

## Assumptions

- **A-01 — Built on F-051 (Observed)**: F-051 (`16097cfb`) and F-016 (`9a1d42d8`) are merged into this checkout. Their tokens, shell, shared components, contrast report, token-use check, style guide and screenshot harness exist and are changed, not rebuilt.
- **A-02 — Screens on the base (Observed)**: the screen list of FR-013 is read from F-051's and F-016's evidence folders and `apps/web/src/features/` on 8 Dec 2026. The rebase before G5 adds any screen merged later.
- **A-03 — Sampled values are proposals (Source: design-system.md §0.4)**: the coordinator sampled them from the reference on 8 Dec 2026. The owner sees them in FR-007 at G2.
- **A-04 — Ratios are hand-calculated (Inferred)**: the ratios in FR-007 are the agent's WCAG 2.1 calculation from the hex values, rounded to one decimal. They are an early warning; the contrast report is the proof.
- **A-05 — No new dependency, no new door (Assumption)**: the theme changes values and the shell only (`features.yml` F-052 tech approach: "No new dependency"). If the plan finds the token contract needs a new token name, it records an ADR and a G3 change request.
- **A-06 — The first-load size check still runs (Assumption)**: it is part of the normal build checks, not a speed test, and F-052 is not expected to change the size.
- **A-07 — Defaults Q1 to Q5 (assumed - pending review)**: see Clarifications and `clarifications-pending.md`.

## Out of scope

Layout, spacing or size changes (FR-011); new business behaviour, data, doors or words (FR-012, FR-017); any client's or other product's brand, including the name, logo and wording of the owner's reference (FR-015); speed tests (FR-023, WVR-PERF-01); Power BI and Teams tab themes (NFR-UX-07's other surfaces: their own features); a new font; new icons; pack changes. (src: `features.yml` F-052 out of scope)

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
| FS §9.2 design tokens (`font.size.body`, `color.text`, `color.text.muted`, `color.link`, `color.surface`, white on brand rule) | Functional Specification v1.5 | FR-001, FR-003, FR-006 to FR-008; Story 1 sc. 1 to 9; Story 3 sc. 2 | **In, with an owner decision departing** from "14–16 px" and "Near-black" (OI-F052-01) |
| FS §9.1 caution 2 (brand from settings) | Functional Specification v1.5 | FR-015; Story 5 sc. 3 | In |
| FS §9.3 application shell (look only) | Functional Specification v1.5 | FR-005, FR-013; Story 1 sc. 7 | In (look). Behaviour: F-010, unchanged |
| FS §9.7 responsive | Functional Specification v1.5 | FR-005, FR-011, NFR-001; Story 2 sc. 1 | In (widths kept) |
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
| FE-31 to FE-33 | frontend standard 2.7.0 | FR-023; A-06 | FE-31, FE-32 **deferred** (WVR-PERF-01); FE-33 size check runs (A-06) |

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
| NFR-UX-07 | The theme lives in one place; screens are not restyled |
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
| Changes a public interface or contract | Possible | Only if the token contract needs a new token name (A-05): ADR and G3 change request |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption (Observed) | F-051 and F-016 are merged; their parts are reused | Tech lead | G3 |
| A-02 | Assumption (Observed) | The screen list of FR-013 is complete for the base of 8 Dec 2026 | Coordinator | G5 (rebase) |
| A-03 | Proposal | The sampled and derived values of FR-007 | Product owner | G2 |
| A-04 | Assumption (Inferred) | The ratios in FR-007 are hand-calculated | Tech lead | G3 (contrast report) |
| A-05 | Assumption | No new dependency or door; a new token name needs an ADR and a G3 change request | Architect | G3 |
| A-06 | Assumption | The first-load size check still runs | Tech lead | G3 |
| OI-F052-01 | Baseline departure | FS §9.2 body 14–16 px and near-black text against the owner's 12 px and `#596779` | Product owner (baseline owner) | G2 |
| Q1 to Q5 | Assumed default - pending review | See Clarifications and `clarifications-pending.md` | Product owner | G2 |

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
| `design/design-system.md` | version 3 section 0, 8 Dec 2026 | `b3a746fb792d` |
| `specs/051-design-system-families-for/spec.md` | F-051 spec (merged) | `bc2126e91d5f` |
| `specs/051-design-system-families-for/design/target.html` | Version 2 target (replaced by FR-016) | `cc6ae39ba3ba` |
| `packages/design-tokens/base.ts` | Base values on the branch (control edge rule) | `7831b6abf10e` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record)
