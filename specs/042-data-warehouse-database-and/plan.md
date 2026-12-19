# Implementation Plan: Data Warehouse, Database and Reporting Tool Connectors

**Branch**: `sdd/F-042` | **Date**: 2026-12-08 | **Spec**: [spec.md](./spec.md). Approved at G2 at `497fee7cf753`. Changed at this stage to apply the G2 approval note, to correct one observed version, and to apply the plan-gate decisions (`checklists/spec-changes.md`). The Q4 and FR-026 change goes to the product owner at **G2** with this plan.

**Gate state**: revised after plan feedback 1, 2 and 3. OI-01 is **decided as "nothing approved yet"** (**DEC-F042-OI01**, 2026-12-08): the catalogue keeps `data_classes: []` and a placeholder location for SYS-016, SYS-025 and SYS-026, the due gate is "before any sandbox run", and the three connectors stay `blocked`. A push is refused when the export right removes any record inside the report's audience (PF3, N2; DEC-F042-26).

**Input**: Feature specification from `specs/042-data-warehouse-database-and/spec.md`. Depends on: none in `features.yml`. Consumes merged F-002, F-003, F-004, F-005, F-006, F-008, F-013, F-019 and F-043 (see "Cross-feature dependencies").

**Labels**:
- **Source**: a baseline or approved artefact, with its ID.
- **Decision**: a person's decision, with owner and date. **Decided (PF1)** is `review/plan-feedback-1.md` (product owner, also security lead and compliance owner under WVR-001, 2026-12-08); `review/plan-feedback-2.md` repeats it word for word below its heading (**Observed**).
- **Proposal**: this plan's choice, for a person to confirm. Approving G3 confirms those marked so.
- **Assumption**.
- **Observed**: checked in this checkout on 2026-12-08.

Every choice is a named decision `DEC-F042-nn` with an owner and a gate ("Decisions and waivers"). None that is undecided is marked satisfied.

## Summary

**Source**: FR-001 to FR-030, FR-007a, FR-007b; CON-24, CON-25, CON-26; SIM v1.5 §5.10 to §5.12; SYN v1.3 §8.3, §9.6, SYN-SEED-01 to 05, SYN-KEY-06. F-042 adds:

1. **Three connectors** on the F-002 framework, each acting as the signed-in person, with no service identity:
   - `connectors/data-warehouse/` (CON-24): load and load status, with no read-back;
   - `connectors/reference-database/` (CON-25): paged reads and named queries, with no write;
   - `connectors/reporting-tool/` (CON-26): dataset push and report status, with no access rule.

   Each **fails closed** while the catalogue approves no data class (Q1): `readiness()` is `blocked`/`OI-01`, and every operation is `not_allowed` before any call.
2. **Three mocks**: `mocks/data-warehouse/` (3455), `mocks/reference-database/` (3456) and `mocks/reporting-tool/` (3457). They copy SIM 5.10 to 5.12 from the same contract files, start with `npm run start:local`, and replace the generic seeded parts (ADR-F042-01).
3. **Three backend gateways**:
   - a warehouse-load gateway and a report-push gateway, in process with no route. **A load and a push are exports**: they go through F-006's access path (export right per record, access log before anything is sent, alert above 500 rows). A load reads what changed; a push is always a full snapshot, limited to the report's audience (ADR-F042-02). Restricted, ring-fenced and opinion-holding records never leave;
   - a reference-data gateway behind two new routes, `/api/v1/reference-data/*`. It applies `canSee` to every row and answers `not_available` within 1.5 seconds (ADR-F042-03).
4. **Seeds and answer key**: the generator gains the `reference-row` kind (300 rows) and routing that follows SYN 8.3 (new rules R17 to R19; R12 to R16 already exist). Records that must never be received are tagged `mustExclude`. The answer key gets per-item and per-test expectations, with a content checksum that is stable between runs (ADR-F042-04, CR-F042-01). The pack takes the next free minor (**Observed** `data/synthetic/config/pack.json` holds 2.31.0, giving 2.32.0), and all seeds are re-derived.
5. **One setting**: `report-audiences.json` (schema 1.0.0). **Three ring-fence probe doors.**

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** in `package.json` engines and devDependencies).

**Primary Dependencies**: existing pins only:
- tsx 4.20.6, Vitest 4.0.15, ESLint 9.39.1, Prettier 3.7.4, dependency-cruiser 18.9.0, `@types/node` 24.10.1;
- runtime ajv 8.17.1, ajv-formats 3.0.1, yaml 2.8.0, jose 6.2.19 (used by the identity mock);
- `node:https` and `node:crypto` (SHA-256).

There is no database or warehouse driver (**Observed**: no `pg` or `mssql`). **F-042 adds no package.**

**Storage**: no new store (FR-004, FR-008; DS-04 not triggered). Exports and reads are written to F-006's existing access log. Mock run state is held in memory per run (F-002). The reconciliation result is the log line `warehouse.load.reconciliation` (DEC-F042-07).

**Testing**: Vitest unit, contract, integration and security suites; contract validation of every mock reply; the five fault modes; fake timers for retries; the ring-fence probe. Detail: `test-strategy.md`.

**Target Platform**: developer workstation and CI (simulated mode). Sandbox does not exist for CON-24 and CON-25. For CON-26 it is run by a person once a vendor test system is named (OI-02).

**Project Type**: three shared libraries (connectors), backend modules and two routes, three test-only mock services, and a build-time generator extension.

**Performance Goals**: the backend reference answer within 1,500 ms at the 95th percentile, with the database in slow mode (P-05, SC-005; quick check T-DB-04). All mocks ready within 5 minutes (SIM-MCK-14).

**Constraints**:
- Synthetic data only.
- The signed-in person on every call; no service identity (Q7, A-05).
- Fail closed while `data_classes: []`.
- `opinion`, `restricted` and `prohibited` are never sent; a record that is restricted, ring-fenced or holds an opinion value is not sent at all.
- No load or push without the export right and a written access log entry.
- No live mode; no sandbox for CON-24 and CON-25.
- TLS 1.2 or higher.
- At most 5,000 rows a request.
- No copy kept in the hub.

**Scale/Scope**: seeds as data-model §8 (192, 302 and 40 items at pack 2.10.0, as an illustration); 25 seed files re-derived.

**Commands** (all existing, **Observed** in `package.json`; F-042 adds none):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (all suites) | `npm test` |
| Generate pack, seeds, answer key | `npm run generate` |
| Validate / reconcile pack | `npm run validate` / `npm run reconcile` |
| Start all mocks and the system | `npm run start:local` |
| Ring-fence probe | `npm run probe` |
| Contract lint (as CI runs it) | `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/042-data-warehouse-database-and/contracts/*.openapi.yaml --ruleset .spectral.yaml` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check | `python3 governance/scripts/check_graph_scopes.py` |

