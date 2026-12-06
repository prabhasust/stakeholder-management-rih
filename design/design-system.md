# SRIH design system

**Status:** Draft for the product owner's acceptance (F-051, 7 Dec 2026). After acceptance this file is the design
reference for every feature that changes a screen.

**Owner of the decisions:** the product owner. The coordinator agent drafted this file from the owner's brief of 7 Dec 2026
and the owner's reference screenshot.

## 1. Visual references

1. **Owner reference screenshot (7 Dec 2026).** A stakeholder-engagement dashboard supplied by the product owner. It is held
   outside the repository, because it shows another product's name and logo and people's names and photos. It is used only
   for its theme, as the owner instructed ("do not get hung up on the logo and photos; look at the theme"):
   - a full-height coloured sidebar with a white icon and label on every item;
   - a white header with a coloured accent line, the page title in the brand colour and the user's avatar on the right;
   - a light grey canvas with white cards;
   - section titles with a round coloured icon badge;
   - cards with a coloured top strip that shows the kind of item;
   - a dashboard Home with a risk grid and donut charts;
   - sentence-case controls, generous white space and calm colour.
2. **Design target:** `specs/051-design-system-families-for/design/target.html`. Open it in a browser. It shows three panels,
   drawn by the coordinator and confirmed by the owner on 7 Dec 2026 ("ok, go ahead with that"):
   1. Home;
   2. the stakeholder list;
   3. a person record.

We take the theme and the patterns from these references. We do not copy another product's name, logo, colours, icons,
wording or exact layout (F-051 FR-027).

## 2. Why the app looks bare today (found 7 Dec 2026)

