# Test strategy (D07) — F-027

**Ready for review (G3).** Test first (P10): each row becomes a task that writes the failing test, runs it, records the
failing run (command and failure seen) as **Observed** evidence, then the code. Identifiers as `data-model.md`; viewer keys
`V1` to `V10` and filter cases `FC-00`, `FC-ROLE`, `FC-TOPIC`, `FC-ORG`, `FC-OWNER`, `FC-DATE`, `FC-ALL`, `FC-NONE-MATCH`
as `data-model.md` §10.

**Answer-key rule (constitution 1.6.0 P10).** Every test that checks seeded records takes its expected values from
`data/synthetic/answer-key/reports-answer-key.json` (or, for records, the existing answer keys), never typed in; it counts
the answer-key cases it ran and fails when that count is 0. Rows marked "AK" below follow this rule.

**Order.** (1) T-CTR-01 contract parse is the first task. (2) The mock (T-MCK-*) and the seed (T-SEED-*) before the
connector (CF-17). (3) Connector tests (T-FLT-*, T-MAP-01, T-DCF-01, T-MODE-*) before the BFF. (4) BFF routes through
`startSystem()` before the screens. (5) Screens, pictures and the quick speed check last. Each test fails before its code.

**Served when started.** Every route and the mock are reached through `npm run start:local` / `startSystem()`
(`tests/helpers/started-system.ts`); the reports door is run by the probe. Faults are set through F-043's scenario engine
fault switch (`FaultMode` of `mocks/shared/fault-modes.ts`). Mock results are early warning only; sandbox evidence is a
person's (NFR-INT-11).

