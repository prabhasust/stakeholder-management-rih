# Contract — relationship screens (UI)

**Status**: Proposal for G3. Source: FR-005, FR-007, FR-011 to FR-018, FR-020, FR-022, FR-024, NFR-002; FS 9.2 to 9.7
@ Functional Specification v1.5; design reference §1.2, §1.6, §2, §5; `design/design-system.md` (version 3, theme
version 3) §0, §8 to §10, §12.1, §13; G2 approval note 5. Message wording is **Proposal** (DEC-F025-09), confirmed
with G3.

## UI-01 Building blocks: the shared design foundation (FR-024; G2 note 5)

Every F-025 screen **composes the shared parts of `design/design-system.md`** in theme version 3 with the owner
palette (§0.5 to §0.9). No screen restyles a shared part, and F-025 invents no local styling. Tokens are the only
source of colour, size and spacing (F-050's lint).

| Screen or part | Shared pattern | Shared parts (existing, **Observed**) |
|---|---|---|
| Every screen | §8 components; §13 rules | `apps/web/src/shared/components/` (`StatusPill`, `StatusChip`, `Card`, `EmptyState`, `ErrorState`, `Skeleton`), `shared/theme-components/` (`Page`, `Toolbar`, `FilterSelect`, `FilterPills`, `ListRow`, `DetailPanel`, `EmptyNote`) |
| Priority list, needs-attention list, heat-map cell list | §9 list pattern | `shared/records/RecordList`, `ListRow` |
| Person and organisation pages (pill, header fact, sections) | §12.1 record-page pattern | F-014's pages, changed by CR-F025-03; `shared/records/TrendChart` for the trend (inline SVG with a table) |
| Home "Needs your attention" row | §10 | F-051 `registerHomeCard`, row `needs-attention` (CR-F025-04 adds `reasonWords`) |
| Priority map (scatter) | **new pattern**, proposed to §1.6-based text by CR-F025-06 | F-025 `PriorityMap.tsx` (inline SVG of buttons), `PriorityMapTable.tsx` |
| Heat map (count grid) | **new pattern**, proposed by CR-F025-06 (behaves as F-023's matrix grid) | F-025 `HeatMapGrid.tsx`, `HeatMapTable.tsx` |
| Relationship status everywhere | §6, §12.1 status pill | `RELATIONSHIP_STATUS_TONES` in `shared/components/status-tones.ts` (CR-F025-06 part B), tones `good`, `steady`, `cooling`, `risk` |

The scatter and heat grid are not in `design/design-system.md` (**Observed**: no map or heat text). §13 says a new
pattern is added to that file first; CR-F025-06 proposes both for the product owner **before the tasks are approved**
(OI-F025-04). Until then, F-025 names them here and builds nothing beyond this description.

## UI-02 Screens

| Screen | Path | Door(s) | Notes |
|---|---|---|---|
| Priority list | `/priority-map` (default view "List") | `listPriority` | heading "Priority list (n)" = `total`; columns: position ("1", "2", …), name with type icon and word (Person / Organisation), organisation, relationship status pill, primary owner, latest assessment date; **never a score**; filters (§9 filter bar): owner (F-014 `OwnerPicker`), role, organisation, relationship status; filters stated in words; `complete: false` → M-10; `settingsReady: false` → M-12; `assessmentAccess: false` → M-07 and nothing else |
| Priority map | `/priority-map?view=map` | `getPriorityMap` | scatter, interest across (1 to 5, "Interest" axis label with the words 1 "Low" … 5 "High" as numbers on the axis), power up (1 to 5); one button per point at its place; size in five steps by `urgencyStep`; legend in words ("Urgency 1" to "Urgency 5"); each point carries the status marker (icon and word) of its first member and "and N more" when shared; the point's accessible name: "<name>, power 4, interest 5, urgency 3, Relationship status Cooling" or "3 stakeholders at power 4, interest 5"; selecting a single point opens the stakeholder's page; selecting a shared point opens a `DetailPanel` listing its members (each a link), and with more than 20 a link to the list filtered by power and interest; arrow keys move between points in priority order, visible focus; "Show as a table" → `PriorityMapTable` (sortable: name, power, interest, urgency, relationship status); under 768 px the table is shown first; same filters as the list; heading "Priority map (n)" = `total` |
| Heat map | `/priority-map/heat-map` | `getHeatMap`, `listHeatMapCell` | one row per organisation (name), five columns Strong, Steady, Cooling, At risk, Not assessed (column heads with icon and word); each cell a button with the count in words ("1 person", "3 people", "No people") and its column word in the accessible name; colour per UI-04; choosing a cell lists its people (`listHeatMapCell`) in a `DetailPanel`, each a link; arrow keys move between cells, every cell (empty too) is focusable; "Show as a table"; under 768 px the table is shown first; filters: role, owner |
| Needs attention | `/priority-map/needs-attention` | `listNeedsAttention` | heading "Needs attention (n)"; rows: name with type, reasons in words ("Relationship status At risk", "No interaction for 74 days"), "You own this" marker for owned; owned first; empty → M-11; `settingsReady: false` → M-12 |
| Person and organisation page parts | `/register/people/{id}`, `/register/organisations/{id}` | `getStakeholderAssessments` | roles line, far right: pill "Owner-assessed: Cooling" with icon (`not-assessed` → "Not assessed"; masked → "Hidden" with lock); organisation header facts: relationship owner, relationship status, last interaction (design reference §5 without "Priority", Q3); Summary tab sections: "Latest assessment" (status, sentiment with icon and word, power, proximity, interest, urgency as "4 of 5", comment, "Assessed by <name> on 27 Nov 2026"), trend ("Relationship status over time", `TrendChart`, scale Strong at top to At risk at bottom, each point labelled with its word, with its table), "Assessment history" (newest first, each entry date, who, values); "Record an assessment" action shown only when `canRecord`; no assessment → M-05; masked → M-06 in each section; one point → M-08; `historyComplete: false` → M-13 |
| Assessment form | dialog from the page action | `recordAssessment` | one column under 768 px; reminder M-01 at the top (FR-005); relationship status as four choices with icon and word (required); sentiment as three choices with icon and word plus "Not recorded" (optional); power, proximity, interest, urgency each as 1 to 5 choices with words "1 (low)" … "5 (high)" (required); comment (optional, counter "n of 4,000"); never a score, assessed-by or date input; Save sends one `Idempotency-Key` per open dialog (kept across retries) |
| Stakeholder list (F-014, CR-F025-03) | `/register` | `listStakeholders` | each card and row: relationship status chip (icon and word; "Not assessed"; "Hidden" with lock for a non-holder); status filter offers Strong, Steady, Cooling, At risk, Not assessed for a holder and is not shown to a non-holder |
| Home row (F-051, CR-F025-04) | `/` | `listNeedsAttention?pageSize=5` | "Needs your attention": up to 5 items, owned first, each with its reason words and a link; "See all" → `/priority-map/needs-attention`; none → F-051's empty state with no count |

Navigation: "Priority map" under Relationships (`/priority-map`) becomes built (CR-F025-05); the page shows three view
tabs: "List", "Map", "Heat map", and a link "Needs attention".

## UI-03 Words (FR-020)

- "Relationship status" is the only name of the status; the word "rating" is never shown; no score, grade or tier is
  shown beside a person, an organisation or a relationship. Power, proximity, interest and urgency appear as 1-to-5
  values only in the form, the latest assessment and history sections, the map's axes and sizes, and the map's table.
- Status, sentiment and "Hidden" each with an icon and a word; never colour or emoji alone.
- Dates like "27 Nov 2026" in Canberra time. The word "scope" is never shown.

## UI-04 Colour (FR-013, FR-024; NFR-002)

| Part | Colour |
|---|---|
| Status pill, chip, map marker, heat cell with count ≥ 1 | `RELATIONSHIP_STATUS_TONES`: Strong `color.status.good`, Steady `color.status.steady`, Cooling `color.status.cooling`, At risk `color.status.risk` |
| Heat cell with count 0; every "Not assessed" cell; "Not assessed" and "Hidden" pills | `component.card.background`, `component.card.border` |
| Map points' fill (not a status) | chart palette of F-050 FR-010 (`color.chart.category.1`) |

Text on every coloured cell and marker meets 4.5:1 (3:1 for large text and parts) in the light, dark and contrast
themes (TS-29).

## UI-05 States each screen shows (P21 picture list)

| Screen | States |
|---|---|
| Priority list | loaded; empty (M-09); filtered; `complete: false`; no access (M-07); settings missing (M-12); error (F-013) |
| Priority map | loaded; shared point opened; table twin; no access; settings missing; error |
| Heat map | loaded; cell opened; table twin; no access; error |
| Needs attention | loaded (holder); loaded (non-holder, no-contact only); empty (M-11); settings missing; error |
| Person page parts | assessed; not assessed with action; not assessed without action; masked (M-06); one point (M-08); error |
| Organisation page parts | assessed with header fact; masked |
| Assessment form | empty; field errors (M-03); refused (M-02); busy (F-013 throttled, input kept) |
| Stakeholder list | holder chips and filter; non-holder "Hidden" chips, no filter |
| Home row | items; empty |

## UI-06 Messages (each says what happened and what to do next; FR-022)

| ID | When | Words |
|---|---|---|
| M-01 | form reminder (FR-005; BRU-14) | "Assessments and sentiment about individuals must be professional and factual. Write only what you would be comfortable for the person to read." |
| M-02 | `assessment_not_allowed` | "Only a current relationship owner of this stakeholder can record an assessment. Nothing was saved." |
| M-03 | `out_of_range`, `not_on_scale`, `required`, `too_long` | per field: "Choose a relationship status." / "Choose a number from 1 to 5 for power." / "The comment can be at most 4,000 characters." Nothing was saved; your entries are kept. |
| M-04 | `assessments_are_kept` | "Assessments are kept as they were saved. To record a change, add a new assessment." |
| M-05 | not assessed | "This stakeholder has not been assessed yet." (+ "Record an assessment" when `canRecord`) |
| M-06 | masked section | "You do not have access to relationship assessments." |
| M-07 | list, map or heat map without access | "The priority list, map and heat map need access to relationship assessments. Ask your S&E lead if your work needs it." |
| M-08 | one trend point | "More assessments are needed to show a trend." |
| M-09 | list or map with no match | "No assessed stakeholders match these filters. Clear a filter to see more." |
| M-10 | `complete: false` | "Only the first 1,000 records were read, so this may be missing some. Narrow the filters to see the rest." |
| M-11 | needs attention empty | "Nobody needs attention right now." |
| M-12 | `settingsReady: false` | "This view needs a setting the hub administrator has not set yet. Ask the hub administrator to set it." |
| M-13 | `historyComplete: false` | "Only the latest 200 assessments are shown." |
| M-14 | `stakeholder_archived` | "This stakeholder is archived, so no new assessment can be recorded." |
| — | store and log failures (`throttled`, `unavailable`, `log_unavailable`, `outcome_unknown`), 404 | F-013's `problem-messages.ts` words, reused unchanged |
| — | saved | "Assessment saved." |

## Sources used

As `plan.md` "Sources used".

## As built (T094)

Built as UI-01 to UI-06 describe. Differences: the heat map colours a cell with people by the status-pill class of its column; the history table scrolls inside its own region on a phone; the needs-attention page counts what it lists. Pictures: evidence/screenshots/; differences found in review: evidence/defects.md.
