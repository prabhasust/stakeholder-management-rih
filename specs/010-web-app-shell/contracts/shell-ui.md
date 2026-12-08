# UI contract: Web App Shell (F-010)

The shell's public surface for people, screen readers, later features and tests. Identifiers match
[data-model.md](../data-model.md). Text of every message: data-model.md section 4. Labels: **Proposal** until G3.

## 1. Addresses

| Address | Shows | Rule |
|---|---|---|
| `/` | Home (`ShellPageKind` `home`). Its `<h1>` is a greeting by the time in Canberra; the breadcrumb and tab title say "Home" (F-051 CR-F051-02) | Every hub role |
| `/<itemKey>` for the other 14 catalogue items | `not_ready_yet` if allowed and `built: false`; `refused` if not allowed | data-model.md 1.2, 2.2 |
| `/<itemKey>/<anything>` | `refused` if the item is not allowed; otherwise `not_found` | Same text whatever follows the item path (FR-030, FR-013) |
| Any other path | `not_found` inside the shell | FR-013 |
| `?host=teams&theme=<default\|dark\|contrast>&page=<itemKey>` on any address | Teams mode, theme and (if `page` names a catalogue item) that item's page | Values outside these lists are ignored; `page` is never used as a path (R-09) |

Rules: no record data, personal data or token in any address (FE-17). Moving between pages uses
`history.pushState`; Back and Forward work (Story 1 scenario 2). The static host serves `index.html` for every
path (Vite dev server now; F-011 hosted).

## 2. Regions and elements

| Region | Element | Accessible name | `data-testid` |
|---|---|---|---|
| Skip link (first in tab order) | `<a href="#main-content">` | "Skip to main content" | `skip-link` |
| Header (browser only) | `<header>` | (banner) | `shell-header` |
| Sidebar (F-051 CR-F051-02) | a full-height brand column holding the product mark and app name (browser only), the left navigation and the user block | — | — |
| Product mark, at the top of the sidebar | token-built mark, `role="img"`; `shell.logo.path` stays in the profile and is not drawn | `shell.logo.altText` | `shell-logo` |
| App name, beside the mark | text, with the line "Relationship intelligence" | `shell.appName` | `shell-app-name` |
| Breadcrumb (Header) | "Workspace / {page title}" | — | `header-breadcrumb` |
| Search box (Header) | `<button>` that opens the command palette; under 768 px an icon button | "Search people, records and topics" | `header-search` |
| Status strip | `<div role="status">`, inside the Header; on its own at the top of F-004's sign-in pages and in Teams mode | "Environment" | `status-strip` |
| SIMULATED DATA marker | text inside the status strip, with an icon whose text name is "Simulated" | "SIMULATED DATA" | `simulated-data-marker` |
| Connector status place | empty element, reserved width; nothing is shown in F-010 (FR-031) | none (hidden from screen readers) | `connector-status-place` |
| Header control places | Ask and capture inbox count are drawn only when a feature has registered a control (`header-controls.ts`, F-051), else empty and `aria-hidden`; notifications stays an empty reserved place (FR-009) | the control's own | `header-place-<name>` |
| User menu button | `<button aria-haspopup="menu" aria-expanded>` showing the initials avatar, no photo; the sidebar has a second one with the name and first role | "User menu, {displayName}"; sidebar: "Your account, {displayName}, {first role}" | `user-menu-button`, `sidebar-user-button` |
| User menu | `role="menu"` | display name, each role as its FS §2.2 label (from the role identifier) as text, **Sign out** (`role="menuitem"`) | `user-menu`, `user-menu-role`, `sign-out` |
| Left navigation | `<nav aria-label="Main">` with one `<h2>` per group, each holding a disclosure button (`aria-expanded`), and a list of links, each with an outline icon. Closed groups are kept for the session in `srih.navGroups` (catalogue group keys only; cleared at sign-out) | group and item titles | `shell-navigation`, `nav-group-<groupKey>`, `nav-item-<itemKey>` |
| Current item | the link has `aria-current="page"`, medium weight (500), the pale current tint and the warm left bar (F-052 FR-005) | item title | as above |
| Collapse control (≥ 1200 px) | `<button aria-expanded>` | "Collapse menu" / "Expand menu" | `nav-collapse` |
| Page area | `<main id="main-content" tabindex="-1">` | — | `page-area` |
| Page title | `<h1>` (the one main heading), focused on page change | item title | `page-title` |
| Role filter chip place | empty `<div>`, `aria-hidden` when empty (FR-003; F-015 fills it) | none | `role-filter-place` |
| Empty state / error message | `<p>` plus one link or button naming the action | — | `empty-state`, `page-message`, `message-action` |
| Footer | `<footer>` | (contentinfo) | `shell-footer` |
| Footer items | Help (text only with the "Placeholder" label while its status is `placeholder`; a link with `target="_blank"` and `rel="noopener noreferrer"` when `client_value`), support contact text, **Privacy notice** button, version (web setting `buildVersion`, from the build's `SRIH_BUILD_VERSION`, default `local`), Acknowledgement of Country | — | `footer-help`, `footer-support`, `footer-privacy`, `footer-version`, `footer-acknowledgement` |
| Placeholder label | the word "Placeholder" beside a value whose status is `placeholder` | — | `placeholder-label` |
| Privacy notice | native `<dialog>` (modal), heading "Privacy notice", **I understand** | — | `privacy-notice`, `privacy-notice-accept` |
| Phone bottom bar (< 768 px) | `<nav aria-label="Quick">` with **Home** and **More**; on Home the Home item has `aria-current="page"` and the current look (F-052 FR-005, FR-012). Words and order unchanged | — | `bottom-bar`, `bottom-bar-home`, `bottom-bar-more` |
| More panel | native `<dialog>` holding the same navigation as the left navigation | "Menu" | `more-panel` |
| Command palette | native `<dialog>` with a `role="combobox"` text box and a `role="listbox"` of allowed pages | "Go to a page" | `command-palette`, `command-palette-option` |
| Hub unavailable | replaces the whole shell; `<main>` with the message and **Try again** | — | `hub-unavailable` |

Browser tab title: "{page title} – {appName}". Every element uses native HTML first (FE-27).

Home and sign-in (F-051 CR-F051-02): Home holds the stat strip, shortcut tiles (`home-tiles`, `home-tile-<key>`), cards
as named regions and the help line (`home-help`); it no longer has an `empty-state`. Sign-in is one centred card
(`sign-in-card`) with the product mark, name, one sentence of purpose, any message and the one button.

## 3. Keyboard

| Key | Where | Effect |
|---|---|---|
| Tab / Shift+Tab | anywhere | Skip link, Header controls, navigation, page area, footer, in that order; never trapped except inside an open modal `<dialog>`, which Escape closes |
| Enter / Space | user menu button | Opens the menu; focus moves to the first item |
| Arrow Up / Down | user menu, palette list | Moves between items |
| Escape | user menu, More panel, palette, privacy notice | Closes it (the privacy notice records the mark only on **I understand**); focus returns to the control that opened it |
| Ctrl+K | any page with the shell shown | Opens the command palette (the browser's default is prevented) |

## 4. Widths and media

| Width (CSS px) | Navigation |
|---|---|
| ≥ 1200 | Full left navigation with group and item names; collapse control kept for the session |
| 768–1199 | Icons only; each link keeps its accessible name and shows a visible label on focus or hover |
| < 768 | Bottom bar (Home, More; Capture, Ask and Search places reserved, FR-009) |
| 320, or 200% zoom | No loss of content or function; no sideways scrolling |
| Print | Status strip with the marker printed at the top; navigation not printed |

A long display name is shortened with an ellipsis; the full name stays in the accessible name and shows on
focus or hover (Story 5 scenario 5).

## 5. Themes

`default` (light), `dark`, `contrast`: the matching design-token value set is applied as CSS custom
properties. With the operating system's forced-colours mode on, system colours are used and no colour is the
only signal (FR-021).

## 6. What later features add

A later feature (a) sets its catalogue item's `built: true` and supplies its page component, (b) fills a
reserved Header place or bottom-bar place by switching on its control, (c) fills the role filter place (F-015)
or the connector status place. None changes the frame.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/spec.md` | G2-approved | `f8d8e959c8ae` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
