# Implementation Plan: Dynamics 365, Power Apps and Power Pages connectors

**Branch**: `sdd/F-039` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md) (approved at G2 on 2026-12-05, `8e0acd978bf1`; unchanged at this stage, `checklists/spec-changes.md`)

**Input**: Feature specification from `specs/039-dynamics-365-power-apps/spec.md`. Depends on: none (`features.yml`). Builds on merged F-002, F-003, F-004, F-005, F-006, F-008, F-012, F-013, F-014, F-041 and F-043 (see "Cross-feature dependencies").

**Labels**:
- **Source**: a baseline or approved artefact, with its ID.
- **Decision**: a person's, with owner and date.
- **Proposal**: this plan's; approving G3 confirms the ones marked so.
- **Assumption**.
- **Observed**: checked in this checkout on 2026-12-18, base `bb75d09e`.
- **[Confirm]**: a vendor fact a person checks before the first sandbox run (DEC-F039-12).

Every choice is a named decision `DEC-F039-nn` or an ADR, with an owner and a gate. Nothing undecided is marked satisfied.

## G2 carry-ins and the restart decision (first step of this stage)

| Item | Source | How the plan carries it |
|---|---|---|
| "Closing OI-01 … is a G3 entry condition: the coordinator does not start the plan while it is open" | `governance/approvals/039-dynamics-365-power-apps/G2.yaml` notes (2026-12-05) | **Lifted** by DEC-F039-F042-FAIL-CLOSED (product owner, also architect and compliance owner under WVR-001, 2026-12-18; `governance/decisions/DECISIONS.md`). Recorded in `review/coordinator-g10-decision.md` (G10). The earlier stop notes (5 and 8 December) describe the lifted condition and no longer apply |
| Build fail-closed while OI-01 is open | DEC-F039-F042-FAIL-CLOSED | ADR-F039-04, data-model §2. **Observed** catalogue 2.7.0: SYS-015 and SYS-019 `data_classes: []` with a placeholder location, so CON-19 and CON-21 are **disabled in every mode**. SYS-024 `data_classes: []` with "Australia geography", so CON-20 replies hold **no record content**. The mocks receive no data-carrying call from the started system. Tests assert each refusal |
| "Widen the fallback (plan stage, first step)" | G2 notes; G10 note | Section "OI-01 switch-over" below: per system, the test that switches from refusal to data flow, and what happens if OI-01 closes without a class or a location |
| A-08 and A-09 confirmed | G2 notes | The answer key records `asCatalogued` and `withTestOnlyCatalogueView` per item (data-model §9; DEC-F039-09) |
| OI-01 carried into the G3 pack as open | G10 note | `G3-pack.md` §5; owners: architect, compliance owner, catalogue owner; due before any sandbox use |
| No credential-like test values | G10 note | Simulated secrets are made at start (F-002 `LocalVaultStandIn`). Fixtures use obvious fakes such as `test-token-not-a-secret` |

## OI-01 switch-over (deferred until OI-01: fail-closed result tested now)