## Constitution Check

*A gate before Phase 0, re-checked after Phase 1.* **Re-run against constitution 1.6.0** (G3 change request, tasks feedback 1; **Observed** `.specify/memory/constitution.md` hash `b181f3125d7d`; 1.5.0 added P21 and 1.6.0 added the P10 answer-key rule). Every principle is mapped to its control in `governance/gates/gate-catalogue.yaml` 2.7.0, and to where its evidence is. Where the catalogue has no control, the table says so.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, SC and touched NFR maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 checked at G4 |
| P2 Readable by the pair | GTE-READ-01 | One folder per connector and mock; one `mapping.ts`, one `named-queries.ts`, one `loadChecksum`; glossary names; rule ids WM-/DB- in code and tests | Project Structure; data-model §3.2, §4.3, §7 | PASS at plan; confirmed at G5 |
| P3 Simplest approved solution, reuse | No catalogue control | **Reused, not redefined**: F-006 `canSee`, `accessOf`, `decideAction`, `roleStep`, `logReturnedRows` and `refuse`; F-008's `mass_export` rule; F-003 `userMaySee`, `computePermittedViewers`, `deriveMockSeed`, `reconcileSeedWithPack` and `mock-seed.schema.json`; F-005 `listChangesSince`, `CallContext` and canonical `x-data-class`; F-002 `MockRunManager`, fault modes, request log, seed loader, `rebaseSeedDates`, `filterDataClasses`, `retryConnectorCall`, `withTimeout`, `CircuitBreaker`, `createPerUserRateLimiter`, `selectConnectorMode` and `SharedErrorCategory` (`not_allowed`, `log_unavailable`); F-019 `verifyMockToken`; F-008 `flow.failed`; F-043 `DoorId` values; F-007 `GatewayUser`. **Defined for the first time**: `loadChecksum`, the readiness constants, `NAMED_QUERIES`, the `report-audiences` setting, rule ids WM-01 to 06 and DB-01 to 03, the `mustExclude` seed flag, `CT-` test ids, and the `EXPORT_DOORS` and `REFERENCE_DOORS` sub-door lists. **Changed through CR**: F-003 routing and pack kinds (CR-F042-01); F-006's access path (CR-F042-03) | "Simplicity check"; research R-01 to R-22 | **Condition**: E06 at G5 |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | BFF + connector for all three (IA-01 "warehouse, database or reporting tool"); no direct call; vendor shapes stay in the connectors | "Integration decisions"; architecture §33 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | Four OpenAPI 3.1 files, two JSON schemas and the ports contract are written before code | `contracts/` | **Parse: passed** (**Observed** 2026-12-08: the six files load and compile, every `$ref` resolves). **Lint: NOT RUN** (running Spectral was refused by this session's permission settings), so P5 is **not** marked passed. Lint: a person, before this gate or by G5 (owner: tech lead) |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04 | Every call acts as the signed-in person. **No service identity is used or added** (Q7, A-05), so there is no system-owned record write and no count-only service query. Mocks accept identity-mock person tokens only. No secret in code. No Graph scope | ADR-F042-02; `threat-model.md` S-01, S-02; T-ID-01 to 03 | **Condition**: OI-03 (identity with no user present) is the architect's, before any scheduled load. Simulated mode needs nothing more |
| P7 One access rule on every surface | GTE-RF-01 | F-006's access path on load and push (export right, log); `canSee` on the reference read; ring-fenced rows never leave; decided on every request; fail closed (missing scope or level, missing audience setting, empty catalogue, log down); no kept reply | `ring-fencing-residency.md`; T-RFP-01, T-EXP-01 to 05, T-WH-09, T-RP-07, T-DB-09 to 11 | **Condition**: simulated early warning only (CF-21); real evidence needs a named product (RF-F042-01) |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | A record holding an opinion is never sent (**Decided (PF1)**); `madeBy` not mapped (DEC-F042-23); no AI runs; build-time content writing under WVR-002 | `privacy-assessment.md` | PASS for G3 evidence; the compliance owner decides DEC-F042-23 |
| P9 Data stays in Australia | GTE-RES-01 | Every component's location is recorded; targets not recorded, so blocked (FR-018); mocks on loopback | "Processing location" | PASS (the targets are gated, not assumed) |
| P10 Test first, synthetic data, served when started, **answer key (1.6.0)** | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | **Answer-key rule (1.6.0)**: every test that checks seeded records takes its expected results from `answer-key.json` or `export-expectations.json` (SYN-KEY-06), counts the answer-key cases it ran and **fails when the count is zero**; one shared helper (`tests/helpers/answer-key-cases.ts`) does the counting. The two cases that need a record made at run time (`own-G` commitment, eight-class item) are seeded through the generator with answer-key entries, so no test is exempt. Every test fails before its code. Seeds are generator-built. **Each mock, both routes and all three probe doors are reached through `startSystem()` at least once** (T-STR-01, T-BLK-01, T-WH-01, T-DB-01, T-RP-01, T-RFP-01). The load and push gateways have no route; they are reached in process from the started system's backend parts, and F-047 adds the sample call | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job `not_built`; sandbox parity is a person's (T-PAR-01) |
| P11 Resilience and clear failure | No catalogue control | Never reported as done when not done; re-run replaces; breaker; `flow.failed`; the page gets `not_available` and still loads | "Performance and reliability"; S1 to S3 failure paths | PASS |
| P12 Performance within budget | GTE-PERF-01 | P-05 budget checked by a quick test; load runs belong to the end-to-end pass before F-036 | `nfr-verification-plan.md` | **Condition**: P-05 values are Proposals; the headroom (NFR-PERF-10) is measured when a product is named |
| P13 Accessibility | GTE-A11Y-01 | No user interface | — | NOT APPLICABLE: F-042 adds no screen. The page that shows reference data is a later feature's |
| P14 Cost is a design input | GTE-COST-01 | Zero run cost stated with its reason; no licence | `cost-model.md` | PASS |
| P15 Approved technology only | GTE-ARCH-04 | Radar `data_and_reporting` entries for CON-24, 25 and 26 (`trial`: built against a mock); no new package | radar 2.7.0 lines 60 to 62 | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Reports and audiences are a setting; tables, queries and limits are connector constants for a generic stand-in, replaced when a product is named (SYN-EXT-05) | data-model §6 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` §33 gives the context, containers, boundaries and five sequences with failure paths | `docs/architecture/architecture.md` | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | CON-24, 25 and 26 with their mocks, mocks built first; mocks never imported by product code; live refused; certification left for a person | `connector-specifications/`, `mock-specifications/` | PASS for simulated scope |
| P19 Nothing leaves on its own | GTE-INT-04 | A load or push runs only on a person's request (Q3); no schedule; nothing to an unapproved recipient (fail closed) | Integration decisions | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | Dataverse stays the system of record; the warehouse and reporting tool receive approved exports; reference data stays in the client database; no copy in the hub | ADR-F042-02 | PASS |
| P21 A screen is built when it is seen (1.5.0) | No catalogue control | F-042 adds or changes no screen, so no picture comparison applies | — | NOT APPLICABLE: no screen (same reason as P13) |

**Post-design re-check**: no breach found, so no waiver is needed (no F13).
- Four rows are conditions, not passes: P3 (E06 at G5), P6 (OI-03), P7 (simulated early warning) and P12 (Proposal values; headroom later).
- One row is **not passed**: P5 (contract parse passed; lint not run).

## G2 approval note: how it is applied

| Note item | Applied where |
|---|---|
| (1) Restate US1-3 and SC-003 for A-07, and add a case run as a user who can see the restricted plants | `spec.md` US1-3, US3-2 and SC-003 (`checklists/spec-changes.md` rows 2 to 4). Tests T-WH-03 (`exec-R` = `executive` `1c38d549135e`, restricted in both scopes, plus the plants given directly) and T-RP-02 |
| (2) Correct the hub-wide clearance line | `spec.md` Clarifications (spec-changes row 1) |
| "Catalogue data-class and residency open items ... due before G3; the connectors send nothing and fail closed until then" | **Observed**: the catalogue is unchanged (`1b2e5801a998`). **Decided: DEC-F042-OI01** (`governance/decisions/DECISIONS.md`, as DEC-F041-OI02): nothing is approved yet; the due gate moves to **before any sandbox run**; sandbox and live stay refused until a person records the classes and an Australian location. The connectors stay `blocked` in the started system (DEC-F042-10), so T-BLK-01, T-DB-08, T-RP-06 and quickstart step 5 read the real catalogue. The catalogue is human-owned (`checklists/open-items.md`) |

## Plan-gate feedback: how it is applied

| Item | Applied where |
|---|---|
| B2 loads and pushes are exports | data-model §2, §9.1; ports §5; ADR-F042-02; CR-F042-03; threats R-02, I-08, E-04; T-EXP-01 to 05 |
| Ring-fenced rows not sent | data-model §3.3 rule 3; R-22; WM-03; spec Q4, FR-026 (`spec-changes.md` rows 6 to 12) |
| B6 whole row excluded for opinion | data-model §3.3 rules 5 and 6; WM-03; T-WH-03, T-RP-02 |
| B7 full snapshot | data-model §5; ports §5; R-10; T-RP-07, T-RP-08 |
| OI-01 (DEC-F042-OI01: due before any sandbox run) | "Decisions and waivers"; `open-items.md` |
| N2 narrower export right | data-model §5 step 3; ports §5 "Push"; ADR-F042-02; threat T-05; T-RP-09; DEC-F042-26 |
| B1 second read | data-model §2; R-01; architecture S1, S3; T-WH-11 |
| B3 routing ids | data-model §8; R-12; ADR-F042-04; CR-F042-01 |
| B4 types | Both export contracts; data-model §3.2; T-MAP-01 |
| B5 checksum | data-model §3.1, §9.2; R-07; T-WH-04, T-KEY-02 |
| B8 duplicate mode | data-model §7; warehouse mock §5; T-FLT-05, T-WH-04 |
| Token audiences and sources | R-05; ports §5; WM-01; T-ID-02, T-ID-03 |
| Rate limits; T-DB-04 estimate | R-16, R-20 |
| Attempt limit; breaker visibility | ports §1 (`CallLimits`, `BREAKER-OPENED`); T-FLT-02, T-FLT-03 |
| Nothing to send; over 5,000 | data-model §3.1; T-WH-12 |
| Reconciliation log entry | data-model §9.1; R-08; DEC-F042-24 |
| DEC-F042-23 and privacy §2 | data-model §3.2; `privacy-assessment.md` §1, §2; threat P-I1 |
| `sourceRecordId` | data-model §8; seed profile schema; T-SEED-08 |
| Two residual risks | `ring-fencing-residency.md` RF-F042-04, -05 |
| 403, `/_srih/status`, `research.md` answer shape | Three target contracts; ports §1; connector specifications; R-15 |
| Australian residency strings | data-model §1; R-06; T-LOC-01 |
| P3 wording | Constitution Check |
| Contract parse and lint | P5 row: parse passed, lint not run |

## Cross-feature dependencies

`features.yml` lists none for F-042. These merged features are consumed. None is edited except through CR-F042-01 and CR-F042-03, and none is forked.

- **F-002 Connector and mock framework** (plan `03b84aa6cf4f`). **Consumed**: `connectors/shared/*` (result, errors, retry, `withTimeout`, breaker, request context, class filter, mode, target limits, per-user limiter, `loadOpenApiContract`) and `mocks/shared/*` (run manager, fault modes, request log, seed loader, `rebaseSeedDates`, seed-review check, status). **Extended additively**: two new files, `connectors/shared/readiness.ts` and `connectors/shared/load-checksum.ts`. Nothing existing changes. **Missing**: a common `health()` and `capabilities()` shape, which each connector defines in its port, as F-007 and F-019 did.
- **F-003 Synthetic data pack** (plan `6b43422e2c4f`). **Consumed**: the generator, `deriveMockSeed`, `reconcileSeedWithPack`, the answer key, the plants (R6) and fault fixtures (R9), and `mock-seed.schema.json`. **Changed through CR-F042-01**: the `reference-row` kind; routing R7 and new R17 to R19 (R1 to R16 stay), with the rule-shape change; `CON-25` in `connectorSystems`; `mustExclude` and `hubRecord` in seed forms; the new `export-expectations.json`. **Missing**: answer-key entries for fault fixtures (added here).
- **F-004 Sign-in** (identity mock). **Consumed**: identity-mock JWTs for seeded people, and the seed-review check for directory seeds. **Missing**: an on-behalf-of exchange. It is not needed in simulated mode (R-05), and there is no sandbox here.
- **F-005 Record store** (plan `412609e38497`). **Consumed**: `RecordStorePort.listChangesSince`, `readRecord`, `listRecords` and `CallContext`, and canonical types and `x-data-class` for `interaction`, `commitment` and `risk`. Nothing missing.
- **F-006 Access model** (plan `8a189013054f`). **Consumed**: `canSee`, `decideAction`, `accessOf`, `UserAccess`, the access request, record facts and logging steps, `storeTokenFor`. **Changed through CR-F042-03**: a new file `access/access-exports.ts`, and two optional inputs (`neverHold`, `totalRows`) on `logReturnedRows`. **Missing**: a bulk or unmasked export read, which that new file adds.
- **F-008 Audit and security events**. **Consumed**: `buildSecurityEvent` and `enqueueSecurityEvent` with `type: "flow.failed"`; the detail keys `flowId`, `step`, `refusal`, `requestId` (all allowed, **Observed**); the `record.export` event and the `mass_export` alert rule (above `exportAlertThresholdRows`, 500 in the simulation profile). Nothing missing.
- **F-013 Started system and backend routes**. **Consumed**: `startSystem()`, `system-definition.ts`, `SEEDS_WITH_THEIR_OWN_PART`, and the backend route pattern and shared request steps. Nothing missing.
- **F-019 Assistant**. **Consumed**: the `verifyMockToken` pattern of `mocks/assistant/rules.ts` and the backend contract conventions (problem types, `/api/v1/`).
- **F-043 Scenario engine and probe**. **Consumed**: the fault switch and the door registry; three sub-doors are added.
- **Not dependencies, but they share files** (the tech lead sequences merges):
  - any feature that bumps the pack (the next free minor is taken at merge time, **Decided (PF1)**);
  - F-047 (reads `readiness()`; needs OI-01);
  - F-012 (a future schedule; needs OI-03);
  - F-036 (end-to-end speed pass).

**New shared modules named for later features**:
- `connectors/data-warehouse/`, `connectors/reference-database/` and `connectors/reporting-tool/`: the only ways to reach SYS-016, SYS-025 and SYS-026;
- `services/bff/src/exports/`: the warehouse-load and report-push gateways, which later features and F-047 call;
- `services/bff/src/reference-data/`: the reference gateway;
- `connectors/shared/readiness.ts`: the shared "blocked" text F-047 shows;
- `services/bff/src/config/report-audiences.json`.

## Project Structure

### Documentation (this feature)

```text
specs/042-data-warehouse-database-and/
├── plan.md, research.md, data-model.md, quickstart.md
├── contracts/
│   ├── data-warehouse.openapi.yaml        # SIM 5.10; CON-24 and the warehouse mock both read it
│   ├── reference-database.openapi.yaml    # SIM 5.11; CON-25 and the database mock
│   ├── reporting-tool.openapi.yaml        # SIM 5.12; CON-26 and the reporting mock
│   ├── reference-data-bff.openapi.yaml    # the two backend routes (CR-F042-02)
│   ├── wider-backend-ports.md             # ports and gateways (in process)
│   ├── wider-backend-seeds.schema.json    # profile of F-003's mock-seed schema
│   └── report-audiences.schema.json       # the setting
├── architecture/ADR-F042-01..04-*.md
├── connector-specifications/CON-24.md, CON-25.md, CON-26.md   # D11
├── mock-specifications/warehouse-mock.md, database-mock.md, reporting-mock.md   # D15
├── threat-model.md (D04), privacy-assessment.md (D12), ring-fencing-residency.md (D14)
├── nfr-verification-plan.md (D05), test-strategy.md (D07), cost-model.md (D13)
├── checklists/spec-changes.md, checklists/open-items.md
└── review/replanning-items.md
```

### Source Code (repository root)

```text
connectors/
  ├── shared/readiness.ts, shared/load-checksum.ts   # NEW files, additive (F-002 module)
  ├── data-warehouse/        # NEW, CON-24: SPEC.md, port.ts, settings.ts, mapping.ts, warehouse-client.ts,
  │                          #   vendor-errors.ts, data-warehouse-connector.ts, index.ts (the only place mode and catalogue are read)
  ├── reference-database/    # NEW, CON-25: ... named-queries.ts (the one list), database-client.ts, ...
  └── reporting-tool/        # NEW, CON-26: ... reporting-client.ts, ... (no access rule)
mocks/
  ├── data-warehouse/        # NEW, test-only: SPEC.md, server.ts (3455), store.ts, rules.ts (WM-*), faults.ts, description.ts
  ├── reference-database/    # NEW, test-only: server.ts (3456), store.ts, rules.ts (DB-*), cursors.ts, faults.ts, description.ts
  ├── reporting-tool/        # NEW, test-only: server.ts (3457), store.ts, rules.ts, faults.ts, description.ts
  └── ring-fence-probe/door-registry.ts   # + EXPORT_DOORS, REFERENCE_DOORS and their adapters
services/bff/src/
  ├── access/access-exports.ts                                                         # NEW (CR-F042-03)
  ├── access/access-logging-steps.ts                                                   # + neverHold, totalRows (CR-F042-03)
  ├── exports/warehouse-load-gateway.ts, report-push-gateway.ts, report-audiences.ts   # NEW
  ├── reference-data/reference-data-gateway.ts, limits.ts                              # NEW
  ├── api/reference-data.ts                                                            # NEW route handler
  ├── server.ts                                                                        # + two routes (5 steps)
  └── config/report-audiences.json                                                     # NEW setting 1.0.0
data/synthetic/
  ├── reference-rows.ts                     # NEW: 300 rows (projects, sites)
  ├── types.ts                              # + kind "reference-row"
  ├── config/seed-routing.json              # R7 changed; new R17, R18, R19; CON-25; R1 to R16 unchanged (CR-F042-01)
  ├── derive-seeds.ts, generate-pack.ts, test-plants.ts   # rule shape, mustExclude, hubRecord, answer key, export-expectations
  ├── wider-backend-forms.ts, export-checksum.ts          # NEW: seed row forms; the answer key's content checksum
  └── config/pack.json                      # packVersion + one minor
mocks/shared/person-token.ts                # NEW: a person's token for one target's audience (simulated only)
scripts/simulated-wider-backend-services.ts # NEW: where the started system gets each token
scripts/local-system/system-definition.ts   # three parts; SEEDS_WITH_THEIR_OWN_PART
tests/{unit,contract,integration,security}/ # F-042 suites (test-strategy.md)
```

**Structure decision**: extend F-002 to F-043. Connector and mock live in separate folders (SIM-CON-10). Each connector imports only its own folder and `connectors/shared/`; this is **Observed** as the rule `connectors-are-independent` in `.dependency-cruiser.cjs`, which is why the shared readiness and checksum go in `connectors/shared/`. Product code never imports `mocks/`. The mocks import `connectors/shared/load-checksum.ts`, which is product code, and that direction is allowed.

## Requirement-to-design map

| Requirement | Plan section / component | Verification |
|---|---|---|
| FR-001 | Load gateway (F-006 export path: changes, second read, export right); CON-24 row rules and mapping | T-WH-01, T-WH-02, T-WH-09 to 12, T-EXP-01, T-EXP-02 |
| FR-002 | Gateway reconciliation; log line; `flow.failed` | T-WH-04 |
| FR-003 | `loadId` replace (WM-05); `failAfterRows` | T-WH-05, T-WH-06, T-FLT-02 |
| FR-004 | No store; no read-back operation | T-WH-07, T-WH-08 |
| FS-ACC-02, FS-ACC-08, NFR-SEC-L01, NFR-SEC-D05, DS-19 (touched by the export decision) | Export right, access log, bulk alert | T-EXP-01 to 05, T-DB-13 |
| FR-005 | `readReferencePage`; no write | T-DB-01, T-DB-06 |
| FR-006 | `NAMED_QUERIES`; mock DB-02 | T-DB-02, T-DB-03 |
| FR-007 | Backend routes; 1,000 ms limit; `not_available` | T-DB-04, T-DB-07, T-DB-08 |
| FR-007a | Reference gateway `canSee` per row | T-DB-09, T-DB-10, T-DB-11 |
| FR-007b | The user's token passed to CON-25; WM-01 | T-ID-03 |
| FR-008 | No cache, store or row logging | T-DB-05 |
| FR-009 | Push gateway (full snapshot; audience ∧ requester ∧ export right); CON-26 without an access rule | T-RP-01, T-RP-05, T-RP-07, T-RP-08 |
| FR-010 | `readReportStatus` | T-RP-03 |
| FR-011 | Contract validation; `flow.failed` | T-RP-04 |
| FR-012 | Readiness (OI-01); class filter; dropped-field log; test-only record | T-BLK-01, T-BLK-03, T-WH-03, T-RP-02, T-DCF-01 |
| FR-013 | `health`, `capabilities`, shared errors | T-OPS-01 |
| FR-014 | Limits (DEC-F042-08) | T-FLT-01 to 05 |
| FR-015 | Person identity; D11 files state OI-03; contract files | T-ID-01, T-ID-02; review E12 |
| FR-016 | One `mapping.ts`; required tests | T-MAP-01, T-FLT-*, T-DCF-01, T-RID-01 |
| FR-017 | Mode settings; sandbox gates | T-MODE-01, T-MODE-02, T-PAR-01 |
| FR-018 | Location gate | T-BLK-02, T-LOC-01 |
| FR-019 | Request id through gateway, connector and mock log | T-RID-01 |
| FR-020 | TLS 1.2 minimum | T-TLS-01 |
| FR-021 | Per-user limiter, test-only | T-RATE-01 |
| FR-022 | No direct call | T-DIR-01 |
| FR-023 | Three mocks; descriptions | T-MCK-01, T-MCK-06 |
| FR-024 | Common mock rules | T-ID-02, T-MCK-02 to 05, T-STR-01, T-SEC-01 |
| FR-025 | Seeds by script; pack version; offsets | T-SEED-01 to 05 |
| FR-026 | Routing and count definition (data-model §8) | T-SEED-06 |
| FR-027 | Content rules; same forms | T-SEED-07, T-SEED-08 |
| FR-028 | Pack bump; re-derive all | T-SEED-09 |
| FR-029 | Answer key per item and per test | T-KEY-01 to 03 |
| FR-030 | Three probe doors | T-RFP-01 |
| SC-001 to SC-014 | As `test-strategy.md` "Success criteria to tests" | same |
| NFRs touched | As `nfr-verification-plan.md` | same |

## Architecture views

The context, the containers of the started system, the trust boundaries B1 to B6, and five text sequences (load, reference read, push, blocked, mock start), each with its failure path, are in `docs/architecture/architecture.md` §33 (added in this step).

## Integration decisions

**Source**: the IA-01 matrix; `integration-catalogue.yaml` SYS-016 (`pattern: "connector"`), SYS-025 (`"bff + connector"`) and SYS-026 (`"connector"`), each `acts_as: "service"` (not used here; Q7, OI-03).

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Warehouse load and status | SYS-016 | CON-24 | Backend gateway + connector | "warehouse, database or reporting tool"; "hub access rules applied"; "target throttles" | Built in F-042 (`mocks/data-warehouse`) | None exists | `data-warehouse.openapi.yaml` | S1, S4 |
| Reference read and named queries | SYS-025 | CON-25 | BFF + connector | as above; "Sensitive or higher, or ring-fenced" | Built in F-042 (`mocks/reference-database`) | None exists | `reference-database.openapi.yaml`, `reference-data-bff.openapi.yaml` | S2, S4 |
| Report push and status | SYS-026 | CON-26 | Backend gateway + connector | as above | Built in F-042 (`mocks/reporting-tool`) | Vendor test system once named (OI-02) | `reporting-tool.openapi.yaml` | S3, S4 |
| Read hub records for a load or push | SYS-006 | CON-08 (F-005) | F-006's access path over the connector, as the user | as F-005 | F-005 (`mocks/record-store`) | As F-005 | F-005 | S1, S3 |
| Person tokens | SYS-001 (mock identity) | CON-01 (F-004) | — | — | F-004 | — | F-004 | all |

### Direct calls (NFR-INT-06)

None. The web app calls no service directly in this feature.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Graph scopes**: none added or used. The three targets are not Microsoft services.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Gateways, CON-24, CON-25, CON-26 | radar backend runtime | in transit only (`general` in tests) | Workstation and CI now; UST Azure Australian region when hosted (F-011) | Yes |
| SYS-016, SYS-025, SYS-026 | catalogue `residency: "<must be Australia>"` | none approved | Not recorded | **Unknown, so blocked** (FR-018, P-01) |
| Three mocks | radar: mock services (simulation only) | synthetic | Loopback | Yes (no hub data) |
| Pack generator, seeds, answer key | F-003 | synthetic | Repository | Yes |
| Build-time content writer (coding agent) | WVR-002 | synthetic content only | Outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data |
| Logs, diagnostics, security outbox | F-002, F-008 | general (ids, counts, classes) | As the process | Yes |

## Access design

**Source**: FR-001, FR-007a, FR-009, FR-030; FS-ACC-03, FS-ACC-04, FS-RPT-04; NFR-RF-01. The role and scope model is F-006's.

- **One rule, three surfaces**: the load uses `canSee(requester)` and the export right per record; the push uses `canSee(audienceAccess) ∧ canSee(requester)` and the export right; the reference read uses `canSee(user)` on each row. The mocks' copy uses `userMaySee`, for early warning only.
- **Row rules** (data-model §3.3): restricted, ring-fenced and opinion-holding records never leave.
- **Logged**: every export and restricted read, before anything is sent; never held; bulk alert above 500 rows.
- **Decided every time** (P7): a re-run, a repeated push or the next page is decided against the current settings. Nothing is kept, so no kept reply can bypass the decision.
- **Fail closed**:
  - A missing scope or level refuses the row.
  - `hub-wide` and ring-fenced (`retail-facing`, `network-and-retail-facing`) records are not sent to the warehouse or a report.
  - An access log that cannot be written stops the load or push.
  - A missing or invalid audience setting refuses every push.
  - An empty catalogue blocks everything.
  - A failure in the F-006 settings read gives 503 or `unavailable`, never a default.
- **Hidden means absent**: filtered reference rows are dropped with no count and no gap, so the answer has the same shape whether or not rows were filtered.
- **Identity**: the person's own token on every call; there is no service path.

Detail: `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| Load or push carries records the requester may not see or export | F-006 access path; `decideAction` per record | T-WH-09, T-RP-07, T-EXP-01, T-EXP-02, T-RFP-01 |
| An export nobody can trace, or a bulk export unnoticed | Access log before sending; `mass_export` above 500 rows | T-EXP-03 to 05 |
| Push carries rows outside the audience | Audience ∧ requester; validated setting; fail closed | T-RP-01 |
| Restricted, ring-fenced or opinion-holding record leaves | Whole record left out; tested with `exec-R` and with plants given directly | T-WH-03, T-WH-10, T-RP-02 |
| Sign-in token replayed to a target | One audience per target | T-ID-02, T-ID-03 |
| Free text or injection reaches the database | `NAMED_QUERIES`; schemas with `additionalProperties: false` at three layers | T-DB-03 |
| Test-only approved list used in a running environment | Accepted only in simulated mode, only from `tests/` | T-BLK-03 |
| Values in logs | Name, class and id only; payload-free diagnostics | T-WH-03, T-WH-07, T-DB-05 |
| Service identity reads everything | No service path; mocks refuse the service persona | T-ID-01, T-ID-02 |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| P-05: backend reference answer ≤ 1,500 ms at p95, with the database slow | `CallLimits`: one attempt, aborted at 1,000 ms; `not_available` | T-DB-04 (quick check, 20 requests sent together) |
| FR-014: attempt limit below 10 s | 8,000 ms; 2 retries; 500 ms back-off; breaker 5 / 30,000 ms | T-FLT-01 to 05 |
| SIM-MCK-14: 5-minute ready | Each mock loads one seed | T-STR-01 |
| NFR-PERF-10 | Per-user limiter with a test-only limit | T-RATE-01; headroom when a product is named |

| Dependency down | What still works | What the caller is told |
|---|---|---|
| Warehouse | Everything else; nothing kept | `unavailable` / `timeout` / `throttled`; a re-run replaces |
| Database | Pages load; reference data shows as not available | 200 `not_available` |
| Reporting tool | Everything else; the report keeps its last rows | `unavailable` / `bad_data`, plus `flow.failed` |
| Record store (CON-08) | Nothing is sent to the targets | CON-08's category |
| Access log | Nothing is sent; reference pages with ring-fenced rows are refused | `log_unavailable` (503 on the route) |
| Catalogue not approved (today) | Nothing is sent | `not_allowed` / `OI-01` |

## Cost, run and support impact

- **Cost model (D13)**:
  - Build is engineering effort only.
  - Run cost in this build is **zero**: every call is to a loopback mock with synthetic data, and live is out of scope. No new licence; the targets are the client's own systems. Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build only; no run line.
- **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring**:
  - payload-free diagnostics per call;
  - the `warehouse.load.reconciliation` log line;
  - `export` and `read` access log entries, and `record.export` events;
  - `flow.failed` events (`flowId` `warehouse-load`, `report-push` or `reference-read`);
  - the mocks' status pages.

  Production monitoring is F-011's.
- **Rollback**: revert the feature's merge commit. This:
  - removes the connectors, mocks, gateways, export read functions, routes, setting, probe doors and generator extension (access log entries already written stay);
  - brings back the generic seeded parts, routing R7 and the previous pack with its seeds in the same revert (`npm run generate` reproduces them).

  No data migration, cloud resource or tenant change is involved, and nothing is stored in the hub. A partial rollback (keep the pack, drop the connectors) is not supported, because seeds and code move together. The directory review records written for the bump stay as history.

## Decisions and waivers

Owners are roles. Under WVR-001, the product owner holds the tech lead, architect, security lead and compliance owner roles. A decision that needs a person's later action keeps an owner and a gate, and is not marked satisfied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| G2 note | (1) US1-3, SC-003 restated plus restricted-cleared case; (2) clearance line corrected | Product owner | 2026-12-05 | **Decided**, applied (spec-changes rows 1 to 4) |
| Q1 to Q7, A-04 to A-09 | Spec decisions and assumptions (confirmed at G2) | Product owner | G2 | **Decided** |
| PF1: B1 to B8 and "worth fixing" | Plan-gate feedback ("Plan-gate feedback: how it is applied") | Product owner | 2026-12-08 | **Decided**, applied |
| PF1: ring-fenced rows | The classification standard wins; spec Q4 and FR-026 change | Product owner | G2 (spec) | **Decided**; spec re-approval **pending** |
| ADR-F042-01 | Three dedicated mocks replace the generic parts | Tech lead | G3 | Proposed |
| ADR-F042-02 / DEC-F042-02 / CR-F042-03 | Loads and pushes are exports through F-006's access path; no copy | Architect; security lead | G3 | Rule **Decided (PF1)**; CR Proposed |
| ADR-F042-03 / DEC-F042-14 / CR-F042-02 | Backend reference routes (new public interface), plus ports 1.0.0 | Architect | G3 | Proposed |
| ADR-F042-04 / DEC-F042-12 / CR-F042-01 | `reference-row` kind; routing R7 changed, new R17 to R19, rule shape; `CON-25` | Tech lead; product owner (content) | G3 | Proposed |
| DEC-F042-01 | Pack = the next free minor at merge time (**Observed** base 2.31.0, giving 2.32.0). All seeds re-derived. The product owner writes the two version-only directory review records (GEN and GEN-009-R) then; the pack task is early, so the build's own stop for them comes early | Product owner (reviewer, WVR-001) | At implement and merge | **Decided (PF1)**; records pending |
| DEC-F042-03 | The counted kinds are exactly `interaction`, `commitment`, `risk`; hub-only kinds are excluded from the seed (SYN-CHK-08) | Product owner | G3 | Proposed |
| DEC-F042-04 | The warehouse and reporting mocks start with nothing received; the seed is the rows they may be sent | Tech lead | G3 | Proposed |
| DEC-F042-05 | `loadChecksum` over every value (reconciliation); `contentChecksum` without run-time values (answer key) | Architect | G3 | Proposed |
| DEC-F042-06 | ≤ 5,000 rows a request, more is refused (not split); `failAfterRows` run setting | Architect | G3 | Proposed |
| DEC-F042-07 | Reconciliation is one `warehouse.load.reconciliation` log line, plus `flow.failed` on mismatch; no store | Architect | G3 | Proposed |
| DEC-F042-08 | Limits (research R-16) | Architect | G3 | Proposed |
| DEC-F042-09 | Ports **3455** (warehouse), **3456** (database), **3457** (reporting). **Observed** in `scripts/local-system/system-definition.ts`: 3443 to 3454 are taken (3448 F-041, 3449 F-027, 3450 F-037, 3451 F-040, 3452 F-037, 3453 and 3454 F-033); T001 re-checks that these three are free | Tech lead | G3 | Proposed (G3 change request) |
| DEC-F042-10 | Readiness from the catalogue; `not_allowed`/`OI-01`; test-only record only in tests. The catalogue stays at `data_classes: []` and a placeholder location per **DEC-F042-OI01**, so the started system is `blocked` for all three connectors until a person records both | Architect; security lead | G3 | Proposed; its catalogue premise is **Decided: DEC-F042-OI01** |
| DEC-F042-11 | Reference tables (60 projects, 240 sites), two named queries, page size 50 | Product owner | G3 | Proposed |
| DEC-F042-13 | Report audience setting `report-audiences.json` 1.0.0; `RPT-EXEC-001` covers commitments and risks | Architect; compliance owner | G3 | Proposed |
| DEC-F042-15 | Mocks accept identity-mock person tokens for their own audience only | Security lead | G3 | Proposed (accepted at PF1) |
| DEC-F042-16 | Probe sub-doors `warehouse-load`, `report-push`, `reference-read` | Tech lead | G3 | Proposed |
| DEC-F042-17 | A push is always a full snapshot that replaces the dataset | Architect | G3 | **Decided (PF1)** |
| DEC-F042-18 | Reference rows follow the baseline storyline text; the phrase-bank mismatch goes to replanning | Product owner | G3 | Proposed |
| DEC-F042-19 | Test requesters (research R-14); re-read at T001 | Tech lead | G3 | Proposed |
| DEC-F042-20 | CON-26 sandbox refused until `CON26_SANDBOX_SYSTEM` is named | Product owner | OI-02 | Proposed |
| DEC-F042-21 | `readiness()` on each port for F-047 | Architect | G3 | Proposed |
| DEC-F042-22 | Speed: a quick check here (T-DB-04). Load, soak and capacity runs go to the end-to-end pass before F-036. **Decided (PF1)**: WVR-PERF-01 is an owner decision of 2026-12-07, **recorded 2026-12-09** in `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` and `DECISIONS.md` (**Observed**) | Product owner | None | **Decided and recorded** |
| DEC-F042-23 | `madeBy` (enum `client`/`stakeholder`) not mapped (most restrictive) | Compliance owner | G3 | Proposed |
| DEC-F042-24 | The reconciliation line is kept seven years once hosted | Architect | F-011 | Proposed |
| DEC-F042-25 | Row rules: restricted, ring-fenced, opinion-holding or opinion-unreadable records never leave | Compliance owner | G3 | **Decided (PF1)** (`opinion_unreadable` is how it is applied: Proposal) |
| A-02, A-03, P-01 to P-06, DEC-F042-02 to -22 | Spec assumptions, proposals and this register | Product owner | 2026-12-08 | **Accepted at PF1, "as changed above"** |
| OI-01 | Catalogue classes and locations for SYS-016, SYS-025, SYS-026: nothing approved yet (**DEC-F042-OI01**) | Architect; compliance owner | **Before any sandbox run** | **Decided: DEC-F042-OI01** (does not block this gate; sandbox and live stay refused) |
| DEC-F042-26 | A push is refused (`not_allowed` / `EXPORT-PARTIAL`, logged, no call) when the export right removes any record inside the report's audience; the report keeps its last full load | Architect; security lead | G3 | **Decided (PF3)** |
| OI-02, OI-03, OI-04 | As spec | As spec | As spec | Open |
| Contract lint | Parse passed; Spectral **not run** (this session cannot approve the `npx` call). A person runs quickstart 9a and records the result in the G3 pack: vendor-contract `srih-errors-use-problem-details` errors are exceptions pending the owner's ruleset decision; `srih-operation-declares-security` errors are fixed | Tech lead | Before approving this gate | Open |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |

No new waiver is requested.

## Change requests

- **CR-F042-01** (F-003's shared generator and routing, P3). **What changes**:
  - the `PackItem` kind gains `reference-row`;
  - `seed-routing.json` changes R7 and adds R17, R18 and R19, plus `CON-25`. **R1 to R16 stay as they are** (**Observed**: R12 to R16 already exist in `seed-routing.json` for SYS-013, SYS-023, SYS-020, SYS-005 and SYS-022);
  - the routing rule shape gains an optional `scopes` list, and `sensitivity` may be a list (`derive-seeds.ts`);
  - seed forms gain `mustExclude` and `hubRecord`;
  - the answer key gains fault-fixture entries and `export-expectations.json`.

  **Why**: FR-026, FR-029; SYN 8.3. **Breaking?** It is additive for consumers of the pack, except that `sys-016` and `sys-026` change content as SYN 8.3 asks. No feature reads those two seeds today (**Observed**: no connector or mock for them). **Who approves**: the tech lead at G3.
- **CR-F042-02** (public interfaces): the backend routes `reference-data-bff.openapi.yaml` 1.0.0; `WarehousePort`, `ReferenceDatabasePort`, `ReportingPort` and the three gateways 1.0.0; and the setting schema `report-audiences.schema.json` 1.0.0. **Why**: FR-005 to FR-011. **Breaking?** No (new). **Who approves**: the architect at G3.
- **CR-F042-03** (F-006's access path, P3): new `access/access-exports.ts` (`readChangesForExport`, `readSnapshotForExport`, `logExport`), and optional `neverHold` and `totalRows` on `logReturnedRows`. **Why**: FS-ACC-02, FS-ACC-08, DS-19; **Decided (PF1)**. **Breaking?** No: existing callers are unchanged. **Who approves**: the architect and security lead at G3.
- **CR-F042-04** (public interfaces, G3 change request; pr-feedback-2 ruling 1, option A). **What changes**, exactly the three edits already made and no other contract change:
  - `data-warehouse.openapi.yaml`: `interactionType` changes from an enum to a pattern; the commitment `status` becomes the enum `open`, `in-progress`, `done`, `cancelled`; the risk `escalatedOn` becomes nullable;
  - `reporting-tool.openapi.yaml`: the commitment `status` (same enum) and `escalatedOn` (nullable).

  **Why**: the contracts now match the canonical values that the mapping and contract tests rely on. **Breaking?** No: the vendor interfaces are not served by the hub, and no consumer exists outside F-042's own connectors and mocks. **Who approves**: the product owner re-approves G3 at the code gate; G3 is STALE for these two files until then, which is expected.
- **No schema change** to any hub store: no Dataverse table or column is added.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| Three connectors | FR-001 to FR-022; CF-17 | None; one per backend is required |
| Three mocks | FR-023 to FR-025 | The generic `/operation` route cannot copy SIM 5.10 to 5.12 (ADR-F042-01) |
| Load and push gateways | FR-001, FR-002, FR-009 (A-07) | Calling connectors from tests only: no product path, and the access rule would sit in tests |
| Export read functions | FS-ACC-02, FS-ACC-08 | Calling `exportRows`: it masks the opinion fields the row rules must see, reads one page and logs before the rules run |
| Two checksums | DS-14, FR-029 | One checksum: either the answer key cannot hold it, or reconciliation misses changed values |
| Reference gateway + two routes | FR-007, FR-007a, US2-7 | In-process only: no "not signed in" and no entry-point budget (ADR-F042-03) |
| `loadChecksum` in `connectors/shared/` | FR-002, DS-14 | Count only: DS-14 asks for checksums |
| Readiness constants | FR-012, SC-011, F-047 | Ad hoc text in each connector: three spellings |
| `report-audiences.json` | FR-009, P16 | Hard-coded audience (breaks P16) |
| `reference-row` kind and routing | FR-026, SYN-SEED-01 | Hand-written seed (forbidden) |
| `export-expectations.json` | FR-029, US1-1 (A-07 per requester) | Per-item entries only: they cannot express a load's expected checksum |

**Not added**: a schedule, a service identity, a store or table of loads, a cache, a read-back operation, a write to the database, a Graph scope, a package, a new error category, a screen. No layer without a requirement remains.

## Complexity Tracking

No constitution violation, so nothing to justify.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/042-data-warehouse-database-and/spec.md` | G2-approved `497fee7cf753`; changed at plan stage | see the G3 pack |
| `specs/042-data-warehouse-database-and/clarifications-pending.md` | 2026-12-04 | `a631814f48df` |
| `specs/042-data-warehouse-database-and/review/plan-feedback-1.md`, `plan-feedback-2.md` | feedback 1 and 2 | see the G3 pack |
| `specs/042-data-warehouse-database-and/reviews/plan-review.md` | pass 1 | see the G3 pack |
| `services/bff/src/access/access-reads.ts`, `access-logging-steps.ts` | F-006 as merged | see the G3 pack |
| `specs/042-data-warehouse-database-and/review/spec-feedback-1.md` | feedback 1 | `9cf1753afd66` |
| `specs/042-data-warehouse-database-and/review/spec-feedback-2.md` | feedback 2 | `4014d4d451c6` |
| `specs/042-data-warehouse-database-and/reviews/spec-review.md` | pass 3 | `402561d7ee58` |
| `specs/042-data-warehouse-database-and/review/impact.md` | after plan feedback | see the G3 pack |
| `governance/approvals/042-data-warehouse-database-and/G2.yaml` | 2026-12-05 | `bdb91f0efc1c` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `docs/architecture/architecture.md` | before this change | `771d4b5c764b` |
| `governance/baseline/BASELINE-MANIFEST.md` | as approved 2026-11-30 | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/data-stores-warehouse-reporting-standard.md` | 2.7.0 | `ca1bbd5eb178` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/README.md` | 2.7.0 | `c5791a4bd9b4` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | as in repo | `91a1c1d7b4cf` |
| `specs/002-connector-framework-and-mock/plan.md` | F-002 | `03b84aa6cf4f` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 | `6b43422e2c4f` |
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | F-003 + additive | `ff7394d06516` |
| `specs/005-record-store-connector-and/plan.md` | F-005 | `412609e38497` |
| `specs/006-access-model/plan.md` | F-006 | `8a189013054f` |
| `specs/007-document-store-connector/plan.md` | F-007 (structure precedent) | `c8c160772b3f` |
| `specs/017-outlook-mail-and-calendar/plan.md` | F-017 (multi-connector precedent) | `ef189b1e3dd4` |
| `specs/019-assistant-connector-and-ai/plan.md` | F-019 (token and contract conventions) | `725d56f7d3f8` |
| `connectors/record-store/port.ts` | as merged | `4b6aa100b2dc` |
| `packages/access-model/visibility.ts` | as merged | `14fa8ac074c7` |
| `mocks/ring-fence-probe/door-registry.ts` | as merged | `4c14ee83d158` |
| `scripts/local-system/system-definition.ts` | as merged | `569add26322c` |
| `services/bff/src/server.ts` | as merged | `e073ad5b6713` |
| `data/synthetic/config/pack.json` | 2.10.0 | `508a8c222e9e` |
| `data/synthetic/config/seed-routing.json` | 2.10.0 | `d9c1570eebd7` |
| `data/synthetic/generated/pack.json` | 2.10.0 | `7ec89482f97f` |
| `data/synthetic/generated/seeded-hub-users.json` | 2.10.0 | `d699b1f0b52d` |
| `data/synthetic/seeds/sys-016.json`, `sys-025.json`, `sys-026.json` | 2.10.0 | `220a923ed644`, `e96df4aa2685`, `0dba7fdf444f` |
| `.dependency-cruiser.cjs` | as in repo | `0896476c1943` |
| `package.json` | as in repo | `98ef4c10c8d3` |
| `features.yml` | as in repo | `11669a7267aa` |
| `prompts/plan-context.md` | as in repo | `11be95e967fb` |
| `prompts/author-self-check.md` | as in repo | `1bc0523273b1` |
