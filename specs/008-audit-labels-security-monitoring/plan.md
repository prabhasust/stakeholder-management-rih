# Implementation Plan: Audit, Labels, Security Monitoring and Privileged Access

**Branch**: `sdd/F-008` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md) (draft for re-approval at this gate, `a94371522242`; G2 approved `729baa642f0b`; edits listed in `checklists/spec-changes.md`)

**Input**: Feature specification from `/specs/008-audit-labels-security-monitoring/spec.md`

**Status:** Ready for review (G3), revised after plan feedback 2 (2026-12-01). Statements are labelled **Source**, **Assumption** or **Proposal**. Every undecided item is a named decision (OD-n, D-…) or proposal (P-…) with an owner and a gate, and none is counted as met. The decisions of plan feedbacks 1 and 2 are recorded in "Decisions and waivers" with owner and date.

## Summary

**Source:** FR-001 to FR-037, NFR-001 to NFR-005. Build three connectors (CON-12 audit and labels, CON-13 security monitoring, CON-14 privileged access) on the F-002 framework, a mock for each on the F-002 mock server, and the hub-side rules that use them: UST support elevation with the hub's own approval check and record, every security event sent through CON-13 with no loss, Microsoft 365 audit events forwarded, and labels listed, applied and read back. Extend the F-003 pack generator to replace the generic SYS-010 seed with audit events and document labels, and to build the test inputs for the two seedless mocks and their answer-key entries.

**Technical approach:** TypeScript on Node.js with the repository's existing pins and no new package (research R-01). Hub rules live in one new shared module, `packages/security-domain/`, behind ports (R-02). The hub keeps its elevation record (append-only: a request written once, every later step a new row, the outcome derived) and its event outbox (working state) in Dataverse through CON-08 (ADR-001). F-008 depends on F-005: the simulated suite uses an in-memory test adapter, and the Dataverse adapter tasks are ordered last and start after F-005 is merged (OD-1). Everything runs in simulated mode only (NFR-001).

## Technical Context

**Language/Version:** TypeScript 5.9.3 strict on Node.js 24.18.0 (`package.json` `engines`), npm 11.16.0.

**Primary Dependencies:** none new. tsx 4.20.6, Vitest 4.0.15, ESLint 9.39.1 with `@typescript-eslint/*` 8.48.0, Prettier 3.7.4, dependency-cruiser 18.9.0, `@types/node` 24.10.1. Node standard library (`node:http`, `node:crypto`). F-002 `connectors/shared/*`, `mocks/shared/*`; F-003 `data/synthetic/*`.

**Storage:** Dataverse tables `srih_elevationrequest` and `srih_elevationstep` (audit record, append-only) `srih_securityeventoutbox` (working state, four updatable delivery columns) and `srih_readcursor` (working state, two CON-14 cursors, `cursor` and `updatedAt` updatable) through CON-08 (ADR-001, OD-1, D-STO). Mock state in memory per F-002 run. Seed and pack files under `data/synthetic/`.

**Testing:** Vitest unit, contract, integration (in-process mocks on loopback with a fake clock), security and pack tests; Spectral for contracts once a person installs it (OD-4, an open item before the first task that runs the contract check). Sandbox parity for CON-12 is run by a person.

**Target Platform:** Developer workstation and the CI runner, loopback only, no tenant, no internet. Later hosting is F-011 (UST Australian region, decision 6).

**Project Type:** Backend library, two service entry points (bff routes, background jobs), three connectors, three test-only mocks, build-time data generation.

**Performance Goals:** All mocks ready within five minutes of `npm run start:local` (SIM-MCK-14, SC-006). No product latency target is set by this feature; NFR-SEC-L03 "near real time" has no figure (A-05).

**Constraints:** Simulated mode only; no live setting; no tenant sign-in; no deploy (NFR-001, AGENTS.md). Security events carry identifiers and access metadata only (FR-011). Synthetic data only, no AI-written content (FR-037). No Graph scope used in code before its register entry is approved, which happens before any code that requests the permission (GTE-SEC-02, OD-2, G4).

**Scale/Scope:** 3 connectors, 3 mocks, 1 shared module, 4 HTTP operations in the BFF plus 3 refused ones, 3 background jobs, 8 staff accounts, 31 audit events, 20 access plants, 6 fault fixtures, at least 18 elevation inputs and the security-event inputs for every type and rule (research R-13, R-14).

