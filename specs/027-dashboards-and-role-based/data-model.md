# Data model: Dashboards and role-based reporting (F-027)

**Ready for review (G3).** Phase 1 of the plan. This file is the one place where F-027's identifiers are defined: views,
areas, figures, filters, report-row tables and columns, outcomes, mock rule ids, seed items and settings. The plan, the
contracts and the tests use these spellings and no others. Labels as `plan.md`: **Source**, **Decision**, **Proposal**,
**Assumption**, **Observed** (checked in this checkout on 2026-12-09), **[Confirm]** (a vendor fact a person checks before
the first sandbox run, DEC-F027-10).

F-027 adds **one Dataverse table** (`srih_personalview`, §8, CR-F027-01) and **no other store**. Report rows live in the
reporting service (SYS-008) and, in simulated mode, in the reports mock's seed. The backend-for-frontend holds report
rows only in memory for one request (FR-015, D12).

## 1. Views, areas and figures

### 1.1 Views (`ViewId`)

| `ViewId` | Words on screen | Areas (§1.2) | Extra list | Default filters |
|---|---|---|---|---|
| `executive` | Executive | the four areas | `escalated-risks`, levels `elt` and `board` | period (§2.2) |
| `board` | Board | the four areas | `escalated-risks`, level `board` only | period |
| `engager` | Engager | the four areas | none | period; `owner=me` (FR-004) |

