# Research: Dashboards and Role-Based Reporting (F-027)

**Ready for review (G3).** Phase 0 of the plan. Each item is **Decision / Rationale / Alternatives**. **Observed** =
checked in this checkout on 2026-12-09. **[Confirm]** = a vendor fact a person checks against Microsoft's documentation
before the first sandbox run (DEC-F027-10). No `NEEDS CLARIFICATION` remains: each unknown is decided here or is a named
decision with an owner and a gate in `plan.md`.

## R-01 Which interface of the reporting service CON-10 and the mock copy

- **Decision (ADR-F027-01)**: three reads of the Power BI REST API v1.0 ("myorg" endpoints), each made with the
  signed-in viewer's own delegated token: Reports – Get Report In Group (the report's id, name and dataset), Datasets –
  Execute Queries In Group (one dataset table's rows for this viewer, under the service's row-level security) and
  Datasets – Get Refresh History In Group with `$top=1` (the last refresh). The slice is
  `contracts/reports-powerbi.openapi.yaml`, read by the connector and the mock (SIM-CON-03, SIM-MCK-01). Paths, the row
  key form `<Table>[<column>]`, the one-query-per-request rule, the row limit and the refresh status values are
  **[Confirm]**.
- **Rationale**: CON-10 "gets the details needed to show a report to a viewer; reads refresh status" as "the signed-in
  user" (SIM v1.5 §3.2); SYS-008 `acts_as: "signed-in user, so row-level security applies (MS-24)"` (**Observed**
  catalogue 2.7.0 line 174). Execute Queries returns the rows the viewer's row rules allow, so the hub can count them,
  check each again and draw them, in every mode.
- **Alternatives**: an embed token or embed URL for the browser (refused, R-03); the export-to-file API for the files
  (refused, R-08); impersonation through a service identity's `impersonatedUserName` (refused: a service identity whose
  results stand for the user, FR-013, P6).

## R-02 How rows are asked for, and where filters are applied

- **Decision (ADR-F027-02)**: one fixed query per dataset table, `EVALUATE '<Table>'`, for the eight tables of
  `data-model.md` §3. Every filter (role, topic, organisation, owner, period) is applied by the hub over the rows the
  viewer gets (`filters.ts`), and every figure is counted by the hub (`areas.ts`).
- **Rationale**: the hub never sends a filter value, a name or record content to SYS-008 (FR-012); the mock needs to
  recognise only eight fixed queries (RPT-05) instead of parsing a query language; the filter rules (§2) live in one
  place and are the same in every mode; filter choices can be drawn from the counted rows (FR-005). Eight reads per view,
  in parallel, within the 9,000 ms budget.
- **Alternatives**: DAX queries built from the request (a query builder in the hub and a parser in the mock; filter
  values sent to SYS-008); report-level filters on an embedded report (no counting by the hub; R-03).

## R-03 Embedded report or hub-drawn views (OI-05)

- **Decision (DEC-F027-04, ADR-F027-01)**: the hub draws the views from the rows in every mode. No embedded report, no
  `powerbi-client` package, no direct call.
- **Rationale**: an embedded report has the browser load the report from the reporting service with the viewer's
  identity. That is a direct call (NFR-INT-06), and NFR-INT-06 allows a direct call only when "the result needs no hub
  access rule (scope, sensitivity or hidden field) applied to it" (**Observed** `nfr-spec.md:336`). A report's rows need
  exactly those rules. The integration standard's IA-01 rows "hub access rules must apply", "Sensitive or higher, or
  ring-fenced" and "SaaS, warehouse, database or reporting tool" each say BFF + connector (**Observed**
  `integration-architecture-standard.md:24,28,29`). Drawing in the hub also lets the hub check every row again (P7) and
  keeps one code path that the simulated suite actually tests. FS-RPT-04's method is itself marked **[Confirm Power BI
  method]** (OI-03), and the catalogue's `pattern` wording ("reports embedded in the web app") is raised with its owner
  (OI-F027-01). The spec is changed to match (SCH-01, SCH-02).
- **Alternatives**: embed in sandbox and live (a listed direct call that fails NFR-INT-06's third condition, plus a new
  package not on the radar); embed through a BFF proxy (the report still renders from the service's own pages in the
  browser).

## R-04 What the report rows may carry (FR-012)

- **Decision (DEC-F027-05, ADR-F027-05)**: every dataset column is `general`. Organisation names (`public`) and
  responsible-person ids (`general-personal`) are not carried; the hub reads names and "Me" ids from the records store as
  the viewer.
