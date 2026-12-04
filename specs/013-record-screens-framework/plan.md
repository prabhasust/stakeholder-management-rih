# Implementation Plan: Record Screens Framework

**Branch**: `sdd/F-013` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md) (changed at this stage as the G2
approval requires; changes in `checklists/spec-changes.md`. The G2 record covers the earlier text, `169a5981ac32`;
approving G3 re-approves the spec as changed.)

**Input**: Feature specification from `specs/013-record-screens-framework/spec.md`

## Summary

**Source**: F-013 FR-001 to FR-044 (FR-029 moved to F-016), SC-001 to SC-011; G2 decisions 2026-12-04.

Two things, both foundations for every W2 screen:

1. **One start path that serves everything built** (Story 1, P10). Replace the three overlapping starts in
   `scripts/start-local.ts` with one ordered definition of parts, used by `npm run start:local` and by a shared test
   helper. Add what the started system lacks today (Observed): the background service, the web app, F-008's elevation
   routes and F-013's read doors, all on one mock run manager. Add a door inventory that fails on any unwired
   operation of any served contract.
2. **The record screens framework** (Stories 2, 3, 4, 6, 7, 8). Three read doors on the backend over F-006's merged
   read operations (so the access decision, masking and access log are F-006's code), with one set of record-door
   conventions; and web building blocks (list with filter and search, record page, form and save, shared components)
   in plain React with F-010's tokens. Sort and one-table search need an additive change to F-005 (CR-F013-01). Test
   data comes from the pack, extended by script, with a framework answer key.

The form is proved against a test-only door (G2 Q2 option a), reported as GAP-F013-01 and repeated by F-014. The
timeline moved to F-016 (G2).

## Technical Context

| Item | Value |
|---|---|
| Language and version | TypeScript `5.9.3`, strict (`tsconfig.json`) |
| Runtime | Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`, `.nvmrc`) |
| Web | React `19.3.1`, React DOM `19.3.1`, Vite `7.3.8` with `@vitejs/plugin-react` `5.2.0`, MSAL browser `5.30.0` / React `5.8.3` (F-004, unchanged); no router or UI package (ADR-F013-03) |
| Backend | `node:https` server in `services/bff` (F-004), `jose` `6.2.19`, `ajv` `8.17.1` + `ajv-formats` `3.0.1`, `yaml` `2.8.0` |
| Primary dependencies | **None new.** Reused: F-002 `connectors/shared/*`, `mocks/shared/*`; F-005 CON-08 and records mock; F-006 `services/bff/src/access/*`, `packages/access-model`; F-008 elevation routes; F-010 shell, tokens, palette; F-012 background service; F-043 simulation parts and probe; F-003/F-048 generator |
| Dev tooling (existing pins) | Vitest `4.0.15`, Playwright `1.65.1`, `@axe-core/playwright` `4.14.1`, Testing Library React `16.3.3`, jsdom `31.0.1`, tsx `4.20.6`, ESLint `9.39.1`, typescript-eslint `8.48.0`, Prettier `3.7.4`, dependency-cruiser `18.9.0`, openapi-typescript `7.13.0` |
| Storage | None new. Records in Dataverse (records mock in simulated mode). View state in browser memory. Cursor key and idempotent replies in backend memory (F-006 pattern) |
| Testing | Vitest unit, contract, system (through the helper) and security suites; Playwright browser, accessibility and performance suites |
| Target platform | Developer workstation and CI runner, loopback only, no tenant, no internet. Hosting is F-011 |
| Project type | Web app + backend routes + start tooling + connector/mock change + data generator extension |
| Performance goals | Pages ≤ 3 s and search ≤ 5 s at the 95th percentile (NFR-PERF-02, -03); start < 5 min (NFR-INT-09) |
| Constraints | Simulated only; live refused; no secret in code; no record stored by a custom component; no direct call; WCAG 2.1 AA |
| Scale and scope | 3 read doors; 4 blocks (list, search, record page, form) and 15 components; 12 started parts plus one per seed; 2 proving lists |

### Commands (exact)

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Test (all Vitest suites, including `tests/security/` and the new `tests/system/`) | `npm test` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | `npx vitest run tests/security/foundation-scan.test.ts` (F-001's repository scan) and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (`not run` with the reason if gitleaks is not installed; `package.json` has no scan script); this feature's security tests: `npm test -- tests/security` (T033, tasks feedback 1 W8) |
| Contract check (first task) | `npm test -- tests/contract/records-bff-contract.test.ts tests/contract/record-door-conventions.test.ts tests/unit/outcome-unknown-problem.test.ts` (parses the OpenAPI with its F-006 `$ref`s and the answer-key schema; Spectral not installed, F-008 OD-4) |
| Regenerate and validate pack and seeds | `npm run generate` then `npm run validate` |
| Start everything | `npm run start:local` |
| Door inventory | `npm test -- tests/system/door-inventory.test.ts` |
| Access probe | `npm run probe` |
| Browser suites | `npm run test:e2e` |
| Performance | `npm run test:perf:framework` (**new script**: `playwright test --config tests/performance/playwright.framework.config.ts`) |
| Generate web API types | `npm run generate:api-types` extended to also generate `apps/web/src/shared/records/records-types.ts` from `records-bff.openapi.yaml` |

## Constitution Check — by principle

Every principle (constitution 1.4.0), its control in `governance/gates/gate-catalogue.yaml` 2.7.0, and the evidence.
"Open" means a named decision must close it; it is not marked as passed.

| Principle | Control | Status | How the plan meets it | Evidence |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass (plan) | Every FR, SC and NFR maps to a component and a test | "Requirement-to-design map"; `test-strategy.md`; `nfr-verification-plan.md` |
| P2 Readable by the human pair | GTE-READ-01 | Pass (plan) | Small modules named for their job, glossary terms, no framework; "How to read this change" in every PR | "Project structure"; ADR-F013-03 |
| P3 Simplest approved solution; one definition | none in catalogue (E06) | Pass (plan) | **Reused**: F-006 read operations, access log, problem list, `RequestId`, `IdempotencyKey`, `Problem`, `Action`, `Sensitivity`, `createIdempotentReplies`; F-005 port and cursor; F-002 mode selection and run manager; F-010 tokens, routing, palette, empty state; F-043 door registry; setting rows for the page size. **First definitions**: the system definition, `served-contracts.ts`, RDC-06 field lists, RDC-11 probe tag, `record-door-problems.ts`, web message table. **Changes to others' artifacts by CR only**: CR-F013-01 (F-005), CR-F013-02 (F-006). No new package | "Simplicity check"; "Cross-feature dependencies"; `contracts/record-door-conventions.md` |
| P4 Deliberate system boundaries | GTE-ARCH-01, GTE-INT-05 | Pass | Web → backend only; backend → CON-08; no direct call | "Integration decisions"; `docs/architecture/architecture.md` §9 |
| P5 Contracts before implementation | GTE-ARCH-03 | **Open** (first task) | `records-bff.openapi.yaml`, `framework-answer-key.schema.json`, `local-system.md`, `building-blocks-ui.md` written before code; the contract check has not run yet, it is the first task | `contracts/*` |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | Pass | Records read as the signed-in user (F-006 `gateway.forUser`). **Service identity uses** (listed as P6 asks): only F-006's existing ones, writing access-log entries and the impact-preview count; F-013 adds none. No secret in browser code; mock credentials only, made at start; no Graph scope | `ring-fencing-residency.md`; threat T-10, T-11 |
| P7 One access rule on every surface | GTE-RF-01 | Pass (early warning only) | Every door runs F-006's decision and second check; masked fields; refused = missing; the proving door decides before replay; fail closed on log failure | `threat-model.md` T-01 to T-09; TS-15, TS-26 |
| P8 Privacy and accountable AI | GTE-PRV-01 | Not applicable for AI and scoring (spec flags: No). Privacy threats handled | No AI runs; opinion fields shown only as F-006 allows | `threat-model.md` LINDDUN P-01 to P-04 |
| P9 Data stays in Australia | GTE-RES-01 | Pass (local only) | Loopback only; hosting region is F-011 | "Processing location"; `ring-fencing-residency.md` |
| P10 Test first, synthetic data, served when started | GTE-DATA-01, GTE-TEST-01, GTE-SPEC-02, GTE-ARCH-03 | Pass (plan), with **GAP-F013-01** reported | Failing test first; pack extended by script; every door served by the started system, reached through the helper, run by the probe; the form proved through a test-only door is reported as a P10 gap carried to F-014, never as done | `test-strategy.md`; TS-05, TS-07; ADR-F013-04 |
| P11 Resilience and clear failure | none in catalogue (E04/G6) | Pass (plan) | Every block has loading, empty, error and "AI unavailable" states; saves never reported when not made; input kept | "Performance and reliability" |
| P12 Performance within budget | GTE-PERF-01 | Pass for what F-013 can measure | 3 s and 5 s at the 95th percentile measured; NFR-PERF-11 reported, not binding | `nfr-verification-plan.md` |
| P13 Accessibility | GTE-A11Y-01 | Pass (plan) | WCAG 2.1 AA in every block; axe and keyboard walk | TS-28 |
| P14 Cost is a design input | GTE-COST-01 | Pass | Zero new licence and cloud cost, with the reason; owner named | `cost-model.md` |
| P15 Approved technology only | GTE-ARCH-04 | Pass | Only pinned packages; the trial table package not taken | ADR-F013-03 |
| P16 Client-neutral core | GTE-ARCH-02 | Pass | Page size is a setting row; words are settings (A-04); no client code | `data-model.md` §6 |
| P17 Architecture artefacts current | none in catalogue (E02/G3) | Pass | `docs/architecture/architecture.md` §9: context, containers, trust boundaries, flows, four sequences with failure paths | `docs/architecture/architecture.md` §9 |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Pass | No new backend; CON-08 and its mock changed together by CR-F013-01; live refused | `connector-impact.md` |
| P19 Nothing leaves on its own | GTE-INT-04 | Pass | No send, notification or export added | — |
| P20 Records in approved homes | GTE-ARCH-02 | Pass | No record kept by the backend or web app; view state holds ids, filters and a keyword only, in memory | `data-model.md` |

Additional controls touched: **GTE-SEC-03** (threat model per trust boundary: `threat-model.md`), **GTE-AGT-01**
(only approved tools used; no web access), **GTE-AGT-02** (no human-owned file edited; `AGENTS.md`/`CLAUDE.md` agent
context update skipped as `AGENTS.md` requires).

**Post-design re-check**: no breach, no waiver needed. Open and not marked as passed: P5 (contract check is the first
task), DEC-F013-07 (decided at G4), OI-F013-01, OI-F013-02, OI-F013-04, GAP-F013-01. The G3 decisions (G3.yaml
items 1 to 11) were applied to the plan documents at the tasks stage.

## Cross-feature dependencies

The brief says "Depends on: none"; F-013 consumes merged features only and waits for none.

| Feature (merged) | Consumed | Gap F-013 needs, and how it is handled |
|---|---|---|
| F-002 | `connectors/shared/mode.ts` (`selectConnectorMode`), `request-context.ts`, `MockRunManager`, mock-control (`resetMockRun`) | none |
| F-003, F-048 | generator (`data/synthetic/generate-pack.ts`, `derive-seeds.ts`), seeded hub users, answer-key folder, name screening | no archived record, no markup-looking or maximum-length record, no planned search terms: added by `data/synthetic/framework-items.ts` (additive; pack 2.5.0, DEC-F013-05) |
| F-004 | backend server, request steps, `request-id.ts`, `problem.ts`, rate limit, identity mock, profile loader | query strings allowed only on log entries today: F-013 allows them on its three paths under the same input-limit step |
| F-005 | CON-08 port and connector, records mock, `$skiptoken` cursor, request id to the mock | **no sort, no one-table search**: CR-F013-01 (DEC-F013-04) |
| F-006 | `access-reads.ts` (`readOne`, `listRecords`, `searchRecords`), `createAccessRequest`, `record-facts.ts` (`hiddenFieldsOf`, `factsOf`), `decideAction`, access log, `createIdempotentReplies`, `Problem` and parameters in `access-bff.openapi.yaml`, `scripts/simulated-access-services.ts` | scope-change door has no `x-srih-door-kind`; `identity_unavailable` and `outcome_unknown` are not in the `Problem` type list: CR-F013-02 (accepted at G3) |
| F-011 (not merged; hand-off only) | — | hosted cursor key shared by every backend instance (OI-F013-04) |
| F-007 | documents mock in the start | none |
| F-008 | `createElevationRoutes` (not mounted today), seedless mocks through F-043 | mount the routes (DEC-F013-03) |
| F-010 | shell, `routing.ts`, design tokens, `EmptyState`, `CommandPalette`, Header, `bff-client.ts`, `request-id.ts` | palette and Header take registrations: additive hooks (`palette-hook.ts`, `quick-create-registry.ts`) named below |
| F-012 | `startBackgroundSimulated`, job-control contract | needs `CON09_MOCK_KEY` by hand today: the definition passes the flows-mock run credential |
| F-043 | `startSimulationEnvironment`, proxy, engine, probe, `DoorRegistry`, `registerDoorAdapter` | its own run manager: an optional `manager` option (additive) so one reset reaches every mock |

**Handed to other features (not built here)**: F-016 receives User Story 5 and FR-029 as approved at G2 (spec SHA-256
`169a5981ac32`) and the G2 item "people and role chips on timeline entries"; it fills the record page's timeline slot.
F-014 receives GAP-F013-01: its first write door repeats Story 4 scenarios 2 to 11. F-015 fills the role filter
slot; F-027 and F-033 the personal filter, chart and export slots; F-019 and F-028 the assistant column; a later
feature the "Why can I see this?" slot; F-034 or later the palette's capture actions. F-049 keeps the background
service's decide-before-replay fix (roadmap); the door inventory checks wiring only.

**New shared modules named for later features**: `scripts/local-system/*` (system definition, start, served
contracts), `tests/helpers/started-system.ts` (`startSystem`), `services/bff/src/api/record-doors.ts`,
`services/bff/src/api/record-door-problems.ts`, `services/bff/src/records/record-door-fields.ts`,
`services/bff/src/api/record-cursor.ts`, `apps/web/src/shared/records/*` (blocks, client, messages, view state,
registries), `apps/web/src/shared/components/*`, `apps/web/src/shared/format/date-time.ts`.

## Project Structure

### Documentation (this feature)

```text
specs/013-record-screens-framework/
├── spec.md                         # changed at this stage (checklists/spec-changes.md)
├── plan.md                         # this file
├── research.md                     # Phase 0
├── data-model.md                   # Phase 1
├── quickstart.md                   # Phase 1
├── contracts/
│   ├── records-bff.openapi.yaml
│   ├── record-door-conventions.md
│   ├── local-system.md
│   ├── building-blocks-ui.md
│   └── framework-answer-key.schema.json
├── architecture/
│   ├── ADR-F013-01-one-system-definition.md
│   ├── ADR-F013-02-record-read-doors-over-f006-reads.md
│   ├── ADR-F013-03-building-blocks-without-new-packages.md
│   ├── ADR-F013-04-test-only-proving-write-door.md
│   ├── CR-F013-01-record-store-port-sort-and-table-search.md
│   └── CR-F013-02-access-bff-door-kind-and-problem-types.md
├── threat-model.md                 # D04
├── nfr-verification-plan.md        # D05
├── test-strategy.md                # D07
├── connector-impact.md             # D11 (CON-08 change; no new connector)
├── cost-model.md                   # D13
├── ring-fencing-residency.md       # D14
└── checklists/ requirements.md, spec-changes.md
```

### Source code (repository root)

```text
scripts/
├── start-local.ts                    # main() calls startLocalSystem; older exports kept for existing tests
└── local-system/
    ├── system-definition.ts          # ordered parts (LS-02)
    ├── start-system.ts               # refuse live, start, ready, result lines, stop all
    └── served-contracts.ts           # contracts served + exclusions with reasons

services/bff/src/
├── server.ts                         # routes for the 3 read doors and /bff/v1/* elevation; `testRoutes` option (refused unless simulated + harness)
├── api/record-doors.ts               # listRecords, getRecord, searchRecords handlers (input limits → F-006 reads → RecordView)
├── api/record-door-problems.ts       # connector failure → F-006 problem type
├── api/record-cursor.ts              # opaque cursor bound by HMAC (per-start key)
└── records/record-door-fields.ts     # per table: filterable, sortable, searchable fields; name field; status field

connectors/record-store/ and mocks/record-store/   # CR-F013-01 (orderBy; search tables and fields)
mocks/scenario-engine/local-environment.ts        # optional `manager` option (one run manager)

apps/web/src/
├── shared/records/
│   ├── records-client.ts  records-types.ts  problem-messages.ts  list-view-state.ts
│   ├── RecordList.tsx  ListFilterBar.tsx  ListSearch.tsx  ListPager.tsx  ViewToggle.tsx
│   ├── RecordPage.tsx  RecordHeader.tsx  ActionBar.tsx  DetailSections.tsx  StatusBar.tsx  NotFoundRecord.tsx
│   ├── RecordForm.tsx  useSave.ts  MultiCallResults.tsx
│   └── quick-create-registry.ts  palette-hook.ts  record-page-slots.ts
├── shared/components/                # PrimaryButton, SecondaryButton, Tile, Card, StatusChip, RoleChip, AiLabel,
│                                     # SensitivityBadge, SourceLink, MaskedValue, TruncatedText, ErrorState,
│                                     # LoadingState, AiUnavailableState
├── shared/format/date-time.ts
└── features/framework-proving/       # simulated-only proving page (DEC-F013-02)

data/synthetic/
├── framework-items.ts                # FR-041 additions
├── framework-answer-key.ts           # FR-040 entries
└── answer-key/framework-answer-key.json

tests/
├── helpers/started-system.ts         # shared helper (startSystem)
├── stand-ins/framework-write-door.ts # test-only proving door (DEC-F013-01)
├── system/                           # start, inventory, reset, read doors, request id, form
├── contract/  unit/  security/
├── e2e/framework-*.spec.ts           # global setup moves to startSystem()
└── performance/playwright.framework.config.ts
```

**Structure decision**: backend routes are thin handlers over F-006 (BE-03 layering kept: api → access → records
gateway → connector). The web blocks live under `shared/` so feature screens import them; the proving page is a
feature folder registered only in simulated builds. Test-only code stays under `tests/`; a layout test enforces it.

## Integration decisions

| Touchpoint | Target (`SYS-…`) | Connector (`CON-…`) | Pattern | Matrix row that decided it (IA-01) | Mock exists? | Sandbox | Contract file | Sequence diagram |
|---|---|---|---|---|---|---|---|---|
| List, one record, search | SYS-006 Dataverse | CON-08 (F-005; CR-F013-01) | BFF + connector | "Must hub access rules be applied to the result?" yes; "Sensitive or higher, or ring-fenced?" yes | Yes, records mock (F-005), changed by the CR | UST tenant, run by a person | `contracts/records-bff.openapi.yaml`; F-005 `record-store-webapi.openapi.yaml` | architecture §9.4 S2 |
| Access-log write for restricted reads | SYS-006 (access log table) | CON-08 (F-006) | BFF + connector (service identity, create-only, P6) | "application-only permission" yes | Yes | person | F-006 `record-store-access.openapi.yaml` | architecture §9.4 S2 |
| Every merged mock at start | each mock's SYS | each mock's connector | none (started only) | n/a: no exchange with a real system | Yes (all merged) | n/a | `contracts/local-system.md` | architecture §9.4 S1 |
| Elevation routes (mounted) | SYS-012 via CON-14 (F-008) | CON-14 | BFF + connector, unchanged | as F-008 decided | Yes | person | F-008 `elevation-api.openapi.yaml` | F-008 sequences; architecture §9.1 |

### Direct calls (NFR-INT-06)

None. F-013 adds no call from the web app to any service other than the backend-for-frontend.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Web app building blocks, proving page | radar frontend: React + TypeScript (approved) | general, general-personal, sensitive, restricted, opinion (masked unless allowed) | developer browser, loopback; hosted: F-011 | Yes (local); hosted region F-011 |
| Backend read doors | radar backend runtime (ADR-001 of F-012) | as above; cursor key in memory | loopback; hosted: F-011 | Yes (local) |
| CON-08 and records mock | SYS-006 | as above | loopback | Yes (local) |
| Dataverse (sandbox, by a person) | SYS-006 catalogue residency | synthetic | per catalogue (Australia) | Yes per catalogue |
| Start command, helper, background service, every mock | radar "Mock services" | synthetic, mock credentials | loopback | Yes (local) |
| CI runner | F-001 pipeline | synthetic | as approved at F-001 | As approved |

## Access design

- **Read doors**: role step `view` on the table's kind class; the store read as the user (RS-09, RS-10); F-006's
  second check on every row; hidden fields `null` and named in `maskedFields`; refused = missing (404, one body);
  filter or sort on a hidden field refused; search count is visible hits only and the cursor is dropped when a hit was
  dropped; one access-log entry per request for restricted, ring-fenced or opinion-field reads; fail closed with
  `log_unavailable`. `allowedActions` from F-006 `decideAction` guide the screen; every door decides again.
- **Web**: shows only what the backend returned; actions only from `allowedActions` and `GET /api/v1/me/access`;
  no scope shown; nothing in the address but a record id.
- **Proving door (tests only)**: F-006 decision for `edit`, decide before replay, refused unless simulated and the
  harness marker.
- **Elevation routes**: F-008's design, behind the same request steps.

Details and the surface list: `ring-fencing-residency.md`.

## Threat model summary

`threat-model.md` covers seven elements and four LINDDUN flows. Top threats: a hidden record or field reaching the
browser (T-01, T-02; second check, masking; TS-10, TS-19); refused told apart from missing (T-03; TS-20); a restricted
read not logged (T-07; F-006 fail closed; TS-15); a cursor replayed across queries or leaking text (T-04; HMAC
binding; TS-36); a hidden-field sort telling values (T-06; refused in backend and mock; TS-11, TS-35); the test-only
door reaching a product start (T-08; layout test, server refusal, inventory; TS-30, TS-05); a live start (T-10;
TS-03); newly mounted elevation routes skipping a step (T-12; TS-37).

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02: pages ≤ 3 s (95%) | ask only for shown fields; 25 rows; one store call per list (plus one settings read when no page size) | TS-29 |
| NFR-PERF-03: search ≤ 5 s (95%) | one-table search with chosen fields (CR-F013-01); ≤ 25 hits second-checked | TS-29 |
| NFR-PERF-11 (Proposed): 2.5 s, 200 ms | measured and reported only (P12) | TS-29 |
| NFR-INT-09 / SIM §11.2: start < 5 min | parts in process; Vite dev server; a start over 300 s is a failure | TS-01 |
| NFR-PERF-10 | fields asked = fields shown; request counts per page reported | TS-10, TS-29 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Records mock / Dataverse (down, slow, throttled, bad data) | shell, navigation, other pages | read: "Something went wrong getting these records. Try again." (or the busy message); save: Story 4 words, input kept |
| Access log | nothing that needs a logged read | "The hub could not record this request, so nothing is shown. Try again later." |
| Backend | the shell's own pages | "The hub is not available right now. Try again in a few minutes."; save: "…Nothing you saved has been lost…" |
| AI (assistant mock) | the rest of the page | "AI is not available right now. The rest of this page still works." |
| A part at start | nothing (start refused) | the failure line naming the part and the reason |

## Cost, run and support impact

- **Cost model (D13)**: build effort only; zero new licence; zero cloud cost from F-013 (nothing deployed, no new
  package). Dataverse reads reuse the client's capacity, counted in TS-29. Cost owner: product owner.
- **Proposed build-or-run class**: build: feature development; run: licence reuse and platform hosting (F-011).
  Finance confirms.
- **Support and monitoring**: the start's result lines and the door inventory are the support tools for developers;
  backend logs carry the request id; the access log is F-006's.
- **Rollback**: revert the F-013 merge commits (CR-F013-01 with them), then `npm run generate` to rebuild pack 2.4.0
  and its seeds. No data migration, cloud resource or tenant change. If `sys-001.json` changed, the previous directory
  review matches again after the revert.

## Decisions and waivers

| ID | Summary | Owner | Status |
|---|---|---|---|
| ADR-F013-01 | One system definition for the command and the helper; Vite's JS API for the web app | architect | Proposed |
| ADR-F013-02 | Three read doors over F-006's read operations; POST search; bound opaque cursor | architect | Proposed |
| ADR-F013-03 | Building blocks in plain React with F-010 tokens; no new package (closes spec OI-01) | tech lead | Proposed |
| ADR-F013-04 | Test-only proving door for the form | product owner, security lead | Proposed (= DEC-F013-01) |
| CR-F013-01 | F-005 port, contract and mock: `orderBy`; search `tables` and `fields` (additive) | architect (F-005 owner) | Accepted at G3 (= DEC-F013-04) |
| CR-F013-02 | F-006 `access-bff.openapi.yaml`: part A `x-srih-door-kind: write` on `changeRecordScopeAndSensitivity`; part B `identity_unavailable` and `outcome_unknown` in the `Problem` type list (additive) | product owner as F-006 owner (WVR-001) | Accepted at G3 (items 1, 3, 5). **Assumption**: G3 item 1 calls part A "CR-F013-01"; held as part A here because that id names the F-005 change. Approver confirms at G4 |
| DEC-F013-01 | Prove the form through a test-only door mounted only by the helper (research R-11); Story 4 scenarios 2 to 11 | product owner + security lead (WVR-001) | Accepted at G3 (item 4) |
| DEC-F013-02 | Simulated-only proving page at `/framework/records/…` (R-14) | product owner | Accepted at G3 |
| DEC-F013-03 | Mount F-008's elevation routes at the contract's `/bff/v1/…`, through the same request steps (R-06) | architect | Accepted at G3 |
| DEC-F013-04 | Approve CR-F013-01 (R-08) | architect | Accepted at G3 |
| DEC-F013-05 | Pack version 2.5.0 (additive minor), every seed re-derived, every mock still starts (R-16) | synthetic-data owner (product owner role) | Accepted at G3 |
| DEC-F013-06 | FR-034 read as one message per problem type per context (read, save) (R-10); proposal words in `record-door-conventions.md` | product owner | Accepted at G3 |
| DEC-F013-07 | 40-task cap (G3: "Keep tasks.md within 40 tasks"): proposed move of FR-035's components no F-013 block uses (tile, card, role chip, AI label, source link) to a follow-up feature (R-20) | product owner | **Open**, decided at G4. `tasks.md` keeps all FR-035 components within 40 tasks, so rejecting the move needs no new task |
| DEC-F013-08 | List page size as a `setting` row `records.listPageSize` (default 25) (data-model §6) | product owner | Accepted at G3 |
| GAP-F013-01 | P10 gap: the form proved through a test-only door; F-014 repeats Story 4 scenarios 2 to 11 through its own door (G2 Q2 option a) | product owner | Recorded; carried to F-014 |
| OI-F013-01 | Confirm Dataverse `$orderby` with paging and search v2 per-entity `selectColumns` against the vendor's documentation | architect (F-005 owner) | Open, due at G5 (G3 item 7) |
| OI-F013-02 | If the pack regeneration changes `sys-001.json`, a person records a new directory review (F-004 FR-033) before the start test can pass | synthetic-data owner | Open, checked in the regeneration task; before G5 |
| OI-F013-03 | A distinct `outcome_unknown` problem type | product owner as F-006 owner | Closed at G3 by CR-F013-02 part B |
| OI-F013-04 | Cursor HMAC key: simulated keeps a per-start key in memory; hosted mode reads one key shared by every instance from configuration (F-011 Key Vault). No secret in browser code (G3 item 11) | architect | Open, before the first sandbox run; handed to F-011 |
| WVR-001 | Single approver (existing) | — | In force to 2027-03-31 |

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `scripts/local-system/` (3 modules) | FR-001 to FR-004, FR-006 | keep three start functions: they already drift (two run managers) |
| `tests/helpers/started-system.ts` | FR-004 | each test starts parts by hand: the W1 failure |
| `served-contracts.ts` and its guard test | FR-003 | an extension in each contract: edits other features' files |
| Mounting elevation routes | FR-003 (served when started) | leave unmounted: inventory fails |
| Three read doors (`record-doors.ts`) | FR-032 | one generic query door: harder to lint and read |
| `record-door-problems.ts` | FR-030, FR-034 | inline mapping per door: three copies |
| `record-cursor.ts` | G2 cursor rule, T-04 | pass the store cursor: binds nothing |
| `record-door-fields.ts` | FR-010 to FR-012, RDC-06 | allow any field: a sort or filter on a hidden field |
| CR-F013-01 | FR-010, FR-012 | backend-side sort: wrong across pages |
| `testRoutes` option and the proving door | FR-028 (G2 Q2 a) | component tests only: weaker than G2 asks |
| Web blocks and 15 components | FR-008 to FR-027, FR-035 | a component library: new dependency (ADR-F013-03) |
| `problem-messages.ts` | FR-034, FR-025 | messages in each block: drift |
| `list-view-state.ts` | FR-015 | `sessionStorage`: keeps a keyword in storage |
| Registries (quick create, palette, slots) | FR-021, FR-043, FR-044, FR-016 | each feature edits the shell: conflicts |
| Proving page | Stories 2 to 4 through the started system | a record-type screen: out of scope (A-02) |
| `framework-items.ts`, `framework-answer-key.ts` | FR-040, FR-041 | hand-written fixtures: forbidden by the brief |
| `test:perf:framework` script | FR-039 | run by hand: not repeatable |

## Requirement-to-design map

| ID | Plan section / component | Verification (D05 / D07) |
|---|---|---|
| FR-001 | `system-definition.ts`, `start-system.ts`, `start-local.ts` | TS-01 |
| FR-002 | `start-system.ts` failure path | TS-02 |
| FR-003 | `served-contracts.ts`; door inventory; elevation mounting | TS-05, TS-06, TS-37 |
| FR-004 | `tests/helpers/started-system.ts`; eight existing start tests moved onto it (G3 item 2) | TS-04, TS-39 |
| FR-005 | probe registration under `records-interface` | TS-07 |
| FR-006 | LS-01 mode check | TS-03 |
| FR-007 | one run manager; `resetMocks()` | TS-08 |
| FR-008 | `RecordList`, `ViewToggle`; `fields` parameter | TS-10, TS-14 |
| FR-009 | `ListPager`; page size setting; cursor stack | TS-10 |
| FR-010 | sort UI; `orderBy` (CR-F013-01); `record-door-fields.ts` | TS-11, TS-35 |
| FR-011 | `ListFilterBar`; list slots | TS-12 |
| FR-012 | `ListSearch`; `searchRecords` door; CR-F013-01 | TS-13, TS-35 |
| FR-013 | `includeArchived`; "Archived" marker | TS-14 |
| FR-014 | `LoadingState`, `EmptyState`, `ErrorState`, `AiUnavailableState` | TS-14, TS-27 |
| FR-015 | `list-view-state.ts` | TS-14 |
| FR-016 | `RecordPage`, `RecordHeader`, `StatusBar`, slots | TS-16 |
| FR-017 | `ActionBar` from `allowedActions` | TS-17 |
| FR-018 | `SensitivityBadge`; level text | TS-18 |
| FR-019 | `maskedFields`; `MaskedValue` | TS-19 |
| FR-020 | `NotFoundRecord`; one 404 body | TS-20 |
| FR-021 | `quick-create-registry.ts` | TS-21 |
| FR-022 | `RecordForm`, in-place edit | TS-25 |
| FR-023 | `useSave` in-flight state | TS-25 |
| FR-024 | `useSave` key per action; F-006 replies | TS-25, TS-26 |
| FR-025 | `problem-messages.ts` save context; `outcome_unknown` by type (CR-F013-02) | TS-25, TS-38 |
| FR-026 | `useSave` conflict path | TS-25 |
| FR-027 | `MultiCallResults` | TS-25 |
| FR-028 | no write door; proving door (DEC-F013-01); GAP-F013-01 | TS-05, TS-25, TS-30 |
| FR-029 | moved to F-016 | — |
| FR-030 | `records-bff.openapi.yaml`; conventions | TS-22, TS-23 |
| FR-031 | references to F-006 definitions; CR process (CR-F013-01, CR-F013-02) | TS-22, TS-38 |
| FR-032 | `record-doors.ts` over F-006 reads | TS-15 |
| FR-033 | request id path | TS-24 |
| FR-034 | `problem-messages.ts` | TS-23 |
| FR-035 | `shared/components/*` | TS-27 |
| FR-036 | `date-time.ts` | TS-27 |
| FR-037 | text nodes; `TruncatedText` | TS-27 |
| FR-038 | every block | TS-28 |
| FR-039 | performance config | TS-29 |
| FR-040 | `framework-answer-key.ts` | TS-33 |
| FR-041 | `framework-items.ts` | TS-32 |
| FR-042 | layout test; loaded data check | TS-34 |
| FR-043 | `record-page-slots.ts` | TS-21 |
| FR-044 | `palette-hook.ts` | TS-21 |
| SC-001 | start and inventory | TS-01, TS-05 |
| SC-002 | probe | TS-07 |
| SC-003 | answer-key comparison | TS-10, TS-13 |
| SC-004 | masking and not-found | TS-19, TS-20 |
| SC-005 | form fault runs | TS-25 |
| SC-006 | request id | TS-24 |
| SC-007 | accessibility | TS-28 |
| SC-008 | performance | TS-29 |
| SC-009 | answer key determinism | TS-33 |
| SC-010 | conventions | TS-22 |
| SC-011 | access-log entries | TS-15 |
| NFRs | see `nfr-verification-plan.md` | as listed there |

## Agent context update

The Spec Kit step that updates an agent context file is **skipped**: `AGENTS.md` and `CLAUDE.md` are human-owned.

## Complexity Tracking

No constitution exception. No waiver requested.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/013-record-screens-framework/spec.md` | changed at plan stage | see G3 pack |
| `governance/approvals/013-record-screens-framework/G2.yaml` | 2026-12-04 | `65a5aead19cd` |
| `specs/013-record-screens-framework/reviews/spec-review.md` | Pass 1 | `3725f96d67cf` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/design-reference.md` | Draft 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `967b17b44fea` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `specs/005-record-store-connector-and/contracts/record-store-port.md` | merged F-005 | `b383c085d87e` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | merged F-006 | `f9d8412f72ae` |
| `specs/008-audit-labels-security-monitoring/contracts/elevation-api.openapi.yaml` | 1.1.0 | `4869ac9db63e` |
| `scripts/start-local.ts` | this branch, before change | `ee9b384d25ac` |
| `services/bff/src/server.ts` | this branch, before change | `5d8f63d3b927` |
| `services/bff/src/access/access-reads.ts` | merged F-006 | `80cc7d64ada7` |
| `docs/architecture/architecture.md` | before this change | `57ef7e9a9aeb` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `.specify/presets/governed-sdd/templates/plan-template-governance.md` | governed-sdd 2.7.0 | `623b16a9509b` |
