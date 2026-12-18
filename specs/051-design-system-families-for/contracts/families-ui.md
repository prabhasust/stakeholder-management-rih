# UI contract: the theme across every screen (F-051)

**Ready for review.** It extends `specs/050-design-system-and-modern/contracts/design-system-ui.md` (F-050), and F-050's §1 common rules apply to every component here. Every word shown is quoted exactly. Identifiers match `data-model.md`. The picture this contract must reproduce is `design/target.html`; where a hex value appears below it is the target's value, offered as the default of a token (A-12), never written into a component. The family contracts of the first F-051 plan (work record, feed, Ask pane frame, adoption guide) moved out with their stories (`review/moved-out.md`).

## 1. Common rules (in addition to F-050 §1)

- **C-1 Tokens only**: no colour, size, radius, spacing or duration literal. `scripts/check-token-use.ts` runs in fail mode over `apps/web/src/**/*.tsx|css` except the token files themselves and the style-guide sample (FR-021, FR-057).
- **C-2 Text as text**: every user or record string renders as React text; 0 `dangerouslySetInnerHTML` in `apps/web/src`.
- **C-3 Offered is not allowed**: a control or tile is offered only when the server or a registration said so. The door decides again on every use.
- **C-4 Hidden is "Hidden"**: a masked value shows the word "Hidden" with the lock icon (FS-ACC-05).
- **C-5 Reduced motion**: under `prefers-reduced-motion: reduce` the sidebar collapse and the menu open at once (duration 0).
- **C-6 Absent, not disabled**: a tile, header control or Home card that is not available is not in the DOM (FR-036, FR-040).
- **C-7 Never colour alone**: the current navigation item has a darker band **and** a light left bar; a strip has an icon and a word; a status chip has a word; a risk-grid cell states its count in words.

## 2. Theme tokens (FR-032, FR-033, FR-046 to FR-054; CR-F051-01, token contract 2.1.0)

Semantic tokens are in `data-model.md` §1. CSS custom properties are `--<token name with dots as hyphens>`. The target's values are the light-set defaults.

| Element | Token (semantic → component) | Light default (target) | Dark and contrast |
|---|---|---|---|
| Sidebar fill | `color.brand.primary` → `component.sidebar.background` | `#0F6E56` | own values per set, contrast pairs listed in `token-pairs.ts` |
| Sidebar text, current band, light bar, group title | `component.sidebar.text`, `.current.background` (→ `color.brand.dark`), `.current.bar` (→ `color.brand.line`), `.group.text` (→ `color.brand.line`) | white, `#085041`, `#9FE1CB`, `#9FE1CB` | as above |
| Accent line | `color.brand.accent` → `component.header.accent` | `#EF9F27` | as above |
| Canvas | `color.canvas` | `#F1F3F4` | as above |
| Card | `color.surface` → `component.card.background`; `radius.card` (`10px`); `elevation.1` | white, 10 px, soft shadow | as above |
| Title colour | `color.brand.primary` → `component.title.text` | `#0F6E56` | as above |
| Badge | `component.badge.background` (→ `color.brand.primary`), `.icon` (→ `color.brand.onPrimary`) | brand, white | as above |
| Kind strips | `color.kind.interaction`, `.commitment`, `.issue`, `.risk` → `component.strip.<kind>` | `#1D9E75`, `#378ADD`, `#D4537E`, `#EF9F27` | as above |
| Chips | `color.status.*` with their text pairs (F-050) | green, amber, red tints | as above |
| Risk grid | `color.status.good`, `.steady`, `.risk` (F-050) with white count | green, amber, red | as above |
| Donut series | F-050 chart palette `color.chart.1` to `.5` | — | as above |
| Hairline | `color.border.hairline` → `component.input.border` | `#E3E6E8` | as above |

Case and type (FR-032, FR-033, FR-053): `component.button.primary.case`, `component.button.secondary.case`, `component.tab.label.case` and `component.menu.item.case` are `none`. Theme version 3: see `specs/052-theme-version-3-light/contracts/theme-v3-ui.md` §2 and token contract 2.2.0. No `@font-face`, no font request.

