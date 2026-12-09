# Implementation Plan: Dashboards and Role-Based Reporting

**Branch**: `sdd/F-027` | **Date**: 2026-12-09 | **Spec**: [spec.md](./spec.md) (G2-approved at `6d58e4875387`;
changed at this stage by SCH-01 to SCH-05, each listed in `checklists/spec-changes.md`; approving G3 re-approves the
spec as changed)

**Input**: Feature specification `specs/027-dashboards-and-role-based/spec.md`; G2 approval record
(`governance/approvals/027-dashboards-and-role-based/G2.yaml`, 9 Dec 2026) with its five carry-ins; brief "Depends on:
F-014, F-016. Technical approach: follow the constitution tech stack". Builds on merged F-002 to F-010, F-013, F-014,
F-016, F-018, F-019, F-023, F-043, F-050 to F-052 (A-01, **Observed** on this branch).

**Labels**: **Source** (baseline or approved artefact, with ID), **Decision** (a person's, with owner and date),
**Proposal** (this plan's; approving G3 confirms the ones marked so), **Assumption**, **Observed** (checked in this
checkout on 2026-12-09), **[Confirm]** (a vendor fact a person checks before the first sandbox run, DEC-F027-10). Every
choice is a named decision `DEC-F027-nn` with an owner and a gate; none undecided is marked satisfied. Identifiers are
defined once, in `data-model.md`.

**Plan documents updated at this stage**: `spec.md` (SCH-01 to SCH-05 only).

## Summary

**Source**: FR-001 to FR-049, NFR-001 to NFR-005, SC-001 to SC-014; CON-10; FS §6.12. F-027 adds:

1. **The reports connector** `connectors/reports/` (CON-10) on the F-002 framework: three reads made **as the
   signed-in viewer** over the Power BI REST interface (report details, one dataset table's rows, refresh status), one
   fixed query per table, retries only for time-outs, 429, 502, 503 and 504, breaker on `timeout`, `unavailable` and
   `throttled`, per-user request limit, data classes read from the contract; simulated mode, sandbox refused until the
   region (OI-02) and the permission (OI-01) are recorded, live refused (ADR-F027-01, ADR-F027-02).
2. **The reports mock** `mocks/reports/` (SIM §5.16), built first: the same addresses and shapes, a copy of the row
   rules from its seed (RPT-01 to RPT-12), refresh status a scenario can set to failed, the five fault modes, port
   3449, started by `npm run start:local`.
3. **The dashboards module** `services/bff/src/reports/` and the routes of `contracts/reports-bff.openapi.yaml`: who
   opens which view, the four areas and the escalated list counted by the hub from the viewer's rows after a second
   check of every row, filters, drill-through, the restricted-records sentence, one log entry per request, export to
   Excel, Word and PowerPoint and the board pack written by the hub's own small Office-file writer (ADR-F027-03; no new
   package). Organisation names and the "Me" filter come from the hub's own reads as the viewer, so no name and no
   person identifier reaches the reporting service (ADR-F027-05).
4. **The Dashboards screen** `apps/web/src/features/dashboards/` (lazy-loaded), drawn by the hub from the rows in every
   mode, composed from `design/design-system.md` §8 parts in theme v3; **personal views** with a simple chart in F-013's
   list framework (`ListFilterBar`, `RecordList` slots), stored owner-only in a new Dataverse table
   (`srih_personalview`, ADR-F027-04).
5. **The reports seed and answer key** by extending F-003's generator: report rows from the records seed, seven row
   rules, `ACCESS-018` re-mapped, `FILTER-014`, restricted plant rows; pack `2.15.0` → **`2.16.0`** and every seed
   re-derived.
6. **The reports door** in F-043's probe and F-006's ring-fencing pack; the **Power BI theme file** generated from the
   design tokens.
7. Eight **additive change requests** on merged features' artefacts (`architecture/change-requests.md`).

## G2 carry-ins (first step of this stage)

The G2 approval (9 Dec 2026) asks the plan to:

| # | Carry-in | Where it is met |
|---|---|---|
| 1 | "Export and board-pack files": no person named while Q1 is open | `data-model.md` §7 ("No person name is in any file"); `reports-bff.openapi.yaml` `Figure.label`, `FigureRow.label`; T-HID-01, T-EXP-01 |
| 2 | Keep build words for the plan | This plan, `data-model.md`, `research.md` (backend-for-frontend, contract file, theme file; "embedded report" is decided against, ADR-F027-01) |
| 3 | Name where a personal view lives, treat it as an access-controlled surface; first task verifies the ten fixed viewer ids (A-05) | `srih_personalview` owner-only (ADR-F027-04, CR-F027-01, CR-F027-02); `ring-fencing-residency.md` surface S6; **T001 verifies the ten ids** (DEC-F027-02; `data-model.md` §10 table, all ten **Observed**) |
| 4 | Screens follow design-system §12 and concept 04 in theme v3 (0.5 to 0.9); charts use the chart palettes with a table twin | "Screens and the design foundation" below; `contracts/dashboards-ui.md`; T-UI-01 to T-UI-03 |
| 5 | Quick speed checks only (WVR-PERF-01) | NFR-001 → T-PERF-01 (quick checks and a planted-delay test); "Performance and reliability" |

## Technical Context

| Item | Value |
|---|---|
| Language and version | TypeScript `5.9.3`, strict |
| Runtime | Node.js `24.18.0`, npm `11.16.0` (**Observed** `package.json` `engines`) |
| Web | React `19.3.1`, React DOM `19.3.1`, Vite `7.3.8`; `@azure/msal-browser` `5.30.0`, `@azure/msal-react` `5.8.3` as F-004; no router, chart or UI package (F-013 ADR-F013-03) |
| Backend | `node:https` server in `services/bff`; existing `jose` `6.2.19`, `ajv` `8.17.1`, `ajv-formats` `3.0.1`, `yaml` `2.8.0`; `node:zlib` (`crc32`, `deflateRawSync`) for the Office files |
| Primary dependencies | **None new** (P15: no Office-file, chart or Power BI package is on the radar, **Observed** `technology-radar.yaml`; ADR-F027-03). Reused: listed under "Cross-feature dependencies" |
| Dev tooling (existing pins) | Vitest `4.0.15`, `@playwright/test` `1.65.1`, `@axe-core/playwright` `4.14.1`, openapi-typescript `7.13.0`, tsx `4.20.6` |
| Storage | One new Dataverse table `srih_personalview` (CR-F027-01). No report row is kept by any hub component (FR-015). Logs: F-006's access log (CR-F027-03 adds detail keys) and F-008's outbox |
| Testing | Vitest unit, contract, system, security, integration; Playwright e2e, accessibility, performance (quick checks only) |
| Target platform | Developer workstation and CI runner, loopback only, no tenant, no internet (simulated). Sandbox is run by a person after OI-01 and OI-02 close |
| Project type | Connector + test-only mock + BFF module and routes + web screen + list-framework extension + generator extension |
| Performance goals | Dashboards render within 10 s (NFR-PERF-04), checked by quick loads only (WVR-PERF-01); mocks ready within 5 minutes (SIM-MCK-14) |
| Constraints | Simulated only; live refused; the viewer's identity on every reporting call; `general` columns only to and from SYS-008; no direct call; WCAG 2.1 AA; tokens only |
| Scale and scope | 3 views, 4 areas + escalated list; 10 routes; 8 dataset tables; 10 fixed test viewers; 8 filter cases; pack 2.16.0, every seed in `data/synthetic/seeds/` re-derived |

No `NEEDS CLARIFICATION` remains: every unknown is decided in `research.md` (R-01 to R-14) or is a named decision below.

### Commands (exact)

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (all Vitest suites) | `npm test -- --maxWorkers=3` |
| This feature's tests | `npm test -- tests/contract/reports- tests/unit/reports- tests/system/reports- tests/security/reports- tests/integration/reports-` |
| Contract check (first task) | `npm test -- tests/contract/reports-contracts-parse.test.ts` |
| Security scan | `npm test -- tests/security/foundation-scan.test.ts`; `gitleaks detect --source . --config .gitleaks.toml --no-banner` (run by a person: not permitted in agent runs) |
| Generate, validate, reconcile pack | `npm run generate`, `npm run validate`, `npm run reconcile` |
| Start everything (simulated) | `npm run start:local` |
| Access probe | `npm run probe` |
| Browser suites | `npm run test:e2e -- tests/e2e/dashboards-` |
| Quick speed check | `npm run test:perf:dashboards` (**new script**: `playwright test --config tests/performance/playwright.dashboards.config.ts`) |
| Bundle size (first load) | `npm test -- tests/performance/bundle-size.test.ts` |
| Power BI theme file | `npm run tokens:powerbi-theme` (**new script**: `tsx packages/design-tokens/powerbi-theme.ts`) |
| Web API types | `npm run generate:api-types` extended with `openapi-typescript specs/027-dashboards-and-role-based/contracts/reports-bff.openapi.yaml -o apps/web/src/features/dashboards/reports-types.ts` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check | `python3 governance/scripts/check_graph_scopes.py` |

## Constitution Check — by principle

Every principle of `.specify/memory/constitution.md` 1.6.0, its control in `governance/gates/gate-catalogue.yaml` 2.7.0,
and where the evidence is. "Open" or "Condition" means a named decision closes it; it is not marked passed.

| Principle | Control(s) | Status | How the plan meets it | Evidence |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | PASS at plan; GTE-SPEC-02 at G4 | Every FR, NFR and SC maps to a component and a named test | "Requirement-to-design map"; `test-strategy.md` |
| P2 Readable by the pair | GTE-READ-01 | PASS at plan; confirmed at G5 | One module per job (`dashboard-views.ts`, `row-check.ts`, `areas.ts`, `owner-filter.ts`, `report-names.ts`, `report-log.ts`, `export-right.ts`, `ooxml/`); rule ids RPT, SB-RPT, RR in code and tests; one outcome table (`data-model.md` §4.1) | "Project Structure" |
| P3 Simplest approved solution (reuse rule) | none in catalogue (E06) | PASS (reviewed by E06) | **Reused**: F-002 result, retry, breaker, per-user limiter, data-class filter, mode selection, contract loader, mock run manager, fault modes, mock tokens, request log, seed loader; F-006 `canSee`, `ROLE_RIGHTS`, `listRecords`, `readOne`, `logRefusal`, `logReturnedRows`, `loggedAsOneRead`, problem kinds (none added), owner-only rule (F-018 RS-21); F-013 `Cursor`, `PageSize`, `RecordList` slots, `ListFilterBar`, start path; F-014 `IfMatch`, register paths; F-023 `rating-bands.ts`; F-043 door registry; F-050 `CountTiles`, `TrendChart`, `StatusBar`, `Tabs`, `Card`, chart tokens. **Defined for the first time**: views, areas, figures, filter meanings (`data-model.md` §1, §2), report tables (§3), row rules RR-*, mock rules RPT-01 to RPT-12, seed rules SB-RPT-01 to 07, the personal-view table. **Changed through CRs**: CR-F027-01 to CR-F027-08. No new package | "Simplicity check"; `architecture/change-requests.md` |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | PASS | Web → BFF → CON-10 only; **no direct call** (ADR-F027-01; IA-01 rows "hub access rules must apply", "Sensitive or higher, or ring-fenced", "reporting tool" all say BFF + connector, **Observed** `integration-architecture-standard.md:24,28,29`); vendor names only in `connectors/reports/` | "Integration decisions"; architecture §19 |
| P5 Contracts before implementation | GTE-ARCH-03 | **Open** (first task) | `reports-bff.openapi.yaml`, `reports-powerbi.openapi.yaml`, `reports-port.md`, `reports-seed.schema.json`, `reports-answer-key.schema.json`, `dashboards-ui.md` written before code. Parsed in this session by a temporary test (see G3-pack §4); **Spectral lint not run** (not installed, as F-007 and F-019). T001 parses and validates all files and checks `x-data-class` on every scalar (DEC-F027-11); a person runs the lint by G5 | `contracts/`; T-CTR-01 |
| P6 Identity and security by default | GTE-SEC-03 (G3), GTE-SEC-01, GTE-SEC-02, GTE-SEC-04 (G5) | GTE-SEC-03 evidence ready; **Condition** DEC-F027-07 | Every reporting call carries the viewer's own token; the port refuses a service identity and makes no call without a user (FR-013). Every name, "Me" and restricted-count read is a store read **as the viewer**. **Service identity use listed**: none new; F-006's access-log writer and F-008's outbox writer (existing, create-only) record the entries. In sandbox the BFF's existing confidential-client credential is used only for the on-behalf-of exchange to the Power BI service (threat S-03). No secret in browser code. The Power BI delegated permissions are proposed for the register, not used outside simulated mode until approved (OI-01) | `threat-model.md` (boundaries B1 to B5); `reports-port.md`; T-ID-01, T-MODE-03 |
| P7 One access rule on every surface | GTE-RF-01 | **Condition**: simulated early warning only (P18); D14 confirmation open (OI-F027-03) | The reporting service's row rules as the viewer **and** the hub's second check of every row with F-006's `canSee` on the record's **current** scope, level and state, re-read as the viewer at the moment of the request (`row-check.ts`; a row the store no longer returns is dropped); restricted never counted; drafts and removed never counted; fail closed (a row without scope or level is dropped; a missing setting grants nothing); nothing kept between requests (kept-reply rule: none kept; exports and board packs carry `Idempotency-Key` only to refuse a double press, and every request, a repeat included, is decided and read afresh); personal views owner-only; reports door in the probe and the ring-fencing pack | `ring-fencing-residency.md`; T-RF-01, T-RF-02, T-RF-03, T-RFP-01, T-CAN-01, T-PV-02 |
| P8 Privacy and accountable AI | GTE-PRV-01 | PASS for G3 evidence; compliance owner decides (REG-004 candidate, OI-F027-04) | No person ranked; no name, owner id, opinion or status rating to SYS-008 or in any report; no AI runs in this feature (FR-027); no AI writes any pack text (`FILTER-014` is a fixed generator token, WVR-002 not used) | `privacy-assessment.md`; E09 check of agent-written pack text before G3 (spec governance flag) |
| P9 Data stays in Australia | GTE-RES-01 | **Condition** (OI-02) | CON-10 refuses sandbox and live until SYS-008 is recorded `Australia`; mock on loopback; every component's location recorded | "Processing location" |
| P10 Test first, synthetic, served when started, answer key | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | PASS at plan; GTE-TEST-01 parity job `not_built` | Every test fails before its code; seed by script; the mock and all ten routes reached through `npm run start:local` / `startSystem()` (T-START-01); the reports door run by the probe (T-RFP-01); every seeded-record test takes expected values from the answer key, counts the cases it ran and fails on zero (1.6.0) | `test-strategy.md` |
| P11 Resilience and clear failure | none in catalogue (E04/G6) | PASS (plan) | Time limits, one retry, Retry-After, breaker, per-user limit; every view ends in a whole view or one plain message; other screens unaffected | "Performance and reliability"; T-FLT-01 to T-FLT-07 |
| P12 Performance within budget | GTE-PERF-01 | **Waived to the end-to-end pass** (WVR-PERF-01), not passed | 9,000 ms CON-10 budget per view; quick loads of each view and a planted-delay test only | `nfr-verification-plan.md`; T-PERF-01 |
| P13 Accessibility | GTE-A11Y-01 | PASS (plan) | WCAG 2.1 AA; every chart has a table twin; keyboard; colour never the only signal; FS §9.7 widths | T-UI-02 |
| P14 Cost is a design input | GTE-COST-01 | PASS | Zero run cost in this build (simulated only, with the reason); LIC-005 quantity and price are OI-06's | `cost-model.md` |
| P15 Approved technology only | GTE-ARCH-04 | PASS | Power BI is `adopt` (**Observed** radar line 47); no package added; the Office writer uses `node:zlib` | ADR-F027-03 |
| P16 Client-neutral core | GTE-ARCH-02 | PASS | Workspace, report and dataset ids, region, limits, brand and period are settings; the view mapping is product-wide (FS §2.2 roles) | `data-model.md` §1.1, §11 |
| P17 Architecture artefacts current | none in catalogue (E02/G3) | PASS | `docs/architecture/architecture.md` §19: context, containers, trust boundaries, flows and seven text sequences with failure paths; processing-location rows | architecture §19 |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | PASS for simulated scope | CON-10 and its mock, mock built first; never imported by product code; live refused; certification left for a person; report-security evidence only from the sandbox suite (IT-18, IT-32) | `connector-specification.md`; `mock-specification.md` |
| P19 Nothing leaves on its own | GTE-INT-04 | PASS | Files go only to the user who asks; CON-10 reaches only SYS-008 | T-EXP-04 |
| P20 Records in approved homes | GTE-ARCH-02 | PASS | Report rows are derived in the reporting service, never kept by the hub; personal views are Dataverse rows | `data-model.md` §3, §8 |
| P21 A screen is built when it is seen | none in catalogue (review-only) | PASS (plan); pictures at G5 | Dashboards screen and personal-view menu composed from design-system §8 parts; the states and viewports below are captured and compared before G5 | "Screens and the design foundation"; T-UI-03 |

Additional controls: **GTE-AGT-01** (approved tools only; no web access), **GTE-AGT-02** (no human-owned file edited; the
agent-context update step was skipped, as `AGENTS.md` requires).

**Post-design re-check**: no constitution breach; no new waiver (no F13). WVR-PERF-01 applies to P12. Open, not marked
passed: P5 (lint by a person, T001 first), P6 (DEC-F027-07), P7 (sandbox evidence; OI-F027-03), P8 (OI-F027-04), P9
(OI-02).

## Cross-feature dependencies

The brief names F-014 and F-016; both are merged on this branch (**Observed**: their code and `specs/` folders).

| Feature | Consumed | Gap, and how it is handled |
|---|---|---|
| **F-014** (dependency) | `account` and `contact` records and their scope and level; register paths (`register-paths.ts:15`) for drill-through links; `IfMatch`; `StakeholderListPage` on `ListFilterBar` (personal views land here first) | none |
| **F-016** (dependency) | interaction `status` and `removal` (drafts and removed interactions never counted, FR-006, F-016 FR-022, FR-035; memory: removed interactions are still returned by id, so the hub's own check drops them, `row-check.ts`); links with `role` (D2); `srih_interaction_topic`; the interaction page route | none |
| F-002 | `connectors/shared` and `mocks/shared` (names in `reports-port.md`, `mock-specification.md`) | none |
| F-003 / F-048 | generator, seed derivation, plants, answer key, reconcile | seed profile for `sys-008` (top-level `report` and `rowRules`; "at least one viewer" relaxed for restricted plant rows only) and two plant changes: **CR-F027-08** |
| F-004 | mock tokens with scopes and clearances; the on-behalf-of pattern for sandbox (F-019 S7) | the Power BI audience exchange in sandbox is OI-01 |
| F-005 | records gateway, CON-08, records mock, canonical model | new `personal-view` table: **CR-F027-01** |
| F-006 | `canSee`, `ROLE_RIGHTS`, `listRecords`, `readOne`, `logRefusal`, `logReturnedRows`, `loggedAsOneRead`, `Problem`, ring-fencing pack | class and grant for personal views: **CR-F027-02**; access-log detail keys and "always logged": **CR-F027-03** |
| F-008 | `record.export` and `access.denied` events through F-006 | none |
| F-009 | mover scenario for FR-015 (T-NOC-01) | none |
| F-010 | navigation item `dashboards` (`built: false`, **Observed** `navigation-catalogue.ts:88`), `registerFeaturePage` | **CR-F027-04** (one value) |
| F-013 | `RecordList` slots `personalFilters`, `charts` (**Observed** `RecordList.tsx:63`), `ListFilterBar`, `Cursor`, `PageSize`, start path, served contracts | personal views in the filter bar and the slots: **CR-F027-05**; reports-mock part in the start path: **CR-F027-06** |
| F-019 | the pattern for a code connector with a vendor-slice contract, the extra-headers map and the sandbox flags | none |
| F-023 | `rating-bands.ts` (band of a rating, named for F-027), the risk page route; escalation fields (`escalatedTo`, `escalatedOn`) as the source of the escalated list | the list is read from report rows, not from `listEscalatedRisks` (DEC-F027-20) |
| F-043 | scenario engine fault switching; door registry and Retail-side probe | reports door: **CR-F027-07** |
| F-050 to F-052 | tokens (chart palettes `color.chart.category.1-8`, `color.chart.sequence.1-5`), `CountTiles`, `TrendChart`, `StatusBar`, `Tabs`, `Card`, `StatusPill`, `EmptyState`, `ErrorState`, `Skeleton`, `SimulatedDataMarker`, theme v3 | no Power BI theme generator (**Observed** `packages/design-tokens/README.md:3` names F-027): built here |

**Handed to other features**: F-025 fills the Executive view's "Needs attention" place (`DashboardView.needsAttention`,
OI-07); F-033 (list export to Excel) reuses `services/bff/src/reports/ooxml/` if it chooses; F-036 runs the sandbox suite
and the WVR-PERF-01 end-to-end speed pass; list screens of F-016, F-021 and F-023 get personal views when they compose
`ListFilterBar` or `RecordList` (proposal OI-F027-06).

**New shared modules named for later features**: `connectors/reports/` (the only way to reach SYS-008),
`mocks/reports/`, `services/bff/src/reports/` (views, areas, export), `services/bff/src/reports/ooxml/` (the Office-file
writer), `apps/web/src/shared/records/personal-views/` (menu and chart), `packages/design-tokens/powerbi-theme.ts`.

## Project Structure

### Documentation (this feature)

```text
specs/027-dashboards-and-role-based/
├── spec.md                       # SCH-01 to SCH-05 at this stage (checklists/spec-changes.md)
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/
│   ├── reports-bff.openapi.yaml           # hub routes (10 operations)
│   ├── reports-powerbi.openapi.yaml       # vendor slice; connector and mock both read it; x-dataset tables
│   ├── reports-port.md                    # in-process port of CON-10
│   ├── reports-seed.schema.json           # sys-008 profile of F-003's mock-seed schema
│   ├── reports-answer-key.schema.json     # reports answer-key entries
│   └── dashboards-ui.md                   # screens, states, words
├── architecture/
│   ├── ADR-F027-01 … ADR-F027-05
│   └── change-requests.md                 # CR-F027-01 to CR-F027-08
├── connector-specification.md    # D11 for CON-10
├── mock-specification.md         # D15 for the reports mock
├── threat-model.md               # D04
├── privacy-assessment.md         # D12
├── ring-fencing-residency.md     # D14
├── nfr-verification-plan.md      # D05
├── test-strategy.md              # D07
├── cost-model.md                 # D13
└── checklists/ requirements.md, spec-changes.md, open-items.md
```

### Source code (repository root)

```text
connectors/reports/                     # NEW, CON-10 (production code)
  ├── SPEC.md                           # pointer to connector-specification.md
  ├── port.ts                           # contracts/reports-port.md
  ├── settings.ts                       # data-model §11; live refused; sandbox refused while location or permission unrecorded
  ├── powerbi-client.ts                 # node:https, TLS >= 1.2, x-ms-client-request-id, sends the extra-headers map; no mode check
  ├── mapping.ts                        # the only place vendor keys "<Table>[<column>]" become hub columns; data-class map from x-data-class
  ├── vendor-errors.ts                  # vendor reply -> shared category and whether it may be retried
  ├── reports-connector.ts              # the five operations; retry, budget, breaker, per-user limit, de-duplication
  └── index.ts                          # createReportsConnector: the only place the mode is read
mocks/reports/                          # NEW, test-only, never deployed
  ├── SPEC.md
  ├── server.ts                         # HTTPS loopback 127.0.0.1:3449; routes from the vendor contract; /_srih/health, /_srih/description, /_srih/status
  ├── row-rules.ts                      # RPT-02 to RPT-04 (copy of the access rule, from the seed's row rules)
  ├── queries.ts                        # RPT-05 to RPT-07
  ├── refresh.ts                        # RPT-08; test-only PUT /_srih/runs/{runId}/refresh-status (sets Failed)
  ├── faults.ts                         # the five fault modes in the vendor shapes
  └── description.ts                    # version, copied version, rules, what it leaves out
services/bff/src/reports/               # NEW
  ├── dashboard-routes.ts               # the five dashboard operations (input limits, problems)
  ├── personal-view-routes.ts           # the five personal-view operations
  ├── dashboard-views.ts                # role -> views, landing view (data-model §1.1)
  ├── export-right.ts                   # export and board-pack right from ROLE_RIGHTS (§7)
  ├── report-reader.ts                  # CON-10 reads for one request, 9,000 ms budget
  ├── row-check.ts                      # second check of every row (§4.3)
  ├── report-names.ts                   # organisation, role, topic names as the viewer (§4.4)
  ├── owner-filter.ts                   # "Me" from the viewer's own record ids (§4.5)
  ├── restricted-left-out.ts            # leftOut for cleared viewers (§4.6)
  ├── filters.ts                        # parse, period, matching via the row's interaction (§2)
  ├── areas.ts                          # figures, commitment state, key-relationship order (§1.2, §1.3)
  ├── figure-rows.ts                    # drill-through rows and paging (§5)
  ├── report-log.ts                     # one entry per request (§9)
  ├── export-content.ts                 # the file's content model from a DashboardView (§7)
  └── ooxml/  zip.ts  xlsx.ts  docx.ts  pptx.ts   # the Office-file writer (ADR-F027-03)
services/bff/src/server.ts, start-backend.ts   # routes; pass CON-10
apps/web/src/features/dashboards/       # NEW, lazy chunk
  ├── dashboards-registrations.tsx  reports-client.ts  reports-types.ts  dashboard-messages.ts
  ├── DashboardsPage.tsx  ViewTabs.tsx  DashboardFilterBar.tsx  RestrictedNote.tsx  RefreshLine.tsx
  ├── KeyRelationshipsArea.tsx  CurrentRisksArea.tsx  EngagementActivityArea.tsx  OutstandingCommitmentsArea.tsx  EscalatedRisksArea.tsx
  └── FigureRowsPanel.tsx  ExportMenu.tsx  BoardPackButton.tsx
apps/web/src/shared/records/personal-views/   # NEW (CR-F027-05)
  ├── PersonalViewsMenu.tsx  SaveViewDialog.tsx  PersonalViewChart.tsx  personal-views-client.ts  chart-counts.ts
apps/web/src/shared/records/ListFilterBar.tsx, RecordList.tsx   # CR-F027-05
packages/canonical-model/schemas/personal-view.schema.json, types.ts      # CR-F027-01
packages/canonical-model/schemas/access-log-entry.schema.json             # CR-F027-03
packages/access-model/kind-classes.ts, role-rights.ts                     # CR-F027-02
packages/navigation-catalogue/navigation-catalogue.ts                     # CR-F027-04
packages/design-tokens/powerbi-theme.ts                                    # FR-024
connectors/record-store/ (contract entity set), mocks/record-store/       # CR-F027-01
services/bff/src/access/access-logging-steps.ts                            # CR-F027-03 alwaysLogged
data/synthetic/reports-seed.ts, reports-answer-key.ts                      # NEW generator modules (SB-RPT-01 to 07)
data/synthetic/test-plants.ts, generate-pack.ts, config/pack.json          # ACCESS-018, FILTER-014, 2.16.0 (CR-F027-08)
data/synthetic/answer-key/reports-answer-key.json                          # generated
scripts/local-system/system-definition.ts                                  # reports-mock part, port 3449 (CR-F027-06)
mocks/ring-fence-probe/door-registry.ts                                    # reports door (CR-F027-07)
tests/security/ring-fencing-surfaces.ts                                    # REPORT_SURFACES added beside RISK_SURFACES (F-006 pack entry)
vitest.reports-offline.config.ts                                           # NEW: this feature's offline suite (as vitest.risk-offline.config.ts)
tests/{unit,contract,system,security,integration}/reports-*   tests/e2e/dashboards-*.spec.ts
tests/performance/playwright.dashboards.config.ts, dashboards.perf.ts
```

**Structure decision**: BE-03 layering: `reports/*-routes.ts` (HTTP, input limits) → `reports/` domain (no vendor
import) → `connectors/reports` (CON-10) and F-006 access (CON-08). Connector and mock in separate folders (FR-041,
SIM-CON-10); product code never imports `mocks/` (dependency-cruiser `product-code-never-imports-mocks`);
`connectors/reports/` imports only itself and `connectors/shared/` (`connectors-are-independent`). The web feature
registers its page through `registerFeaturePage("dashboards", …)` from a lazy chunk (first-load budget).

## Requirement-to-design map

| Requirement | Component | Verification (`test-strategy.md`) |
|---|---|---|
| FR-001 | `dashboard-views.ts`; `getDashboardsAccess`; `ViewTabs.tsx` | T-VIEW-01 |
| FR-002 | `dashboard-views.ts` (no view → 403, `logRefusal`); navigation hidden by the profile (**Observed** `simulated-local.json:143`) | T-VIEW-02 |
| FR-003 | `areas.ts` (§1.2, §1.3); no status area | T-AREA-01 |
| FR-004 | `areas.ts` escalated list; engager default `owner=me` | T-AREA-02, T-FILT-01 |
| FR-005 | `filters.ts`, `owner-filter.ts`, filter choices, statement, empty state | T-FILT-01 to T-FILT-03 |
| FR-006 | `row-check.ts`; seed rule SB-RPT-02 | T-REM-01 |
| FR-007 | `figure-rows.ts`; `FigureRowsPanel.tsx` | T-DRILL-01 |
| FR-008 | `getRefreshStatus`; `RefreshLine.tsx` | T-REF-01 |
| FR-009 | `DashboardView.needsAttention` (null, not shown) | T-NA-01 |
| FR-010 | CON-10 as the viewer + `row-check.ts` (live re-read) + `areas.ts` | T-RF-01, T-RF-03, T-AREA-01, T-AREA-03 |
| FR-011 | report tables carry no hidden field (§3); seed rule SB-RPT-03 | T-HID-01, T-SEED-01 |
| FR-012 | contract classes; `mapping.ts` refusal; `row-check.ts` drops restricted; RPT-03 | T-DCF-01, T-RF-02 |
| FR-013 | port identity rule; no fallback | T-ID-01 |
| FR-014 | `report-log.ts`, `restricted-left-out.ts`; CR-F027-03 | T-LOG-01, T-LOG-02 |
| FR-015 | no store or cache in `reports/`; nothing reused across requests | T-NOC-01 |
| FR-016 | reports door (CR-F027-07); F-006 ring-fencing pack entry; canary sweep | T-RFP-01, T-CAN-01 |
| FR-017 | `export-right.ts`, `export-content.ts`, `ooxml/` (inline strings, escaped text, formula prefix) | T-EXP-01, T-EXP-02, T-EXP-05 |
| FR-018 | `export-content.ts` marking and footer | T-EXP-03 |
| FR-019 | file streamed to the caller only | T-EXP-04 |
| FR-020 | `produceBoardPack` | T-PACK-01 |
| FR-021 | `personal-view-routes.ts`; `PersonalViewsMenu.tsx`; CR-F027-01, 02, 05 | T-PV-01 |
| FR-022 | `PersonalViewChart.tsx`, `chart-counts.ts` | T-PV-04 |
| FR-023 | owner-only rule; `getPersonalView` value check | T-PV-01 to T-PV-03 |
| FR-024 | tokens only; `powerbi-theme.ts` | T-UI-01 |
| FR-025 | screens (`dashboards-ui.md`) | T-UI-02, T-UI-03 |
| FR-026 | outcome table (§4.1); no partial view | T-FLT-01 to T-FLT-05, T-FLT-07 |
| FR-027 | no AI in this feature | T-AI-01 |
| FR-028 | quick check and planted delay | T-PERF-01 |
| FR-029 | port operations; `capabilities()`; `health()` | T-OPS-01 |
| FR-030 | retry, budget, Retry-After, breaker, de-duplication | T-FLT-01 to T-FLT-06 |
| FR-031 | `connector-specification.md` | Review E12 |
| FR-032 | one vendor contract; `mapping.ts` | T-CTR-03, T-MAP-01 |
| FR-033 | fault, filter and request-id tests | T-FLT-*, T-DCF-01, T-RID-01 |
| FR-034 | `index.ts`, `settings.ts` | T-MODE-01 to T-MODE-03 |
| FR-035 | no other target | T-EXP-04 |
| FR-036 | request id through every log | T-RID-01 |
| FR-037 | permission flag | T-MODE-03; T-SBX-00 (by a person) |
| FR-038 | reports mock; RPT-08, RPT-09, RPT-11, RPT-12 | T-MCK-01, T-MCK-04 to T-MCK-06 |
| FR-039 | RPT-01 to RPT-04 | T-MCK-02, T-MCK-03 |
| FR-040 | vendor contract; `description.ts` | T-CTR-03, T-MCK-07 |
| FR-041 | start part; separate folders; RPT-10; inventory | T-START-01, T-MCK-08, T-DCF-01 |
| FR-042 | `reports-seed.ts` SB-RPT-01 to SB-RPT-07 | T-SEED-01 to T-SEED-03 |
| FR-043 | plants (CR-F027-08) | T-SEED-04 |
| FR-044 | per-area count test | T-SEED-05 |
| FR-045 | `reports-answer-key.ts` | T-KEY-01, T-KEY-02 |
| FR-046 | every seed re-derived | T-SEED-06 |
| FR-047 | real-interface and mock-seed forms equal | T-SEED-07 |
| FR-048 | the hub draws the views in every mode; "Simulated data" label (ADR-F027-01, SCH-01) | T-UI-03, T-VIEW-01 |
| FR-049 | `restrictedNote` in every reply and file | T-RF-02, T-EXP-01 |
| NFR-001 | as FR-028 | T-PERF-01 |
| NFR-002 | start part | T-START-01 |
| NFR-003 | location flag | T-MODE-03; `check_residency.py` |
| NFR-004 | whole suite offline | T-OFF-01 |
| NFR-005 | as FR-025 | T-UI-02 |
| SC-001 to SC-014 | as `test-strategy.md` "Success criteria to tests" | same |

## Architecture views

Context and container views, trust boundaries B1 to B5, data flows and seven text sequences (S1 open a view; S2
drill-through; S3 export and board pack; S4 personal view save and reopen; S5 reporting-service faults; S6 mode
selection and refusal; S7 mock start and seed), each with its failure path: `docs/architecture/architecture.md`,
section "19. F-027 dashboards and role-based reporting" (added in this step), and its processing-location rows.

## Integration decisions

**Source**: IA-01 matrix (**Observed** `integration-architecture-standard.md:21-30`); `integration-catalogue.yaml`
SYS-008 (`pattern: "bff + connector; reports embedded in the web app"`, `acts_as: "signed-in user, so row-level security
applies (MS-24)"`).

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| View, drill-through, export rows; report details; refresh status | SYS-008 | CON-10 (new) | BFF + connector, as the viewer | "hub access rules must apply" (:24); "Sensitive or higher, or ring-fenced" (:28); "reporting tool" (:29); "target throttles" (:27) | Built in F-027 (`mocks/reports`), before the connector | Simulation tenant (catalogue `sandbox`), by a person, after OI-01 and OI-02 | `reports-powerbi.openapi.yaml` | §19.4 S1 to S3, S5, S6 |
| Organisation, role and topic names; "Me" ids; restricted count; **live re-read of the records behind every report row** (five kinds: `account`, `contact`, `srih_interaction`, `srih_commitment`, `srih_risk`; as the viewer, `whereIn` 100, fail closed: a store failure is 503, never a view from row values alone; data-model §4.3) | SYS-006 | CON-08 (F-005) through F-006 `listRecords` | BFF + connector, as the viewer | "hub access rules must apply" | F-005 records mock | Simulation tenant, by a person | F-005 | S1 |
| Personal views | SYS-006 | CON-08 (F-005), changed by CR-F027-01 | BFF + connector, as the user | "hub access rules must apply" | Yes, changed by CR-F027-01 | Simulation tenant, by a person | `reports-bff.openapi.yaml`; F-005 contract | S4 |
| Log entries and events | SYS-011 | CON-13 (F-008, outbox) through F-006 | BFF + connector (F-008's create-only writer) | "application-only permission" (F-008's service writer) | F-008 | Simulation tenant (catalogue `sandbox`), by a person | F-006, F-008 | S1, S3 |
| Sensitivity label on export files | SYS-010 | CON-12 | **not used** (DEC-F027-12): the file is marked in its content and properties; it is never stored by the hub | — | — | — | — | — |

**Catalogue wording (human-owned, not edited)**: SYS-008's `pattern` says "reports embedded in the web app". ADR-F027-01
decides that the hub draws the views from the viewer's rows in every mode and the browser never contacts the reporting
service. Proposed text for the catalogue owner: "bff + connector; the hub draws the views from the rows the viewer gets"
(OI-F027-01). CON-10's `purpose` stays true (no export through the service), so OI-06's catalogue part is closed with no
change.

### Direct calls (NFR-INT-06)

None. The web app calls only the backend-for-frontend. An embedded report would be a direct call whose result needs hub
access rules (scope, sensitivity), which NFR-INT-06 does not allow (ADR-F027-01; OI-05 decided).

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Permissions**: proposed for the register (human-owned), not added by the agent: Power BI service delegated
`Report.Read.All` and `Dataset.Read.All` **[Confirm names]** for the on-behalf-of token CON-10 uses (DEC-F027-07, OI-01).
They are not Graph scopes; `check_graph_scopes.py` is unaffected. Not used outside simulated mode until approved.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Dashboards screen, personal-view menu | radar frontend React + TypeScript | general (figures, titles, subjects); names from the hub's own reads | browser, loopback; hosted per F-011 | Yes (local) |
| BFF reports module, Office writer | radar backend runtime | general; files classed by their marking | loopback; UST Azure Australian region when hosted (F-011) | Yes |
| CON-10 connector | radar backend runtime | general, sensitive (ids, fixed queries, rows of sensitive records under Q1 option A; the class of a row's subject and title follows its `dataClass`; any other class is `bad_data`) | as the BFF | Yes |
| SYS-008 Power BI capacity (sandbox) | catalogue `residency: "<confirm capacity region; must be Australia>"` | general, sensitive | **Not recorded** (OI-02) | Unknown: CON-10 refuses sandbox and live until recorded `Australia` |
| Reports mock | radar: mock services (simulation only) | synthetic | loopback 127.0.0.1:3449, workstation or CI | Yes (no hub data) |
| CON-08 reads, personal views | SYS-006, F-005 | general, general-personal (owner) | as F-005 | Yes |
| Log entries (access log, outbox, SYS-011) | F-006, F-008 | security | as those features | Yes |
| Pack generator, seeds, answer key | F-003 | synthetic | repository / workstation | Yes |
| Logs and diagnostics | F-002 payload-free | general | as the process | Yes |

## Access design

**Source**: FR-001, FR-002, FR-010 to FR-017, FR-023; FS-ACC-02 to FS-ACC-05, FS-ACC-08 to FS-ACC-10; F-006.

- **Who opens what**: `data-model.md` §1.1, from roles only; refused requests are 403 and logged (`logRefusal`).
- **As the viewer, twice-checked, live**: every reporting call carries the viewer's token (the service applies its row
  rules); the hub then re-reads the current scope, sensitivity and state of every row's record id as the viewer (F-006
  `listRecords`, `whereIn` 100) and drops any row the store no longer returns, so a level raised or a scope changed after
  the last refresh takes effect on the next request, in figures, drill-through, export and board pack (§4.3). It keeps a
  row only if F-006's `canSee` allows it on those current values, it is not restricted, its class is `general` or
  `sensitive`, it is active, and an interaction is confirmed and not removed (§4.3). A dropped row is recorded as the
  diagnostic `access.mismatch`.