- **Rationale**: SYS-008 is approved for `["general", "sensitive"]` (**Observed** line 175); the DC standard sends
  `public` and `general-personal` to a target only "if the catalogue allows" (**Observed** DC 2.4.0 handling table), and
  F-002's `filterDataClasses` matches classes exactly (**Observed** `connectors/shared/data-class-filter.ts:28`). The
  canonical model classes `responsiblePerson` as `general-personal` (**Observed** `common.schema.json:15`), so the spec's
  "identifier of its responsible person … so the Me filter works" conflicted with FR-012; the most restrictive reading
  wins and the spec is changed (SCH-03).
- **Alternatives**: carry the owner id and the name and ask the catalogue owner to widen SYS-008 (that is Q1's option B,
  the product owner's later decision, OI-09).

## R-05 The hub's second check of each row (P7)

- **Decision (DEC-F027-08)**: `row-check.ts` first re-reads each row's record as the viewer (F-006 `listRecords`,
  `whereIn` 100) and drops a row the store no longer returns, so FR-010's "at the moment of the request" holds; it then
  keeps a row only if F-006's `canSee(viewer, scope, sensitivity)` on the current values allows it
  and it is not restricted, is `general` or `sensitive` class, is active, and (for an interaction) is confirmed and not
  removed. Dropped rows are recorded as the diagnostic `access.mismatch`, as F-006's own second check does (**Observed**
  `access-reads.ts:69`).
- **Rationale**: the service's row-level security does not apply to workspace members **[Confirm]**, and a wrong row rule
  in a client's dataset would otherwise reach the screen. F-016's removed interactions are still returned by id by the
  store, so each reader leaves them out itself.
- **Alternatives**: trust the service's row rules (one layer only).

## R-06 Time limits, retries and breaker (FR-030)

- **Decision (DEC-F027-06)**: attempt 4,000 ms; one retry only for a time-out, 429, 502, 503, 504 (never 400, 401, 403,
  404, 500 or a refused connection; IA-09); back-off 250 ms doubling with 20% jitter; Retry-After honoured in seconds or
  as an HTTP date (F-002 `parseRetryAfter`, **Observed** `retry.ts:35`) and `throttled` at once when it is at least the
  time left; breaker 5 / 30,000 ms counting only `timeout`, `unavailable`, `throttled` (IA-10); per-user request limit
  through F-002 `createPerUserRateLimiter` (**Observed** `rate-limiter.ts:36`). A view's eight reads run in parallel
  within a 9,000 ms budget, so the 10-second target is not spent waiting (NFR-PERF-04).
- **Rationale**: in slow mode (10-second delay, **Observed** `fault-modes.ts` slow = 10,000 ms) the attempt ends at 4 s,
  the retry ends at about 8.3 s, and the viewer gets "took too long" before 10 s (Story 8 scenario 1). As F-019, the call
  handed to `retryConnectorCall` throws only the retryable failures, because its eligibility check sees only the
  category.
- **Alternatives**: CON-08's 8,000 ms attempt (two attempts would pass 10 s); no retry (loses a cheap second chance).

## R-07 Delegated permission and identity (OI-01, FR-013, FR-037)

- **Decision (DEC-F027-07)**: simulated: the identity mock issues the viewer's token for the reports mock's audience
  (F-004 pattern). Sandbox: the BFF exchanges the viewer's hub token on behalf of the user for the Power BI service with
  `Report.Read.All` and `Dataset.Read.All` **[Confirm names and whether Execute Queries needs `Dataset.Read.All` only]**,
  as F-019's S7 does for its audience. Proposed for the register (human-owned); `CON10_PERMISSION_APPROVED` stays false
  until a person approves it. Sandbox checklist: the tenant setting that allows Execute Queries is on, and viewers hold
  only the Viewer role in the workspace **[Confirm]**.
- **Alternatives**: an application permission or a service principal profile (refused, FR-013).

## R-08 Export files (FR-017 to FR-020)

- **Decision (DEC-F027-12, ADR-F027-03)**: the hub writes the Excel, Word and PowerPoint files from the same content
  model the screen shows, with a small writer of its own (`services/bff/src/reports/ooxml/`): a zip of the few XML parts
  each format needs, stored with `node:zlib` (`deflateRawSync`, `crc32`, Node 24). Cells are inline strings or numbers,
  never formulas; text is XML-escaped; a value starting with `=`, `+`, `-` or `@` is written with a leading `'` (threat
  T-EXP-05). Marked in every page header and footer and in a document property (`data-model.md` §7). No Microsoft 365
  sensitivity label through CON-12, because the hub never stores the file (A-08; OI-F027-02 for the compliance owner).
- **Rationale**: no Office-file package is on the radar (**Observed**; the radar's header makes anything unlisted
  "hold" until an ADR approves it), and three packages for tables of numbers would be three new dependencies (P3, P15).
  Power BI's export-to-file API cannot give Excel or Word for a standard report **[Confirm]**, does not run in simulated
  mode, and would make CON-10 do something its catalogue `purpose` does not name.