| ID | Requirement | Level | File | What a caller observes — pass | Fail | AK cases |
|---|---|---|---|---|---|---|
| T-CTR-01 | P5; DEC-F027-11 | contract | `tests/contract/reports-contracts-parse.test.ts` | **First task.** `reports-bff.openapi.yaml`, `reports-powerbi.openapi.yaml`, `reports-seed.schema.json`, `reports-answer-key.schema.json` parse; every cross-file `$ref` (F-006, F-013, F-014) resolves; every object sets `additionalProperties: false` (except the two vendor objects DEC-F027-11 names); every scalar property carries `x-data-class` (the validator registers it as an annotation keyword); every hub operation lists 401, 429 and 503, and every operation with an access decision 403 | parse error, unresolved `$ref`, missing class or response | — |
| T-CTR-02 | FR-001 to FR-023 | contract | `tests/contract/reports-bff-contract.test.ts` | every reply of the ten routes, for each viewer, validates against `reports-bff.openapi.yaml` with unknown properties refused; a request with an extra property (`scope`, `owner` on a personal view) → 400 | a reply off contract; extra property accepted | AK (V1 to V10) |
| T-CTR-03 | FR-032, FR-040 | contract | `tests/contract/reports-mock-contract.test.ts` | every mock reply (three operations, five faults, errors) validates against `reports-powerbi.openapi.yaml`; the mock's routes are exactly the contract's paths | off-contract reply, extra route | — |
| T-VIEW-01 | FR-001, FR-048 | system + e2e | `tests/system/reports-views.test.ts`, `tests/e2e/dashboards-views.spec.ts` | `getDashboardsAccess` gives landing view and views per AK: V4, V5 → executive, [executive, board]; V6 → executive, all three; V1 to V3 → engager, [engager]; an engager's `GET /dashboards/executive` → 403 logged; the page shows only those tabs and "Simulated data" | wrong landing view or tab; 200 for an unopened view | AK |
| T-VIEW-02 | FR-002; SC-006 | system + security | `tests/security/reports-refused-roles.test.ts` | V7 to V10 get 403 `not_allowed` on every dashboard route and board pack, one refusal entry and an `access.denied` event each, 0 CON-10 calls in the mock log; no Dashboards item in their navigation; no token → 401 on all ten routes | any 200, missing entry, a CON-10 call | AK |
| T-AREA-01 | FR-003, FR-010; SC-002 | system | `tests/system/reports-figures.test.ts` | for each view × each viewer V1 to V6 × each filter case, every `FigureId` and count equals the AK; no status area; key relationships in the AK order; no person name in any label | any figure differs; a status area; a name | AK (3 views × 6 viewers × 8 cases) |
| T-AREA-02 | FR-004 | system | `tests/system/reports-escalated.test.ts` | Executive lists AK escalated risks (elt and board), newest first, with level, escalating role in words and date; Board lists board only; a risk the viewer may not open is absent; a cleared flag (record re-seeded cleared) leaves the list | wrong set, order, a name | AK |
| T-AREA-03 | FR-010; SC-002 | integration | `tests/integration/reports-equal-app-counts.test.ts` | for V1 to V6 and FC-00, FC-ORG, FC-DATE, each figure equals the count of matching `general` and `sensitive` records the app's own list doors return for the same viewer; for V2, V4, V6 the app count exceeds the report by exactly the restricted rows (AK `leftOut` comparison) | any inequality | AK |
| T-FILT-01 | FR-004, FR-005 | system + e2e | `tests/system/reports-filters.test.ts`, `tests/e2e/dashboards-filters.spec.ts` | each filter alone and all five match the AK; owner offers Me and Everyone only; engager view defaults to `owner=me` and `owner=any` clears it; the statement in words and **Clear filters**; FC-NONE-MATCH gives each area's one-sentence empty state; `from > to` or span > 36 months → 400 naming the field | any mismatch | AK |
| T-FILT-02 | FR-005 (D2) | system | `tests/system/reports-role-filter.test.ts` | FC-ROLE matches the role on interaction links only; a stakeholder holding the role on another interaction's link does not make a non-matching interaction count | role on stakeholder used | AK |
| T-FILT-03 | FR-005; FS-ACC-04 | security | `tests/security/reports-filter-choices.test.ts` | `filterChoices` hold only ids on counted rows for that viewer; a hidden organisation id as `organisation` gives an empty view byte-identical (apart from request id) to a random uuid's | a hidden value offered; different reply | AK |
| T-REM-01 | FR-006; SC-005 | system | `tests/system/reports-removed.test.ts` | AK draft, archived and soft-deleted interactions and archived records count for no viewer, the owner included; when the mock is made to return such a row (scenario), the hub drops it and records `access.mismatch` | any counted | AK |
| T-DRILL-01 | FR-007 | system + e2e | `tests/system/reports-drill.test.ts`, `tests/e2e/dashboards-drill.spec.ts` | for AK figures, the pages of `listFigureRows` add up to the figure; rows are those of the AK; links only for interaction, risk, stakeholder, organisation kinds; stakeholder rows carry no person name; a bad `figure` → 400 | sum differs; a name; a link for a commitment | AK |
| T-REF-01 | FR-008 | system | `tests/system/reports-refresh.test.ts` | `refresh.lastRefreshAt` equals the seed's re-based time; the page shows it in FS §9.6 form, Canberra; after the scenario sets refresh `Failed`, `lastRefreshFailed: true` and "Figures may be out of date: the last refresh failed." | wrong time or no warning | AK |
| T-NA-01 | FR-009 | system + e2e | `tests/e2e/dashboards-views.spec.ts` | `needsAttention` is null and no "Needs attention" area is drawn | area shown | — |
| T-RF-01 | FR-010; SC-001 | security | `tests/security/reports-ring-fence.test.ts` | for V1 to V6 every row behind every figure, drill page and export is one the viewer may open (F-006 `canSee` over the AK scope and level); V1 and V2 get no Retail-facing row, V3 no Network row; `ACCESS-018` returned to V2, not to V3; a scenario that makes the mock return an out-of-scope row is dropped and recorded `access.mismatch` | any out-of-scope row | AK |
| T-RF-02 | FR-012, FR-014, FR-049; SC-014 | security | `tests/security/reports-restricted.test.ts` | the restricted plant rows reach no viewer (V2, V4, V6 included) in any view, drill page, export or pack; every reply and file holds exactly "Restricted records are not included in reports"; `leftOut` in the log equals the AK for each viewer and case and appears in no reply or file | a restricted row; differing sentence; count shown | AK |
| T-HID-01 | FR-011, FR-012; SC-004 | security | `tests/security/reports-hidden-fields.test.ts` | no hidden-field value of the records seed and no planted opinion marker (incl. `FILTER-014`) in any reply, export or pack for V1 to V6 (column profile or not), nor in any field the mock received; no person name in any label or file | any found | AK |
| T-ID-01 | FR-013 | unit + system | `tests/unit/reports-port-identity.test.ts`, `tests/system/reports-viewer-identity.test.ts` | every mock log entry names the viewer whose request it served; a `service` caller is refused `forbidden` with 0 calls; no call without a user | any other identity | AK |
| T-LOG-01 | FR-014 | system | `tests/system/reports-log.test.ts` | one access-log entry per view and drill request with `door`, `view`, `leftOut`, filter keys, `requestId`; ring-fenced records' ids only; no content, no names; log down → 503 `log_unavailable` and no view | 0 or 2 entries; content; reply without entry | AK |
| T-LOG-02 | FR-014; Story 4 sc. 3 | system | `tests/system/reports-export-log.test.ts` | each export and pack gives one entry with action `export`, `format`, view, filters and every counted record id (in parts), and a `record.export` event | missing ids or event | AK |
| T-NOC-01 | FR-015 | system | `tests/system/reports-no-copy.test.ts` | after a mover (F-009 scenario) leaves Network, the next view holds no Network row; no file, table or memory cache of rows exists after a request (module has no store); a repeated `Idempotency-Key` by a refused caller is refused and logged | old-scope row; kept reply | AK |
| T-RFP-01 | FR-016 | system | `tests/system/access-probe-reports.test.ts` | the probe's `reports` door (CR-F027-07) for each seeded user with Network targets as a Retail-side probe user returns nothing from Network; F-006's ring-fencing pack lists S1 to S6 with `builtBy: "F-027"` | any Network row | AK |
| T-RF-03 | FR-010, FR-007, FR-017, FR-020; SC-001 | security | `tests/security/reports-live-recheck.test.ts` | **Written first; fails before the code.** After the reporting seed's refresh, one record's sensitivity is raised above the viewer's clearance and another is moved to a scope the viewer lacks (through the records store, no reseed). For V1 and V4: the view figures, every drill page, the xlsx and docx exports and the board pack hold neither record (no count, no title, no id) while a control record is still shown; the dropped rows are recorded as `access.mismatch`; a failing store read gives 503, not a view | neither record shown; control record missing | AK |
| T-CAN-01 | FR-016; SC-003 | security | `tests/security/reports-canary-sweep.test.ts` | for every canary in the AK whose record a row derives from, no viewer who may not open that record sees the phrase in any view, drill page, export or pack; viewers who may see it do (positive control) | phrase found; positive control misses | AK |
| T-EXP-01 | FR-017, FR-049 | system | `tests/system/reports-export.test.ts` | for V4, V6 and V1 (relationship owner) each format opens as a valid OOXML package; its tables equal the view's figures, filters and statement; the restricted sentence and refresh time present; no macro, external link or OLE part; ≤ 20 MB | extra figure; invalid file | AK |
| T-EXP-02 | FR-017; SC-007 | security | `tests/security/reports-export-refused.test.ts` | V3 (engager only) sees no export menu and a direct export → 403 logged; V7 to V10 → 403 | a file | AK |
| T-EXP-03 | FR-018 | system | `tests/system/reports-export-marking.test.ts` | each file is marked with the AK highest sensitivity in every header and footer and `srih.sensitivity`; "SIMULATED DATA" in every footer; a view with no rows is marked General | missing or lower marking | AK |
| T-EXP-04 | FR-019, FR-035; SC-013 | integration | `tests/integration/reports-nothing-sent.test.ts` | after a full run of views, drills, exports and packs, no mock holds an item addressed outside the client, and CON-10 called only the reports mock | any outbound item or other target | — |
| T-EXP-05 | threat X-01 | unit | `tests/unit/reports-ooxml-injection.test.ts` | titles beginning `=`, `+`, `-`, `@` and XML specials appear as text; the workbook holds no `<f>` element | a formula | — |
| T-PACK-01 | FR-020; SC-007 | system + e2e | `tests/system/reports-board-pack.test.ts`, `tests/e2e/dashboards-board-pack.spec.ts` | V4, V5 and V6 on the Board view: one action gives one `.pptx` with a title slide and one slide per area, marked and logged; V1 and V2 (relationship owners with export, but no Board view) → 403 logged | two files; allowed for non-board user | AK |
| T-PV-01 | FR-021, FR-023 | system + e2e | `tests/system/reports-personal-views.test.ts`, `tests/e2e/dashboards-personal-views.spec.ts` | on the stakeholder list, V1 saves, reopens (same filters applied), renames and deletes a view; a duplicate name → 409; stale `If-Match` → 412; > 50 views → 400; the stored row is owned by V1 with scope `hub-wide`, sensitivity `general` | any | — |
| T-PV-02 | FR-023; SC-008 | security | `tests/security/reports-personal-view-owner.test.ts` | V2 (same scope) and V8 (hub administrator) cannot list, open, change or delete V1's view: same 404 body as a random id; V8 cannot create one (403) | any visibility | — |
| T-PV-03 | FR-023 | system | `tests/system/reports-personal-view-values.test.ts` | a view saved with an organisation id, after the owner's access to it is removed (mover scenario), reopens without that value, `someValuesUnavailable: true`, the words "Some saved filter values are no longer available", and the id's name nowhere | value applied or named | AK |
| T-PV-04 | FR-022; SC-008 | unit + e2e | `tests/unit/reports-chart-counts.test.ts`, `tests/e2e/dashboards-personal-views.spec.ts` | the chart's bar total equals the list's row count with the same filters; labels and numbers on every bar; a table twin; > 1,000 rows → no chart and "Too many rows to chart. Narrow the filters." | totals differ; partial chart | AK (records answer key) |
| T-UI-01 | FR-024 | unit | `tests/unit/powerbi-theme.test.ts`; token lint | no colour, size or spacing literal in the dashboards feature; the theme file's `dataColors` equal `color.chart.category.1-8`; changing a brand token in a test profile changes the file with no code change | literal; stale file | — |
| T-UI-02 | FR-025; NFR-005 | e2e | `tests/e2e/dashboards-accessibility.spec.ts` | axe 0 violations in every state of `plan.md` "Screens"; keyboard reaches tabs, filters, every figure, drill rows, export menu, personal views with visible focus; every chart has a table twin; layout at 1440, 1024, 390 px follows FS §9.7 | any violation | — |
| T-UI-03 | FR-025, FR-048; P21 | e2e + review | `tests/e2e/dashboards-screenshots.spec.ts` | pictures of every state and viewport in `plan.md` "Screens", from the started system, compared with `design/design-system.md` §0, §8, §10; each difference fixed or recorded | a missing state; unrecorded difference | — |
| T-FLT-01 | FR-026, FR-030 | system | `tests/system/reports-fault-down.test.ts` | mock `down`: one retry, then 503 with the "not available" words; after 5 failed calls the breaker answers at once with 0 calls; mock back → views work with no restart | hang; partial view | — |
| T-FLT-02 | FR-030 | system | `tests/system/reports-fault-slow.test.ts` | mock `slow` (10 s): attempt ends at 4,000 ms, one retry, 504 "took too long" within 9,000 ms | later than budget; partial figure | — |
| T-FLT-03 | FR-030 | system | `tests/system/reports-fault-throttled.test.ts` | mock `throttled` with Retry-After 30 s → 429 at once with Retry-After; with Retry-After 1 s → retried and the view shown | wrong wait | — |
| T-FLT-04 | FR-026, FR-030 | system | `tests/system/reports-fault-bad-data.test.ts` | mock `bad_data` and `FAULT-SYS-008-MALFORMED` → 502 plain words, nothing shown, logged; an unknown column or a row of a non-`general` class → 502; > `CON10_MAX_ROWS` → 502 | any figure from the reply | AK (fault fixture) |
| T-FLT-05 | FR-030 | system | `tests/system/reports-fault-duplicate.test.ts` | mock `duplicate` and `FAULT-SYS-008-DUPLICATE` → each row counted once; figures equal AK | double count | AK |
| T-FLT-06 | FR-030 | unit | `tests/unit/reports-retry-breaker.test.ts` | stub client: 1 call for 400, 401, 403, 404, 500, connection refused; 2 calls for 502, 503, 504 and a time-out; Retry-After as a date mapped; breaker counts only `timeout`, `unavailable`, `throttled`; a success resets it | wrong call count | — |
| T-FLT-07 | FR-026; NFR-AVL-10 | system | `tests/system/reports-faults-other-screens.test.ts` | with each fault on, the stakeholder list, an interaction page and the risk register answer as usual | any broken | — |
| T-AI-01 | FR-027; SC-009 | system | `tests/system/reports-ai-off.test.ts` | with `ai.enabled` off and with the assistant mock `down`, every dashboard route, export, pack and personal-view route answers as T-AREA-01 and T-PV-01 | any failure | AK |
| T-PERF-01 | FR-028; NFR-001; SC-012 | perf | `tests/performance/dashboards.perf.ts` | each view opened 3 times as V4 and V1 renders within 10 s; a planted-delay run (mock `slow`) fails the check | over 10 s; delay run passes | — |
| T-OPS-01 | FR-029 | unit + system | `tests/unit/reports-port-operations.test.ts` | `capabilities()` lists exactly the five; `health()` with the mock down reports unreachable and makes no report or row call | extra operation; a report call | — |
| T-MAP-01 | FR-032 | unit | `tests/unit/reports-mapping.test.ts` | every `x-dataset` key maps to the `data-model.md` §3 column; an unlisted key → `bad_data`; extra vendor fields on `Report` and refresh entries dropped | wrong mapping | — |
| T-DCF-01 | FR-012, FR-033, FR-041 | security | `tests/security/reports-data-class.test.ts` | the connector's class map comes from the contract (no class in code); every field sent is `general`; every field the mock recorded (RPT-10) is of a class SYS-008 accepts; a `public` or `general-personal` column in a reply → `bad_data`; location other than `Australia` refuses every send | any other class | — |
| T-RID-01 | FR-036 | system | `tests/system/reports-request-id.test.ts` | one request id from the web call appears in the BFF log, the connector diagnostic and the mock log for every CON-10 call of that view | missing or different | — |
| T-MODE-01 | FR-034 | unit | `tests/unit/reports-settings.test.ts` | simulated uses `CON10_SIMULATED_URL`; sandbox uses `CON10_SANDBOX_URL` with no code change | wrong address | — |
| T-MODE-02 | FR-034 | unit | `tests/unit/reports-settings.test.ts` | `CON10_MODE=live` refused in every simulation environment | built | — |
| T-MODE-03 | FR-034, FR-037; NFR-003 | unit | `tests/unit/reports-settings.test.ts` | sandbox refused, naming each unmet condition, while location ≠ `Australia`, permission not `true`, request limit unset or mock credential set | built | — |
| T-MCK-01 | FR-038 | system | `tests/system/reports-mock.test.ts` | the three operations answer from the seed; the status view shows time, viewer id, request id, report, outcome and no row content | content in status | AK |
| T-MCK-02 | FR-039 | security | `tests/security/reports-mock-tokens.test.ts` | real-issuer token → 401; missing run credential → 401; V7 to V10 get empty tables | 200 | AK |
| T-MCK-03 | FR-039 | system | `tests/system/reports-mock-row-rules.test.ts` | for each fixed viewer and table the rows equal the AK; restricted plants never returned (RPT-03); composite scope needs both (RPT-04) | any difference | AK |
| T-MCK-04 | FR-038 | system | `tests/system/reports-mock-refresh.test.ts` | refresh status from the seed; a scenario sets `Failed` | not settable | AK |
| T-MCK-05 | FR-038; SYN-SEED-04 | system | `tests/system/reports-mock-reset.test.ts` | reset → seed state and empty request log; a seed of another pack version refused at start | state kept; seed accepted | — |
| T-MCK-06 | FR-038 | system | `tests/system/reports-mock-faults.test.ts` | each of the five faults switched by the scenario engine applies to the next calls and is logged | not applied | — |
| T-MCK-07 | FR-040 | unit | `tests/unit/reports-mock-description.test.ts` | the description states its version, the copied interface version, RPT-01 to RPT-12, and lists what it leaves out (drawing reports, real row-level security, speed, the theme, export files, change notifications) | any missing | — |
| T-MCK-08 | FR-041 | system | `tests/system/reports-mock-inventory.test.ts` | `mocks/reports` not in the client deployment inventory; no product import (dependency-cruiser); separate folder from `connectors/reports` | present | — |
| T-SEED-01 | FR-042 | integration | `tests/integration/reports-seed.test.ts` | SB-RPT-01 to SB-RPT-07 each fail the build on a planted violation and pass on the pack | rule not enforced | AK |
| T-SEED-02 | FR-042 | integration | `tests/integration/reports-seed.test.ts` | seed records pack 2.16.0 and `SIMULATED DATA`; every row has scope, sensitivity, responsible person id, permitted viewers, class; those seed-only fields are never in a mock reply | missing field; seed-only field returned | AK |
| T-SEED-03 | FR-042 | integration | `tests/integration/reports-seed.test.ts` | dates re-based at start: FC-DATE ("last quarter") finds the AK rows | wrong rows | AK |
| T-SEED-04 | FR-043 | integration | `tests/integration/reports-plants.test.ts` | `ACCESS-018` names V2 and V3, never a mock persona; `FILTER-014` has `content: "opinion-field"`, `targetConId: "CON-10"`; every canary of a source record is in its row's text; two fault fixtures present | any | AK |
| T-SEED-05 | FR-044; SC-010 | integration | `tests/integration/reports-seed-counts.test.ts` | per area, seed rows = qualifying records in the pack, fault fixtures excluded | any count differs | AK |
| T-SEED-06 | FR-046 | integration | `tests/integration/reports-seeds-rederived.test.ts` | every seed in `data/synthetic/seeds/` records 2.16.0 and equals a fresh derivation; every existing mock's start-up test passes | stale seed | — |
| T-SEED-07 | FR-047 | integration | `tests/integration/reports-seed-forms.test.ts` | each row's real-interface form (vendor keys) and mock-seed form hold the same content and expected result | differ | AK |
| T-KEY-01 | FR-045; SC-010 | integration | `tests/integration/reports-answer-key.test.ts` | every seed item has an entry with backends and per-test per-viewer results; every (view, viewer, case) has every figure and `leftOut`; plants, faults, canaries, removed interactions and restricted rows carry the statements FR-045 names | a missing entry | AK |
| T-KEY-02 | FR-045 | security | `tests/security/reports-answer-key-not-loaded.test.ts` | no product or mock module imports or reads the answer key | any import | — |
| T-START-01 | NFR-002; P10 | system | `tests/system/reports-start.test.ts` | `npm run start:local` starts the reports-mock part on 3449 within 5 minutes with no network; all ten routes answer through the started system; the generic `mock-SYS-008` readiness part is gone | route unwired; not ready | — |
| T-OFF-01 | NFR-004 | integration | `vitest.reports-offline.config.ts` | the feature's suites pass with outbound network blocked | any network call | — |
| T-SBX-00 | FR-034, FR-037 | by a person | sandbox evidence | each `CON10_*` sandbox flag recorded with who set it and its record entry; contract tests pass against the real service | — | — |
| T-SBX-01 | FR-010, FR-016; IT-18, IT-32 | by a person | sandbox evidence | the same viewers and filters against the real reporting service give the AK results after a refresh; viewers hold only Viewer in the workspace; canary sweep clean | — | AK |
| T-OBO-01 | threat S-03 | by a person (security lead) | sandbox evidence | the exchanged token's audience and scopes are as recorded; held in memory to `exp` only; never shared between users; credential used only for the exchange | — | — |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-RF-01, T-RFP-01 |
| SC-002 | T-AREA-01, T-AREA-03 |
| SC-003 | T-CAN-01 |
| SC-004 | T-HID-01, T-DCF-01 |
| SC-005 | T-REM-01 |
| SC-006 | T-VIEW-01, T-VIEW-02 |
| SC-007 | T-EXP-02, T-EXP-03, T-LOG-02, T-PACK-01 |
| SC-008 | T-PV-02, T-PV-04 |
| SC-009 | T-AI-01 |
| SC-010 | T-START-01, T-SEED-05, T-KEY-01 |
| SC-011 | T-FLT-01 to T-FLT-05, T-FLT-07 |
| SC-012 | T-PERF-01 |
| SC-013 | T-EXP-04 |
| SC-014 | T-RF-02 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/027-dashboards-and-role-based/spec.md` | G2-approved | `6d58e4875387` |
| `specs/027-dashboards-and-role-based/plan.md` | this stage | `d8504a96f8a3` |
| `specs/027-dashboards-and-role-based/data-model.md` | this stage | `1c96fae324a5` |
| `specs/027-dashboards-and-role-based/contracts/reports-bff.openapi.yaml` | 1.0.0 | `2387408a8fd9` |
| `specs/027-dashboards-and-role-based/contracts/reports-powerbi.openapi.yaml` | 1.0.0 | `0fdafb478286` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `specs/019-assistant-connector-and-ai/test-strategy.md`, `specs/023-risk-and-escalation-register/test-strategy.md` (shape only) | F-019, F-023 | not hashed |