- **Hidden = unknown**: a filter value, figure id or saved value naming a record the viewer may not see gives an empty
  result, never a different status or message (FS-ACC-04).
- **Names**: organisation, role and topic names come only from the hub's reads as the viewer; no person name is shown in
  any area, drill-through, export or pack (Q1 option A; G2 carry-in 1).
- **Restricted**: never received (RPT-03; FR-012), never counted, never shown; the same sentence for every viewer
  (FR-049); `leftOut` in the log only (§4.6).
- **Export**: from F-006's `ROLE_RIGHTS` export grant; engagers refused; every export and pack logged with the record ids
  (§9). The board pack needs both the export right and the Board view, so a relationship owner, approver or data
  steward (for example `V1`, `V2`) may export the Engager view but is refused the board pack (403, logged).
- **Personal views**: owner-only (F-018's rule), business roles only; the hub administrator cannot see others' views.
- **No kept reply**: nothing cached or replayed; each request is decided and read again (P7).

Surface list and D14: `ring-fencing-residency.md`.

## Screens and the design foundation

**Source**: G2 carry-in 4; P21; `design/design-system.md` §0 (theme v3 with 0.5 to 0.9), §8, §10, §11, §13; F-050
FR-010, FR-062. Detail: `contracts/dashboards-ui.md`.

- **Dashboards page** (`Page`): title "Dashboards", subtitle the view's purpose, `Tabs` (Executive, Board, Engager:
  only the user's views), the filter bar (`Toolbar`, `FilterSelect` for role, topic and organisation, `FilterPills` for
  owner Me / Everyone, period `Select` and two `DateField`s), the filter statement with **Clear filters**, the refresh
  line, the restricted note, then a `KpiStrip`/`CountTiles` of the four headline totals, then the areas as `Card`s in
  the §10 two-column layout: key relationships (`DataTable`), current risks (`StatusBar` per band), engagement activity
  (`TrendChart` with a table twin), outstanding commitments (`StatusBar` per state), escalated risks (`ListRow`s with
  `StatusPill` for the level). Export menu and **Produce board pack** as the page controls (one primary). "Simulated
  data" through `SimulatedDataMarker` in simulated mode.