| # | Cause | Where |
|---|---|---|
| C1 | **No real icons.** The icon set is Unicode characters (✓ ● ▲ ⌂ ✉ ☷). The navigation, buttons and cards have no icons at all, so nothing anchors the eye. | `apps/web/src/shared/components/Icon.tsx` |
| C2 | **No brand surfaces.** The brand colour is a muted placeholder slate (#3F5B73), used only on button fills. The sidebar, header and page are all white or near-white, so nothing has visual weight. | `packages/design-tokens/base.ts` (`base.accent.60`), `shell.css` |
| C3 | **Upper-case buttons, locked in code.** `button.primary.case` is "uppercase", and the token validator accepts only that value. | `packages/design-tokens/tokens.ts` (`SAFE_VALUE`) |
| C4 | **No type hierarchy.** Navigation group headings are large bold headings, so they compete with the page title. There are only two weights (400 and 600), and no medium weight for titles. The page title, section titles and labels look alike. | `tokens.ts` type tokens, `shell.css` |
| C5 | **Pages are not composed.** Content sits straight on the canvas with no page header, card container or section title. Home holds one sentence and a button. F-050's `Card` exists, but pages do not use it consistently. | `features/shell/components/pages/HomePage.tsx`, `features/register/*` |
| C6 | **Borders, not elevation.** Header, sidebar and cards use 1 px borders on white. The shadow tokens exist but are not used, so surfaces do not separate. | `shell.css`, `primitives.css` |
| C7 | **Shell spacing is patched.** `body` padding is cancelled by a negative margin on `.shell`, so gutters are uneven. | `base.css`, `shell.css` |
| C8 | **Header clutter.** The header holds "Mode: simulated", a large dark SIMULATED DATA block and a large upper-case name button. The status shouts and the page title is missing. | `Header.tsx`, `base.css` |
| C9 | **Plain lists.** The stakeholder list is a plain table or grid of links, with no toolbar, no visible result count, no row selection, no detail panel and no designed loading, empty or error state in the list itself. | `StakeholderListPage.tsx`, `records.css` |
| C10 | **Footer placeholders.** Two lines of placeholder text take space at the foot of every page. | `Footer.tsx` |

## 3. Foundation decision

- **Keep and extend the existing foundation.** F-050 built one design-token package, with three sets (light, dark,
  contrast) and two densities. It also built a contrast report that fails the build, a token-use lint in fail mode and 30
  primitives (Card, Chip, StatusPill, Avatar, Skeleton, EmptyState, ErrorState, Tabs, PreviewCard and others). That is a
  consistent foundation. Changing it to the new theme is a matter of values and composition, not a rewrite.
- **shadcn/ui: evaluated, not adopted.** The reasons:
  - It needs Tailwind CSS and Radix UI. The product owner decided "not now" for Tailwind on 7 Dec 2026.
  - Its components are copied in as source, which would sit beside the existing primitives as a second, competing set.
  - Its styling model bypasses the token package, the contrast report and the token-use lint.
  - A consistent foundation already exists, so the brief's condition for evaluating it is not met.
- **Real icons, with no new package.** F-051 task T007 draws an in-house set of 22 outline SVG icons (`icon-paths.ts`,
  `icon-name.ts`) behind the existing `Icon.tsx`, so callers do not change. This fixes cause C1 with no new dependency.
  - Icons use a 24 px grid and a 1.75 px stroke, and are drawn at 16 px inline and 20 px in navigation and badges.
  - Every icon is decorative (`aria-hidden`) unless it is the only content of a button, which then gets an accessible name.
  - A new icon is added to this set, never drawn inside a feature.

## 4. Layout

- **Shell grid:** the sidebar, then a column holding the header and the page.
  - Sidebar: 240 px wide at 1280 px and over. At 768 to 1279 px it shows icons only (64 px wide), with names as tooltips
    and accessible names. Under 768 px it is a drawer opened from a menu button in the header.
  - Header: 64 px high, with a 3 px accent line along the bottom.
- **Page:** a page header (title, optional one-line description, right-aligned actions), then the content in cards.
  - Content is full width with a 24 px gutter at 1280 px and over, and 16 px under 768 px.
  - Cards are separated by a 24 px gap (16 px under 768 px).
- **Master and detail (lists):** at 1280 px and over, the list takes about 60% and the detail panel about 40%, side by side.
  At 768 to 1279 px, the panel overlays the list from the right at 420 px wide. Under 768 px, the panel opens as a
  full-screen sheet with a back button.
- **Home:** two columns at 1200 px and over (left 55%, right 45%), and one column under 1200 px.

## 5. Typography

- **Font:** the system font stack `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`. No
  font file is loaded (F-050 FR-012).
- **Scale and weights:**

  | Role | Size and line height | Weight |
  |---|---|---|
  | Page title | 24/32 px | 500, brand colour |
  | Section and card title | 18/26 px | 500, brand colour |
  | Body | 14/20 px | 400 (15 px stays available as the comfortable-density body) |
  | Label and table header | 12/16 px | 500, muted |
  | Small | 12/16 px | 400, muted |
  | Numbers in tiles | 22/28 px | 600, tabular figures |

  A new weight token `font.weight.medium` = 500 is added.
- **Case and voice:** sentence case everywhere: buttons, tabs, menus, labels and headings. `button.primary.case` becomes "none",
  and the validator accepts "none" (CR on the token contract). Words follow FS §9.6.

## 6. Colour

These are the default values of the light set. The client's brand setting can change the brand and accent. Dark and
contrast values are worked out by the plan and proved by the contrast report.

| Role | Value | Use |
|---|---|---|
| Brand | #0F6E56 (deep teal) | sidebar fill, page and section titles, primary buttons, selected states, icon badges |
| Brand dark | #085041 | current navigation item band, button hover |
| Brand tint | #E1F5EE | selected row, avatar fill, sidebar group titles |
| Accent | #EF9F27 (amber) | header line only (decorative) |
| Canvas | #F1F3F4 | page background |
| Card | #FFFFFF | cards, header, panels |
| Text | #1F2A2E | body text |
| Muted text | #5F6B70 | labels, metadata |
| Hairline | #E3E6E8 | row dividers, input borders |
| Status good, warning, bad | green, amber (`color.status.cooling`), red | chips and the risk grid, always with an icon and a word |
| Kind strips | interaction #1D9E75, commitment #378ADD, issue #D4537E, risk #EF9F27 | 4 px top strip on a kind's card, always with an icon and the kind's word |

The rule never changes: colour is never the only signal (NFR-UX-04).

## 7. Spacing, radius, elevation and density

- **Spacing:** the 8 px grid. Steps 4 (inside chips only), 8, 12, 16, 24, 32 px.
- **Radius:** cards 10 px; buttons and inputs 8 px; chips are pills.
- **Elevation:** cards and the header take `elevation.1` (a soft shadow), with no border. Open panels and menus take
  `elevation.2`. A hairline border is used only inside a card (row dividers, inputs).
- **Density:**

  | | Comfortable (default) | Compact |
  |---|---|---|
  | Table row | 48 px | 36 px |
  | Card padding | 16–20 px | 12 px |
  | Control height | 36 px | 32 px |

  The touch target stays at least 44 px on touch widths (NFR-UX-05).

## 8. Shared components (every screen composes these; none is restyled locally)

| Component | Purpose |
|---|---|
| `AppShell`, `Sidebar`, `Header`, `UserMenu`, `HeaderSearch` | the frame on every signed-in page |
| `Page` | page header (title, description, actions) and content area |
| `Card`, `SectionTitle` | white card; title with a round brand icon badge |
| `KindStrip` | the 4 px kind strip with icon and word |
| `PrimaryButton`, `SecondaryButton`, `GhostButton`, `IconButton` | buttons; one primary per view |
| `Toolbar`, `SearchField`, `FilterSelect`, `FilterChips` | list search and filters, with a "Clear filters" action |
| `DataTable` | sortable columns, row selection, keyboard movement, sticky header, paging |
| `CardGrid` | the card view of the same list |
| `ViewToggle` | the existing component, restyled as joined icon buttons |
| `DetailPanel` | master and detail panel with header, trust strip, key facts, sections and actions |
| `StatusChip`, `Avatar`, `CountTile`, `Tabs`, `TrustStrip` | existing primitives, restyled |
| `Skeleton`, `EmptyState`, `ErrorState` | loading, empty (with an action) and error (with "Try again") |

A new visual pattern is added only to this file and this component set, never inside a feature.

## 9. First screen: the stakeholder list (contacts) and the record detail panel

This screen is built first. It is reviewed in the browser by the coordinator and then by the product owner before the design
reaches any other screen.

- **Page header:** the title "Stakeholders", the count line "64 people and organisations you can open" (the number is counted
  only over records the user may open) and the primary action "New person" (only where the role allows it).
- **Toolbar:**
  - search by name;
  - filters for organisation, owner, status and kind (people or organisations), plus "role seen" where the list door already
    supports it;
  - the active filters shown as removable chips;
  - "Clear filters";
  - the view toggle (table or cards).

  Filters use only what the existing list door accepts. No new door is added for filtering.
- **Table:**
  - Columns: name (with the initials avatar), position, organisation, status chip, last contact, owner.
  - Sortable by every column shown.
  - Paged, as F-013 pages lists.
  - Rows are 48 px high in comfortable density.
- **Selection:**
  - **Selecting a row** opens the detail panel. Pointer: click. Keyboard: Up and Down move through the rows, Enter opens the
    panel. The selected row has the brand tint and a 3 px brand bar on its left edge, so colour is not the only signal.
  - **Bulk selection:** none, because there is no bulk action.
- **Detail panel:**
  - Header: avatar, name, position and organisation, the status chip and the sensitivity badge.
  - The trust strip.
  - Key facts: owner, last contact, roles seen, organisation.
  - Counts of linked commitments, issues and risks (each counted only over records the user may open).
  - Actions: "Open full record" and, where the backend allows, "Edit".
  - Escape closes the panel and returns focus to the row. The panel reads only the fields it shows, through the existing door.
- **States:**
  - Loading: skeleton rows in the table, and a skeleton panel.
  - Empty, no records: "No stakeholders yet", with "New person" where allowed.
  - Empty, no match: "No stakeholders match these filters", with "Clear filters".
  - Error: the hub cannot be reached, with "Try again".
  - Masked fields: "Hidden", with a lock.
- **Keyboard focus:**
  - A 2 px brand focus ring with a 2 px offset on every control.
  - The table is reachable by Tab, and arrow keys move inside it.
  - The panel traps focus while it overlays the list and returns focus to the row when it closes.
- **Data:** the synthetic pack's invented cast (people, positions, organisations, statuses and owners), with enough rows to
  page, filter and sort. No real data.
- **Kept as it is:** everything the list does today. Search, card and table views, paging, links to records and the create
  forms all keep working, and the existing behaviour tests keep their assertions.

## 10. Browser review

- **Viewports:** desktop **1440 × 900**, and narrow **390 × 844** (phone). A sanity pass at **1024 × 768** (tablet).
- **What is captured for the first screen:**
  - the list in table view and in card view;
  - a row selected with the panel open;
  - each state (loading, empty, no match, error);
  - keyboard focus on a row and on the panel.

  Each at both viewports, in light; the list and the panel also in dark and contrast.
- **Who looks, in order:**
  1. The implementer runs the app, captures the set and lists defects.
  2. The coordinator compares every picture with the target and this file, and sends defects back.
  3. The product owner reviews the working screen in the browser and accepts it or asks for changes.

  Nothing else is themed until the owner accepts.

## 11. Rules for every later screen (after acceptance)

1. Read this file and the design target before planning any screen.
2. Compose the shared components of §8. Do not restyle them inside a feature, and do not add a new visual pattern without
   adding it here first.
3. Use tokens only (the token-use lint fails otherwise).
4. Capture screenshots at both review viewports. The coordinator reviews them in the browser before G5, and the G5 pack
   shows them next to the target.