## 3. Components every screen is made of (FR-049, FR-050, FR-051, FR-058)

All live in `apps/web/src/shared/theme-components/` and compose F-050 primitives (the view toggle is not one of them, §4.5). A later feature composes them and writes no colour, size or radius.

### 3.1 `Page`
Props: `title: string`, `back?: { label: string; href: string }`, `actions?: ReactNode`, `children`. It draws, inside the shell's main area, the page title (`h1`, `component.type.page-title.*`, `component.title.text`) with the SIMULATED DATA tag (§4.4) above it and the optional "Back to <label>" link beside the tag, then `actions` on the right, then `children` in a grid with the card gap. The page background is `color.canvas`. A title longer than the line is shortened with `TruncatedText` (full title on focus and to a screen reader).

### 3.2 `Card`
Props: `title?: string`, `icon?: IconName`, `kind?: "interaction" | "commitment" | "issue" | "risk"`, `actions?: ReactNode`, `children`. White `component.card.background`, `radius.card`, `elevation.1`, padding from `space.*`. With `title` it renders a `SectionTitle` (§3.3) and the card is a `section` named by it. With `kind` it draws a 4 px top strip in `component.strip.<kind>` **and** the kind's icon and word as the first line (C-7); with `kind` but no word source, the build fails (TypeScript: `kindWord` is derived from `kind`, not passed). Without `title` no badge is drawn.

### 3.3 `SectionTitle`
Props: `title`, `icon`, `level` (2 or 3). A round badge (`component.badge.*`, 32 px from `space.*`) holding the `Icon` (white), then the title in `component.title.text` at `component.type.heading.*`. `icon` is required whenever `title` is given (TypeScript). The badge is `aria-hidden`; the title is the heading.

### 3.4 `Icon` (extended, A-10)
The F-050 `Icon` keeps its 17 names and gains outline icons, drawn as inline vector paths in `apps/web/src/shared/components/icon-paths.ts`, stroke `currentColor`, no package, no file, no font. New names: `home`, `inbox`, `commitments`, `people`, `organisations`, `map`, `interactions`, `issues`, `positions`, `risks`, `accountability`, `dashboards`, `briefings`, `data-quality`, `admin`, `search`, `menu`, `chart`, `refresh`, `question`, `grid`, `list`. Each is paired with a word wherever it carries meaning (C-7).

## 4. Shell (FR-016, FR-034 to FR-038, FR-046 to FR-048)

### 4.1 Sidebar (`Navigation`)
- Full height, `component.sidebar.background`, `component.sidebar.text`. At the top the `ProductMark` and `shell.appName` (§4.3). Then the groups of `NAVIGATION_CATALOGUE`, each `<h2><button aria-expanded aria-controls="nav-group-list-<groupKey>">` with the group title in `component.sidebar.group.text`, then the list.
- Each item: `Icon` (`itemIcon[itemKey]`, data-model §2.7), then the title. The current item has `aria-current="page"`, the band `component.sidebar.current.background`, the warm 3 px bar (`component.sidebar.current.bar`) and medium weight.
- The group holding the current item starts expanded; open and closed groups are kept for the session in `srih.navGroups`. F-010's "Collapse menu" and "Expand menu" stays.
- 768 to 1199 CSS pixels: icons only, each item keeping its accessible name; group titles hidden; the groups are not collapsible. Under 768: the sidebar is replaced by the header's menu button, which opens the same list as an overlay dialog with focus in and Escape to close (F-010 FR-023 behaviour).