**Exact commands:** build `npm run build`; test `npm test`; lint `npm run lint`; type check `npm run type-check`; generate `npm run generate`; validate pack `npm run validate`; start mocks `npm run start:local`; security scan: `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py` (the repository has no secret-scan command; **G5 relies on the pipeline's secret scan**, which is a condition in the G3 pack and stays unmet until the pipeline runs it). One test file: `npx vitest run tests/integration/elevation-lifecycle.test.ts`.

## Constitution Check

**Pre-research:** PASS with the named decisions below. **Post-design re-check:** PASS with the same conditions; no principle is breached, so no waiver (F13) is requested. Controls are from `governance/gates/gate-catalogue.yaml` v2.7.0; a control that is `review_only` or `not_built` is checked by hand.

| Principle | Control (`GTE-…`) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable | GTE-SPEC-01, GTE-SPEC-02 | Requirement-to-design map below covers FR-001 to FR-037 and NFR-001 to NFR-005; each maps to a test suite | This plan; `test-strategy.md`; `nfr-verification-plan.md` | PASS at G3; GTE-SPEC-02 is checked at G4 |
| P2 Readable | GTE-READ-01 | Small modules per rule (one file per alert rule, one per elevation step handler), glossary names, "How to read this change" note | `quickstart.md`; project structure | PASS at plan; confirmed at G5 |
| P3 Simplest | none in catalogue | Simplicity check below: one shared module, no new service, no new package, mocks on the existing server | Simplicity check | PASS (no dedicated control; reviewer checks) |
| P4 Boundaries | GTE-ARCH-01, GTE-ARCH-02, GTE-INT-05 | Domain imports only ports; connectors implement them; BFF + connector for every touchpoint; no direct call | Integration decisions; the `.dependency-cruiser.cjs` rule that keeps `packages/security-domain` free of connector, mock and HTTP imports (ADR-005; **not yet in the file**) | **PASS when the architect adds the import rule.** The file is human-owned; the rule is listed in `checklists/open-items.md` for a person. Until then this row is not met |
| P5 Contracts first | GTE-ARCH-03 | Five contract files before code | `contracts/` | PASS subject to Spectral (not installed; OD-4 is an open item for a person) |
| P6 Identity and security | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-SEC-03 | Service identity per connector, least permission (ADR-003); caller identity from token only; mock tokens only; threat model per element | `threat-model.md`; ADR-003; CR-F008-02 | PASS subject to OD-2 (register approval before any code that requests the permission, before T086; tasks feedback 1) and OD-3 (each Graph fact confirmed by a person before T086) |
| P7 One access rule | GTE-RF-01 | Elevation opens only its role's scopes and levels; report readable by compliance reviewer only; labels follow the record; audit mock applies a copy of the rules | `ring-fencing-residency.md` | PASS at plan; GTE-RF-01 test pack is `not_built` (F-006); mock results are early warning only |
| P8 Privacy and AI | GTE-PRV-01, GTE-INT-06 | D12 drafted: staff identifiers in events; alert rules flag behaviour; no AI behaviour added | `privacy-assessment.md` | PASS for drafting; directory identifier class `security` confirmed by the compliance owner 2026-12-01 (D-CLS-ID); the other D12 decisions stay the compliance owner's at G3 |
| P9 Australia | GTE-RES-01 | Mocks local; every target's location recorded; a target outside Australia cannot be enabled (FR-027); Dataverse Australia geography | Processing location table; `ring-fencing-residency.md` | PASS; SYS-011 and SYS-012 residency "client to confirm" stays a precondition for live |
| P10 Test first, synthetic | GTE-DATA-01, GTE-SPEC-02, GTE-ARCH-03, GTE-TEST-01 | Every test is written to fail first; pack-built inputs only; counts checked against the spec | `test-strategy.md` | PASS at plan |
| P11 Resilience | none in catalogue | Outbox with no attempt cap; elevation starts while the monitor is down; lapse and expiry by the hub's own clock | Performance and reliability | PASS (no dedicated control) |
| P12 Performance | GTE-PERF-01 | Only SC-006 (five-minute start) applies | `nfr-verification-plan.md` | PASS; no runtime budget touched |
| P13 Accessibility | GTE-A11Y-01 | No screen is added (the report page is F-034, D-Q4) | — | NOT APPLICABLE |
| P14 Cost | GTE-COST-01 | D13 drafted; run lines reuse LIC-001, LIC-003, LIC-014; Graph metered API is a question | `cost-model.md` | PASS for drafting; cost owner accepts at G3 |
| P15 Approved technology | GTE-ARCH-04 | No new dependency; Dataverse, Graph, Purview labels are `adopt`; mocks `adopt` | Technical Context | PASS |
| P16 Client-neutral | GTE-ARCH-02 | Roles, groups, maximum, threshold, retention, labels, addresses are settings; no client name in code or data | research R-15; CR-F008-01 | PASS |
| P17 Architecture current | none in catalogue | `docs/architecture/architecture.md` updated with containers, boundaries and sequences | `docs/architecture/architecture.md` §F-008 | PASS |
| P18 Connector and mock | GTE-INT-01, GTE-INT-02, GTE-INT-03 | A connector and a mock for each of SYS-010, 011, 012; live refused; mocks under `mocks/` only | `connector-specifications.md`; `mock-specifications.md` | PASS; certification is G7 |
| P19 Nothing leaves alone | GTE-INT-04 | Events go only to the client's own monitoring tool, requests only to its own privileged access tool | Integration decisions | PASS; IT-127 is `not_built` |
| P20 Records in their homes | GTE-ARCH-02 | Elevation record and outbox in Dataverse; no other copy (ADR-001) | ADR-001; OD-1 | PASS; the Dataverse adapter waits on F-005 (OD-1, decided) |

## Cross-feature dependencies

**F-002 — Connector framework and mock framework (declared dependency).** Consumed unchanged: `ConnectorResult`, shared error categories, `mapTargetStatusToErrorCategory`, `retryConnectorCall`, `withTimeout`, `parseRetryAfter`, `CircuitBreaker`, `filterDataClasses`, `selectConnectorMode`, `validateTargetLimits`, `createRequestContext`, `createPayloadFreeDiagnostic`; `MockRunManager`, mock credentials, `applyMockFaultToResponse`, `MockRequestLog`, `createMockRunStatus`, `createMockControlServer`, `startLocalMockSuite`. **Missing from F-002, added here as additive changes to shared modules (named so later features find them):**

| Need | Addition | Why not elsewhere |
|---|---|---|
| Mount backend-specific routes on the mock server | `mocks/shared/backend-router.ts` (new) and one registration hook in `mock-control-server.ts` | F-002 serves only control operations and one generic `operation` route |
| Runs for backends with no seed | `MockRunManager.createSeedless(personaId, backend)` and `POST /v1/seedless-mock-runs` (`contracts/seedless-mock-runs.openapi.yaml`) | F-002 `loadMockSeed` refuses an empty seed; SYS-011 and SYS-012 are not seeded (§8.3) |
| Refuse a seed from another pack version (SYN-SEED-04) | optional `expectedPackVersion` on `loadMockSeed` | F-002 loader does not check the version |
| Re-base seed dates to T when a run starts (SYN-SEED-03) | `mocks/shared/seed-rebase.ts` (new) | No re-basing exists in the loader |
| Access copy by "who may see it" | `filterByPermittedViewers` in `mocks/shared/persona.ts` | `filterMockRecords` requires sensitivity `synthetic`, which pack items do not carry |
| Random jitter on back-off (IA-09) | optional `jitterRatio` on `RetryOptions` | `calculateRetryDelay` has no jitter |

F-002's own contract file and its tests are not edited. Existing behaviour stays the same when the new options are not passed.

**F-003 — Synthetic data pack (used, not declared; spec "Dependency note").** Consumed: `PackItem`, `MockSeed`, `MockSeedItem`, `AnswerKeyRecord`, `deriveMockSeed`, `reconcileSeedWithPack`, `canonicalJson`, `generatePack`, the cast and the name screening. Changed here: `generate-pack.ts` gains steps for the staff accounts, the SYS-010 audit and label items, the SYS-011 and SYS-012 test inputs, `faults.json` and the answer-key extension; `reconcileSeedWithPack` is called with the SYS-010 item set. SYN-CHK-15 and SYN-CHK-16 must stay green (US4-4). **Missing:** the cast has no staff personas (R-13, P-F008-01).

**F-005 — Record store connector (a dependency; not yet in `features.yml`).** Needed for the Dataverse adapter of `ElevationRecordStore`, `SecurityEventOutbox` and `ReadCursorStore` and for the four tables (ADR-001, CR-F008-03). Not merged in this branch. **Decided (OD-1, product owner, 2026-12-01):** F-008 depends on F-005. The Dataverse adapter tasks are ordered last in `tasks.md` and start after F-005 is merged; an in-memory adapter behind the ports serves simulated mode until then. The `features.yml` change is listed for the next replanning (`change-requests.md`, open items).

**F-004 — Sign-in (a dependency for mounting the routes; not yet in `features.yml`).** The BFF routes need an authenticator that turns the bearer token into a caller (`directoryId`, hub roles). F-008 defines the port `CallerAuthenticator` in `packages/security-domain/src/ports/` and tests with a test-only adapter. **Mounting the routes in a running BFF depends on F-004's authenticator**; until it is merged the routes are exercised only through tests. The product owner adds F-004 to `depends_on` at the next replanning (open item).

**F-006 — Access model (not declared).** Supplies the hub roles "UST support administrator", "compliance reviewer" and "hub administrator" and, later, produces `record.read`, `record.export`, `access.denied` and `permission.change` events through the `SecurityEventSender` port exported by `packages/security-domain`. F-006 must put the actor's administrator role in `detail` (`adminRole=…`) for `record.read` (spec `review/impact.md`), and the door and request identifier (`door=…;requestId=…`) in every `access.denied` it sends (FR-010, P-17). **F-043** (scenario engine and the retail-side probe) reads `door` and `requestId` from those events to match each refusal to its attempt.

**F-009 — Joiners, movers and leavers.** Consumes `hasActiveElevation(directoryId, at)`, which returns `{ active, scopes, levels }` (D-SCP), and `openedBy(directoryId, at)` from `packages/security-domain` (D-Q1), enforces the scopes and levels returned, applies the support group change to the identity mock, and later replaces the reported approver membership with a directory read (R-08).

**F-011 — Hosting; F-012 — Background service; F-032 — Notifications; F-034 — Administration; F-043 — Scenario engine.** F-011 places the settings file in a profile and hosts the mocks in an Australian region. F-012 schedules the three jobs this feature exports (`reconcileElevations`, `forwardAuditEvents`, `dispatchSecurityEvents`); until then `services/background` runs them on a plain interval. F-032 delivers the alert channel message to the Teams mock (D-Q3). F-034 shows the access report (D-Q4). F-043 plays `pam.request` in the storyline.

## Project Structure

### Documentation (this feature)

```text
specs/008-audit-labels-security-monitoring/
├── plan.md                       # this file
├── research.md                   # Phase 0
├── data-model.md                 # Phase 1
├── quickstart.md                 # Phase 1
├── contracts/
│   ├── elevation-api.openapi.yaml
│   ├── security-monitoring-mock.openapi.yaml
│   ├── privileged-access-mock.openapi.yaml
│   ├── audit-labels-mock.openapi.yaml
│   ├── seedless-mock-runs.openapi.yaml
│   └── pack-additions.schema.json
├── architecture/
│   ├── ADR-001-elevation-record-and-outbox-in-dataverse.md
│   ├── ADR-002-backend-mocks-on-the-f002-server.md
│   ├── ADR-003-con12-graph-operations-and-permissions.md
│   ├── ADR-004-outbox-dispatch-and-elevation-reconcile.md
│   └── ADR-005-shared-security-domain-module.md
├── connector-specifications.md   # D11 for CON-12, CON-13, CON-14
├── mock-specifications.md        # D15 for the three mocks
├── threat-model.md               # D04
├── privacy-assessment.md         # D12
├── ring-fencing-residency.md     # D14
├── nfr-verification-plan.md      # D05
├── test-strategy.md              # D07
├── cost-model.md                 # D13
├── change-requests.md            # F14 drafts CR-F008-01 to 04, and the open items for a person
├── checklists/                   # quality.md, open-items.md, spec-changes.md, requirements.md
└── review/, reviews/             # reviewer feedback, impact, review reports
```

### Source Code (repository root)

```text
packages/security-domain/src/
├── settings.ts                    # load and validate SecuritySettings (R-15)
├── ports/                         # ElevationRecordStore (append, read; no update or delete), SecurityEventOutbox (insert, list due,
│                                  # record delivery; no delete), ReadCursorStore (read, save; no delete), PrivilegedAccessPort,
│                                  # SecurityMonitoringPort, AuditLabelsPort, CallerAuthenticator, Clock
├── elevation/
│   ├── submit-request.ts          # FR-002, FR-004 submission rules
│   ├── approval-check.ts          # FR-003, D-APR, D-LAPSE
│   ├── derive-view.ts             # FR-008: outcome and times derived from the appended steps (D-STO)
│   ├── active-check.ts            # FR-001, FR-005: hasActiveElevation (active, scopes, levels), openedBy
│   ├── reconcile.ts               # FR-004 to FR-007, P-05, P-06
│   ├── approval-attempts.ts       # FR-003, P-16 (Proposed): refused attempts to events
│   └── access-report.ts           # FR-008
├── events/
│   ├── security-event.ts          # FR-010, FR-011: builder and detail grammar
│   ├── outbox.ts                  # FR-012: enqueue, due, delivered, held
│   └── audit-forwarding.ts        # FR-016, FR-021
└── labels/label-mapping.ts        # FR-018, FR-020

connectors/
├── audit-labels/                  # CON-12: index.ts, mapping.ts, graph-client.ts, limits.ts, SPEC.md
├── security-monitoring/           # CON-13: index.ts, mapping.ts, limits.ts, SPEC.md
└── privileged-access/             # CON-14: index.ts, mapping.ts, limits.ts, SPEC.md

services/bff/src/api/elevation-routes.ts       # contracts/elevation-api.openapi.yaml
services/background/src/jobs/                  # reconcile-elevations.ts, forward-audit-events.ts,
                                               # dispatch-security-events.ts

mocks/
├── shared/backend-router.ts, seed-rebase.ts   # additive (Cross-feature dependencies)
├── sys-010-audit-labels/                      # routes, state, access copy, SPEC.md
├── sys-011-security-monitoring/               # routes, state, rules/ (one file per AlertRule), SPEC.md
└── sys-012-privileged-access/                 # routes, state, approval rules, SPEC.md

data/synthetic/
├── staff-accounts.ts, audit-items.ts, document-labels.ts, security-event-inputs.ts,
│   elevation-inputs.ts, fault-fixtures.ts     # generator steps (FR-033 to FR-037)
├── seeds/sys-010.json                         # regenerated
├── inputs/sys-011-events.json, sys-012-requests.json
└── answer-key/faults.json, answer-key.json    # extended

infra/profiles/proposed/security-settings.simulation.json   # placeholders, for a person to place

tests/
├── unit/ (security-domain rules, alert rules, mapping, detail grammar)
├── contract/ (each mock and the BFF against its contract; refuses undeclared properties)
├── integration/ (lifecycle, outages, faults, forwarding, start-up)
├── security/ (tokens, live refusal, data-class, immutability)
└── support/in-memory-elevation-store.ts       # test-only adapter (OD-1); audit tables refuse update and delete
```

**Task ordering (for `tasks.md`):** tests first for each requirement; the Dataverse adapter tasks (`ElevationRecordStore`, `SecurityEventOutbox` over CON-08) come last and start only after F-005 is merged (OD-1); no task that requests a Graph permission starts before the register entries are approved (OD-2); no CON-12 task starts before ADR-003 is confirmed (OD-3); the first task that runs the contract check waits for the Spectral install (OD-4); implement starts only after the base branch is merged into `sdd/F-008` (OD-5).

**Structure Decision:** Extend the F-001 layout. Connector folders are named for the backend (`connectors/<name>/`, standards README); mock folders carry the catalogue ID so they map one to one to SYS entries. `tsconfig.json` `include` gains `packages/**/*.ts`. `packages/security-domain` imports no connector, mock or HTTP module (BE-03, BE-04).

## Requirement-to-design map

| FR / NFR | Plan section / component | Verification (D05 / D07) |
|---|---|---|
| FR-001 | `active-check.ts` (returns active, scopes, levels); approval check; Access design | TS-ELEV-01, TS-ELEV-20, TS-APPR-01 to 04 |
| FR-002 | `submit-request.ts`; `elevation-api` POST (400, 413 record nothing) | TS-ELEV-02, 03 (reason 500 accepted, 501 refused), 12, 20 |
| FR-003 | `approval-check.ts` (hub clock, D-CLK); PAM mock rules; reconcile; `approval-attempts.ts` (**Proposed**, P-16; opaque cursor, D-CUR); the tool logs each refused attempt, the hub's sight of it is Proposed | TS-APPR-01 to 05; TS-PAM-02, 05; TS-ATT-01, 02; TS-CUR-01, 02; TS-OBX-02 |
| FR-004 | `submit-request.ts`, `approval-check.ts` (D-LAPSE, D-CLK), `reconcile.ts`, end route; maximum effective window D-WIN | TS-ELEV-04, 06, 07, 10, 14, 15; TS-APPR-05, 06 |
| FR-005 | `active-check.ts` from the hub record | TS-ELEV-08, 09 |
| FR-006 | PAM mock support group state | TS-PAM-03 |
| FR-007 | `reconcile.ts` + outbox; one event per step | TS-ELEV-16, 18; TS-EVT-04 |
| FR-008 | `access-report.ts`, `derive-view.ts`; store port append-only (audit tables); refused PUT/PATCH/DELETE | TS-RPT-01 to 05; TS-RPT-02b; TS-OBX-01 |
| FR-009, FR-010 | `security-event.ts` (detail grammar incl. `door`, `requestId`); CON-13 mapping | TS-EVT-01, 02, 07 |
| FR-011 | detail grammar; data-class filter | TS-EVT-03; TS-CONN-DC |
| FR-012 | `outbox.ts` (updates only the four delivery columns); dispatch job | TS-EVT-05, 06; TS-OBX-01 |
| FR-013 | SIEM mock `rules/` | TS-SIEM-01 to 08 |
| FR-014, FR-015 | SIEM mock alerts and status | TS-SIEM-09, 10 |
| FR-016 | `audit-forwarding.ts`; forward job | TS-AUD-04 |
| FR-017 | CON-12 audit read and mapping | TS-AUD-01 |
| FR-018, FR-020 | `label-mapping.ts`; CON-12 list | TS-LBL-01, 03 |
| FR-019 | CON-12 apply and read; mock access copy | TS-LBL-02, 04 |
| FR-021 | data classes; forwarding only to CON-13 | TS-AUD-04; TS-CONN-DC |
| FR-022 | each connector `health()`, `capabilities()`, shared errors | TS-CONN-01 |
| FR-023 | F-002 retry, time-out, breaker with R-16 limits | TS-CONN-FAULT |
| FR-024 | `selectConnectorMode`; address settings | TS-CONN-MODE |
| FR-025 | `connector-specifications.md`; ADR-003 | Review E12; TS-CONN-01 |
| FR-026 | one `mapping.ts` per connector; test set | TS-CONN-MAP, FAULT, DC, RID |
| FR-027 | `filterDataClasses` with catalogue classes and location | TS-CONN-DC, TS-CONN-LOC |
| FR-028 | the three mocks | TS-MOCK-01 |
| FR-029 | F-002 mock rules plus backend router | TS-MOCK-02 to 06 |
| FR-030 | PAM fault modes | TS-PAM-04 |
| FR-031 | audit and labels mock (Graph shapes) | TS-AUD-02, 03; TS-MOCK-03 |
| FR-032 | each mock's status `mockVersion`, `copiesInterface` | TS-MOCK-07 |
| FR-033 | generator SYS-010 step; seed version and re-base | TS-PACK-01 to 04 |
| FR-034 | generator input steps | TS-PACK-05 |
| FR-035 | answer-key extension | TS-PACK-06 |
| FR-036 | plants and fault fixtures | TS-PACK-07 |
| FR-037 | staff accounts, fixed values, markings | TS-PACK-08 |
| NFR-001 | mode guard; no live setting; no deploy | TS-CONN-MODE; GTE-INT-01 hook |
| NFR-002 | "what the simulation cannot prove" in each D11 | Review E12 |
| NFR-003 | Processing location table; FR-027 | TS-CONN-LOC; `check_residency.py` |
| NFR-004 | CON-12 contract tests run in sandbox by a person | TS-SBX-01 |
| NFR-005 | deterministic generator | TS-PACK-09 |

## Architecture views

The system document `docs/architecture/architecture.md` (section "F-008") holds the context and container views, the trust boundaries and a text sequence for each new flow with its failure path. Summary:

```mermaid
flowchart LR
  sup["UST support administrator"] -->|request, end early| bff["services/bff"]
  rev["Compliance reviewer"] -->|access report| bff
  bff --> dom["packages/security-domain"]
  bg["services/background jobs"] --> dom
  dom --> store["Dataverse SYS-006 via CON-08 (ADR-001)"]
  dom --> c14["CON-14"] --> pam["SYS-012 privileged access tool / PAM mock"]
  dom --> c13["CON-13"] --> siem["SYS-011 security monitoring tool / SIEM mock"]
  dom --> c12["CON-12"] --> m365["SYS-010 Microsoft 365 audit and labels / mock"]
  apr["Client approver"] -->|approve, deny| pam
```

## Integration decisions

| Touchpoint | Target (`SYS-…`) | Connector (`CON-…`) | Pattern | Matrix row that decided it (IA-01) | Mock exists? | Sandbox (or none) | Contract file | Sequence diagram |
|---|---|---|---|---|---|---|---|---|
| Read audit events; list labels; apply and read labels | SYS-010 | CON-12 | BFF + connector (background job for audit; BFF port for labels, used by F-007/F-024) | Application-only permission (row 1); throttles (row 5) | Built here (`mocks/sys-010-audit-labels`) | Simulation tenant, run by a person | `contracts/audit-labels-mock.openapi.yaml` | architecture.md S-5, S-6 |
| Send security events and forwarded audit events | SYS-011 | CON-13 | Background job + connector | Needs a key (row 1); data classed `security` (row 6) | Built here (`mocks/sys-011-security-monitoring`) | none (SIM 3.2) | `contracts/security-monitoring-mock.openapi.yaml` | S-3, S-4 |
| Create, read, list and end elevation requests; list refused approval attempts (**Proposed**, P-16, CR-F008-04: not in SIM 5.3) | SYS-012 | CON-14 | BFF + connector (submit, end) and background job (read, list, list refused attempts) | Needs a key (row 1); hub access rules decide the result (row 2) | Built here (`mocks/sys-012-privileged-access`) | none (SIM 3.2) | `contracts/privileged-access-mock.openapi.yaml` | S-1, S-2, S-7 |
| Support group change in the directory | SYS-001 | CON-01 | Not in this feature (F-009, D-Q1) | — | F-004 | — | — | — |
| Alert message to the security channel | SYS-003 | CON-04 | Not in this feature (F-032, D-Q3) | — | F-032 | — | — | — |
| Elevation record (audit, append-only) and outbox (working state) | SYS-006 | CON-08 | Connector from the shared module; adapter tasks start after F-005 is merged (OD-1) | Data classed `security`, system of record (P20) | F-005 | Simulation tenant | F-005 contract | S-1, S-2 |

### Direct calls (NFR-INT-06)

None. The web app makes no call in this feature, so there is no row and no register entry for a direct call.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| `packages/security-domain`, `services/bff`, `services/background` | Radar "Service language and runtime"; LIC-007 | `security`, `general` | Developer workstation and CI runner now; UST Australian region at F-011 (decision 6) | Yes |
| CON-12, CON-13, CON-14 code | Catalogue SYS-010, 011, 012 | `security`; `general` (labels) | Run inside the services above | Yes |
| Dataverse tables (ADR-001) | SYS-006, radar Dataverse | `security` | Australia geography (catalogue) | Yes |
| Microsoft 365 audit and Purview (SYS-010) | Catalogue | `security`, `general` | "confirm tenant location; must be Australia" | Precondition for sandbox and live; mock is local |
| Security monitoring tool (SYS-011) | Catalogue | `general`, `security` | "client to confirm" | Unknown: the connector refuses to enable until recorded as Australia (FR-027) |
| Privileged access tool (SYS-012) | Catalogue | `security` | "client to confirm" | Unknown: same refusal |
| Three mocks | Radar "Mock services for every backend" | synthetic | Loopback on workstation or CI runner | Yes (SIM-MCK-02 shared host is F-011) |
| Pack, seed, inputs, answer key | `data/synthetic/` | synthetic | Repository | Yes |
| Coding agent (build only) | Agent inventory | none of the hub's | Outside the hub; writes code only, no synthetic content (FR-037) | Not applicable to hub data |

## Access design

- **Elevation request (submit):** caller must hold the hub role UST support administrator (F-006 role, from the token). Identity comes from the token, never the body (BE-09). Refusal 403, logged as `access.denied`.
- **Hub check (FR-001, D-SCP):** `hasActiveElevation(directoryId, at)` returns `{ active, scopes, levels }`. `active` is true only for a request whose derived outcome is `approved`, accepted by the hub's own approval check, with `start <= at < actualEnd`; then `scopes` and `levels` are the union of `scopesOpened` and `levelsOpened` of the active elevations (P-05); otherwise both are empty. F-009 enforces them; this feature tests the returned value (TS-ELEV-20). An elevation reported by the tool with no hub request is never active (P-06).
- **Which clock (D-CLK):** the approval's arrival time is the hub's clock when the reconcile job reads it; the tool's timestamp is evidence only. **Longest access (D-WIN):** stated once, in FR-004.
- **Read one request:** the requester (own) or a compliance reviewer; anyone else 404 with no existence hint.
- **Access report:** compliance reviewer only; others 403, logged. Period must lie within the retention period.
- **Change or delete:** no role, including hub administrator and a support administrator during an elevation: 405 with `Allow: GET`, logged as `access.denied` with detail `action=modify_elevation_record;door=bff;requestId=<correlation id>`. The audit store port has no update or delete method; the Dataverse security role grants create and read only on the two audit tables (ADR-001). **Exception:** the outbox is working state; the hub service may update its four delivery columns (`status`, `attempts`, `nextAttemptAt`, `lastErrorCategory`) and nothing else, and the append-only tests do not cover it.
- **Refusal events:** every `access.denied` event this feature sends for a refused call carries `door` and `requestId` in its detail (FR-010, P-17), so F-043's probe can match refusals to attempts.
- **Labels:** general record metadata; whoever may see the document's record may see its labels; others not found (D-LBL). The hub's decision is F-006's; the audit mock copies it by `permittedViewers`.
- **Audit events read through CON-12:** `security`; never shown in a screen by this feature; forwarded only to CON-13; never in an AI answer (FR-021).
- **Column security:** the `reason` column is readable by the requester and compliance reviewer only and is never placed in an event.

## Threat model summary

Full model in `threat-model.md` (STRIDE per element, LINDDUN per flow). Top threats: a compromised or misconfigured privileged access tool approving its own staff (T-PAM-01, control: hub approval check D-APR with the `approval_check_off` mock fault proving it); late approval granting access (T-PAM-02, D-LAPSE); removal failure leaving access (T-PAM-03, hub clock decides, FR-005); record content leaking into events (T-EVT-01, detail grammar and data-class filter); event loss during an outage (T-EVT-02, outbox with no cap); tampering with elevation records (T-STO-01, append-only audit tables: a request written once, each step a new row; create-read-only role); a tool timestamp that lets a late approval pass (T-PAM-06, the hub's clock decides); a refused self-approval that the client never sees (T-PAM-07, **Proposed**); a broad Graph permission (T-C12-01, `Sites.Selected`); a mock token or mock shipped to a client (T-MCK-01, F-002 token rules and dependency-cruiser). Each has a test with pass and fail criteria in `threat-model.md`. P-10 (the tool reports approver groups) is not in SIM 5.3 and needs the client's confirmation before live (T-PAM-04).

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| SIM-MCK-14, SC-006 (ready in 5 minutes) | Three route modules on the existing server; no seed build at start | `tests/integration/local-start.test.ts` extended: ready line for each mock under 300 s |
| NFR-INT-03, SC-002 (no loss) | Outbox, no attempt cap, idempotency key per batch | TS-EVT-05: 30-minute outage on a fake clock; count sent equals count received |
| SIM-CON-05 (time-out, retry, breaker) | R-16 limits; `Retry-After` honoured | TS-CONN-FAULT per connector |
| NFR-SEC-L03 (near real time) | Dispatch runs every reconcile interval; no figure is set (A-05) | Alert exists once its event is received (TS-SIEM) |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Monitoring tool (SYS-011) | Everything; events wait in the outbox; elevations start (D-Q9) | Nothing to the support administrator; an operational log line for the run team |
| Privileged access tool (SYS-012) at submission | No new request can be made | 503 problem: "the privileged access tool could not be reached; no access was given" |
| Privileged access tool during an elevation | The hub's check still ends access on time (FR-005); reconcile retries | Nothing; removal outcome shown as `failed` or `not_due` in the report |
| Microsoft 365 audit and labels (SYS-010) | Audit forwarding resumes from its last time window; label operations return `unavailable` to the calling feature | The calling feature's own message (F-007, F-024) |
| Record store (Dataverse) | Nothing in this feature: no request, approval or event is accepted without the record | 503 problem; the jobs retry |
| Privileged access tool lacks the refused-attempts list (before CR-F008-04 is decided) | Everything else; elevations are unaffected | Nothing to the support administrator; a log line for the run team (S-7) |

## Cost, run and support impact

- **Cost model (D13) summary:** build: agent and pair effort, class build; no paid service in simulated mode, so build run cost is zero (local only). Run (when hosted, F-011 and later at a client): Dataverse capacity for four `security` tables kept seven years (LIC-003), Microsoft 365 audit and Purview features (LIC-001, LIC-014), compute for the jobs (LIC-007), mock hosting (LIC-008, F-011). Possible Graph metered-API charge for `assignSensitivityLabel` is an open question (OD-3). No new licence type is proposed. Amounts are blank in the register and are not guessed. See `cost-model.md`.
- **Proposed build-or-run class:** connectors, mocks, generator and rules: build; Dataverse capacity, licences, compute: run. Finance confirms.
- **Cost owner:** the product owner (holds the cost-owner role for this build).
- **Support model and monitoring:** jobs log target, operation, outcome, duration and retry count with the correlation ID (CF-11); a `held` outbox batch logs an error for the run team; the connector runbook is section 11 of each D11.
- **Rollback:** revert the merge commit. Then run `npm run generate` to restore the F-003 SYS-010 seed, and remove `infra/profiles/proposed/security-settings.simulation.json`. No table is created (no deploy), no tenant is touched and no data is migrated, so nothing else is undone. After a future deployment, rollback would also need the four Dataverse tables kept (seven-year retention) rather than dropped; that is for the release gate.

## Decisions and waivers

The product owner decided the items marked "Decided" on 2026-12-01 (plan feedback 1), and also holds the tech lead, architect, security lead and compliance owner roles under WVR-001. Each decision's checklist item is ticked in `checklists/quality.md` or listed in `checklists/open-items.md`.

| ADR / WVR / decision | Summary | Status, owner, date |
|---|---|---|
| ADR-001 | Elevation record and outbox in Dataverse via CON-08; audit tables append-only, outbox working state | Proposed (architect, G3); revised 2026-12-01 |
| ADR-002 | Backend mocks as routes on the F-002 server; seedless runs | Proposed |
| ADR-003 | CON-12 Graph operations and permissions: application for the audit read, delegated for labels; facts confirmed | **Accepted 2026-12-03** (convergence feedback 1); client approval before live |
| ADR-004 | Outbox dispatch with no attempt cap; polling reconcile of CON-14; refused attempts read (Proposed) | Proposed; revised 2026-12-01 |
| ADR-005 | One shared module `packages/security-domain` | Proposed |
| D-LAPSE | Approval in time only if `S <= A < S + M` (G2 note) | Decided by product owner at G2; wording now in the spec |
| D-CLK (CHK003) | Option 2: the hub's own clock decides the approval's arrival time; the tool's timestamp is evidence only. Spec FR-003, FR-004 | Decided — product owner (as tech lead and security lead), 2026-12-01 |
| D-SCP (CHK004) | Option 1: a yes from the check also returns the role's scopes and levels; F-009 enforces; this feature tests the value (US1-19, TS-ELEV-20). Spec FR-001 | Decided — product owner (as security lead), 2026-12-01 |
| D-ATT (CHK005) | Option 1: the hub also reads refused approval attempts through CON-14 and sends each to the monitoring tool. Not in SIM 5.3, so **Proposed** until the baseline is changed (CR-F008-04); mock operation and tests designed (TS-PAM-05, TS-ATT-01, 02). Spec FR-003, US1-20, P-16 | Decided as Proposed — product owner (as security lead), 2026-12-01; baseline change open |
| D-WIN (CHK006) | Option 1: accepted; the longest access, 2M − 1 minutes from submission, is stated once, in FR-004 | Decided — product owner (as security lead), 2026-12-01 |
| D-STO (blocking finding 2) | Elevation request table is append-only; each later step is a new row; the outcome is derived; no audit record is updated. The outbox is working state and may update its four delivery columns; it is outside the append-only tests. ADR-001, data model, port, architecture S-1, S-2 and tests brought into line | Decided — product owner (as architect), 2026-12-01 |
| D-CUR (plan feedback 2) | The privileged access tool issues an opaque cursor for both CON-14 lists (`GET /pam/requests`, `GET /pam/approval-attempts`). The hub stores the last cursor it was given in `srih_readcursor` (only after every page of a read is queued) and passes it back; no clock is compared. The `since` parameter is replaced by `cursor` in the mock contract, ADR-004, the connector and mock specifications. New tests: TS-ATT-02 and TS-ELEV-13 (an item stamped earlier than the last read is still listed and sent once), TS-CUR-01, TS-OBX-02. A fourth working-state table is added (CR-F008-03, ADR-001, data model §2) | Decided — product owner (as tech lead and security lead), 2026-12-01 |
| D-CUR-400 (plan feedback 3) | The assumption is confirmed as a decision: when the tool refuses a stored cursor with 400, the hub clears that cursor and re-reads from the first page; duplicates are ignored by `eventKey`. In data model §2 and connector specification CON-14 §7; new hub-side test TS-CUR-02 | Decided — product owner (as tech lead and security lead), 2026-12-01 |
| D-REASON (plan feedback 3) | Reason text never leaves the hub: `reason` is removed from the detail keys (FR-010, data model §3, mock contract pattern). A detail carrying `reason=` is refused by the event builder and the monitoring mock (TS-EVT-03). The refusal code of a refused approval attempt moves to a new key `refusal` (**Reviewer note:** feedback named only the removal; US1-20 and FR-003 need the code carried, so `refusal` is proposed; reject if the code should be dropped) | Decided — product owner (as security lead), 2026-12-01; `refusal` key awaits confirmation |
| D-RSN (plan feedback 2) | Reason length: 500 characters after trimming stands. In FR-002, P-03 and US1-3; contract `maxLength: 500`; data model; a longer reason is 400 and records nothing; a body over 4 KB is 413; tests TS-ELEV-03 (500 accepted, 501 refused) | Decided — product owner (as security lead), 2026-12-01 |
| Review wording (plan review pass 2, worth fixing) | FR-003 says the privileged access tool logs each refused attempt, and the hub's sight of it is Proposed in US1-5; FR-004 says access ends no later than 2M − 1 minutes after submission (same number and bound); `unmatched` is removed from `ElevationStep` and stays an event only (data model §1, §2; pack schema `expectedUnmatchedEvents`); P4 above is PASS when the architect adds the import rule, listed in `checklists/open-items.md` | Decided — product owner (feedback 2), 2026-12-01 |
| D-DOOR | An `access.denied` event carries `door` and `requestId` in its detail, in the same grammar as the alert rules; no field added to SIM 5.2. Spec FR-010, US2-13, P-17; test TS-EVT-07 | Decided — product owner (as security lead), 2026-12-01 |
| D-CLS-ID (CHK030) | Option 1: the directory identifier is class `security`, confirmed under DC-02 | Decided — product owner (as compliance owner), 2026-12-01 |
| D-CLS-ROLE (CHK032) | Option 1: the support role list is `general`, confirmed | Decided — product owner (as compliance owner), 2026-12-01 |
| CHK018 | Option 1: "near real time" is left to the client's tool; A-05 stays | Decided — product owner (as security lead), 2026-12-01 |
| OD-1 | F-008 depends on F-005. The Dataverse adapter tasks are ordered last and start after F-005 is merged; an in-memory adapter behind the port serves simulated mode until then. The `features.yml` change is listed for the next replanning | Decided — product owner, 2026-12-01 |
| OD-2 (CHK028) | Option 2: the CON-12 register entries (CR-F008-02) are approved before any code that requests the permission. **Changed at tasks feedback 1 (option b):** the four entries are approved by a person before T086 starts, no longer a condition of G4; T086 to T096 stay held until then. The spec touchpoints row says "before any code that requests the permission" | Decided — product owner (who also holds the tech lead, architect and security lead roles under WVR-001), 2026-12-01. **Done 2026-12-03:** the corrected entries (two application audit scopes, two delegated file scopes) are approved in the register |
| OD-3 | Each Graph path, version, permission and metering fact stays marked **Confirm** in ADR-003. **Changed at tasks feedback 1 (option b):** a person confirms each fact against the vendor's documentation before T086 starts, no longer a condition of G4; T086 to T096 stay held until then | Decided — product owner, 2026-12-01. **Done 2026-12-03:** a person checked each fact against Microsoft's documentation; decisions 1 to 6 are in ADR-003 and the spec (D-OD3-1 to D-OD3-6). T086 to T096 were re-planned against that design (`review/impact.md`) |
| D-OD3-7 (convergence feedback 1) | The SYS-010 audit events and document labels are pack items routed to SYS-010 by the seed routing table (rule R11; F-005 already used R10, and the merge of F-005 renamed this rule), derived from the routed pack documents; the SYS-010 seed is the routed seed with no special case; access plants follow the F-005 pack rule (the pack's CON-12 plants); tests read counts and the pack version from the pack; the pack minor version is 2.3.0 (F-008 raised 2.1.0 to 2.2.0, F-005 also raised 2.1.0 to 2.2.0, and the merge raised the pack to 2.3.0). The generator writes `pack-additions.json`, the SYS-011 and SYS-012 inputs and the fault fixtures | Decided — product owner, 2026-12-03 |
| OD-4 | Open item for a person: install Spectral and add an override in `.spectral.yaml` for copied vendor interfaces (the Graph copy uses Graph error bodies), before the first task that runs the contract check | Open — architect (product owner), before that task |
| OD-5 | The feature branch takes the base branch before implement (catalogue `general` for SYS-010, base commit `bdacbb6`). Stays a stop condition for implement | Decided — product owner (as tech lead), 2026-12-01; merge open |
| CHK026, CHK027 | Event producers (F-004, F-006, F-012, F-019) and F-003 (and F-004, F-005) are not in `features.yml` | Listed for the product owner at the next replanning |
| CHK031 | The nine glossary terms are accepted; `glossary.yaml` is human-owned | Accepted — product owner, 2026-12-01; the glossary edit is an open item before G5 |
| CR-F008-01 | SIM 10.2: seven new settings (P-08) | Drafted for the product owner |
| CR-F008-02 | Graph permission register: four CON-12 entries | Drafted for the security lead |
| CR-F008-03 | Dataverse schema: four `security` tables, with the append-only, outbox and cursor rules | Drafted for the architect |
| CR-F008-04 | SIM 5.3: CON-14 lists refused approval attempts (P-16) | Drafted for the product owner |
| Secret scan | The repository has no secret-scan command; G5 relies on the pipeline's secret scan | Condition in the G3 pack |
| WVR-001 | Single approver | In force to 2027-03-31 |
| WVR-002 | Build-time AI writer | Does not cover F-008; nothing here is AI-written (FR-037) |

**Changes after PR feedback 1 (2026-12-03):** (1) the forward job takes a required classifier that reads the referenced record's scope and sensitivity through CON-08 (`services/background/src/adapters/record-audit-classifier.ts`); an unreadable or unknown record is `restricted`, with `action=restricted_record_not_found` or `restricted_record_unreadable` in the detail, never `general` (FR-016, FR-021); (2) the BFF writes `access.denied` for a refused read or end of another caller's request (FR-010); (3) a replayed Idempotency-Key with a different body is 409, and the BFF drops entries older than their window; (4) the admin role identifier is `hub_administrator` (F-006); (5) the four tables carry an alternate key (`infra/dataverse/proposed/srih-security-tables.md`).

**Proposals added by this plan** (owner; gate): P-F008-01 role-only staff accounts (data designer; G3); P-F008-02 the requester may end their own elevation early, and the hub ends it at expiry (security lead; G3); P-F008-03 approver membership as the tool reports it until F-009 reads the directory (security lead; G3); P-F008-04 PAM mock additions beyond SIM 5.3: list, end, group set-up (test lead; G3); P-F008-05 audit seed volumes (data designer; G3); P-F008-06 `detail` grammar (security lead; G3); P-F008-07 scope `hub` for events about no business record (security lead; G3).

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `packages/security-domain` | FR-001 to FR-008, FR-012, FR-016 used by two services | Rules in each service: forks the access check (R-02) |
| Three connectors | FR-022 to FR-027 | None: one per backend is required (P18) |
| Three mocks | FR-028 to FR-032 | Generic stub: cannot run alert or approval rules (R-01) |
| `mocks/shared/backend-router.ts` | FR-029 (one start command) | A process per mock: more ports, no requirement (R-04) |
| Seedless run operation | §8.3; FR-034 | Placeholder seed: breaks the §8.3 exception |
| Outbox table and dispatch job | FR-012, NFR-INT-03, D-Q9 | Send inline: loses events when the tool is down |
| Reconcile job | FR-003, FR-004, FR-007 | Webhook: not in SIM 5.3, adds an inbound entry point |
| BFF routes (4 + 3 refused) | FR-002, FR-004, FR-008, US1-17 | None smaller covers request, end and report |
| Six shared additions to F-002 | Cross-feature table | Copies inside each mock: forks the framework |
| No new package | — | — |

## Complexity Tracking

No constitution principle is breached; no waiver is requested. Open items are OD-4 (OD-3 closed 2026-12-03), OD-5, the baseline change CR-F008-04 and the open items in `checklists/open-items.md`; decisions D-CLK to D-DOOR, D-CUR and D-RSN are made. P4 is met only when the architect adds the import rule (open item).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/spec.md` | Draft for G3 re-approval (G2 approved `729baa642f0b`) | `a94371522242` |
| `specs/008-audit-labels-security-monitoring/review/plan-feedback-1.md` | Plan feedback 1, 2026-12-01 | in the G3 pack §1 |
| `specs/008-audit-labels-security-monitoring/review/plan-feedback-2.md` | Plan feedback 2, 2026-12-01 | in the G3 pack §1 |
| `specs/008-audit-labels-security-monitoring/reviews/plan-review.md` | Independent review, pass 2 | in the G3 pack §1 |
| `governance/approvals/008-audit-labels-security-monitoring/G2.yaml` | G2 record, 2026-12-01 | `e3cc08f6a00d` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `docs/architecture/architecture.md` | this branch, F-008 section added | in the G3 pack §1 |
| `specs/002-connector-framework-and-mock/plan.md` | F-002 | `03b84aa6cf4f` |
| `specs/002-connector-framework-and-mock/data-model.md` | F-002 | `9a238cc8e872` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 | `6b43422e2c4f` |
| `specs/003-synthetic-data-pack-and/data-model.md` | F-003 | `c730af6cf84c` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 (this branch; base branch commit `bdacbb6` adds `general` to SYS-010 and SYS-011) | `54fc883f1800` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `dced54234737` |
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |
