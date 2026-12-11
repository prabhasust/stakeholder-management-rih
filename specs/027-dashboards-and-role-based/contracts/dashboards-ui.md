# Dashboards and personal views — screens, states and words (F-027)

**Ready for review (G3).** Source: FR-001 to FR-009, FR-017, FR-020 to FR-028, FR-048, FR-049; FS §9.3 to §9.7 @ FS v1.5;
NFR-UX-01, NFR-UX-03 to NFR-UX-07; G2 carry-in 4; constitution P21. Identifiers as `data-model.md`; routes as
`reports-bff.openapi.yaml`. Every screen composes the shared components of `design/design-system.md` §8 (and the existing
`CountTiles`, `TrendChart` and `StatusBar` in `apps/web/src/shared/records/`) in theme v3 with §0.5 to §0.9; no part is
restyled inside the feature and no new visual pattern is added (§13 rules 2 and 3). Tokens only.

## 1. Where it lives

- Navigation: Insight → **Dashboards** (`/dashboards`), shown to the six business roles only (CR-F027-04; profile
  **Observed** `simulated-local.json:143`). The route opens the landing view (`DashboardsAccess.landingView`);
  `/dashboards/<view>` opens a view directly. A view the user does not open shows the shared "not allowed" page
  (`ErrorState`, "You do not have access to this."), never the view's frame.
- The page is a lazy chunk registered with `registerFeaturePage("dashboards", …)` (first-load budget).

## 2. Dashboards page layout (§4 page, §10 two-column)

| Order | Part | Component | Content |
|---|---|---|---|
| 1 | Header | `Page` | Title "Dashboards"; subtitle by view: Executive "The state of our government relationships", Board "What the board needs to see", Engager "Your work with government stakeholders"; controls on the right: **Export** (`SecondaryButton` opening a menu: Excel, Word, PowerPoint) when `mayExport`; **Produce board pack** (`PrimaryButton`, the one primary) on the Board view when `mayProduceBoardPack` |
| 2 | View tabs | `Tabs` | Executive, Board, Engager — only the user's views, in that order; arrow keys move, Enter opens |
| 3 | Filters | `Toolbar` with `FilterSelect` (Role, Topic, Organisation), `FilterPills` (Owner: **Me** / **Everyone**), `Select` (period: Last 12 months, This quarter, Last quarter, Custom) and two `DateField`s when Custom | choices only from `filterChoices` |
| 4 | Filter statement | text line + **Clear filters** (`GhostButton`) | `filters.statement` (data-model 2.5) |
| 5 | Notes | muted line(s) | refresh line (§4); "Restricted records are not included in reports" (always, same words for every viewer); "Simulated data" by the shell's `SimulatedPill`/`SimulatedDataMarker` in simulated mode |
| 6 | Headline counts | `CountTiles` (`KpiStrip` look) | Organisations engaged; Open risks; Confirmed interactions; Outstanding commitments — each the total of its area |
| 7 | Left column (≈ 60%) | `Card` "Key relationships" with `DataTable` | columns Organisation, Stakeholders, Interactions, Outstanding commitments; each number is a button that opens its drill-through |
| 7 | Left column | `Card` "Engagement activity" with `TrendChart` | confirmed interactions per month; **Show as table** toggle gives the table twin (Month, Interactions) |
| 8 | Right column (≈ 40%) | `Card` "Current risks" with `StatusBar` per band | each bar labelled with the band name and its count; "No band set" bar when the matrix setting is missing |
| 8 | Right column | `Card` "Outstanding commitments" with `StatusBar` per state | Open, In progress, Overdue |
| 8 | Right column (Executive, Board) | `Card` "Escalated risks" with `ListRow`s | title, `StatusPill` for the level (ELT / Board, with icon and word), "Escalated by: Risk owner" or "Escalated by: Strategy and Engagement lead", date; the row opens the risk page |
| — | Executive only | (no part) | the "Needs attention" place stays empty and is not shown until F-025 fills it (FR-009) |

Under 1200 px the two columns become one, in the order above.

## 3. Drill-through

Selecting a figure (a number, a bar, a month point, a tile) opens a `DetailPanel` titled with the figure's label and
count ("Overdue · 7"), holding a `DataTable` of `FigureRowsPage.rows` (Label, Detail, Open) paged 25 a page with the shared
pager, and the restricted note at its foot. A row with `link` is a link to that page; a row without one has no link.
Stakeholder rows read "Stakeholder · <organisation name>" — never a person's name. The panel is a 440 px overlay at
768 to 1199 px and a full-screen sheet with a back button under 768 px (§4). Escape closes it and returns focus to the
figure.

## 4. States and words

| State | What is shown |
|---|---|
| Loading | `Skeleton` cards in the layout's places; the tabs and filters stay usable |
| With data | §2 |
| Empty (the viewer may see no row) | each area's `EmptyState`: "Nothing to show here yet." with no action; nothing about rows the viewer may not see |
| No match (filters) | each area's `EmptyState`: "No records match these filters." with **Clear filters** (FS §9.5: one sentence, one action) |
| Refresh line | "Figures last refreshed 27 Nov 2026, 9:05 am" (FS §9.6 form, Canberra time); when `lastRefreshAt` is null: "Refresh time not available" |
| Refresh failed | the refresh line plus `Callout` (attention): "Figures may be out of date: the last refresh failed." |
| `not_allowed` | `ErrorState`: "You do not have access to this." |
| `throttled` | `ErrorState`: "Dashboards are busy right now. Try again in <n> seconds." with **Try again** enabled after <n> seconds |
| `timeout` | `ErrorState`: "Dashboards took too long to load. Try again." with **Try again** |
| `unavailable` | `ErrorState`: "Dashboards are not available right now. The rest of the hub still works." with **Try again** |
| `bad_data` | `ErrorState`: "Dashboards could not be shown because the report data was not as expected. Tell the hub administrator." |
| `bad_data` from "Me" | `ErrorState`: "Too many of your records to filter by Me. Clear the owner filter." with **Clear filters** |
| `log_unavailable` | F-013's words for `log_unavailable` |
| Export in progress | the Export button shows a busy state; a second press is ignored (the request carries one `Idempotency-Key`) |
| Export failed | the same words as the view's state for that outcome, in a `Callout`; nothing is downloaded |

No error state shows any figure: a view is shown whole or not at all (FR-026).

## 5. Personal views (list screens; CR-F027-05)

- **Views menu** in the list's filter bar (`ListFilterBar`), in F-050 FR-031's place: a `Select`-style menu "Views" listing
  the user's own views by name, then **Save current filters…**, and for the chosen view **Rename…** and **Delete**. It is
  shown only on a list that passes a `listId`; it is not shown to the hub administrator, compliance reviewer or support
  administrator (no right, DEC-F027-15).
- **Save dialog** (§12.4 form pattern): fields "Name" (required, up to 80 characters) and "Chart" (`SelectField`: None, or
  one column the list shows); footer **Cancel** then **Save**. Errors under the field: "Enter a name." / "You already have
  a view with this name on this list."
- **Delete** asks "Delete the view '<name>'? This cannot be undone." with **Cancel** and **Delete**.
- **Reopened with removed values**: `Callout` (info): "Some saved filter values are no longer available".
- **Chart** in the list's `charts` slot: a `Card` titled "<column> — <total> rows" with one `StatusBar` per value (label
  and count) and **Show as table** for the table twin (Value, Rows). More than 1,000 rows: no bars, the words "Too many
  rows to chart. Narrow the filters." Loading: `Skeleton`.
- A list whose own page was removed: the view stays in the menu with "This list is no longer available" and can be
  deleted.

## 6. Accessibility and layout (FR-025; NFR-UX-01, NFR-UX-03 to NFR-UX-06)

- WCAG 2.1 AA; text contrast ≥ 4.5:1, large text and interface parts ≥ 3:1 (F-050's contrast report covers the chart
  tokens against the card).
- Every action by keyboard, with the visible focus ring; tab order: tabs, filters, statement, controls, tiles, cards left
  to right then down; each figure is a button whose accessible name says the label and number ("Overdue, 7 commitments,
  open the rows").
- No chart uses colour as its only signal: every bar and point has its label and number; every chart offers its table
  twin.
- `TrendChart` points and `StatusBar`s are reachable by keyboard; the table twin is the screen-reader path.
- Widths (FS §9.7): desktop ≥ 1200 px two columns; tablet 768 to 1199 px one column, icon sidebar; phone < 768 px one
  column, filters in a "Filters" sheet, drill-through full screen.
- Live region announces "Dashboard updated" after a filter change and the error words when a state changes.

## 7. Pictures for P21 (captured before G5)

Viewports 1440 × 900 and 390 × 844 (sanity pass 1024 × 768); light theme for every state, and dark and contrast for the
"with data" state of each view and for the personal-views menu with a chart.

| # | Screen and state |
|---|---|
| 1 to 3 | Executive, Board, Engager: with data |
| 4 to 6 | each view: loading |
| 7 | a view: empty (a viewer with no rows) |
| 8 | a view: no match |
| 9 to 13 | a view: each error state (`not_allowed`, `throttled`, `timeout`, `unavailable`, `bad_data`) |
| 14 | refresh failed |
| 15 | drill-through open (and paged) |
| 16 | export menu open; board pack button on Board |
| 17 | keyboard focus on a figure |
| 18 | personal views menu open |
| 19 | save dialog (with an error) |
| 20 | a list with its chart |
| 21 | "Too many rows to chart. Narrow the filters." |
| 22 | "Some saved filter values are no longer available" |

The coordinator compares each picture with `design/design-system.md` and the theme target; each difference is fixed or
recorded as a decision (P21, §11).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `design/design-system.md` | theme v3 (0.9) | `6f085aed772e` |
| `specs/027-dashboards-and-role-based/data-model.md` | this stage | not hashed (changing in this stage) |
| `apps/web/src/shared/records/RecordList.tsx`, `CountTiles.tsx`, `TrendChart.tsx`, `StatusBar.tsx` | this branch | not hashed (read for names) |