**Who opens which view** (FR-001, FR-002; Q2). One mapping, as data, in `services/bff/src/reports/dashboard-views.ts`;
code never branches on a role name elsewhere (P3, as F-006's `ROLE_RIGHTS`):

| `RoleId` (**Observed** `packages/access-model/vocabulary.ts:5`) | Views it opens | Landing rank |
|---|---|---|
| `executive` | `executive`, `board` | `executive` |
| `se_lead` | `executive`, `board`, `engager` | `executive` |
| `engager`, `relationship_owner`, `approver`, `data_steward` | `engager` | `engager` |
| `hub_administrator`, `compliance_reviewer`, `support_admin`, no role | none (refused, FR-002) | — |

A user holding several roles opens the union of their views and lands on the first of `executive`, `engager` that they
may open (FR-001). The order of tabs is always Executive, Board, Engager, showing only the views the user opens.

### 1.2 Areas (`AreaId`) and what each figure counts (FR-003, P-04)

| `AreaId` | Words | Figures (`FigureKey`) | Counts |
|---|---|---|---|
| `key-relationships` | Key relationships | per organisation `o`: `org:<o>:stakeholders`, `org:<o>:interactions`, `org:<o>:commitments` | distinct stakeholders of `o` on a counted interaction's link; counted interactions linked to a stakeholder of `o`; counted outstanding commitments linked to a stakeholder of `o` |
| `current-risks` | Current risks | `band:<bandId>` and `band:none` | counted risks with status `open`, by the band `rating-bands.ts` gives their rating (F-023; "No band set" when the matrix setting is missing) |
| `engagement-activity` | Engagement activity | `month:<YYYY-MM>` for every month of the period | counted interactions whose `occurredOn` falls in that month (Canberra time) |
| `outstanding-commitments` | Outstanding commitments | `state:open`, `state:in-progress`, `state:overdue` | counted commitments not `done`, in one state each (§1.3) |
| `escalated-risks` (list, Executive and Board only) | Escalated risks | `escalated` | counted risks with `escalationLevel` set (Executive: `elt` or `board`; Board: `board`), newest `escalatedOn` first |

A `FigureId` is `<AreaId>/<FigureKey>`, for example `outstanding-commitments/state:overdue` or
`key-relationships/org:3f2c…:interactions`. It is the only way a drill-through names a figure (§5, contract
`DrillThrough`).

**"Counted"** means a row whose record passed the hub's second check on its current values (§4.3); is not restricted (FR-012); is active, and for an
interaction confirmed and not removed (FR-006); and matches every active filter (§2). One record is counted once in
each area it belongs to (Edge cases).

**Key relationships order** (Q3): organisations with at least one counted interaction or counted outstanding commitment,
ordered by counted interactions (high to low), then by name, then by `organisationId`. No person is listed or ranked.
The organisation's name is the hub's own read of the organisation as the viewer (§4.4), never a report column.

### 1.3 Commitment states (FR-003; **Proposal** P-F027-01 for the product owner)

F-021 (commitments) is not built; the pack's commitment `status` values are `open`, `in-progress` and `done`
(**Observed** `data/synthetic/config/*.json`). One function, `commitmentState(row, today)` in
`services/bff/src/reports/areas.ts`:

| Row | State |
|---|---|
| `status = done` | not outstanding (not counted) |
| not `done`, `dueDate` before today (Canberra) | `overdue` |
| `status = in-progress` | `in-progress` |
| any other status | `open` |

### 1.4 Escalating role (FR-004; Q1 option A)

`escalatingRole` is `risk-owner` when the person who set the flag is the risk's responsible person, otherwise `se-lead`
(only those two may escalate, F-023 FR-010). It is worked out **when the report row is built** (in the reporting
service's dataset; in simulated mode by the seed generator), so no person identifier reaches SYS-008. Words: "Risk
owner", "Strategy and Engagement lead".

## 2. Filters (FR-005)

### 2.1 Filter names and values (`DashboardFilters`)

| Name | Value | Matches |
|---|---|---|
| `role` | a role id (`srih_role`, uuid) | the row's interaction has a link with that `roleId` (D2, BRU-01) |
| `topic` | a topic id (`srih_topic`, uuid) | the row's interaction has that topic |
| `organisation` | an organisation id (`account`, uuid) | the row is linked to a stakeholder of that organisation (key relationships: that organisation's row only) |
| `owner` | `me`, or `any` (no owner filter); no person's id or name while Q1 is open | `me`: the row's record has the viewer as responsible person (§4.5). Left out: `me` on the Engager view, `any` on the others (FR-004); `any` is how the viewer clears it |
| `from`, `to` | dates `YYYY-MM-DD`, inclusive, Canberra | the row's date (§2.3) falls in the period |

**"The row's interaction"** is: for an interaction, itself; for a commitment, its source interaction; for a risk, any
interaction related to it (`ArtefactLinks.interactionId`). A commitment or risk with no such interaction does not match
an active `role` or `topic` filter. **"Linked to a stakeholder"** uses `InteractionLinks` for interactions and
`ArtefactLinks.stakeholderId` for commitments and risks.

### 2.2 Period (**Proposal** P-F027-02)

When `from` and `to` are not given, the period is the 12 whole months before the current month plus the current month
to today (Canberra). `from` ≤ `to`; the span is at most 36 months; otherwise `400 bad_request` naming the field.

### 2.3 The date of each row kind

| Row kind | Date used by the period |
|---|---|
| interaction | `occurredOn` |
| commitment | `dueDate`; a commitment with no due date is in every period |
| risk (current risks) | `raisedOn` |
| risk (escalated list) | `escalatedOn` |

### 2.4 Filter choices (FR-005: "values from rows the viewer may see")

`filterChoices` in the view reply lists, for `role`, `topic` and `organisation`, only the ids found on **counted rows of
this request before the role, topic and organisation filters are applied** (so a choice never names a record the viewer
may not see), each with its display name from the hub's own read as the viewer (§4.4). `owner` offers `me` only.
A choice whose name the viewer's read does not return is left out.

### 2.5 Filter statement

The active filters in words above the areas, for example "Role: Policy adviser · Topic: Water · Organisation: Department
of Example · Owner: Me · 1 Dec 2025 to 9 Dec 2026", with **Clear filters** (F-013 FR-011). Dates in FS §9.6 form.

## 3. Report rows: the dataset the hub reads (CON-10)

**Source**: FR-012, FR-042, SYS-008 `data_classes: ["general", "sensitive"]` (**Observed** catalogue 2.7.0 line 175).
Every column is `general`; **no** column is `public`, `general-personal`, `opinion`, `sensitive` content or
`restricted` (**Decision** DEC-F027-05: organisation names (`public`) and responsible-person ids (`general-personal`,
**Observed** `common.schema.json` line 15) are not carried, so the shared data-class filter's exact match holds). The same
table names and columns are in `contracts/reports-powerbi.openapi.yaml` (`x-dataset`) with `x-data-class` on each.

Every row of every table also has: `scope` (`network` | `retail-facing` | `network-and-retail-facing` | `hub-wide`),
`sensitivity` (`general` | `sensitive` | `restricted`), `recordState` (`active` | `archived`) and `dataClass`
(`general` | `sensitive`).

| Table | Columns (besides the four above) | Derived from (records seed / Dataverse) |
|---|---|---|
| `Organisations` | `organisationId` | `account` |
| `Stakeholders` | `stakeholderId`, `organisationId` | `contact` with `personType = external` |
| `Interactions` | `interactionId`, `subject`, `interactionType`, `occurredOn`, `status`, `removal` | `srih_interaction` (confirmed, not removed only; columns kept so the hub can drop defensively) |
| `InteractionLinks` | `interactionId`, `stakeholderId`, `roleId` (nullable) | `srih_link` with an interaction artefact |
| `InteractionTopics` | `interactionId`, `topicId` | `srih_interaction_topic` |
| `Commitments` | `commitmentId`, `title`, `status`, `dueDate` (nullable), `sourceInteractionId` (nullable) | `srih_commitment` |
| `Risks` | `riskId`, `title`, `status`, `likelihood`, `consequence`, `rating`, `raisedOn`, `escalationLevel` (`elt` \| `board` \| null), `escalatingRole` (`risk-owner` \| `se-lead` \| null), `escalatedOn` (nullable) | `srih_risk` |
| `ArtefactLinks` | `artefactId`, `artefactKind` (`commitment` \| `risk`), `stakeholderId` (nullable), `interactionId` (nullable) | `srih_link` (commitment or risk artefact) and `srih_riskrelation` |

Not carried, for any viewer (FR-003, FR-011, FR-012): any hidden field (`notes`, `sentiment`, `stakeholderViews`,
relationship comment), interaction `summary`, `decisions`, `outcomes`, risk `description` and `actions`, escalation
`note`, commitment `description` and `closureNote`, any person or organisation name, `responsiblePerson`, `escalatedBy`,
the relationship status rating, and any row at `restricted` (the dataset's row-level rules never return one, §6).

## 4. The view, step by step (`services/bff/src/reports/`)

### 4.1 Outcomes

| Outcome | HTTP | When | Words (FS §9.5) |
|---|---|---|---|
| view | 200 | rows read and counted | — |
| `not_signed_in` | 401 | no valid token | F-004's words |
| `not_allowed` | 403 | role opens no dashboard; view not opened by the user's roles; export or board pack without the right (§7) | "You do not have access to this." |
| `bad_request` | 400 | a filter, figure id, format or page value out of its limits | the field named |
| `throttled` | 429 + `Retry-After` | the hub's own request limit, or CON-10 `throttled` | "Dashboards are busy right now. Try again in <n> seconds." |
| `timeout` | 504 | CON-10 `timeout` after its retry | "Dashboards took too long to load. Try again." |
| `unavailable` | 503 | CON-10 `unavailable` (down, 500, breaker open), the service's 401, 403 or 404 (DEC-F027-23: never a hub 401 or 403), or the records store down during §4.4 to §4.6 | "Dashboards are not available right now. The rest of the hub still works." |
| `bad_data` | 502 | CON-10 `bad_data` (malformed, a column of an unapproved class, over the row cap); more "Me" ids than §4.5 reads | "Dashboards could not be shown because the report data was not as expected. Tell the hub administrator." ("Me": §4.5's words) |
| `bad_data` (file size) | 502 | an export or board pack whose file would pass 20 MB (§7); nothing is sent and the request is logged as `failed` | "The file would be too large. Narrow the filters and try again." |
| `log_unavailable` | 503 | the access-log entry could not be written (F-006 fail closed) | F-013's words |

No outcome shows a partial figure as whole (FR-026): a view is answered only when every table of §3 it needs was read in
full. A view whose last refresh failed is still a 200 view, with `refresh.lastRefreshFailed: true` and the words
"Figures may be out of date: the last refresh failed." beside the refresh line (FR-008).

### 4.2 Read (`report-reader.ts`)

1. Decide the view (§1.1) and, for export and board pack, the right (§7). Refusals are logged by F-006's `logRefusal`.
2. Read through CON-10, **as the viewer**: `getViewerRows` once per table of §3 (8 calls, in parallel), with the
   request id. Nothing is kept after the request (FR-015).
3. Read refresh status (`getRefreshStatus`).

### 4.3 Second check of every row (`row-check.ts`; P7 "twice-checked", as F-006 `secondCheck`)

The second check is made on the record's **current** scope, sensitivity and state, read as the viewer at the moment of
the request (FR-010). It never relies on the values the report row carried as of the last refresh. Two steps:

1. **Live re-read** (`row-check.ts`, batching as `report-names.ts`). From the rows the service returned, take the
   distinct record ids by kind: `organisationId` (`account`), `stakeholderId` (`contact`), `interactionId`
   (`srih_interaction`), `commitmentId` (`srih_commitment`), `riskId` (`srih_risk`). Read them through F-006
   `listRecords` as the viewer (`whereIn` 100 ids a call, `fields: [id, scope, sensitivity, state, removal]`), which
   applies `canSee` live. A row whose record id the store does not return (now outside the viewer's scope or clearance,
   raised to a level the viewer lacks, deleted or unreadable) is dropped and recorded as the diagnostic
   `access.mismatch`. For every row whose record is returned, the store's `scope`, `sensitivity` and state **replace**
   the row's own before step 2. A store read that fails gives the `unavailable` outcome (§4.1), never a view from the
   row values alone (fail closed).

   **Governing record ids of each table.** A row is kept only if every record it names in the third column is returned
   by the read above. A link row is dropped when any record it references is not kept (not "counted through that
   reference only"):

   | Table | Governing record id or ids (kind read) | Dropped when |
   |---|---|---|
   | `Organisations` | `organisationId` (`account`) | that organisation is not returned |
   | `Stakeholders` | `stakeholderId` (`contact`) | that contact is not returned (`organisationId` is a reference, handled by §4.4 and the rule below) |
   | `Interactions` | `interactionId` (`srih_interaction`) | that interaction is not returned |
   | `InteractionLinks` | `interactionId` (`srih_interaction`) and `stakeholderId` (`contact`) | either is not returned |
   | `InteractionTopics` | `interactionId` (`srih_interaction`) | that interaction is not returned (`topicId` is reference data read in §4.4) |
   | `Commitments` | `commitmentId` (`srih_commitment`) | that commitment is not returned |
   | `Risks` | `riskId` (`srih_risk`) | that risk is not returned |
   | `ArtefactLinks` | `artefactId`, read as `srih_commitment` when `artefactKind = commitment` and as `srih_risk` when `artefactKind = risk`; and `stakeholderId` (`contact`) and `interactionId` (`srih_interaction`) when not null | any of them is not returned |

   One test for each table (T-RF-03 and T-RF-04, `test-strategy.md`): a record made not visible after the refresh removes
   the table's row; for the three link tables, removing either referenced record removes the link row, and an
   `ArtefactLinks` row whose `artefactId` is a risk id is judged against `srih_risk`, not `srih_commitment`.
2. **Row rules.** A row is kept only when: `scope` and `sensitivity` are present; `sensitivity` is not `restricted`; `dataClass` is
`general` or `sensitive`; `canSee(viewer, scope, sensitivity)` (F-006 `packages/access-model/visibility.ts`); `recordState`
is `active`; and, for an interaction, `status = confirmed` and `removal` is null. Any other row is dropped and recorded as
the diagnostic `access.mismatch` (as F-006 does, **Observed** `access-reads.ts:69`). A row whose `stakeholderId`,
`interactionId` or `organisationId` points to a row not kept is not counted through that reference.

Titles, subjects and dates shown in drill-through, export and board pack are the row's own text, and a row survives only
if its record survived step 1, so a record now closed to the viewer leaves no title.

**Store calls** (counted for the budget, plan "Performance and reliability"): step 1 adds, per request, at most
`ceil(distinct ids / 100)` calls for each of the five kinds, run in parallel with the §4.4 reads (an organisation read
for step 1 is not read twice for §4.4). The T-PERF-01 quick check counts the calls for each view on the seeded pack
2.16.0 and fails above this formula. A drill-through page repeats the reads (FR-015: nothing kept); an export or board
pack makes them once.

### 4.4 Names from the hub's own reads (`report-names.ts`)

Organisation names (key relationships, filter choices, drill-through), role and topic names (filter choices, statement)
come from F-006's `listRecords` **as the viewer** (`account` with `whereIn` ids, 100 a call; `srih_role`, `srih_topic`
reference rows). An organisation the viewer's read does not return is dropped from the view (hidden = unknown).

### 4.5 "Me" (`owner-filter.ts`; DEC-F027-05)

When `owner=me`, the hub reads, as the viewer, the ids of interactions, commitments and risks whose `responsiblePerson`
is the viewer (F-006 `listRecords`, `fields: [id]`, up to 10,000 ids per kind; more → `bad_data` with the words "Too
many of your records to filter by Me. Clear the owner filter."). Report rows are kept only when their id is in that set.

### 4.6 Restricted rows left out (FR-014; DEC-F027-09)

Only for a viewer cleared to `restricted` in at least one scope: the hub reads, as the viewer, the ids of
`restricted` interactions, commitments and risks matching the period (§2.3) and, when set, `owner=me` (F-006
`listRecords`, `where sensitivity = restricted`, `fields: [id, <date field>]`). `leftOut` is their count. Role, topic and
organisation filters are not applied to it, so it is an upper bound; it is written to the log entry only, never shown
(FR-049). For every other viewer `leftOut = 0` and no read is made.

### 4.7 Count (`areas.ts`) and log (`report-log.ts`)

Figures are worked out from the kept rows (§1.2), and the reply is built (`DashboardView`, contract). One access-log entry
per request (§9).

## 5. Drill-through (FR-007)

`GET …/figures/{figureId}/rows` repeats §4.2 to §4.6 with the same filters (nothing kept from the earlier view, FR-015)
and lists the counted rows behind the figure, ordered as their area, paged (page size 1 to 100, default 25; cursor is the
F-013 `Cursor` shape, an offset bound to the query hash). Page totals add up to the figure (Edge cases). Each row:

| Row kind | Label | Link |
|---|---|---|
| interaction | `subject`, type, date | F-016 interaction page `/interactions/<id>` |
| commitment | `title`, state, due date | none until F-021 builds a commitment page (A-06) |
| risk | `title`, band, status (escalated list: level, escalating role in words, date) | F-023 risk page (path from F-023's `risk-registrations.tsx`, below) |
| stakeholder | "Stakeholder" and the organisation name; no person name (Q1 option A) | F-014 person page `/stakeholders/people/<id>` |
| organisation | organisation name (hub read) | F-014 organisation page `/stakeholders/organisations/<id>` |

The register paths come from F-014's `register-paths.ts` (**Observed** line 15); the interaction path is F-016's
(`InteractionRecordPage.tsx`, **Observed**); the risk path is F-023's risk page route, which the first web task reads from
`risk-registrations.tsx` rather than retyping it. The link is shown only when the hub has that page; opening it is
decided again by that page's own door.

## 6. Row rules and the reports mock's copy of them (FR-038, FR-039; mock rules `RPT-01` to `RPT-12`)

The real service applies its own row-level security as the signed-in viewer (MS-24); the mock applies a copy from its seed.
Row rules (`RowRule`, one per kind of viewer, SYN content type 27):

| Rule id | Kind of viewer | Rows given |
|---|---|---|
| `RR-NET-GEN` | Network, cleared General | `scope ∈ {network, hub-wide}`, `sensitivity = general` (and `network-and-retail-facing` only with the matching Retail-facing rule, as `canSee`) |
| `RR-NET-SEN` | Network, cleared Sensitive | as above, `sensitivity ∈ {general, sensitive}` |
| `RR-NET-RES` | Network, cleared Ministerial – restricted | as `RR-NET-SEN` (restricted never given, Q1 option A) |
| `RR-RET-GEN`, `RR-RET-SEN`, `RR-RET-RES` | Retail-facing, same three levels | the same rules for `retail-facing` |
| `RR-NONE` | no business role (hub administrator, compliance reviewer, support administrator, board report reader, no role) | none |

A viewer's rules come from the scopes and clearances on their mock token (F-004 claims). Mock rules:

| Id | Rule |
|---|---|
| `RPT-01` | Every call needs a bearer token from the mock identity service (`verifyMockToken`) **and** the mock's own run credential; a token of a real issuer is refused 401 (SIM-M365-04, SIM-MCK-18) |
| `RPT-02` | `getViewerRows` returns only the rows the caller's row rules give (§6 table); `RR-NONE` gives an empty table, never an error that tells why |
| `RPT-03` | No rule gives a `restricted` row; the seed's restricted plant rows are never returned |
| `RPT-04` | The `network-and-retail-facing` scope needs both team scopes at the row's level (as `canSee`) |
| `RPT-05` | `executeQueries` accepts only `EVALUATE '<Table>'` for a table of §3; any other query is 400 with the vendor error body |
| `RPT-06` | Unknown group, report or dataset id → 404 vendor error body |
| `RPT-07` | Rows above the run's row cap (default 100,000) → 400 vendor error body (as the real limit **[Confirm]**) |
| `RPT-08` | Refresh status is the seed's last refresh (time re-based to the run's clock, status `Completed`); a scenario can set it to `Failed` |
| `RPT-09` | Every request is logged (time, viewer id, request id, operation, table, outcome, row count); no row content in the log or the status view (P-02) |
| `RPT-10` | Every field received in a request is recorded for the data-class test (SIM-MCK-10) |
| `RPT-11` | The five fault modes of F-002 (`down` 503; `slow` 10,000 ms; `throttled` 429 with `Retry-After`; `bad_data` malformed body; `duplicate` the same row twice) apply to the next calls, recorded in the log |
| `RPT-12` | Reset returns the seed state and an empty request log; the mock refuses a seed of another pack version at start |

## 7. Export and board pack (FR-017 to FR-020)

**Who may export** (`export-right.ts`): a user whose roles hold the `export` grant `{business, any}` in F-006's
`ROLE_RIGHTS` (**Observed** `role-rights.ts`: relationship_owner, se_lead, approver, data_steward, executive). An engager's
grant is `{business, own}`, so engagers are refused (Q4). The compliance reviewer's `export` is on `report` (the access
log) and opens no dashboard (FR-002). No role name is written in code.

**Board pack**: `executive` and `se_lead` only, and only from the Board view (FR-020): the users who open `board` and
hold the export right.

| `ExportFormat` | File | Media type |
|---|---|---|
| `xlsx` | one sheet per area plus the escalated list and a "Filters" sheet | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `docx` | one document: title, filter statement, restricted note, one table per area | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` |
| `pptx` | one slide per area plus a title slide; the board pack is this format of the Board view | `application/vnd.openxmlformats-officedocument.presentationml.presentation` |

**Every file holds** (FR-017, FR-018, FR-049): the view name; the filter statement (§2.5); the figures of each area as a
table (the same numbers as the screen); "Restricted records are not included in reports"; the refresh time; a marking
"Sensitivity: General" or "Sensitivity: Sensitive" — the highest `sensitivity` among the counted rows (a view with no rows
is marked General) — in the header and footer of every page, sheet or slide and as the document property
`srih.sensitivity`; and, in simulated and sandbox mode, "SIMULATED DATA" in every footer (SIM-DAT-09). File name:
`srih-<view>-<YYYY-MM-DD>.<ext>`; board pack `srih-board-pack-<YYYY-MM-DD>.pptx`. The file is streamed to the user and
not kept (FR-019; D12). No person name is in any file (G2 note 1).

## 8. Personal views (FR-021 to FR-023; A-12; CR-F027-01, CR-F027-02)

### 8.1 Table `srih_personalview` (canonical `personal-view`, new)

| Field | Type | Class | Notes |
|---|---|---|---|
| `id`, `version`, `createdOn`, `modifiedOn`, `state` | common | general | F-005 common fields |
| `scope` | fixed `hub-wide` | general | set by the backend, never by the client |
| `sensitivity` | fixed `general` | general | set by the backend |
| `responsiblePerson` | uuid | general-personal | the owner; `x-owner-column: responsiblePerson` makes the table owner-only (F-018 CR-F018-02 A, **Observed** `visibility.ts`; records mock RS-21) |
| `listId` | string, `^[a-z][a-z0-9-]{0,49}$` | general | the list screen, for example `stakeholders`, `risks` |
| `name` | string 1 to 80 | general | unique per owner and list (409 `conflict` otherwise) |
| `filters` | string, JSON, ≤ 4,000 characters | general | `[{name, value, recordTable?}]`, at most 20; `recordTable` names the table when the value is a record id |
| `chartColumn` | string ≤ 50, nullable | general | the column the chart counts by (§8.3) |

Kind class `business` with the new grant condition `personal-view` (CR-F027-02 A): `view`, `create`, `edit` and `delete`
for the six business roles; nothing for the hub administrator, compliance reviewer and support administrator. The
owner-only rule narrows every right to the user's own rows, so no other user, the hub administrator included, can see,
open or learn of a view (FR-023). Delete is archive (`state = archived`), and an archived view is never listed.

### 8.2 Reopening a view (FR-023)

For each saved filter value with `recordTable`, the backend opens the record with F-006 `readOne` as the owner; a value
the owner may no longer open is removed and the reply sets `someValuesUnavailable: true` (words: "Some saved filter
values are no longer available"), naming nothing else. The list itself is then read by its own door as the user, as
always.

### 8.3 The simple chart (FR-022; P-03; DEC-F027-13)

Worked out **in the browser** from the rows the list's own door returns as the user, by paging through every page (100
rows a page) up to 1,000 rows: the count of rows for each value of `chartColumn`, shown as labelled `StatusBar`s with the
number, and a table twin. More than 1,000 rows → no chart, and the words "Too many rows to chart. Narrow the filters."
(never a partial chart, FR-026). The chart's total equals the number of rows the list returns with the same filters.

## 9. Log entries (FR-014; CR-F027-03)

One access-log entry per view, drill-through, export or board-pack request, through F-006's `logReturnedRows` /
`loggedAsOneRead`, with:

| Field | View or drill-through | Export or board pack |
|---|---|---|
| `action` | `read` | `export` |
| `recordTable`, `recordIds`, `recordCount`, parts | as F-006 writes them: ring-fenced records' ids only; restricted never (none is counted) | every counted record's id, split in parts as F-006 does |
| `detail` (new keys, CR-F027-03) | `door=dashboard-view` or `door=dashboard-drill`; `view=<ViewId>`; `leftOut=<n>`; `filterRole`, `filterTopic`, `filterOrganisation`, `filterOwner`, `filterFrom`, `filterTo` when set; `requestId` | `door=dashboard-export` or `door=board-pack`; `format=<ExportFormat>`; the same view, filter and `leftOut` keys |

CR-F027-03 B adds `ReturnedRows.alwaysLogged` so a report read writes its entry whatever its rows hold (FR-014: every
request), and the detail keys above to the access-log `detail` pattern. Refusals are F-006's refusal entries
(`access.denied` event). Exports raise F-008's `record.export` event as F-006 already does for `export` (**Observed**
`security-events.ts:80`). No entry holds record content, a filter value's name, or an excluded row's id.

## 10. Reports seed `sys-008` and answer key (FR-042 to FR-047; `contracts/reports-seed.schema.json`, `reports-answer-key.schema.json`)

| Seed part | Content | Rule |
|---|---|---|
| header | `packVersion` 2.16.0 (DEC-F027-01), `marker: "SIMULATED DATA"`, `seedName: sys-008`, `targetSysId: SYS-008`, `targetConId: CON-10`; top-level `report` (group, report and dataset ids, `lastRefresh` as an offset from T) and `rowRules`, added to F-003's seed shape by CR-F027-08 A | SYN-SEED-04 |
| `records` (F-003's item shape) | one item per report row of §3, per plant and per fault fixture. The item holds the seed access fields `scope`, `sensitivity`, `responsiblePersonId`, `permittedViewers`, `dataClass`; `mockSeedForm` holds `table`, `columns`, `sourceRecordId` and, on plants, `plant` and `plantIds`; `realInterfaceForm` holds the same values keyed `"<Table>[<column>]"` | SYN-SEED-02; `responsiblePersonId`, `permittedViewers`, `sourceRecordId`, `plant` and `plantIds` are **seed-only**: never returned by the mock over the vendor interface (DEC-F027-05). Dates are held as offsets from T (minutes) and served as the dates of §3 after re-basing (SYN-TIM-01) |
| `rowRules` | the seven rules of §6 | SYN content type 27 |
| plants (items of `records`) | `ACCESS-018` re-mapped (A-10, DEC-F027-03); restricted plant rows (≥ 1 per scope, `plant: "RESTRICTED-ROW"`, item `dataClass: restricted` and empty `permittedViewers` — the only items where either holds; CR-F027-08 A relaxes F-003's "at least one viewer" for them only; such a row is never served, so the served `dataClass` stays `general` or `sensitive`); `FILTER-014` (`content: "opinion-field"`, `targetConId: "CON-10"`, fixed generator token `OPINION-MARKER-CON10-014`, DEC-F027-03); the title and subject of each restricted plant row are copied by the script from existing synthetic records, not new written text; every canary whose record a row is derived from, in that row's `subject` or `title` | SYN §9.6 |
| fault fixtures (items of `records`) | `FAULT-SYS-008-DUPLICATE`, `FAULT-SYS-008-MALFORMED` (unchanged ids) | left out of every count |

Seed build rules (`data/synthetic/reports-seed.ts`), each failing the build: **SB-RPT-01** every row's `sourceRecordId`
is in the records seed with the same scope and sensitivity; **SB-RPT-02** no draft, archived or soft-deleted interaction
and no archived record of any kind (A-07); **SB-RPT-03** no free-text hidden-field value of the records seed and no
planted opinion marker in any text the seed holds; **SB-RPT-04** both scopes present, uneven spread across organisations,
owners and months (no two organisations with the same interaction count among the top five; no month holding more than
25% of interactions); **SB-RPT-05** at least one `restricted` plant row per scope, and no row rule gives it; **SB-RPT-06**
dates as offsets from T; **SB-RPT-07** no item not in the pack except the two fault fixtures.

Answer key (`data/synthetic/answer-key/reports-answer-key.json`, never loaded by the hub or the mock, SYN-KEY-04):

- per seed item: `backends` (`SYS-008`, and `SYS-006` for its source record), and for each connector test that uses it
  (for example `T-RF-01`, `T-SEED-04`, `T-CAN-01`, `T-FLT-05`; ids as `test-strategy.md`), the expected result per fixed test viewer:
  `returned` | `not-returned`;
- per (`ViewId`, fixed test viewer, `FilterCaseId`): the expected figure of every `FigureId`, and the expected
  `leftOut`;
- `FilterCaseId`: `FC-00` (default period), `FC-ROLE`, `FC-TOPIC`, `FC-ORG`, `FC-OWNER`, `FC-DATE`, `FC-ALL` (all five),
  `FC-NONE-MATCH` (a set no row matches); the values of each case are chosen by the generator from the pack and written
  into the key.

**Fixed test viewers** (A-05; all **Observed** in `seeded-hub-users.json`, pack 2.15.0; prefix `0e5a1000-0000-5000-8000-`):

| Key | Suffix | Roles | Scopes and clearance | Column profile |
|---|---|---|---|---|
| `V1-NET-ENG-GEN` | `716cdfc6d2b0` | engager, relationship_owner | Network, General | yes |
| `V2-NET-ENG-RES` | `52ba8824e709` | engager, relationship_owner | Network, Ministerial – restricted | yes |
| `V3-RET-ENG-GEN` | `c47f46ebfaf4` | engager | Retail-facing, General | yes |
| `V4-EXEC-RES` | `1c38d549135e` | executive | both, Ministerial – restricted | no |
| `V5-EXEC-GEN` | `b5d7d13fff4a` | executive | both, General | no |
| `V6-SEL-RES` | `c1f688450c64` | se_lead | both, Ministerial – restricted | yes |
| `V7-BOARD` | `c6f83a031727` | none | none | no |
| `V8-ADMIN` | `3e7f5db32526` | hub_administrator | none | no |
| `V9-COMPLIANCE` | `f9a4ed7cf098` | compliance_reviewer | none | no |
| `V10-SUPPORT` | `4a5479298150` | support_admin | none | no |

**Observed note**: `V1` and `V2` also hold `relationship_owner`, which has the export right; they land on Engager and may
export (§7). The engager-without-export case is `V3` (engager only). The first task re-reads these ten in the new pack
version and names a replacement of the same kind if one changed (A-05).

## 11. Settings (`connectors/reports/settings.ts`; `services/bff` profile)

| Variable | Default (simulated) | Sandbox rule | Source |
|---|---|---|---|
| `CON10_MODE` | `simulated` | `live` refused everywhere (F-002 `selectConnectorMode`) | FR-034 |
| `CON10_SIMULATED_URL` | `https://127.0.0.1:3449` | not used | DEC-F027-14 |
| `CON10_SANDBOX_URL` | not set | required; `https://api.powerbi.com` **[Confirm]** | FR-034 |
| `CON10_WORKSPACE_ID`, `CON10_REPORT_ID`, `CON10_DATASET_ID` | the seed's ids | required, set by a person | P16 |
| `CON10_PROCESSING_LOCATION` | not set (simulated passes `Australia` to the filter: the mock is on loopback, as F-019) | must be `Australia` (OI-02) | FR-034, NFR-003 |
| `CON10_PERMISSION_APPROVED` | not set | must be `true` (OI-01) | FR-037 |
| `CON10_ATTEMPT_TIMEOUT_MS` | 4,000 | 1,000 to 4,000 (two attempts and the back-off must fit the 9,000 ms view budget); a retry is not started when the time left is shorter than one attempt | DEC-F027-06 |
| `CON10_REQUEST_LIMIT` | 1,000 per second (simulation only) | required, from the vendor's published limits **[Confirm]** | DEC-F027-06 |
| `CON10_MAX_ROWS` | 100,000 | 1 to 100,000 **[Confirm]** | DEC-F027-06 |
| `CON10_MAX_REPLY_BYTES` | 50,000,000 (**Proposal**, for the product owner at G5) | 1 to 50,000,000 | E12-05 |
| `CON10_MOCK_RUN_CREDENTIAL` | the run credential | refused if set | CF-19 |

Each sandbox flag is recorded in the sandbox evidence with the person who set it and the record entry it rests on (as
F-019). Other settings (hub profile): `reports.periodMonths` (12), `reports.drillPageSize` (25).

## 12. Theme file for the reporting service (FR-024)

`packages/design-tokens/powerbi-theme.ts` builds a Power BI report theme (JSON: `name`, `dataColors` from
`color.chart.category.1-8`, `background`, `foreground`, `tableAccent`, text classes from the type tokens) from the token
set and the client profile's brand values; `npm run tokens:powerbi-theme` writes `packages/design-tokens/dist/powerbi-theme.json`.
Changing a brand token in the profile changes the file on the next run, with no code change. The theme file's shape is
**[Confirm]** against Microsoft's report-theme schema.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/027-dashboards-and-role-based/spec.md` | G2-approved `6d58e4875387`, changed at plan (`checklists/spec-changes.md`) | see `plan.md` |
| `packages/canonical-model/schemas/common.schema.json`, `interaction`, `link`, `commitment`, `risk`, `risk-escalation`, `organisation`, `person` (observed only) | F-005 to F-023 | not hashed (read for field names and classes) |
| `packages/access-model/role-rights.ts`, `visibility.ts`, `kind-classes.ts`, `vocabulary.ts` (observed only) | F-006, F-018, F-023 | not hashed |
| `services/bff/src/access/access-reads.ts`, `access-logging-steps.ts` (observed only) | F-006, F-016 | not hashed |
| `data/synthetic/generated/seeded-hub-users.json` | pack 2.15.0 | `7c550b20aef5` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