### 4.2 Header
White (`color.surface`), a 3 px bottom border in `component.header.accent`. Left: the SIMULATED DATA tag above the page title (the `Page` component draws both; the header holds the shell's frame). Right, in order: the search box, the registered `ask` control (only if registered), the registered `capture-inbox` count (only if registered), the quick create "+" (F-013, unchanged), the user menu. There is no notifications control.
- **Search box**: a button with the `search` icon, the word "Search" and the hint "Ctrl K" (`data-testid="header-search"`, accessible name "Search, Control K"). It opens F-010's `CommandPalette` unchanged: same name ("Go to a page"), same entries, no record search, so no F-010 palette test changes.
- **Under 768 CSS pixels** it is an icon button (`search` icon, accessible name "Search"), opens the same palette, and the bottom bar's reserved Search place stays reserved as F-010 has it.
- **User menu**: F-050 `Avatar` with initials only (no photo), accessible name "User menu, <display name>", `aria-haspopup="menu"`, `aria-expanded`. The menu holds the display name, the role labels, the "Spacing" group ("Comfortable", "Compact") and "Sign out". Nothing is added.

### 4.3 `ProductMark`
A rounded square drawn in CSS: `component.mark.background`, the first letter of `shell.appName` in `component.mark.text`. `data-testid="shell-logo"`, `role="img"`, accessible name `shell.logo.altText`. In the sidebar it sits left of the app name; on the sign-in card it is larger. The second brand changes name, letter and colour with no code change.

### 4.4 SIMULATED DATA tag
Shown on every page in simulated mode, above the page title: `component.type.label.*` size, `color.text.muted`, no fill, the words "Simulated data", the same accessible name as F-050's tag, visible in light, dark and contrast. In a non-simulated mode it is absent as today.

### 4.5 Controls (FR-052)
- `PrimaryButton`: filled `color.brand.primary`, text `color.brand.onPrimary`, `radius.small`, sentence case. `SecondaryButton`: 1 px `color.brand.primary` border, brand text, transparent fill. One primary button per page region (F-050 `single-primary.ts` unchanged).
- `ViewToggle` (grid and list): the **existing** `apps/web/src/shared/records/ViewToggle.tsx`, restyled; no second component is built. Two joined icon buttons (`list` for table, `grid` for cards), the selected one filled brand with `aria-pressed="true"`. It keeps its accessible names ("Table", "Cards"), its group name ("View"), its test ids (`view-toggle`, `view-words`) and its words ("Showing as a table", "Showing as cards"), which may be visually hidden. This overrides the names "Card view" and "Table view" of the earlier text (tasks feedback 1, B1). Every list that uses it gets the new look.
- Inputs: 1 px `component.input.border`, `radius.small`, label above in `component.type.label.*`.
- `StatusChip`: rounded (`radius.pill`), a word, tint from `color.status.*`.
- Tabs: sentence case, the current tab in brand colour with a 3 px bottom bar (not colour alone).

### 4.6 Sign-in (FR-037)
On the canvas, a centred `Card` (`data-testid="sign-in-card"`) holding the `ProductMark`, the existing `h1` "Stakeholder Relationship Intelligence Hub", the sentence "One trusted place to manage your stakeholder relationships." and the existing button "Sign in with your organisation account". Every sign-in message state is drawn inside the same card in the existing `SignInMessage`, with the same words. There is no sidebar or header on this page.

## 5. Home, "My work" (FR-039 to FR-042, FR-055)

- `Page` with title = the greeting (data-model §2.4). No summary line in this build (A-06).
- **Tiles**: `data-testid="home-tile-<tileKey>"`, each a link `Card` (no kind) with a round `SectionTitle`-style badge above the label, in the order "Log an interaction", "Prepare a briefing", "Check commitments", "Find a stakeholder", four columns at 1200 CSS pixels and wider, two columns under. Shown by the rule in data-model §2.3; a tile not shown is absent and leaves no empty box. The hero button (P-04) follows the `log-an-interaction` rule and sits in the page `actions`.
- **Left column**: `Card` "Due soon" (badge `commitments`), `Card` "Recent changes" (badge `refresh`; items as kind-strip cards two by two), `Card` "To confirm" (badge `question`), `Card` "Needs attention" (badge `issues`).
- **Right column**: `Card` "Open risks" (badge `risks`; a 5 by 5 grid with the caption "Likelihood across, consequence up", F-023 CR-F023-06), `Card` "Stakeholders by organisation type" (badge `chart`; donut) and `Card` "Organisations by type" (badge `organisations`; donut).
- **Empty states** (the same card, a dashed hairline box with one sentence, no count, no record, no link):
  - Due soon: "Commitments due in the next 7 days will appear here."
  - Recent changes: "Interactions, commitments, issues and risks that change will appear here."
  - To confirm: "Meetings and emails the hub captures for you to confirm will appear here."
  - Needs attention: "Overdue items and records due for review will appear here."
  - Open risks: "Risks you may open will be counted here by how likely and how serious they are."
  - Donut with total 0: "There are no records you can open to show here."
- **Donut over the count cap** (§6.2, `count_limit_reached`): each chart card shows "There are too many records to chart here." with the link "Open the stakeholder list" (`/stakeholders`) or "Open the organisation list" (`/organisations`). No total, group or partial number.
- **Open risks grid** (as changed by F-023 CR-F023-06): each of the 25 cells shows its count and its band word and, in words for screen readers, "Likelihood <l>, consequence <c>: <n> risks, <band>" (or "1 risk", "No risks"). The cell uses the status-chip ink and tint tokens of the band's colour, or the card surface when it has no band. Below the grid is the link "Open the risk register". The card carries counts only, so no trust facts. A reply with no counted risk draws the empty state.
- **Donuts**: an SVG ring built from the F-050 chart palette, a legend in words ("<type name> <n>, <p>%"), the "Total <n>", and a visually hidden table with the same numbers. A group with count 0 is left out of the ring and kept in the legend. At most 8 groups are drawn; further groups are summed as "Other types".
- **Help line** (`data-testid="home-help"`): "New here? Press Ctrl K to find a page or create a record. Ask your hub administrator if you can't see something you need." One line, no card, below the columns.
- The text "There is nothing on your Home page yet" appears nowhere.

### 5.1 Home card registry (FR-041; ADR-F051-01; CR-F051-03)
`registerHomeCard({ row, id, load }) => () => void`. `row` is one of `due-soon`, `recent-changes`, `to-confirm`, `needs-attention`, `open-risks`; `id` matches `[a-z0-9-]{1,60}`; anything else throws at registration. Home calls `load()` once per visit, after the page is drawn; while it waits the card shows F-050 `Skeleton` rows. Items per row are in data-model §2.2. Rules:
- An item whose `href` is not a same-origin path beginning with `/` is dropped (T-51-03). Titles over 200 characters are shortened with `TruncatedText`. At most 5 items per row are drawn.
- **Trust facts come from the read**: `trust` is a `TrustFacts` object taken from the door's reply as returned (ADR-F050-02). An item with no `trust` is dropped. The strip is drawn exactly as returned.
- **Refused read (403 or 404)**: that registration draws nothing and no text; if no registration of the row has an item, the row shows its empty state. No message names or hints at a record.
- **Unavailable read (429, 503 or a network failure)**: the row shows F-013's general problem message for the problem type, in that row only, naming no record; the other rows are unaffected.
- A `load()` that returns `[]` draws nothing for that registration.

## 6. Doors used

### 6.1 Existing doors: none new for registrations
Each registering feature calls its own existing door, as the signed-in user, with the token and `X-Request-Id`. F-051 adds no operation for them.

### 6.2 Count read (new): `GET /api/v1/register/summary/by-organisation-type` (FR-041; ADR-F051-03; CR-F051-04)

**Why a new door**: the existing list door `GET /api/v1/register/stakeholders` (F-014) returns at most 100 cards a page, and a card carries `organisation` as `{ id, name }` and `organisationStatus`, not the organisation's type. Counting by type through it would mean paging every record and reading each organisation: unbounded (FE-12) and an extra read per card. No other door returns the type. The new door counts on the server, as the user.

- **Method**: GET. **Input**: none. No query parameter, no body. An unknown query parameter is refused 400 as the other register doors refuse it (F-014 `BadRequest`).
- **Authentication**: bearer token of the signed-in user (F-004); the BFF runs the count as that user through CON-08. No service identity.
- **Access rule**: the same as `listStakeholders` (F-014 FR-002, FR-017; `x-srih-access-probe: records-interface`): a record counts only if the user may open it; archived records are left out (as the list's default); the one decision, masking and fail-closed logging of F-006. A user who may open the register but no record gets `200` with totals of 0.
- **Success `200`**: headers `X-Request-Id`, `Cache-Control: no-store`. Body `OrganisationTypeCounts`:

```text
{
  "stakeholders":  { "total": <int 0..1000000>, "groups": [ { "organisationType": { "id": <uuid>, "name": <string, max 200> } | null, "count": <int 0..1000000> } ] },
  "organisations": { "total": <int>,            "groups": [ same shape ] }
}
```
`groups` holds at most 50 items (the size of the organisation-type reference list, F-014 `reference-values`), sorted by count then name; `organisationType: null` means "no type set" and is shown as "No type set". The sum of `count` in a list equals its `total`. **No other property is allowed** (`additionalProperties: false` at every level). It holds no name, id or field of any record.
- **`401`** `not_signed_in`: F-010's sign-in flow. **`403`** `not_allowed`: the user's roles may not open the register; Home shows the two charts' empty state with no text hinting why. **`429`** `throttled` with `Retry-After` of 1 to 60 seconds under the backend's per-client limit (F-004), no automatic retry; Home shows F-013's general message in those two cards. **`503`** `unavailable` or `log_unavailable`: the same general message; nothing is shown.
- **Error body**: the F-006 problem object (`type`, `title`, `status`, `requestId`), no undeclared property.
- **Rate**: one call per Home visit (two charts, one reply).
- **Bound** (DEC-F051-14, decided; ADR-F051-03): a capped page walk over the list door's own read, as the user, in pages of 100. The cap is the setting `register.countRecordCap`, rows per kind, 1 to 5,000; absent or invalid means 5,000. A kind with more rows than the cap gives **`503`** with type `urn:srih:problem:count_limit_reached` and no count.

## 7. What the screenshot review must see (FR-044; replaces the first plan's V1 to V9)

For every screen the coordinator checks, against `design/target.html`: **S** the full-height brand sidebar with white text, an icon beside every item, the mark and name on top, groups, and the darker band with a light left bar on the current item; **H** the white header with the amber line, the large brand-colour title, the quiet simulated tag above it, the search box and the avatar; **C** the grey canvas and white cards with radius and soft shadow; **B** a round badge on every card title; **K** coloured strips with icon and word on cards for a kind of item; **T** sentence-case controls, filled primary and outlined secondary buttons, joined icon toggles, hairline inputs, rounded status chips; **F** the system font. For Home, panel 1 additionally: the greeting, the tiles, the left and right columns, the empty states, the risk grid and the two donuts. A screen that does not show a listed item is rejected. There is no pixel threshold.

Note (F-052, CR-F052-02): the items above are F-051's record. Later screens are reviewed against `specs/052-theme-version-3-light/design/target.html` and `theme-v3-ui.md` §7 (items T1 to T8).

## 8. Style guide, "Use the theme" (FR-058)

One section is added to F-050's page: "Use the theme". It shows, with pack sample data (`style-guide-sample.json`, `theme` block), `Page`, `Card` (with and without title, and with each of the four kinds), `SectionTitle`, the sidebar item, the buttons, the toggle, the chip, and a donut, each in light, dark and contrast and both densities. Its text states: "Every screen is a Page made of Cards. Give every card a title and an icon. Use a kind for cards about an interaction, a commitment, an issue or a risk. Write no colour, size or radius: use tokens." The page rules are F-050's.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | revised after plan feedback 1 | recorded in the G3 pack |
| `specs/051-design-system-families-for/design/target.html` | design target | `e8b004dd6bbc` |
| `specs/051-design-system-families-for/review/plan-feedback-1.md` | Plan feedback 1 | `5f57798b88f6` |
| `specs/050-design-system-and-modern/contracts/design-system-ui.md` | F-050 | `da6be9776590` |
| `specs/010-web-app-shell/contracts/shell-ui.md` | F-010 | `dc56315f67fa` |
| `specs/013-record-screens-framework/contracts/building-blocks-ui.md` | F-013 | `080c4e2ff05f` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | F-014 | recorded in the G3 pack |
| `packages/design-tokens/tokens.ts` | as merged | `a601766fd4d1` |
| `governance/baseline/functional-spec.md` | v1.5 (§9.3, §9.4 S1, §9.6, §9.7) | `40af607252ed` |