| System | Data-flowing scenarios (expected once OI-01 is recorded) | Tested now (fail-closed) | Switch-over test | If OI-01 closes without a class or an Australian location for this system |
|---|---|---|---|---|
| SYS-015 / CON-19 | Story 1 sc. 1, 2, 4, 5; Story 5 sc. 2, 5, 7; IT-69; SC-001 | Enabling refused (`location_not_approved`), 0 mock calls, 503 to the user | **T-IT69** (expected result from the answer key's `asCatalogued`) | The spec returns to G2 for CON-19 (G2 note). IT-69 and NFR-INT-07 for CON-19 become deferred |
| SYS-024 / CON-20 | Story 2 sc. 1, 5 (records returned); IT-116; SC-001 | Allowed calls: 200, `items: []`, `heldBack: no_class_approved`; role refusals 403 and logged (Story 2 sc. 2 to 4 hold in both states) | **T-IT116** | The spec returns to G2 for CON-20 |
| SYS-019 / CON-21 | Story 3 sc. 1 to 4; Story 5 sc. 2, 5, 7; IT-117; SC-001 | Enabling refused, 0 mock calls, job run `refused` | **T-IT117** | The spec returns to G2 for CON-21 |

When a person records OI-01 in the catalogue, the connectors read the new entry on their next call and no code changes (ADR-F039-04). The pack is rebuilt, so the answer key's `catalogueVersion` and `asCatalogued` follow the new catalogue. T-CAT-02 fails until it is. The same three tests then assert data flow. The machinery is proven now by the **[view]** tests (T-IT69-VIEW, T-IT116-VIEW, T-IT117-VIEW, the fault and filter tests) under the test-only catalogue view (DEC-F039-03).

## Summary

**Source**: FR-001 to FR-035, SC-001 to SC-008; CON-19, CON-20, CON-21; SIM §5.13, §5.17; SYN-SEED-01 to 05, SYN-KEY-06. F-039 adds, in simulated mode only:

1. **CON-19** `connectors/dynamics-365/`: reads accounts and contacts **as the signed-in user** over the Dataverse Web API, with GET only, mapped work-detail columns and same-origin paging (ADR-F039-01). It is served by four BFF routes `/api/v1/dynamics/*`.
2. **CON-20** `connectors/power-apps/` with the BFF routes `/api/v1/app-actions/{actionId}`. A Power App calls four existing F-014 read actions as its user. A **caller-application rule** from the token's `azp` stops a Power App using any web route. A **reply filter** (PAR-01 to PAR-06) leaves out every `restricted` and `opinion` record and field, even for a cleared user (Q8), and returns only catalogue-approved classes (ADR-F039-03).
3. **CON-21** `connectors/power-pages/`: lists and reads submissions from an existing site's table **as its own read-only service identity**, handing each on once (identifier store in memory). It is started by the F-012 job `portal-submission-read` with no schedule (ADR-F039-02).
4. **Two shared modules**:
   - `connectors/shared/catalogue-entry.ts`: the catalogue reader, moved from CON-23 (CR-F039-01), plus the one location rule. The catalogue is read on every call, so the connectors fail closed in every mode today and switch when OI-01 is recorded (ADR-F039-04).
   - `connectors/shared/dataverse-read-client.ts`: a GET-only Dataverse client.
5. **Three mocks**, each started by `npm run start:local` in place of its generic readiness part:
   - Dynamics 365 (3464);
   - portal site (3465);
   - app client (3466), a caller that runs 20 scripted calls.
6. **Seeds and answer key** by extending F-003's generator: 10 accounts, 40 contacts (2 out-of-date titles, 2 access plants), 20 calls and 30 submissions, plus the existing 2 fixtures per seed. The answer key records expected results per catalogue version. The pack is raised to the next free minor at merge.
7. **Identity mock**: a Power App user-token client and CON-21's service client (F-004 contract 1.1.0 → 1.2.0).

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json` engines and devDependencies).

**Primary Dependencies**: existing pins only (**Observed** in `package.json`, 2026-12-18): tsx 4.20.6, Vitest 4.0.15, dependency-cruiser 18.9.0, ESLint 9.39.1, @typescript-eslint/parser and eslint-plugin 8.48.0, Prettier 3.7.4, @types/node 24.10.1; runtime yaml 2.8.0, ajv 8.17.1, ajv-formats 3.0.1, jose 6.2.19. `node:https` for every vendor call. **F-039 adds no package** and no vendor SDK (ADR-F039-01).

**Storage**: none in the hub's record store.
- Handed-on submission identifiers are in memory behind a port, in the background service (DEC-F039-07).
- No copy of a Dynamics 365 or portal record is kept (FR-018, P20).
- Mock state is in memory per run (F-002).

**Testing**: Vitest unit, contract, integration and security suites. The started system is reached through `startSystem()` (F-013). Contract tests validate every mock reply and BFF reply against `contracts/`. F-002 `SimulatedClock` and fake timers drive the retry waits. The ring-fence probe covers the new routes. Detail: `test-strategy.md`.

**Target Platform**: developer workstation and CI runner, simulated mode only. Sandbox is run by a person in Evo-Sim after OI-01 (CON-19 only if licensed, SIM Q12). Live is out of scope.

**Project Type**: three connectors (one inbound door), two shared connector modules, BFF routes and one auth change, one background job, three test-only mocks, a build-time generator extension.

**Performance Goals**: all mocks ready within 5 minutes (SIM-MCK-14). Test-only time limits of 2,000 ms per attempt and 9,000 ms per call, both below the 10-second slow mode. No user-facing budget applies; NFR-PERF-10 headroom is at F-036.

**Constraints**:
- Synthetic data only.
- CON-19 uses the user's own token only; CON-21 uses its own read-only service identity only.
- Nothing flows while OI-01 is open (in every mode).
- A Power App gets no route but the four actions and never `restricted` or `opinion` content.
- No live mode; TLS 1.2 or higher; no secret in the browser or the repository.
- No write to Dynamics 365 or a portal, and no reply to a submitter.

**Scale/Scope**: Local seeds: 10 + 40 + 2 (sys-015), 20 + 2 (sys-024), 30 + 2 (sys-019). **Observed**: 10 stakeholder organisations and 40 government people in the cast. 25 seed files re-derived at the pack raise.

**Base pack version**: **Observed** `2.31.0` (`data/synthetic/config/pack.json`). F-039 takes the next free minor at merge time (DEC-F039-08).

**Commands** (all exist, **Observed** in `package.json`; F-039 adds none):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (all suites) | `npm test` |
| Generate pack, seeds, answer key | `npm run generate` |
| Validate pack against the catalogue | `npm run validate` |
| Reconcile seeds with the pack | `npm run reconcile` |
| Start everything (simulated) | `npm run start:local` |
| Ring-fence probe with the record-door plan | `npm run probe -- --record-doors <plan file>` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check (none added) | `python3 governance/scripts/check_graph_scopes.py` |
| Secret scan | `gitleaks detect --config .gitleaks.toml` (CI; a person runs it if absent locally) |
| Contract parse (first task, T-CTR-00) | F-002 `loadOpenApiContract` on the three OpenAPI files; Ajv 2020 compile of `f039-seed.schema.json` |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` 1.6.0 (`b181f3125d7d`) is mapped to its control in `governance/gates/gate-catalogue.yaml` 2.7.0 (`06b04dc70974`) and to where the evidence is. "No catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, SC and referenced NFR maps to a component and a named test | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 checked at G4 |
| P2 Readable by the pair | GTE-READ-01 | One folder per connector; one mapping file each; rule ids PAR, DYN, PRT, APC, DSB, PCB, PSB in code and tests; the spec's words for outcomes | Project Structure; `data-model.md` | PASS at plan; confirmed at G5 |
| P3 Simplest approved solution (reuse rule) | No catalogue control | **Reused**:<br>• F-002: error categories, `retryConnectorCall`, `parseRetryAfter`, `withTimeout`, `CircuitBreaker`, `createRequestRateLimiter`, `filterDataClasses`, `selectConnectorMode`, `createRequestContext`, `createPayloadFreeDiagnostic`, `SecretStore`, `loadOpenApiContract`, `MockRunManager`, fault modes, `MockRequestLog`, `verifyMockToken`, `loadMockSeed`<br>• F-041: disabled reasons, `SaasHealth` states, log reasons `no_class_approved` and `location_not_approved`, and the catalogue reader, moved to shared (CR-F039-01)<br>• F-040: the identity-mock client mechanism<br>• F-005: OData helpers and the error body of the records mock<br>• F-006: `decideAction`, `access-reads`, masking, `access.ringFencedScopes`, `isRingFenced` (exported, CR-F039-06)<br>• F-008: refusal log and `access.denied`; door value `backend-for-frontend`<br>• F-012: `Job` and the `test-runner` trigger<br>• F-013: start path<br>• F-014: four read handlers<br>• F-017: CON-02's call-context shape and open item OI-F017-03<br>• F-043: the probe's record doors<br>**Defined for the first time**: the caller application (`web-app`, `power-app`, `unknown`); PAR-01 to PAR-06; the location rule `recordedLocationIsAustralia`; `dataverse-read-client.ts`; the `HandedOnSubmissions` port; seed kinds and rules | "Simplicity check"; ADR-F039-01 to 04 | PASS at plan; E06 at G5 |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | CON-19 through BFF and connector (catalogue `bff + connector`); CON-20 inbound to the BFF; CON-21 through the background service and connector. No direct call (FR-017). Vendor names only in the three connector folders | "Integration decisions"; architecture §34 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | Two vendor slices, the BFF contract, the ports and the seed profile are written before code. Every property, parameter and header has `x-data-class` | `contracts/` | **NOT RUN**: parse is the first task (T-CTR-00); contract lint is not run (Spectral not installed, **Observed** absent from `package.json`). P5 is **not** marked passed; lint by G5, tech lead (DEC-F039-17) |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-03, GTE-SEC-04 | **Service identity use listed**: CON-21 only, as its own client `srih-sim-portal-reader` / an application user with Read on one table. Reason: no user is present for scheduled reads (SIM 3.2, SIM-CON-06). It is refused to user tokens (PRT-01).<br>CON-19 and CON-20 act as the signed-in user only. A Power App is a listed client application. No secret in code or browser; the CON-21 credential comes from the `SecretStore`. No Graph scope | `threat-model.md`; ADR-F039-02, ADR-F039-03; connector specifications §4 | GTE-SEC-03 evidence ready for the security lead. **Condition**: OI-F017-03 (on-behalf-of) and DEC-F039-12 (`azp` claim name) before sandbox |
| P7 One access rule everywhere; fail closed | GTE-RF-01 | The Power App gets the web app's own handler, then PAR-01 to PAR-06 (never wider; Q8 narrower). Web and Dynamics routes accept only a `web-app` token; `power-app` and `unknown` are refused (DEC-F039-13). The catalogue and settings are read on every call. Unknown class or sensitivity is dropped. A placeholder location is never Australia. A repeat is decided again; no kept reply | `ring-fencing-residency.md`; T-CALLER-*, T-PAR-01, T-CAN-01, T-LOC-01 | **Condition**: simulated early warning only (NFR-INT-11); `GTE-RF-01` evidence from sandbox |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | Work details only; nothing stored but identifiers; no AI in the hub or mocks; build-time writing under WVR-002 | `privacy-assessment.md` | **Condition**: compliance owner decides D12 (PA-01 to PA-04); E09 by the reviewer |
| P9 Data stays in Australia | GTE-RES-01 | Every component's location is recorded. CON-19 and CON-21 are refused in every mode while the location is a placeholder | "Processing location" | **Condition**: SYS-015 and SYS-019 locations not recorded (OI-01) |
| P10 Test first, synthetic data, served when started, answer key | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails first. Seeds are built by script. The three mocks, the routes and the job are served by `npm run start:local` and reached by T-MCK-01, T-IT69, T-IT116, T-IT117 and T-JOB-01 through `startSystem()`. The probe runs the new doors (T-PROBE-01). Seeded-record tests read the answer key and fail on 0 cases | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job `not_built` |
| P11 Resilience and clear failure | No catalogue control | Time limits, retry, breaker; partial reads lose nothing; health says `unknown` when it cannot tell; the hub keeps working when a target is down | "Performance and reliability" | PASS (values test-only, DEC-F039-11) |
| P12 Performance within budget | GTE-PERF-01 | 5-minute mock start; no user-facing budget; headroom at F-036 | `nfr-verification-plan.md` | **Condition**: headroom at F-036 |
| P13 Accessibility | GTE-A11Y-01 | No user interface | — | NOT APPLICABLE: F-039 adds no screen |
| P14 Cost is a design input | GTE-COST-01 | Zero run cost; sandbox lines under LIC-013, priced by the cost owner | `cost-model.md` | **Condition**: LIC-013 priced before sandbox resources are created |
| P15 Approved technology only | GTE-ARCH-04 | Dynamics 365, Power Pages and Power Apps are radar `trial`, `proposed`. They are used here only in simulated mode against mocks, with ADRs; `node:https`; no new package | ADR-F039-01 to 03 | **Condition**: the architect accepts the ADRs for `trial` items |
| P16 Client-neutral core | GTE-ARCH-02 | Addresses, client ids, the table name and limits are settings; no client name in code | `data-model.md` §7 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` §3 rows and §32: context, containers, four trust boundaries, flows, six sequences with failure paths | architecture §34 | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Three connectors and three mocks, each mock built before its connector. Mocks are never imported by product code. Live is refused. Certification is left for live | `connector-specifications/`; `mock-specifications/` | PASS for simulated scope; E12 **not run** (next review pass) |
| P19 Nothing leaves on its own | GTE-INT-04 | No write path to Dynamics 365 or a site; no reply to a submitter; the job has no schedule; replies go only to the calling user | T-MCK-08, T-CALLER-03 | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | Dynamics 365 and the site stay the homes of their records; the hub keeps identifiers only; no hub record is created or changed | data-model §6; T-IT69-VIEW | PASS |
| P21 A screen is built when it is seen | No catalogue control | No screen added or changed | — | NOT APPLICABLE |

**Post-design re-check**: no breach found; no waiver needed (no F13).
- **Conditions, not passes**: P6 (OI-F017-03, DEC-F039-12), P7 (simulated early warning), P8 (D12 decision), P9 (OI-01), P12 (F-036), P14 (LIC-013), P15 (ADRs for `trial` items).
- **Not run**: P5 contract parse and lint; reviews E06, E09, E12.

## Cross-feature dependencies

`features.yml` lists none for F-039. What it consumes (**Observed** in this checkout):

- **F-002 Connector and mock framework**:
  - **Consumed**: `connectors/shared/` (the names in the P3 row) and `mocks/shared/` (`MockRunManager`, `FaultMode`, `MockRequestLog`, `createMockRunStatus`, `loadMockSeed`, `verifyMockToken`, `createMockControlServer`).
  - **Changed**: two new shared modules are added (`catalogue-entry.ts`, `dataverse-read-client.ts`). Nothing existing changes.
- **F-003 Synthetic data pack**:
  - **Consumed**: `generate-pack.ts`, `derive-seeds.ts` (`deriveMockSeed`, `createFaultFixtures`), `config/seed-routing.json`, `seed-access.ts` (`computePermittedViewers`), the answer-key entry list, `mock-seed.schema.json`.
  - **Extended**: four item kinds, routing rules R17 to R20, the answer-key module `f039-answer-key.ts`, and the pack version at merge (CR-F039-04).
- **F-004 Sign-in**:
  - **Consumed**: the BFF token check, the identity mock's test tokens, and its `client_credentials` grant with the second-client mechanism of F-040.
  - **Needed and missing**: `azp` in `VerifiedClaims`; a Power App user-token client; CON-21's service client (CR-F039-02; identity-mock contract 1.1.0 → 1.2.0). F-004's G3 lists that contract, so a person re-approves it at F-039's code gate.
  - **Also missing** (reused open item): the on-behalf-of exchange, OI-F017-03.
- **F-005 Record store connector and records mock**: the OData helpers and error replies of `mocks/record-store/` are imported by the two new mocks. CON-08 serves the reused F-014 handlers. Not changed.
- **F-006 Access model**:
  - **Consumed**: `decideAction`, `access-reads.ts`, `hiddenFieldsOf`, `access.ringFencedScopes`.
  - **Change**: export `isRingFenced` (`packages/access-model/logged-read.ts`) unchanged (CR-F039-06).
- **F-008 Audit and security events**: `request.refused`, `access.denied` with door `backend-for-frontend`. Two new log reasons (CR-F039-03).
- **F-012 Background service**: `Job`, the job runner, the `test-runner` trigger and job control. One job is added with no schedule. Nothing missing.
- **F-013 Started system**:
  - **Changed**: three parts are added; `sys-015`, `sys-019` and `sys-024` are added to `SEEDS_WITH_THEIR_OWN_PART` (**Observed** today `sys-005, sys-008, sys-009, sys-013, sys-017, sys-020, sys-022, sys-023`); the two vendor slices are added to `EXCLUDED_CONTRACTS` and the BFF contract to `SERVED_CONTRACTS`; three port fields are added (CR-F039-05).
- **F-014 Stakeholder register**: the four read handlers (`listStakeholders`, `getPersonRecord`, `getOrganisationRecord`, `listOrganisationPeople`) are called in-process by the app-action route. Not changed.
- **F-041 SaaS product connector**: CON-23's `catalogueDataClasses` and `catalogueResidency` become wrappers over the shared reader with unchanged behaviour (CR-F039-01). F-041's own tests must still pass unchanged.
- **F-043 Scenario engine and probe**: the app-action routes and Dynamics routes are registered as record doors for `--record-doors`; `startSystem()` writes their plan (CR-F039-05). Fault switching is unchanged.

**Later features**:
- F-036 (Pilot pack sizes 60/150/20/30; headroom; sandbox evidence).
- F-047 (integration console: health and capabilities).
- The feature that writes the first functional requirement for these backends (FS O20).

**New shared modules named for later features**:
- `connectors/shared/catalogue-entry.ts`: the one catalogue reader and location rule.
- `connectors/shared/dataverse-read-client.ts`.
- `connectors/dynamics-365/`, `connectors/power-apps/` and `connectors/power-pages/`: the only ways to reach SYS-015, SYS-024 and SYS-019.
- `mocks/dynamics-365/`, `mocks/power-pages/`, `mocks/power-apps-client/`.

## Project Structure

### Documentation (this feature)

```text
specs/039-dynamics-365-power-apps/
├── plan.md                         # this file
├── research.md                     # Phase 0
├── data-model.md                   # Phase 1
├── quickstart.md                   # Phase 1
├── contracts/
│   ├── dynamics-365-webapi.openapi.yaml       # vendor slice; CON-19 and the Dynamics mock read it
│   ├── power-pages-submissions.openapi.yaml   # vendor slice; CON-21 and the portal mock read it
│   ├── f039-bff.openapi.yaml                  # /api/v1/app-actions/*, /api/v1/dynamics/*
│   ├── connector-ports.md                     # DynamicsPort, PortalSubmissionsPort, reply filter, job
│   └── f039-seed.schema.json                  # seed profile and answer-key entry
├── architecture/ADR-F039-01..04               # D03
├── connector-specifications/CON-19.md, CON-20.md, CON-21.md   # D11
├── mock-specifications/dynamics-365-mock.md, portal-site-mock.md, app-client-mock.md   # D15
├── threat-model.md                 # D04
├── privacy-assessment.md           # D12
├── ring-fencing-residency.md       # D14
├── nfr-verification-plan.md        # D05
├── test-strategy.md                # D07
├── cost-model.md                   # D13
└── checklists/                     # requirements.md, spec-changes.md, open-items.md
```

### Source Code (repository root)

```text
connectors/shared/catalogue-entry.ts          # NEW shared: readCatalogueEntry, recordedLocationIsAustralia (CR-F039-01)
connectors/shared/dataverse-read-client.ts    # NEW shared: GET-only Dataverse Web API client
connectors/saas-product/settings.ts           # catalogue functions become wrappers (CR-F039-01)
connectors/dynamics-365/                      # NEW, CON-19
  ├── SPEC.md, port.ts, settings.ts (CON19_*), mapping.ts, vendor-errors.ts
  ├── page-token.ts                           # signed opaque wrapper of the next link
  ├── dynamics-connector.ts                   # the four operations, health, capabilities
  └── index.ts                                # factory; the only place the mode is read
connectors/power-apps/                        # NEW, CON-20
  ├── SPEC.md, settings.ts (CON20_*), offered-actions.ts, caller-application.ts, reply-filter.ts (PAR-01..06), index.ts
connectors/power-pages/                       # NEW, CON-21
  ├── SPEC.md, port.ts, settings.ts (CON21_*), service-token.ts, mapping.ts, vendor-errors.ts
  ├── exactly-once.ts                         # skip handed-on and duplicate ids; record before return
  ├── power-pages-connector.ts, index.ts
packages/access-model/logged-read.ts          # export isRingFenced (CR-F039-06)
services/bff/src/auth/token-verifier.ts, jose-token-verifier.ts   # VerifiedClaims.azp (CR-F039-02)
services/bff/src/auth/caller-application.ts   # NEW: caller application; refusal on the wrong route group
services/bff/src/app-actions/                 # NEW: route, the four action adapters onto F-014 handlers
services/bff/src/dynamics/                    # NEW: four routes onto CON-19
services/bff/src/logging/auth-log.ts          # + action_not_offered, caller_not_allowed_on_route
services/bff/src/server.ts                    # route table entries; caller check in the token step
services/background/src/jobs/portal-submission-read.ts   # NEW Job (no schedule) + in-memory HandedOnSubmissions
scripts/start-background-simulated.ts         # + the job and CON-21
mocks/identity/identity-settings.ts, token-claims.ts, test-token-routes.ts, oidc-routes.ts   # clients (CR-F039-02)
specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml   # 1.2.0 (clientApp; portal reader client)
mocks/dynamics-365/                           # NEW test-only: server.ts (3464), store.ts, rules.ts (DYN-01..06), faults.ts, description.ts
mocks/power-pages/                            # NEW test-only: server.ts (3465), store.ts, rules.ts (PRT-01..05), faults.ts, description.ts
mocks/power-apps-client/                      # NEW test-only: server.ts (3466), script-runner.ts (APC-01..04), received-fields.ts, description.ts
scripts/local-system/system-definition.ts, served-contracts.ts, start-system.ts   # parts, ports, contracts (CR-F039-05)
mocks/ring-fence-probe/                       # record-door adapters for app actions and Dynamics routes
data/synthetic/f039-items.ts, f039-answer-key.ts   # NEW generator modules (DSB, PCB, PSB rules)
data/synthetic/generate-pack.ts, derive-seeds.ts, config/seed-routing.json, config/pack.json   # kinds, R17..R20, version at merge
data/synthetic/seeds/*.json (re-derived), answer key   # by script only
tests/{unit,contract,integration,security}/f039-*.test.ts
```

**Structure decision**: extend F-002, F-003, F-004, F-012, F-013 and F-043 in place.
- Connectors and mocks live in separate folders (FR-027, SIM-CON-10).
- Product code never imports `mocks/` (dependency-cruiser `product-code-never-imports-mocks`, existing).
- Each new connector imports only itself and `connectors/shared/` (`connectors-are-independent`, existing).
- The BFF builds the field-to-class map from the canonical model and passes it to CON-20's pure filter, so the connector imports no package.

**Task order for G4**:
1. The shared modules, CR-F039-01, and the identity-mock clients with contract 1.2.0.
2. Generator, seeds and answer key at the branch's pack version.
3. The three mocks, each before its connector (CF-17), and their start parts.
4. CON-19 and the Dynamics routes; CON-21 and the job.
5. The caller-application rule; CON-20 and the app-action routes.
6. The probe doors.
7. Last: raise the pack to the next free minor, re-derive every seed, and stop for the product owner's seed review records (DEC-F039-08).

## Requirement-to-design map

| Requirement | Plan section / component | Verification |
|---|---|---|
| FR-001 | `DynamicsPort` (four reads only); user token only | T-IT69, T-IT69-VIEW, T-CALLER-03 (no other route), T-OPS-01 |
| FR-002 | Read as the user; mock DYN-02; mock evidence is early warning only | T-IT69-VIEW, T-MCK-03 |
| FR-003 | `mapping.ts` §3.1; `$select` mapped only | T-MAP-01, T-MAP-02 |
| FR-004 | `offered-actions.ts` (four reads); app-action route group | T-CALLER-03, T-IT116 |
| FR-005 | Token step; reused handler's role check; refusal log | T-IT116, T-CALLER-04 |
| FR-006 | Reused handler + PAR-01 to PAR-06; caller rule (fail closed); probe | T-IT116-VIEW, T-PAR-01, T-CAN-01, T-CALLER-01, T-CALLER-05 to 07, T-PROBE-01 |
| FR-007 | CON-21 GET only; ADR-F039-02 identity; job with no schedule | T-IT117, T-JOB-01, T-MCK-08 |
| FR-008 | `exactly-once.ts`; `HandedOnSubmissions` | T-IT117-VIEW, T-EXO-01 |
| FR-009 | No write or reply path; nothing offered to portal users | T-MCK-08 |
| FR-010 | Shared categories; `health`, `capabilities` | T-OPS-01, T-ERR-01 |
| FR-011 | Time limit, retry, breaker, limiter (data-model §7); values in the D11s | T-FLT-01 to 10 |
| FR-012 | One mode setting per connector; live refused | T-MODE-01, T-MODE-02 |
| FR-013 | `catalogue-entry.ts`; order of checks (data-model §2); filter | T-LOC-01, T-CAT-01, T-DCF-01 to 03, T-IT69, T-IT116, T-IT117 |
| FR-014 | `x-ms-client-request-id`; job-created request id; BFF request id | T-RID-01 to 03 |
| FR-015 | One `mapping.ts` per connector | T-MAP-01, T-MAP-03 |
| FR-016 | D11 for each; contract files read by connector and mock | T-CTR-00 to 03; review E12 |
| FR-017 | No web-app import; direct-call proxy | T-WEB-01 |
| FR-018 | Returned to the caller only; identifiers only kept | T-IT69-VIEW (no record-store write), T-IT117-VIEW |
| FR-019 | Three mocks; address is a setting; credential from the `SecretStore` | T-MCK-01, T-MCK-02 |
| FR-020 | Fault modes (A-03 for the app client) | T-MCK-04, T-FLT-* |
| FR-021, FR-022 | Request log, reset, status, seed state | T-MCK-05 |
| FR-023 | DYN-01, PRT-01, APC-01; seed access rules | T-MCK-02, T-MCK-03 |
| FR-024 | Contract copies; `description.ts`; left-out lists (mock specifications §6) | T-CTR-01, T-CTR-02, T-MCK-06 |
| FR-025 | Mock received-fields records; filter tests | T-DCF-01 to 03 |
| FR-026 | Start parts; offline | T-MCK-01, T-OFF-01 |
| FR-027 | Separate folders; inventory | T-MCK-07 |
| FR-028 | `f039-items.ts` counts | T-SEED-01 |
| FR-029 | DSB, PCB, PSB rules; safety checks | T-SEED-05 |
| FR-030 | Access fields, offsets, pack version, by script | T-SEED-02 to 04, 06, 07 |
| FR-031 | Existing fixtures, two per seed | T-SEED-01 |
| FR-032 | `f039-answer-key.ts` | T-KEY-01 to 03, T-CAT-02 |
| FR-033 | Pack checks | T-SEED-04 to 06 |
| FR-034 | Contract, fault, filter and request-id tests per connector | as `test-strategy.md` |
| FR-035 | Sandbox tests packaged; "no sandbox" fallback recorded | T-SBX-01 to 03 (a person) |
| SC-001 to SC-008 | as `test-strategy.md` "Success criteria to tests" | same |
| Referenced NFRs | `nfr-verification-plan.md` | same |

## Architecture views

The context and container deltas, four trust boundaries, three data flows and six sequences are in `docs/architecture/architecture.md`, section "32. F-039 Dynamics 365, Power Apps and Power Pages connectors" (updated in this step), with seven rows in section 3. The six sequences, each with its failure path, are:
- S1: Dynamics read, fail closed.
- S2: Dynamics read with data flowing and faults.
- S3: app action.
- S4: Power App token on a web route.
- S5: submissions, both states.
- S6: start and mode.

## Integration decisions

**Source**: IA-01 matrix (`integration-architecture-standard.md` 2.7.0); catalogue SYS-015 (`bff + connector`, signed-in user), SYS-024 (`inbound: the app calls the hub`, signed-in user), SYS-019 (`connector`, service).

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Read accounts and contacts | SYS-015 | CON-19 | BFF + connector, as the user | "hub access rules … applied"; "token audience other than the service"; "target throttles" | Built in F-039 (`mocks/dynamics-365`), before the connector | Evo-Sim if licensed (Q12), by a person | `dynamics-365-webapi.openapi.yaml` | S1, S2 |
| Power App calls hub actions | SYS-024 → hub | CON-20 (door) | Inbound to the BFF | "hub access rules … applied" | Built in F-039 (`mocks/power-apps-client`) | Evo-Sim, by a person | `f039-bff.openapi.yaml` | S3, S4 |
| Read submissions | SYS-019 | CON-21 | Connector from the background service (IA-07) | "application-only permission"; "target throttles" | Built in F-039 (`mocks/power-pages`) | Evo-Sim, by a person, after OI-01 | `power-pages-submissions.openapi.yaml` | S5 |
| Service token | SYS-001 identity mock | CON-21 (`service-token.ts`) | `client_credentials`, own client | as above | F-004, extended (CR-F039-02) | Entra application user | F-004 `identity-mock.openapi.yaml` 1.2.0 | S5 |
| Records for app actions | SYS-006 | CON-08 (existing) | As F-005, as the user | as F-005 | F-005 | as F-005 | F-005 | S3 |
| Refusal events | SYS-011 | CON-13 (existing) | F-008 path | as F-008 | F-008 | — | F-008 | S3, S4 |

### Direct calls (NFR-INT-06)

None. The web app calls no Dynamics 365, Power Pages or Power Apps service or mock (FR-017, T-WEB-01).

| Call | Service | Permission | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Graph scopes**: none. The permissions are Dataverse roles and the hub's own `access_as_user`; `check_graph_scopes.py` is unaffected.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| CON-19, CON-20, Dynamics and app-action routes (BFF) | radar backend runtime | as approved (none today) | Workstation or CI now; UST Azure Australian region when hosted (F-011) | Yes |
| CON-21, job, handed-on store (background service) | radar backend runtime | identifiers (`general`) | as above | Yes |
| SYS-015 Dynamics 365 | catalogue `<must be Australia>`; radar `trial` | none approved | **Not recorded** (OI-01) | **Not recorded**: refused in every mode |
| SYS-019 Power Pages | catalogue `<must be Australia>`; radar `trial` | none approved | **Not recorded** (OI-01) | **Not recorded**: refused in every mode |
| SYS-024 Power Apps | catalogue "Australia geography"; radar `trial` | none approved | Australia geography | Yes |
| Three mocks | radar: mock services (simulation only) | synthetic | Loopback 3464 to 3466 | Yes (no hub data) |
| Pack generator and seeds | F-003 | synthetic | Repository / workstation | Yes |
| Build-time writer (coding agent) of six submission templates | WVR-002 | synthetic content only | Outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data |
| Logs and diagnostics | F-002 payload-free | `general` | as the process | Yes |

## Access design

**Source**: FR-001, FR-002, FR-004 to FR-006, FR-013, FR-018, FR-023; Q3, Q8; SIM-MCK-16.

- **Dynamics 365 (CON-19)**:
  - Any signed-in hub user (web app caller) may call the routes. Dynamics 365 decides what they see, and the hub never reads with a wider identity (MS-18).
  - Nothing is cached.
  - Today the routes give 503 (disabled).
- **Power App (CON-20)**:
  - The caller must be a listed client application (`azp` in `CON20_POWER_APP_CLIENT_IDS`). An empty list trusts none.
  - The action must be in the closed list of four.
  - The web app's own handler decides role, scope, sensitivity and masking for that user.
  - Then PAR-01 to PAR-06 leave out every restricted or ring-fenced record and every `restricted`, `opinion`, masked or unknown-class field, and keep only SYS-024's approved classes.
  - On every other route, web and Dynamics, only a `web-app` token is accepted; `power-app` and `unknown` tokens are refused. No count, no kept reply, and a repeat is decided again.
- **Portal (CON-21)**: no user; the service identity reads one table. The hub keeps identifiers only. Nothing goes back to the site or a submitter.
- **Mocks**: DYN-02 (the seed's `permittedViewers`); PRT-01 (CON-21's client only); APC-01 (named users via a Power App client).

Detail: `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`.

| Threat | Control | Test |
|---|---|---|
| A Power App uses a web route and gets restricted or opinion content (S-03) | Caller rule from `azp`, fail closed: one central check; web and Dynamics routes accept only `web-app`; `power-app` and `unknown` refused | T-CALLER-01, T-CALLER-05, T-CALLER-06, T-CALLER-07 |
| Restricted or opinion content to a cleared Power App user (I-01) | PAR-01, PAR-02 | T-IT116-VIEW, T-CAN-01 |
| Unapproved class or non-Australian processing (I-02, I-03) | Catalogue read per call; placeholder never Australia | T-DCF-*, T-LOC-01 |
| CON-19 reads with a wider identity (S-04) | User token only; no retry with another identity | T-IT69-VIEW |
| CON-21 writes or replies (E-01a) | GET-only client; read-only role | T-MCK-08 |
| Test-only catalogue view outside tests (E-02a) | Simulated and `NODE_ENV=test` only | T-TOV-01 |
| Paging redirect (T-01) | Same-origin next link; signed page token | T-PAGE-01 |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| SIM-MCK-14 (5-minute ready) | Three small seeds | T-MCK-01 |
| Attempt limit below the 10 s slow mode | 2,000 ms per attempt, 9,000 ms per call (test-only) | T-FLT-02, T-FLT-07 |
| Request limit (NFR-PERF-10, CF-07) | `createRequestRateLimiter` at 10 per second (test-only); headroom at F-036 | T-FLT-01 |

| Dependency down | What still works | What the caller is told |
|---|---|---|
| Dynamics 365 or its mock down, slow or throttling | Every other hub function | 503, 504 or 429 with `Retry-After` |
| Breaker open | as above | 503 with no call |
| Portal down during a job run | Every other job and route; items already read are kept | Run ends `unavailable` or with `interruptedBy`; the next run hands on the rest |
| Records store down during an app action | as the web app | 503 |
| A connector disabled (catalogue, mode or setting) | The rest of the hub starts and works | 503 (Dynamics), `heldBack` (CON-20), job `refused` (CON-21); health `{unknown, disabled}` |
| A mock not ready at start | — | `npm run start:local` exits unsuccessfully |

## Cost, run and support impact

- **Cost model (D13)**:
  - Build is engineering effort only.
  - Run cost is **zero** for three years: simulated mode uses no tenant, licence or Azure resource, and live is out of scope.
  - Sandbox lines (a Dynamics 365 licence if UST takes one, a Power Pages site, Power Apps use) are under LIC-013 / LIC-002, priced by the cost owner before a person creates them.
  - Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build only.
- **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring**: payload-free diagnostics per call; `connector_disabled` events; `request.refused` and `access.denied` for every Power App refusal; job run results (counts only); the mocks' status pages. Production monitoring is F-011's.
- **Rollback**: revert the feature's merge commit. This removes:
  - the three connectors, the two shared modules and the routes;
  - the caller rule and `azp` claim;
  - the job, the identity-mock clients (contract back to 1.1.0), the three mocks and their parts (the generic parts return);
  - the generator modules and answer-key entries.

  It restores the previous pack version and every seed (`npm run generate` to confirm; if a later feature has raised the pack since, regenerate at a new version instead). CON-23 returns to its own catalogue functions. No tenant, store, cloud resource or hub record depends on F-039, so nothing is migrated. A partial rollback (keeping the pack, removing the connectors) is not supported.

## Decisions and waivers

Owners are roles. Under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner roles. A decision that needs a person's later action keeps an owner and a gate and is not marked satisfied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| Q1 to Q9, A-01 to A-09 | Spec decisions and assumptions (spec feedback 1 and 2); A-08 and A-09 confirmed at G2 | Product owner | G2, 2026-12-05 | **Decided**, applied |
| DEC-F039-F042-FAIL-CLOSED | Build fail-closed with OI-01 open; G2 "do not start" condition lifted | Product owner | 2026-12-18 | **Decided**, applied |
| ADR-F039-01 / DEC-F039-04 | Dataverse Web API, GET only, shared read client, no SDK | Architect | G3 | Proposed |
| ADR-F039-02 | CON-21's own application user with Read on one table; identity-mock client | Architect; security lead (permission before sandbox) | G3; before sandbox | Proposed |
| ADR-F039-03 | Caller application from `azp`; app-action route group; Power App refused elsewhere; reply filter | Architect; security lead | G3 | Proposed |
| ADR-F039-04 / DEC-F039-01, -02 | Catalogue read per call through a shared reader; the location from the catalogue in every mode; placeholder never Australia | Architect | G3 | Proposed |
| DEC-F039-03 | Test-only catalogue view: the entry is passed only as a code argument by a test; refused unless simulated and `NODE_ENV=test`, which is a second guard and never the source; never from settings or the environment | Security lead | G3 | Proposed |
| DEC-F039-05 | Exactly once by identifier set, recorded before return; no `createdon` cursor | Architect | G3 | Proposed |
| DEC-F039-06 | Offered Power App actions: four F-014 reads | Product owner | G3 | Proposed (Q3 option A **Decided**) |
| DEC-F039-07 | Handed-on identifiers in memory in this build; hosted store decided later | Architect | Before any hosted run | Proposed; hosted store **Open** |
| DEC-F039-08 | Pack version: next free minor at merge; seed review records by the product owner | Product owner | At merge | Proposed (as DEC-F040-01) |
| DEC-F039-09 | Answer key per catalogue version: `asCatalogued` and `withTestOnlyCatalogueView` | Data designer | G3 | Proposed (A-08 **Decided**) |
| DEC-F039-10 | Reply filter rules PAR-01 to PAR-06 | Security lead; compliance owner | G3 | Proposed (Q8 **Decided**) |
| DEC-F039-11 | Test-only limits (CON-23's simulated values) | Tech lead | G3; real values before sandbox | Proposed |
| DEC-F039-12 | [Confirm] vendor facts (columns, `azp`, error codes, role names, hosts) | Architect (a person confirms) | Before the first sandbox run | **Open** |
| DEC-F039-13 | Caller rule fails closed. Web routes (`/api/v1/register/*` and the rest) and Dynamics routes (`/api/v1/dynamics/*`) accept only a token classed `web-app`. `unknown` and `power-app` are refused with `403 not_allowed`, log reason `caller_not_allowed_on_route`. An `azp` not in `CON20_POWER_APP_CLIENT_IDS` is not let through. An empty or mistyped list refuses; it never allows | Security lead | G3 | **Decided** at plan feedback 1 (coordinator, DLG-001, most restrictive option); the security lead confirms at G3. Tests T-CALLER-01 to 07 |
| DEC-F039-14 | Per-user rate limit for Power App callers | Tech lead | Before sandbox | **Open** |
| DEC-F039-15 | Mock ports 3464, 3465, 3466 (moved from 3455 to 3457 after F-042 took them; CR-F039-PORTS-01) | Tech lead | G3 | Proposed |
| DEC-F039-16 | Seed build rules DSB-01 to 04, PCB-01, PSB-01 to 02 | Data designer; product owner | G3 | Proposed |
| DEC-F039-17 | Contract lint not run (Spectral not installed); GTE-ARCH-03 not marked passed | Tech lead | G5 | **Open** |
| OI-01 | Data classes for SYS-015, SYS-024, SYS-019; locations for SYS-015, SYS-019 | Architect, compliance owner, catalogue owner | Before any sandbox use | **Open** |
| OI-F017-03 (reused) | On-behalf-of exchange for delegated tokens | F-004 owner; security lead | Before the first CON-19 sandbox run | **Open** |
| PA-01 to PA-04 | Privacy assessment questions | Compliance owner | as `privacy-assessment.md` | **Open** |
| D19 | Connector inventory entry for CON-21's identity | Catalogue owner | Before sandbox | **Open** |
| REG-001, -002, -003, -009 | Applicability | Compliance owner | Before G7 | **Open** |
| E06, E09, E12 | Readability and test-first; build-time AI writing (WVR-002); connector specifications | Coordinator (an independent reviewer) | Next review pass, before G3 approval | **Not run** (a builder does not arrange its own review) |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |

No new waiver is requested.

## Change requests (schema and public interface)

AGENTS.md requires an ADR and a G3 change request for a schema change and a public-interface change.

| ID | What changes | Owning feature | Breaking? | ADR | Approver |
|---|---|---|---|---|---|
| CR-F039-01 | `connectors/shared/catalogue-entry.ts` added. CON-23's `catalogueDataClasses` and `catalogueResidency` become wrappers with unchanged behaviour; `CATALOGUE_PATH` re-exported | F-041 / F-002 | No. F-041's tests must pass unchanged | ADR-F039-04 | Architect at G3 |
| CR-F039-02 | `VerifiedClaims.azp`. Identity mock: test-token field `clientApp` (`web-app` default, `power-app`); client `srih-sim-power-app` for user tokens; client `srih-sim-portal-reader` for `client_credentials`. Contract `identity-mock.openapi.yaml` 1.1.0 → 1.2.0, written before the code | F-004 | No for existing callers: defaults unchanged. F-004's G3 shows stale; a person re-approves at F-039's code gate | ADR-F039-03, ADR-F039-02 | Architect, security lead at G3 |
| CR-F039-03 | BFF public interface: new routes `/api/v1/app-actions/{actionId}` and `/api/v1/dynamics/*`; the caller-application refusal on every non-app-action `/api` route for `power-app` and `unknown` (only `web-app` accepted); log reasons `action_not_offered` and `caller_not_allowed_on_route` | F-004 / F-008 / F-013 | No for web-app callers (their `azp` is the web client). Yes for any token whose `azp` is not the web client (a listed Power App client or any other), which is the intended fail-closed refusal on web and Dynamics routes (DEC-F039-13) | ADR-F039-03 | Architect at G3 |
| CR-F039-04 | Pack schema: kinds `dynamics-account`, `dynamics-contact`, `power-app-call`, `portal-submission`; routing R17 to R20; answer-key entries; profile `f039-seed.schema.json`; pack version at merge | F-003 | No for other seeds (only `packVersion` changes) | ADR-F039-04 (answer key per catalogue version) | Architect at G3 |
| CR-F039-05 | Started system and probe: parts `dynamics-365-mock`, `portal-site-mock`, `app-client-mock`; `SEEDS_WITH_THEIR_OWN_PART` + three; port fields; served and excluded contracts; record-door adapters and plan; background job registration | F-013, F-043, F-012 | No | ADR-F039-01 | Tech lead at G3 |
| CR-F039-06 | Export `isRingFenced` from `packages/access-model` unchanged | F-006 | No | — (no behaviour change) | Tech lead at G3 |

New public in-process interfaces: `DynamicsPort` 1.0.0, `PortalSubmissionsPort` 1.0.0, `filterAppReply` 1.0.0 (`contracts/connector-ports.md`). Approver: architect at G3.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| Three connector folders | FR-001 to FR-016; SIM-CON-01 | None: one connector per backend (CF-17) |
| `catalogue-entry.ts` (shared) | FR-013; switch-over | A constant per connector: a code change at OI-01, and a second definition (P3) |
| `dataverse-read-client.ts` (shared) | FR-001, FR-007, FR-011 | A client in each connector: two copies of the paging and safety rules |
| Caller application from `azp` | FR-006 (Q8), FR-004 | Trusting all tokens, or letting `unknown` through: a Power App could use web routes (S-03) |
| App-action route group | FR-004 | Flags on web routes: the filter would have to be remembered on each route |
| Reply filter PAR-01 to PAR-06 | FR-006, FR-013 | Reusing the web app's masking only: it does not remove `restricted` content for cleared users (Q8) |
| Dynamics routes on the BFF | FR-017, FR-014, Story 1 | Tests calling the connector only: would not prove the BFF hop or the request id |
| Job `portal-submission-read` | FR-007, P10 served-when-started | Tests calling CON-21 only: the background service could not start a read |
| In-memory handed-on store | FR-008 | A record store table: a schema change for a simulated need |
| Three mocks | FR-019 to FR-027 | The generic readiness parts: no operations, faults or access rules |
| Generator modules | FR-028 to FR-033 | Hand-written seeds (forbidden, SYN-SEED-01) |

Not added:
- a write to Dynamics 365 or a site;
- a reply to a submitter;
- a schedule;
- a hub table;
- a cache;
- a vendor SDK;
- a screen;
- a new door value;
- a new role.

## Complexity Tracking

No constitution violation; nothing to justify.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/039-dynamics-365-power-apps/spec.md` | G2 2026-12-05 (unchanged) | `8e0acd978bf1` |
| `governance/approvals/039-dynamics-365-power-apps/G2.yaml` | 2026-12-05 | `f654e18c0f61` |
| `governance/decisions/DECISIONS.md` (DEC-F039-F042-FAIL-CLOSED) | 2026-12-18 | `84ff71e04529` |
| `specs/039-dynamics-365-power-apps/review/coordinator-g10-decision.md` | 2026-12-18 | `4ba4830bc269` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `docs/architecture/architecture.md` | before this change | `37f203143d53` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/m365-power-platform-guardrails.md` | Unversioned | `8e4df2fc3e55` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/licence-consumption-register.yaml` | Unversioned | `edae012c8463` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `specs/002-connector-framework-and-mock/plan.md` | F-002 | `03b84aa6cf4f` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 | `6b43422e2c4f` |
| `specs/040-azure-integration-services-connector/plan.md` | F-040 (pattern) | `d08d5d7a1dd5` |
| `specs/041-saas-product-connector/plan.md` | F-041 (pattern) | `59acaee4a242` |
| `data/synthetic/config/pack.json` (observed only) | 2.31.0 | `7687aef81f64` |
| `data/synthetic/seeds/sys-015.json`, `sys-019.json`, `sys-024.json` (observed only) | 2.31.0 | `8cd63c1c53a3`, `4552fa695c0f`, `e0e39be83e84` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
