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

## 1. Visual references

1. **Theme reference (owner, 7 Dec 2026, version 2).** A concept of a relationship-intelligence workspace, supplied by the
   product owner.
   - **Held outside the repository**, because it shows a real organisation's name and logo.
   - **We take only its theme and patterns**, never its name, logo, wording or exact layout (F-051 FR-027):
     - a deep green full-height sidebar holding the product mark with a short tagline, icon-and-label navigation (the
       current item on a pale mint pill), "Reports" and "Settings" at the foot, and the signed-in user's avatar, name and
       role at the bottom;
     - a warm off-white canvas;
     - a top bar on the canvas holding a breadcrumb, a wide search field with its keyboard hint, a quiet "demo data" pill,
       notifications and the avatar;
     - a large **serif** page title with a muted subtitle;
     - an **amber** primary button with dark text, and a white outlined secondary control;
     - pill filters;
     - a KPI strip of large numbers with labels, in one white card divided by hairlines;
     - white cards with a thin warm border and large radius, with plain bold titles;
     - list rows that start with a pale green rounded icon tile and show pale role chips, initials avatars, pale amber
       status pills and a chevron;
     - a table with a light grey header row;
     - progress bars for status counts;
     - generous white space.
2. **Design target:** `specs/051-design-system-families-for/design/target.html` (redrawn for version 2). Open it in a
   browser. It has two panels, Home and the stakeholder list with its detail panel, built only from the synthetic pack's
   invented cast. This is the acceptance picture.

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
- **No font file.** The serif display face is a system serif stack (§5). F-050 FR-012 holds.

## 4. Layout

- **Sidebar (deep green, full height):**
  - Width: 264 px at 1280 px and over. At 768 to 1279 px it shows icons only (72 px), with names as tooltips and
    accessible names. Under 768 px it is a drawer opened from a menu button.
  - Top: the product mark and app name (from the profile), with the tagline "Relationship intelligence".
  - Middle: the navigation groups from FS §9.3. Each item is an icon and a label. The current item sits on a pale mint pill
    with dark green text, and carries `aria-current`.
  - Foot: "Reports" and "Settings" where the role has them, above a divider. At the very bottom, the user block: the
    initials avatar, name and role, which opens the user menu (sign out, and any theme or density choice the shell offers).
- **Top bar** (on the canvas, no fill, 64 px):
  - Left: a breadcrumb ("Workspace / <page>").
  - Right: the search field ("Search people, records and topics", with the Ctrl K or ⌘K hint) that opens the existing
    palette; the "Simulated data" pill (the SIMULATED DATA marker, restyled, always visible in simulated mode); the
    notifications button only when its feature exists; the avatar.
- **Page:**
  - A page header: a large serif title, a muted subtitle line, and the page's controls on the right (a period select, one
    primary amber button).
  - Under the header, optional pill filters.
  - Then the content in cards. Gutters are 32 px at 1280 px and over, and 16 px under 768 px. Gaps between cards are 24 px.
- **Master and detail (lists):** at 1280 px and over, the list takes about 60% and the detail panel about 40%. At 768 to
  1279 px the panel overlays the list from the right, 440 px wide. Under 768 px the panel is a full-screen sheet with a back
  button.
- **Home:** a KPI strip across the top, then two columns at 1200 px and over (left about 60%, right about 40%). One column
  under 1200 px.

## 5. Typography