- **Drill-through**: a `DetailPanel` with a `DataTable` of the rows, paged.
- **Personal views**: a views menu in the list's filter bar (F-050 FR-031's place), a save dialog (§12.4 form pattern),
  and the chart as `StatusBar`s with a table twin in the list's `charts` slot.
- **Concept 04** (commitments board) is **not in this checkout** (**Observed**: no §12.6 in `design-system.md`); the
  dashboards show commitments only as counts by state, which the §8 `StatusBar` covers. If F-021 adds §12.6 first, the
  drill-through rows of commitments follow its card look (OI-F027-07).
- **No new visual pattern**; no colour, size or spacing literal (token lint); charts use the chart palettes, every series
  labelled (FR-024, NFR-UX-04).
- **States captured before G5** (P21), at 1440 × 900 and 390 × 844 (sanity 1024 × 768), light theme, with the page also
  in dark and contrast: each view loading, with data, empty (a viewer with no rows), no match (filters), error (each of
  the plain messages), drill-through open, export menu open, refresh failed, keyboard focus on a figure; the personal
  views menu, save dialog, a view with a chart, "Too many rows to chart", and "Some saved filter values are no longer
  available".

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| A service identity reads reports and the hub filters afterwards | Port refuses `service`; no call without a user; no fallback | T-ID-01 |
| The reporting service returns a row the viewer may not see (wrong row rule, workspace member bypassing row-level security) | Hub second check with F-006's `canSee`; sandbox checklist: viewers hold Viewer only in the workspace **[Confirm]** | T-RF-01; T-SBX-01 (by a person) |
| A restricted row or a hidden field reaches a viewer | Not in the dataset (§3); RPT-03; `mapping.ts` refuses unknown columns; `row-check.ts` drops restricted | T-RF-02, T-HID-01, T-DCF-01 |
| A person's name or owner id sent to SYS-008 | Names and "Me" from the hub's own reads (ADR-F027-05) | T-DCF-01, T-HID-01 |
| A figure or filter choice reveals a hidden record | Choices from counted rows only; hidden = unknown; record level and scope re-read live | T-FILT-03, T-CAN-01, T-RF-03 |
| An engager or a no-dashboard role exports or reads a view by direct call | Role checks before any read; 403 logged | T-VIEW-02, T-EXP-02 |
| An export carries more than the screen, or no marking | One content model for screen and file; marking and footer from the counted rows | T-EXP-01, T-EXP-03 |
| Another user's personal view listed or opened | Owner-only rule; one 404 | T-PV-02 |
| A malformed or crafted Office file (formula injection in a subject or title; threat X-01) | Cells written as inline strings, never formulas; text escaped; values starting `=`, `+`, `-`, `@` prefixed with `'` | T-EXP-05 |
| Retries or a stuck breaker multiply calls to a struggling service | Retry set and breaker set as `reports-port.md`; no retry when time left < one attempt | T-FLT-06 |
| On-behalf-of exchange to the Power BI audience (sandbox) | One audience and permission; memory-only token to `exp`; credential only for the exchange | T-OBO-01 (security lead, before the first sandbox run) |
| Real token accepted by the mock | Mock JWT and run credential only (RPT-01) | T-MCK-02 |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-04: dashboards render within 10 s (quick checks only, WVR-PERF-01) | 9,000 ms budget for all CON-10 calls of a view, in parallel; attempt 4,000 ms; names, "Me" and the second-check re-read batched (`whereIn` 100): the re-read adds at most `ceil(ids / 100)` store calls for each of five record kinds, in parallel (data-model §4.3) | T-PERF-01: each view opened 3 times as `V4-EXEC-RES` and `V1-NET-ENG-GEN`; a planted-delay run (mock `slow`) makes the check fail; the store calls of each view are counted and must not pass the §4.3 formula (quick check only) |
| Slow mode (10 s delay) | attempt ends at 4,000 ms; one retry; `timeout` 504 within 9,000 ms | T-FLT-02 |
| SIM-MCK-14: ready within 5 minutes | the mock loads one seed | T-START-01 |
| Office file size | ≤ 20 MB; key relationships capped at the organisations the viewer sees (≤ 2,000) | T-EXP-01 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Reporting service down (503 after the retry), 500, 404, 401 or 403 | every other screen | "Dashboards are not available right now. The rest of the hub still works." |
| Reporting service failing repeatedly | as above; breaker open 30 s, no call made | the same, at once |
| Reporting service slow | as above | "Dashboards took too long to load. Try again." (504) |
| Reporting service throttled | as above | "Dashboards are busy right now. Try again in <n> seconds." (429) |
| Malformed reply, wrong column, too many rows | as above | "Dashboards could not be shown because the report data was not as expected. Tell the hub administrator." (502) |
| Records store down during names, "Me" or restricted count | as above | the 503 words; no partial view |
| Access log not writable | nothing that needs the entry | F-013's `log_unavailable` words |
| Last refresh failed | the view, with its figures | "Figures may be out of date: the last refresh failed." |
| AI off or down | everything in this feature | nothing (FR-027) |
| Reports mock not ready at start | — | `npm run start:local` exits unsuccessfully, naming the part |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only (a person's time, not priced here). Run cost in this build is
  **zero**: simulated mode uses no tenant and no licence, and CON-10 cannot leave simulated mode while OI-01 and OI-02 are
  open. Power BI viewing rights (LIC-005, `held: to_confirm`) are needed only from sandbox; their quantity and price are
  OI-06's (cost owner), not invented here. No new licence type, no cloud resource. Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build — feature development; run — licence reuse (LIC-005) and hosting (F-011).
- **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring**: payload-free diagnostics per CON-10 call; refusals, exports and ring-fenced reads in
  F-006's access log; `access.mismatch` diagnostics; the mock's status view. Production monitoring is F-011.
- **Rollback**: revert the F-027 merge commit, then restore CR-F027-03's additive access-log detail keys in a follow-up commit (below). The revert removes the connector, mock, BFF module and routes, the web screen,
  the personal-view menu, the generator extension, the probe door and the eight CR changes together, restores pack
  `2.15.0` and its seeds (then `npm run generate` to confirm), and sets the navigation item back to `built: false`. The
  `srih_personalview` table holds only F-027 rows; in simulated mode it disappears with the run, and in a hosted
  environment its rows are archived before the table is removed (no other table refers to it). No tenant or cloud
  resource changes. Access-log entries written by F-027 stay (append-only) and stay readable with the old detail keys
  only if CR-F027-03's pattern is kept; reverting it makes those entries fail the schema, so the follow-up commit
  restores that pattern (the keys are additive). A partial rollback (keeping the pack, removing the connector) is not supported.

## Decisions and waivers

Owners are roles; under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner
roles, and DLG-001 delegates G3 to the coordinator. A decision that needs a person's later action keeps an owner and a
gate and is not marked satisfied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| Q1 | Reports carry `general` and `sensitive` only (option A, interim) | Product owner | 9 Dec 2026 | **Decided**; widening is OI-09 |
| Q2 to Q5 | Spec defaults | Product owner | G2, 9 Dec 2026 | **Decided** (accepted as written); Q5 wording changed by SCH-01 (DEC-F027-04) |
| DEC-F027-01 | Pack `2.15.0` → `2.16.0` (A-04; **Observed** 2.15.0 in `config/pack.json:4`); T001 re-reads the base version and raises the minor from what it finds | Product owner | Before implement | Proposed |
| DEC-F027-02 | The ten fixed test viewers of A-05 (`data-model.md` §10, all **Observed**); T001 verifies them in the new pack | Tech lead; security lead | G3 | Proposed (confirms A-05) |
| DEC-F027-03 | `ACCESS-018` re-mapped as A-10 (visible to `V2-NET-ENG-RES`, hidden from `V3-RET-ENG-GEN`; a Network Sensitive row). New `FILTER-014` (`content: "opinion-field"`, `targetConId: "CON-10"`, field `srih_notes` of an interaction a report row is derived from; marker a fixed token `OPINION-MARKER-CON10-014` made by the pack generator in `data/synthetic/test-plants.ts`, as `FILTER-013`'s `OPINION-MARKER-CON11-013` is in `data/synthetic/assistant-question-set.ts`: no AI writes it and WVR-002 is not used; the title and subject of each restricted plant row are taken by the script from existing synthetic records, not new written text). **Observed**: `FILTER-013` targets CON-11, not CON-10; the next free id is 014 | Tech lead; security lead | G3 | Proposed |
| DEC-F027-04 | **No embedded report, no direct call**: the hub draws every view from the rows CON-10 returns for the viewer, in every mode (ADR-F027-01). OI-05 decided. Spec changes SCH-01 (FR-048, Story 1 scenario 16, Q5 text, governance flag) and SCH-02 (FR-024 theme wording) | Architect (UST architecture, with OI-03) | G3 | Proposed |
| DEC-F027-05 | Report rows carry `general` columns only: no organisation name (`public`) and no responsible-person id (`general-personal`, **Observed** `common.schema.json:15`); names and "Me" from the hub's reads as the viewer (ADR-F027-05). Spec change SCH-03 (FR-042 wording; data table rows) | Architect; compliance owner | G3 | Proposed (most restrictive) |
| DEC-F027-06 | Limits: attempt 4,000 ms (1,000 to 4,000; no retry is started when the time left is shorter than one attempt); view budget 9,000 ms; 1 retry only for a time-out, 429, 502, 503, 504; back-off 250 ms doubling, 20% jitter; breaker 5 / 30,000 ms counting only `timeout`, `unavailable`, `throttled`; per-user limit (simulated 1,000/s; sandbox from vendor limits **[Confirm]**); rows ≤ 100,000 per table; "Me" ≤ 10,000 ids per kind; drill page 1 to 100 (default 25); export ≤ 20 MB; personal views ≤ 50 per list, ≤ 20 filters | Architect | G3 | Proposed |
| DEC-F027-07 | Delegated Power BI permissions `Report.Read.All`, `Dataset.Read.All` **[Confirm]** proposed for the register; `CON10_PERMISSION_APPROVED` stays false until approved; sandbox checklist: Execute Queries enabled for the tenant, viewers hold only Viewer in the workspace (workspace members bypass row-level security **[Confirm]**) | Security lead; architect | Before the first sandbox run (record and approve, OI-01); simulated mode needs neither and CON-10 refuses sandbox until then (T-MODE-03) | **Open** |
| DEC-F027-08 | The hub re-reads every row's record as the viewer at the moment of the request and drops what F-006 would not show (§4.3); the refresh-time values are not trusted | Security lead | G3 | Proposed |
| DEC-F027-09 | `leftOut` = restricted interactions, commitments and risks the viewer may open matching period and owner; an upper bound; log only (§4.6) | Security lead; product owner | G3 | Proposed |
| DEC-F027-10 | **[Confirm]** vendor facts (research R-01 to R-03; contract header) checked against Microsoft's documentation | Architect (a person confirms) | Before the first sandbox run | **Open** |
| DEC-F027-11 | Contract lint not run (Spectral not installed); contracts parsed by a temporary test in this session (G3-pack §4); T001 parses and validates them before any code. Vendor error bodies are `application/json` (vendor copy): the tech lead decides how the shared problem-body lint rule treats files with `x-copies-interface`. The vendor `Report` and refresh entry objects accept extra vendor fields, which `mapping.ts` drops. `VendorError.message` classed `restricted` (most restrictive) | Tech lead | T001 (parse); G5 (lint) | **Open** |
| DEC-F027-12 | Office files written by the hub's own writer with `node:zlib` (ADR-F027-03); marked in content and document properties; no Microsoft 365 sensitivity label through CON-12, because the hub never stores the file (A-08). Whether a client wants a label applied is for the compliance owner (OI-F027-02) | Architect; compliance owner | G3; OI-F027-02 before G7 | Proposed |
| DEC-F027-13 | Personal-view chart worked out in the browser from the list door's rows, ≤ 1,000 rows; more → no chart (§8.3) | Product owner | G3 | Proposed |
| DEC-F027-14 | Reports mock on loopback port 3449 (3443 to 3448 taken, **Observed**) | Tech lead | G3 | Proposed |
| DEC-F027-15 | Personal views in `srih_personalview`, owner-only, for the six business roles only (most restrictive: the hub administrator, compliance reviewer and support administrator see no business list) (ADR-F027-04; CR-F027-01, 02) | Architect; security lead | G3 | Proposed |
| DEC-F027-16 | P-F027-01 commitment states; P-F027-02 default period 12 months; P-F027-03 role and topic filters match through the row's interaction; date per kind (`data-model.md` §1.3, §2) | Product owner | G3 | Proposed |
| DEC-F027-17 | Personal views appear on lists composed from F-013's `ListFilterBar` or `RecordList` (**Observed** today: the stakeholder list and the framework proving page); the risk and interaction lists do not compose them and get personal views when their features adopt the parts (OI-F027-06) | Product owner | G3 | Proposed |
| DEC-F027-18 | Power BI theme file generated from tokens (§12); shape **[Confirm]** | Architect | G3 | Proposed |
| DEC-F027-19 | A Network or Retail-facing row at General or Sensitive is carried as `general` even when the settings mark its scope ring-fenced (the spec's data table; FS-RPT-04 asks for ring-fenced numbers). DC's "restricted = ring-fenced" reading is for the compliance owner (OI-F027-03) | Compliance owner | Before G7 | **Open** (interim as the spec) |
| DEC-F027-20 | The escalated list is read from report rows (level, escalating role, date), not from F-023's `listEscalatedRisks`, so the screen, the export and the pack agree and no name is involved | Architect | G3 | Proposed |
| DEC-F027-21 | Counts equal the app's own counts when no record changed since the last refresh (counts only: access is decided live and never lags); simulated tests are exact (the seed is built from the records seed); the sandbox comparison runs after a refresh (by a person) | Product owner | G3 | Proposed |
| DEC-F027-22 | Screens from design-system §8 parts only; the page is a lazy chunk; `bundle-size` run on every web task | Tech lead | G3; G5 pictures | Proposed |
| DEC-F027-23 | The reporting service's 401, 403 and 404 give the hub's 503 `unavailable`, never a hub 401 or 403 (the viewer is signed in to the hub) | Architect | G3 | Proposed |
| OI-F027-01 | Catalogue SYS-008 `pattern` wording (human-owned) | Catalogue owner | Next catalogue revision | **Open** |
| OI-F027-02 | Sensitivity label on export files through CON-12 or client tooling | Compliance owner | Before G7 | **Open** |
| OI-F027-03 | D14 confirmation, including DEC-F027-19 | Compliance owner; security lead | Before G7 | **Open** |
| OI-F027-04 | REG-004 (automated decision-making transparency) applicability | Compliance owner | Before G7 | **Open** |
| OI-F027-05 | E09 check of the `FILTER-014` provision (fixed generator token, no AI writer; decided at plan feedback 2) and of the pack text | Coordinator (reviewer) | Provision: settled at G3; pack text: G5 | Provision **Closed**; pack text **Open** (G5) |
| OI-F027-06 | Roadmap line: F-016, F-021, F-023 lists adopt `ListFilterBar`/`RecordList` to get personal views | Product owner | Next replanning | **Open** (Proposal) |
| OI-F027-07 | Concept 04 (§12.6) not in this checkout | Coordinator | Before tasks are approved | **Open** |
| OI-01 to OI-09 | As spec | As spec | As spec | **Open** (OI-05 decided by DEC-F027-04; OI-06's catalogue part closed: CON-10 `purpose` unchanged) |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force for the build in general; **not used by F-027** (`FILTER-014` is a generator token) |
| WVR-PERF-01 | Speed tests to the end-to-end pass | — | — | In force (P12) |

No new waiver is requested.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `connectors/reports/` | FR-013, FR-029 to FR-037 | None; P18 and SIM-CON-01 require a connector |
| `mocks/reports/` | FR-038 to FR-041 | F-002's generic seeded part (cannot copy the vendor addresses or apply row rules) |
| One fixed query per table; filters in the hub (ADR-F027-02) | FR-005, FR-010 | DAX filters built from the request (a query language in the hub and the mock, and filter values sent to SYS-008) |
| `row-check.ts` | FR-010, FR-012 | Trusting the service's row rules alone (P7 asks for the one rule; a workspace member bypasses them) |
| `report-names.ts`, `owner-filter.ts` (ADR-F027-05) | FR-005, FR-012 | Names and owner ids in the dataset (SYS-008 is not approved for `public` exactly or `general-personal`) |
| `restricted-left-out.ts` | FR-014 | Dropping the count (spec FR-014 asks for it) |
| `ooxml/` writer (ADR-F027-03) | FR-017, FR-020 | Three Office packages (not on the radar: an ADR and a G3 change request each); Power BI's export API (no Excel or Word for standard reports **[Confirm]**, and not usable in simulated mode) |
| `srih_personalview` (ADR-F027-04) | FR-021, FR-023, A-12 | Browser storage (not private to the user on a shared device; not across devices) |
| Personal-view chart in the browser | FR-022 | A new BFF count door per list (one per list screen; FR-021 asks for no change per list) |
| `powerbi-theme.ts` | FR-024 | A hand-written theme file (drifts from the tokens) |
| Generator modules | FR-042 to FR-047 | Hand-written seed (forbidden, SYN-SEED-01) |

Not added: an embedded report, `powerbi-client`, a chart library, an Office package, a cache, a queue, a hub table for
report rows, a "Needs attention" list (F-025), a list export (F-033). No layer without a requirement remains.

## Agent context update

Skipped: `AGENTS.md` and `CLAUDE.md` are never the agent's to write.

## Complexity Tracking

No constitution violation; nothing to justify. One waiver applies (WVR-PERF-01, P12).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/027-dashboards-and-role-based/spec.md` | G2-approved `6d58e4875387`, changed by SCH-01 to SCH-05 | see `governance/packs/027-dashboards-and-role-based/G3-pack.md` §1 |
| `governance/approvals/027-dashboards-and-role-based/G2.yaml` | 2026-12-09 | see G3-pack §1 |
| `specs/027-dashboards-and-role-based/review/spec-feedback-1.md`, `spec-feedback-2.md` | 2026-12-09 | see G3-pack §1 |
| `.specify/memory/constitution.md` | 1.6.0 | see G3-pack §1 |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | see G3-pack §1 |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | see G3-pack §1 |
| `governance/standards/technology-radar.yaml` | 2.7.0 | see G3-pack §1 |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | see G3-pack §1 |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/licence-consumption-register.yaml` | Unversioned | `edae012c8463` |
| `design/design-system.md` | theme v3 (0.9) | see G3-pack §1 |
| `docs/architecture/architecture.md` | before and after this change | see G3-pack §1 |
| `prompts/plan-context.md`, `prompts/author-self-check.md` | Unversioned | see G3-pack §1 |
| Code read for names and lines (observed only): `connectors/shared/*`, `mocks/shared/*`, `packages/access-model/*`, `services/bff/src/access/*`, `apps/web/src/shared/records/RecordList.tsx`, `packages/navigation-catalogue/navigation-catalogue.ts`, `scripts/local-system/system-definition.ts` | this branch | not hashed (line numbers cited) |