- **Alternatives**: `exceljs`, `docx`, `pptxgenjs` (each needs an ADR and a G3 change request); Power BI export
  (above); a PDF only (FS-RPT-05 names Excel, Word and PowerPoint).

## R-09 Where personal views live (A-12, FR-021 to FR-023)

- **Decision (DEC-F027-15, ADR-F027-04)**: a new Dataverse table `srih_personalview`, owner-only through F-018's
  `x-owner-column` rule (**Observed** `packages/access-model/visibility.ts`, records mock RS-21), class `business` with a
  new grant condition `personal-view` for the six business roles (CR-F027-01, CR-F027-02).
- **Rationale**: Dataverse is the approved home for hub data (P20); the owner-only rule already exists and already
  narrows reads and counts to the owner; saved values are record ids, so the store's access rules and the reopen check
  (§8.2) apply. The executive and approver hold no `create` on business records (**Observed** `role-rights.ts`), so a
  dedicated grant condition is needed for FR-021's "a signed-in user".
- **Alternatives**: browser storage (not private on a shared device; lost across devices; record ids kept outside the
  approved home); the `srih_setting` table (configuration, written by the hub administrator only).

## R-10 The personal-view chart (FR-022)

- **Decision (DEC-F027-13)**: worked out in the browser from the rows the list's own door returns as the user, paging to
  the end, up to 1,000 rows; more → no chart and a plain message.
- **Rationale**: F-013's list doors return pages without a total (**Observed** `records-bff.openapi.yaml` line 305: "never
  a total that could include hidden records"), so the chart counts what the list returns; no door per list is added
  (FR-021: later lists get the ability without change).
- **Alternatives**: a count door per list (one per list screen); a total in the list reply (F-013 decided against it).

## R-11 Which list screens get personal views (FR-021)

- **Decision (DEC-F027-17)**: the views menu lives in F-013's `ListFilterBar` and fills `RecordList`'s `personalFilters`
  and `charts` slots (**Observed** `RecordList.tsx:63`), so every list that composes them gets personal views. Today that
  is the stakeholder list (`StakeholderListPage.tsx`, **Observed**) and the framework proving page. The risk register and
  the interaction lists do not compose these parts (**Observed**); a roadmap line proposes that they adopt them
  (OI-F027-06).
- **Alternatives**: wiring a menu into each list screen (changes other features' screens without a requirement).

## R-12 Reports mock port and start (FR-041)

- **Decision (DEC-F027-14)**: loopback 127.0.0.1:3449; a hand-written start part replaces the generated readiness-only
  `mock-SYS-008` part, as F-019 did for `sys-009` (**Observed** `system-definition.ts:185-193`, ports 3443 to 3448 in use).
- **Alternatives**: the generated part (it only creates a run; it serves no vendor route).

## R-13 Seed, pack version and fixed viewers (FR-042 to FR-047)

- **Decision (DEC-F027-01 to DEC-F027-03)**: pack `2.15.0` → `2.16.0` (**Observed** `data/synthetic/config/pack.json:4`);
  `reports-seed.ts` derives every row from the records seed (SB-RPT-01 to SB-RPT-07); the ten fixed viewers of A-05 are
  all present (**Observed** `seeded-hub-users.json`, `data-model.md` §10); `ACCESS-018` re-mapped from the mock personas
  (**Observed** `plants.json`) to `V2` and `V3`; a new `FILTER-014` for CON-10, because `FILTER-013` targets CON-11
  (**Observed**). Every seed in `data/synthetic/seeds/` is re-derived (FR-046).
- **Alternatives**: keep the mock personas (FR-043 forbids).

## R-14 The Power BI theme file (FR-024)

- **Decision (DEC-F027-18)**: `packages/design-tokens/powerbi-theme.ts` builds the report theme JSON from the token set
  and the client profile's brand values (`dataColors` from `color.chart.category.1-8`, **Observed**
  `packages/design-tokens/tokens.ts:50-55`), written by `npm run tokens:powerbi-theme`. Its shape is **[Confirm]** against
  Microsoft's report-theme schema. **Observed**: no generator exists; `packages/design-tokens/README.md:3` names F-027.
- **Alternatives**: a hand-written theme (drifts from the tokens).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | see G3-pack §1 |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | see G3-pack §1 |
| `governance/standards/technology-radar.yaml` | 2.7.0 | see G3-pack §1 |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| Code read for names and lines (observed only): `connectors/shared/*`, `mocks/shared/fault-modes.ts`, `packages/access-model/*`, `packages/canonical-model/schemas/*`, `services/bff/src/access/access-reads.ts`, `apps/web/src/shared/records/RecordList.tsx`, `scripts/local-system/system-definition.ts`, `data/synthetic/config/pack.json`, `data/synthetic/generated/plants.json`, `seeded-hub-users.json` | this branch | not hashed (line numbers cited) |