- **Interface stack:** `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- **Display stack (page titles and KPI numbers only):** `ui-serif, "New York", Georgia, Cambria, "Times New Roman", serif`.
  This is a system font, so no file is loaded.

| Role | Face | Size and line height | Weight | Colour |
|---|---|---|---|---|
| Page title | display | 40/48 px (28/36 under 768 px) | 600 | deep green |
| KPI number | display | 32/40 px | 600 | deep green |
| Card title | interface | 20/28 px | 600 | text |
| Row title | interface | 16/22 px | 600 | text |
| Body | interface | 15/22 px | 400 | text |
| Secondary line, label, table header | interface | 14/20 px | 400 or 500 | muted (table header in text colour) |
| Chip and pill | interface | 13/18 px | 500 | chip's text colour |

- **New weight token:** `font.weight.medium` = 500.
- **Case:** sentence case everywhere. `button.primary.case` becomes "none", and the validator accepts "none".
- **Voice:** words follow FS §9.6.

## 6. Colour (default light set; the brand setting may change brand and accent)

| Role | Value | Use |
|---|---|---|
| Brand deep green | #0E3B2E | sidebar fill, page title, KPI numbers, links |
| Brand green hover | #164C3C | sidebar item hover |
| Mint (selected) | #DCEFE3 | current navigation item, selected filter pill, selected row |
| Mint text | #0E3B2E | text on mint |
| Sidebar text | #E7F0EB | navigation labels on the sidebar |
| Sidebar muted | #A9C3B7 | tagline, user role |
| Accent amber | #F2A93B | primary button fill, notification dot |
| Text on amber | #1E2A25 | primary button text |
| Canvas | #F6F4EE | page background |
| Card | #FFFFFF | cards, panels, inputs |
| Card border | #E6E2D8 | card and input borders, row dividers |
| Text | #1E2A25 | body text |
| Muted text | #5E6862 | secondary lines, labels |
| Table header | #EEF0EC | table header row |
| Icon tile | #E6F0EA background, #1F5A45 icon | row icons |
| Role chip | #E4EEE7 background, #23463A text | role and kind chips |
| Status pill, attention | #FCE7B3 background, #5A3B00 text | "Due soon", "Review", "Follow up" |
| Status good, warning, neutral | #3E9A57, #F0A12E, #B7BDB8 | status dots and progress bars, always with a word |
| Focus ring | #0E3B2E, 2 px, offset 2 px | every control |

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
| `Page` | serif page title, subtitle, controls, optional filter pills, then content |
| `Card` | white bordered card with an optional plain title and a right-aligned link ("View all interactions ›") |
| `KpiStrip` | up to four large numbers with labels in one card, divided by hairlines; a figure appears only where its feature supplies it |
| `ListRow` | icon tile, title and secondary line, chips, avatar and name, status pill, chevron; the whole row is the link |
| `IconTile` | pale green rounded square holding an outline icon |
| `FilterPills` | single-select pills ("All", then values); the selected pill is mint |
| `PrimaryButton` (amber), `SecondaryButton` (white, outlined), `GhostButton`, `IconButton` | buttons; one primary per view |
| `Select` | white outlined select with a chevron (for example a period) |
| `Toolbar`, `SearchField`, `FilterSelect`, `FilterChips` | list search and filters, with "Clear filters" |
| `DataTable` | light grey header row, hairline rows, sortable columns, row selection, keyboard movement, paging |
| `CardGrid` | the card view of the same list |
| `ViewToggle` | the existing component, restyled as joined icon buttons |
| `DetailPanel` | master and detail panel: header, trust strip, key facts, sections, actions |
| `RoleChip`, `StatusPill`, `StatusBar`, `Avatar`, `Tabs`, `TrustStrip` | existing primitives, restyled; `StatusBar` is a labelled progress bar with its count |
| `Skeleton`, `EmptyState`, `ErrorState` | loading, empty (with an action), error (with "Try again") |

A new visual pattern is added only to this file and this component set, never inside a feature.

## 9. First screen: the stakeholder list (contacts) and the record detail panel

This screen is built first. It is reviewed in the browser by the coordinator and then by the product owner before the design
reaches any other screen.

- **Page header:**
  - Title "Stakeholders" (serif).
  - Subtitle "People and organisations you can open".
  - On the right, the primary amber action "New person" (only where the role allows it).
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
  - The selected row is mint with a 3 px deep green bar on its left edge, and has `aria-selected`.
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
- **Focus:** the 2 px deep green ring with a 2 px offset on every control. The table is reachable by Tab, and arrow keys move
  within it. The panel traps focus while it overlays the list.
- **Data:** the synthetic pack's invented cast only.
- **Kept as it is:** everything the list does today. Search, card and table views, paging, links to records and create forms
  keep working, and the behaviour tests keep their assertions.

## 10. Home (phase 1b, after the first screen is accepted)

- **Page header:**
  - Title: the greeting in serif, by Canberra time ("Good morning, <first name>").
  - Subtitle: the app name and "Your overview".
  - Controls on the right: the period select and the primary action where the role allows it.
- **Filter pills:** role filter pills arrive with F-015 (Role lens). Until then there are none.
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
  - a large mint initials circle (96 px);
  - the name as a serif page title;
  - the position and organisation on one muted line;
  - "Relationship owner: <name>" below.
  - On the right: the secondary action ("Create briefing", where the briefing feature exists) and the amber primary action
    ("Log interaction", where F-016 is merged).
- **Roles line:** "Roles across linked records", then one chip per role seen, with its count ("Policy setter · 8").
  - The roles are those held on the links (D2), counted only over records the user may open.
  - The info icon explains this.
  - On the far right: the relationship status pill ("Owner-assessed: On track"), only when the feature that holds it (F-025)
    is merged.
- **Tabs:** "Overview", "Interactions", "Commitments", "Documents" (a tab only where its feature is merged). The selected tab
  is a mint pill with a deep green underline.
- **Role lens pills:** "All contexts", then one pill per role. They filter the person's linked activity. They arrive with
  F-015.
- **Two columns:**
  - **Left, "Interaction history" (serif card title).** A vertical timeline. Each entry has:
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

- **Page header:** a serif headline, a version badge, the briefing's title, date and time, and a draft status pill ("Draft ·
  Human review required"). On the right: "Preview" (secondary) and "Export draft" (amber).
- **Three columns:**
  - **"In this brief":** a section navigation, with the current section on a mint band and a deep green left bar.
  - **The briefing document:** in a card, with a serif title and the sections Purpose, People and role context, Key talking
    points, Open commitments (a table) and Sources.
    - Each talking point carries a "From records" chip and a numbered citation link.
    - An AI-drafted point sits on an amber-tinted row with an "AI draft" chip, and "Confirm" and "Remove" buttons. Nothing
      AI-drafted shows as confirmed (NFR-AI-06).
  - **"Message guard" panel:**
    - an amber banner ("1 item needs review");
    - side-by-side boxes "Draft statement" and "Approved position [n]", with "Use approved wording";
    - "Evidence review" (statements from records, AI statements to confirm);
    - "Source preview" (the source card with its approved pill and "Open source").

### 12.3 Capture and review: F-018

- **Page header:** a serif headline and a muted subtitle. An amber "AI suggestion · Not saved" pill on the right.
- **Stepper:** "Source", "Review", "Save". The done step shows a tick, the current step a filled deep green circle on a mint
  pill.
- **Two cards:**
  - **"Original email":** a "Source" chip, the subject, sender, recipient and time, and the body, with the parts the
    suggestion used highlighted in amber tint. Then the attachment row and "Open in Outlook", and the line "Source remains
    linked to the saved record".
  - **"Review suggested record":** an "AI-generated" chip, then a form:
    - title, type select, date field;
    - a summary text area with citations;
    - "People and role context", with a role select for each person;
    - topics as removable chips;
    - an amber callout for a possible follow-up, with "Add manually".
- **Action bar:** fixed at the foot, reading "Nothing is saved until you confirm", with "Review source", "Discard"
  (secondary) and "Confirm and save" (amber).

### 12.4 Form pattern (every form, including F-051's new person and organisation forms)

- **Fields:**
  - each label sits above its field;
  - inputs, selects and date fields are white with the card border, 10 px radius and 44 px height;
  - a text area grows to its content;
  - removable chips are used for multi-values.
- **Grouping:** sections are separated by a hairline and a 16 px title.
- **Errors:** an error message under the field in the danger colour, with an icon.
- **Actions:** in a footer bar (secondary, then amber primary). Long forms use the fixed action bar of 12.3.

### 12.5 Components these patterns add to §8

| Component | Built by |
|---|---|
| `RecordHeader` (large circle, serif name, meta, actions) | F-051 |
| `RoleCountChips` | F-051 |
| `PillTabs` | F-051 |
| `FormField`, `TextInput`, `SelectField`, `DateField`, `TextArea`, `RemovableChip` | F-051 |
| `Callout` (amber and info) | F-051 |
| `ActionBar` | F-051 |
| `Timeline`, `TimelineItem`, `SelectedItemPanel` | F-016 |
| `Stepper`, `SourceCard`, `HighlightedText` | F-018 |
| `DocSectionNav`, `CitationLink`, `AiDraftRow`, `CompareBoxes`, `Banner` | F-019 / F-030 |

Each is added to §8 when it is built, and reviewed in the browser like the first screen.

## 13. Rules for every later screen (after acceptance)

1. Read this file and the design target before planning any screen.
2. Compose the shared components of §8. Do not restyle them inside a feature, and do not add a pattern without adding it
   here first.
3. Use tokens only (the token-use lint fails otherwise).
4. Capture screenshots at both review viewports. The coordinator reviews them in the browser before G5, and the G5 pack
   shows them next to the target.
