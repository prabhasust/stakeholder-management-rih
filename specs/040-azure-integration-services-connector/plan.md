# Implementation Plan: Azure Integration Services Connector

**Branch**: `sdd/F-040` | **Date**: 2026-12-08 | **Spec**: [spec.md](./spec.md) (approved at G2 at `a152ad182385`; **changed at this gate** and back to G2 for the product owner: `checklists/spec-changes.md`. Revised after plan feedback 1 and 2, which have the same text)

**Input**: Feature specification from `specs/040-azure-integration-services-connector/spec.md`. Depends on: none in `features.yml` (F-040 `depends_on: []`); builds on merged F-002, F-003, F-004, F-011, F-012, F-013, F-043 and F-048 (spec A-01).

**Labels**: **Source** (baseline or approved artefact, with ID), **Decision** (a person's, with owner and date), **Proposal** (this plan's; approving G3 confirms the ones marked so), **Assumption**, **Observed** (checked in this checkout on 2026-12-08), **[Confirm]** (a vendor fact a person checks against Microsoft's documentation before the first sandbox run, DEC-F040-09). Every choice is a named decision `DEC-F040-nn` or ADR with an owner and a gate; nothing undecided is marked satisfied.

## Summary

**Source**: FR-001 to FR-029, NFR-001 to NFR-004; CON-22 @ SIM v1.5 §3.2; SIM §5.17 Messaging row; IT-118; SYN §8.3 CON-22 row. F-040 adds, in simulated mode only:

1. the **CON-22 connector** `connectors/azure-integration/` on the F-002 framework: six business operations (`publishToQueue`, `publishToTopic`, `receive`, `settle`, `listHeldAside`, `startWorkflow`) plus `health` and `capabilities`, made as CON-22's **own** service identity (ADR-F040-04) over the Service Bus runtime REST interface and the Logic Apps request trigger with no vendor SDK (ADR-F040-01); no state between calls; a malformed message is reported and, only while `general` is approved, moved to a held-aside queue, otherwise given back; too many deliveries are left to the service's dead-letter sub-queues (ADR-F040-02); only listed workflows (ADR-F040-03); a message only about a hub-wide record at General or Sensitive (FR-009, OI-05 (c)); **fails closed**: with SYS-020's `data_classes: []` every publish and workflow call is refused `forbidden` before any call (FR-007); test-only limits until OI-06; sandbox refused until region, permission, limits and a token source exist; live refused;
2. the **messaging mock** `mocks/azure-integration/` (SIM §5.17): queue, topic with subscription, held-aside queue, dead-letter sub-queues, workflow trigger, rules MSG-01 to MSG-12, five fault modes, service identity only, port 3448, started by `npm run start:local` as the part `messaging-mock` replacing the generic `mock-SYS-020` part;
3. the **messaging seed and answer key** by extending F-003's generator: six hub-wide synthetic records (kind `hub-event-record`) and exactly **18** messages about them (kind `hub-event-message`; rules MSB-01 to MSB-09), the two fault fixtures with real-interface forms, SYN-KEY-06 entries; the **next free pack version at merge time** (2.11.0 belongs to F-051), all 25 seeds re-derived. Existing records and SYN §9 volumes are unchanged;
4. two small changes to shared code that the connector needs: a second client in the identity mock (ADR-F040-04) and `createRequestRateLimiter` in `connectors/shared/types.ts`, a limiter that needs no data classes.

Nothing reaches a hub screen or route; no hub function uses CON-22 yet (A-05, FS O20).

## G2 carry-ins (first step of this stage)

The G2 approval (2026-12-05, `governance/approvals/040-azure-integration-services-connector/G2.yaml`, `conditions: []`) carries these notes to G3:

| Note | How the plan carries it |
|---|---|
| OI-04 and OI-05 go to the compliance owner and must be answered before any seed is built on the interim Network rule | **Met** (8 December 2026): OI-04 `general` only; OI-05 option (c). The interim Network rule is not used |
| Until then the connector sends nothing and fails closed | FR-007 design: `SYS020_APPROVED_DATA_CLASSES = []`, S1 in architecture §15.4; T-DCF-03 |
| OI-06 (time-out, retry cap, breaker period) to the tech lead; any value used is labelled Proposal | DEC-F040-04; `data-model.md` §8 marks each value **Proposal**; sandbox refused until `CON22_LIMITS_APPROVED=true` |
| A-03, P-01, P-02 and A-06 confirmed as written | Applied: SIM §5.18 rules on the mock (A-03); pack-version rule (P-01, DEC-F040-01); P-02 edge cases in `messaging-port.md`; event kinds exclude FS-NOT-06 (A-06) |

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json` engines, `.nvmrc`).

**Primary Dependencies**: existing pins only: tsx 4.20.6, Vitest 4.0.15, ESLint 9.39.1, typescript-eslint 8.48.0, Prettier 3.7.4, dependency-cruiser 18.9.0; runtime `ajv` 8.17.1, `ajv-formats` 3.0.1, `jose` 6.2.19, `yaml` 2.8.0 (as recorded by F-019's plan; re-read by the first implement task). `node:https` for every vendor call. **F-040 adds no package** (ADR-F040-01).

**Storage**: none in the hub. No message is kept by any hub component (CF-04). Mock state in memory per run (F-002). No Dataverse schema change.

**Testing**: Vitest unit, contract, integration, security and seed suites under `tests/`; started system through `startSystem()` (F-013); contract tests validate every mock reply against `contracts/azure-integration-services.openapi.yaml`; unit tests with a stub client for replies the five fault modes cannot produce (404, 410, 413, 500, 502, 504, Retry-After as a date, connection refused). Detail: `test-strategy.md`.

**Target Platform**: developer workstation and CI runner (simulated mode). Sandbox is run by a person in the UST Azure subscription after OI-02, OI-03 and OI-06 close.

**Project Type**: shared library (connector), test-only mock service, build-time generator extension.

**Performance Goals**: all mocks ready within 5 minutes (SIM-MCK-14). No other budget applies; NFR-PERF-10 headroom is measured at F-036 (Q7).

**Constraints**: synthetic data only; CON-22's own service identity only; nothing sent while `data_classes: []`; hub-wide General or Sensitive records only (FR-009); loopback addresses only in simulated mode; no live mode; TLS 1.2 or higher; message body ≤ 1,024 bytes; only settings-named entities and listed workflows.

**Scale/Scope**: exactly 18 seeded messages plus 2 fixtures; 6 source records; 25 seeds re-derived; 8 port operations; 12 vendor operations.

**Commands** (all existing, **Observed** in `package.json`; F-040 adds none):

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
| Security scan | `gitleaks detect --config .gitleaks.toml` (not installed in earlier sessions; run by a person if absent) |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check | `python3 governance/scripts/check_graph_scopes.py` |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` (hash `973481983343`), mapped to its control in `governance/gates/gate-catalogue.yaml` and to where the evidence is.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a component and a named test | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 checked at G4 |
| P2 Readable by the pair | GTE-READ-01 | One module per concern; rule ids MSG, MSB in code and tests; one outcome list (data-model §1) | Project Structure; `data-model.md` | PASS at plan; confirmed at G5 |
| P3 Simplest approved solution (with the reuse rule) | No catalogue control | **Reused**: F-002 result, retry, `parseRetryAfter`, `withTimeout`, `CircuitBreaker`, the fixed-window limiter behind `createTargetRateLimiter`, `filterDataClasses`, `selectConnectorMode`, `loadOpenApiContract`, `createRequestContext`, run manager, fault modes, request log, status, `verifyMockToken`, seed loader; F-003 generator, seed routing, fault fixtures, answer-key list; F-004 identity mock `client_credentials`; F-013 start path; F-043 fault switching. **Defined for the first time**: `HubEventMessage`, `EventKind`, rules MSG and MSB, the mock's own request log (F-002's keeps 100 entries and no identity), `createRequestRateLimiter`. No new package | "Simplicity check" | PASS (E06 not run: a builder does not arrange its own review) |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | Hub caller → CON-22 → SYS-020 only; no web-app call; vendor names only in `connectors/azure-integration/` | "Integration decisions"; architecture §15 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | Vendor slice, port, seed and answer-key schemas written before code; every property has `x-data-class` | `contracts/` | **Parse: passed** (**Observed** 2026-12-08, a temporary test run with `npm test` and then removed): the OpenAPI file parses, its 12 operations have resolving references, matching path parameters, `x-data-class` on every property, parameter and header, and 400, 401, 403, 404, 429, 500, 502, 503, 504; both JSON schemas compile and the seed schema accepts the planned record shapes; the port document is prose and types, not machine-parsed. **Lint: not run** (Spectral not installed), so GTE-ARCH-03 is not marked passed; a person runs it by G5 (DEC-F040-10) |
| P6 Identity and security by default | GTE-SEC-03 (G3), GTE-SEC-01, GTE-SEC-04 (G5) | GTE-SEC-03: `threat-model.md` covers boundaries B1 to B4, the connector and the workflow onward path. **Service identity use listed**: CON-22 acts only as its own service identity (FR-002, catalogue `acts_as: service`, ADR-F040-04), never another connector's; entity-scoped Azure roles with their reason (DEC-F040-05, OI-02); no user token; no shared-access key or trigger signature held; the simulated client credential is read by name from the secret store | `threat-model.md`; `connector-specification.md` §4; T-ID-01, T-ID-02, T-MCK-02, T-MODE-03 | GTE-SEC-03: evidence ready for the security lead at G3. **Condition**: OI-02 permission approved before sandbox (simulated mode needs none) |
| P7 One access rule on every surface | GTE-RF-01 | SYS-020 applies no hub rule, so the control is what may be put on it: nothing while `data_classes: []`; hub-wide General or Sensitive records only, refused otherwise by the connector, the seed builder and the mock (FR-009); listed workflows only | `ring-fencing-residency.md`; T-SCOPE-01, T-SEED-01, T-MCK-08 | **Condition**: a person records `general` for SYS-020 before anything is sent (OI-04); simulated early warning only (CF-21); `GTE-RF-01` `not_built` |
| P8 Privacy and accountable AI | GTE-PRV-01 | No name, text or opinion in a message (FR-008); no AI in the hub or mock; D12 not triggered (spec flag "scores, ranks, profiles or records opinion" is No), the D14 assessment covers the record-exposure question | `ring-fencing-residency.md`; `threat-model.md` LINDDUN | PASS for G3 evidence; compliance owner decides |
| P9 Data stays in Australia | GTE-RES-01 | Every component's location recorded; sandbox refused unless one of the four Australian regions is recorded; placeholder refused (Q8); mock on loopback | "Processing location" | **Condition**: SYS-020 region is a placeholder (OI-03) |
| P10 Test first, synthetic data, served when started | GTE-SPEC-02, GTE-DATA-01, GTE-TEST-01 | Every test fails before its code; seed by script; mock reached through `startSystem()` (T-MCK-01) | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job `not_built` |
| P11 Resilience and clear failure | No catalogue control | Attempt limit, cap, jitter, Retry-After, breaker; `timeout` = `outcome_unknown`; never lose a message | "Performance and reliability"; ADR-F040-02 | PASS (values **Proposal**, OI-06) |
| P12 Performance within budget | GTE-PERF-01 | No user-facing budget; 5-minute mock start; NFR-PERF-10 headroom at F-036 (Q7) | `nfr-verification-plan.md` | **Condition**: headroom at F-036 |
| P13 Accessibility | GTE-A11Y-01 | No user interface | — | NOT APPLICABLE: F-040 adds no screen (the mock's status view is a test tool) |
| P14 Cost is a design input | GTE-COST-01 | Cost model; zero in simulated mode; sandbox resources under LIC-013, priced by the cost owner | `cost-model.md` | **Condition**: LIC-013 quantity and price (cost owner) before a person creates sandbox resources |
| P15 Approved technology only | GTE-ARCH-04 | Azure integration services is radar `trial`, `proposed`; used here only in simulated mode with an ADR as the catalogue note asks; `node:https`; no new package | ADR-F040-01 | **Condition**: the architect accepts ADR-F040-01 for a `trial` item |
| P16 Client-neutral core | GTE-ARCH-02 | Entity names, workflow list, region, limits are settings; no client name in code | `data-model.md` §8 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` gains section 15 (context, containers, boundaries, flows, six sequences with failure paths) and three §3 rows | `docs/architecture/architecture.md` | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | CON-22 and its mock, mock built first (CF-17); live refused; certification left for a person; no simulated run cited as evidence | `connector-specification.md`; `mock-specification.md` | PASS for simulated scope; E12 review **not run** (due at the next review pass, before G3) |
| P19 Nothing leaves on its own | GTE-INT-04 | Nothing is sent while `data_classes: []`; only listed workflows; no onward send in the mock | ADR-F040-03; T-DCF-03, T-WFL-01 | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | A message carries ids and labels only; no record copy | `data-model.md` §2 | PASS |

**Post-design re-check**: no breach found; no waiver needed (no F13). Conditions, not passes: P6 (OI-02), P7 (OI-04 catalogue entry), P9 (OI-03), P12 (F-036), P14 (LIC-013), P15 (ADR-F040-01 for a `trial` item). **Not run**: P5 contract lint (DEC-F040-10); E06, E09 and E12 reviews.

## Cross-feature dependencies

**F-002 Connector framework and mock framework.** Consumed: `connectors/shared/` (`ConnectorResult`, `createSuccessResult`, `createFailureResult`, `SharedErrorCategory`, `retryConnectorCall` with `attemptTimeoutMilliseconds`, `jitterRatio`, `throttledWhenRetryAfterExceedsBudget`, handed a call that throws only retryable failures (DEC-F040-11), `parseRetryAfter`, `withTimeout`, `CircuitBreaker`, the rate-limit part of `TargetLimits` (`connectors/shared/types.ts`, **Observed**), `filterDataClasses`, `selectConnectorMode`, `loadOpenApiContract`, `createRequestContext`, `createPayloadFreeDiagnostic`) and `mocks/shared/` (`MockRunManager`, `verifyMockToken`, `FaultMode`, `MockRequestLog`, `createMockRunStatus`, `loadMockSeed`, `assertSeedPackVersion`, `rebaseSeedDates` (minute offsets), contract loader). **Needed and missing**: a limiter without data classes, because `createTargetRateLimiter` throws when none is approved (**Observed**). **Change**: add `createRequestRateLimiter(rateLimit)` beside it; the existing function is unchanged; no placeholder class is ever passed (T-LIM-02).

**F-003 Synthetic data pack, F-048 reconcile.** Consumed: `generate-pack.ts`, `derive-seeds.ts` (`deriveMockSeed`, `createFaultFixtures`, `reconcileSeedWithPack`), `config/seed-routing.json`, the `answerKeyEntries` list (`generate-pack.ts:841`), `answer-key/faults.json`. **Extended**: new modules `messaging-events.ts` (two pack item kinds, MSB rules), `messaging-seed.ts` (the SYS-020 derivation and fixtures; the generic derivation would break FR-024), `messaging-answer-key.ts`; the next free pack version at merge. Also consumed: F-005's `hubRowId` and `recordOwnerOfBothScopes` (`hub-records.ts`). Nothing of F-003's contracts is forked.

**F-004 Sign-in**: the identity mock's `client_credentials` grant. **Needed and missing**: it knows only CON-01's directory client, whose token carries `Directory.Read.All` (**Observed**). **Change** (ADR-F040-04): an optional second client `srih-sim-messaging` with the messaging and workflow audiences and no role; contract `identity-mock.openapi.yaml` 1.0.0 → 1.1.0, written before the code. CON-01 is unchanged. F-004's G3 approval lists that contract, so a person re-approves it at F-040's code gate.

**F-011 Hosting**: deployment inventory (the mock must not appear, T-MCK-09); managed identity for the service in hosted environments (CF-05). Nothing built here.

**F-012 Background service**: the caller-side held-aside mechanism (`services/background/src/domain/held-aside.ts`, `holdAside`) holds an item to retry later (FR-005); CON-22 holds nothing. Not changed.

**F-013 Record screens framework**: `startSystem()` and `scripts/local-system/system-definition.ts`, where the part `messaging-mock` replaces the generic `mock-SYS-020` (`sys-020` added to `SEEDS_WITH_THEIR_OWN_PART`, as F-019 did for `sys-009`).

**F-043 Scenario engine**: fault switching (`PUT /v1/mock-runs/{runId}/fault`). Nothing missing.

**Later features**: F-047 (integration console) shows CON-22 through `health` and `capabilities`; F-036 measures NFR-PERF-10 headroom once OI-06 gives a limit, and runs the sandbox evidence.

**New shared modules named for later features**: `connectors/azure-integration/` (the only way to reach SYS-020; `MessagingPort`), `mocks/azure-integration/`, `data/synthetic/messaging-events.ts`, `createRequestRateLimiter`.

## Project Structure

### Documentation (this feature)

```text
specs/040-azure-integration-services-connector/
├── plan.md                      # this file
├── research.md                  # Phase 0
├── data-model.md                # Phase 1
├── quickstart.md                # Phase 1
├── contracts/
│   ├── azure-integration-services.openapi.yaml  # vendor slice; connector and mock both read it
│   ├── messaging-port.md                         # in-process port
│   ├── messaging-seed.schema.json                # sys-020 profile of F-003's mock-seed schema
│   └── messaging-answer-key.schema.json          # SYN-KEY-06 entries for SYS-020
├── architecture/
│   ├── ADR-F040-01-rest-interfaces-no-sdk.md
│   ├── ADR-F040-02-held-aside-queue-for-malformed-messages.md
│   ├── ADR-F040-03-enabled-workflow-list.md
│   └── ADR-F040-04-messaging-service-identity.md
├── checklists/                  # requirements.md, spec-changes.md
├── connector-specification.md   # D11 for CON-22
├── mock-specification.md        # D15 for the messaging mock
├── threat-model.md              # D04
├── ring-fencing-residency.md    # D14
├── nfr-verification-plan.md     # D05
├── test-strategy.md             # D07
└── cost-model.md                # D13
```

### Source Code (repository root)

```text
connectors/azure-integration/          # NEW, CON-22 (production code)
  ├── SPEC.md                          # pointer to connector-specification.md
  ├── port.ts                          # contracts/messaging-port.md
  ├── settings.ts                      # CON22_* settings (data-model §8); SYS020_APPROVED_DATA_CLASSES = []; loopback rule
  ├── service-token.ts                 # CON-22's token per audience: identity mock (simulated) or the given tokenSource
  ├── service-bus-client.ts            # node:https, TLS >= 1.2, the Service Bus REST calls, x-ms-client-request-id
  ├── workflow-client.ts               # node:https, the Logic Apps trigger call
  ├── mapping.ts                       # the only place hub fields become service fields; data-class map from x-data-class
  ├── vendor-errors.ts                 # status -> shared category and whether it may be retried
  ├── messaging-connector.ts           # the eight operations; filter, retry, breaker, limiter; held-aside forward
  └── index.ts                         # createMessagingConnector: the only place the mode is read
mocks/azure-integration/               # NEW, test-only, never deployed
  ├── SPEC.md
  ├── server.ts                        # HTTPS loopback 127.0.0.1:3448; routes from the contract; /_srih/health, /_srih/description
  ├── entities.ts                      # queue, topic, subscription, held-aside queue, dead-letter sub-queues; message states
  ├── rules.ts                         # MSG-01 to MSG-12
  ├── workflows.ts                     # known names, run references, tracking ids
  ├── faults.ts                        # the five fault modes for these routes
  ├── request-log.ts                   # the mock's own per-run log (MSG-09)
  ├── test-controls.ts                 # emptyRun, forceReply: functions only, no route
  └── description.ts                   # version, copied versions, rules, what it leaves out
connectors/shared/types.ts             # adds createRequestRateLimiter
mocks/identity/identity-settings.ts, oidc-routes.ts, token-claims.ts   # optional messaging client (ADR-F040-04)
specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml      # 1.1.0 (ADR-F040-04)
data/synthetic/messaging-events.ts, messaging-seed.ts, messaging-answer-key.ts   # NEW generator modules
data/synthetic/generate-pack.ts, derive-seeds.ts, types.ts, config/seed-routing.json, config/pack.json   # two kinds, routing R12, version at merge
tests/unit/framework-pack-items.test.ts   # the "added last" test now allows for the new items
data/synthetic/reconcile-seeds.ts         # SYS-020 branch: compares only the routed hub-event-message items (18), not every routed item (24)
tests/contract/seed-routing.test.ts       # SYS-020 branch: the 18 routed messages only; checked against contracts/messaging-seed.schema.json, because F-003's mock-seed.schema.json is unchanged and refuses the `kind` field
data/synthetic/seeds/*.json (25), data/synthetic/answer-key/faults.json   # re-derived by script
scripts/local-system/system-definition.ts, scripts/simulated-messaging-services.ts   # messaging-mock part, port 3448
tests/{unit,contract,integration,security}/con-22-*.test.ts, tests/unit/messaging-seed*.test.ts
```

**Task order** (for G4): (1) the shared limiter and the identity mock client; (2) generator, seed and answer key at the branch's pack version; (3) the mock, which accepts only the new seed (CF-17: before the connector); (4) the connector and start path; (5) last, raise the pack to the next free minor, re-derive all 25 seeds, and stop until the product owner has written the new seed review records (DEC-F040-01). No task starts before the changed spec is approved at G2.

**Structure decision**: extend F-002, F-003, F-004, F-013. Connector and mock in separate folders (FR-022, SIM-CON-10); product code never imports `mocks/` (dependency-cruiser `product-code-never-imports-mocks`, existing); `connectors/azure-integration/` imports only itself and `connectors/shared/` (`connectors-are-independent`, existing).

## Requirement-to-design map

| Requirement | Plan section / component | Verification (D07) |
|---|---|---|
| FR-001 | port operations; `capabilities()` | T-OPS-01 |
| FR-002 | CON-22's own token (ADR-F040-04); port takes no token; DEC-F040-05 | T-ID-01, T-ID-02, T-MCK-02 |
| FR-003 | duplicate detection (MSG-02), `alreadyReceived`, `inHand`, `SequenceNumber`, Delete on `done` (DEC-F040-03) | T-DUP-01 to T-DUP-05, T-REC-02 |
| FR-004 | held-aside rule (ADR-F040-02); dead-letter at the maximum delivery count (MSG-04); lock all then unlock | T-MAL-01, T-MAL-02, T-HELD-01, T-HELD-02 |
| FR-005 | retry rule, breaker rule, limits (DEC-F040-04, DEC-F040-11); partial result; 410 rule; `outcome_unknown`; no state | T-FLT-01 to T-FLT-06, T-REC-04, T-RET-01 |
| FR-006 | F-002 categories; `health`, `capabilities` | T-OPS-01, T-FLT-04 |
| FR-007 | `SYS020_APPROVED_DATA_CLASSES = []`; filter from `x-data-class`; test-only override (DEC-F040-06) | T-DCF-01 to T-DCF-04 |
| FR-008 | `HubEventMessage`, `EventKind` (data-model §2, §3) | T-KIND-01, T-SEED-02 |
| FR-009 | the connector's record rule (data-model §2), MSB-01, MSG-10 | T-SCOPE-01, T-SEED-01, T-SEED-06, T-MCK-08 |
| FR-010 | `index.ts` factory; `selectConnectorMode` | T-MODE-01, T-MODE-02 |
| FR-011 | location rule (data-model §8) | T-MODE-03 |
| FR-012 | `x-ms-client-request-id`; mock request log | T-RID-01 |
| FR-013 | `connector-specification.md` | Review E12; Story 6 scenario 7 checklist |
| FR-014 | one contract file read by both | T-CTR-01, T-CTR-02 |
| FR-015 | `mapping.ts` | T-MAP-01 |
| FR-016 | fault, no-retry, filter and request-id tests | T-FLT-*, T-DCF-*, T-RID-01; T-SBX-01 (by a person) |
| FR-017 | four entity settings; workflow list (ADR-F040-03) | T-OUT-01, T-WFL-01, T-WFL-02 |
| FR-018 | messaging mock (mock specification) | T-MCK-01, T-MCK-04, T-MCK-05, T-MCK-07 |
| FR-019 | five fault modes | T-MCK-06 |
| FR-020 | contract copy; `description.ts` | T-CTR-01, T-MCK-03 |
| FR-021 | MSG-01 | T-MCK-02 |
| FR-022 | start part; separate folders; inventory | T-MCK-01, T-MCK-09 |
| FR-023 | `messaging-events.ts` (hub-wide records with submit, decide and escalation events); seed routing | T-SEED-03, T-SEED-07 |
| FR-024 | access fields; offsets; version; all seeds re-derived | T-SEED-02, T-SEED-04, T-SEED-05, T-MCK-08 |
| FR-025 | MSB-05, MSB-08 | T-SEED-01 |
| FR-026 | MSB-07 | T-SEED-02 |
| FR-027 | real-interface and mock-seed forms | T-SEED-03 |
| FR-028 | `messaging-answer-key.ts` | T-KEY-01, T-KEY-02 |
| FR-029 | synthetic only; connector spec §10 | T-SEED-02; review |
| NFR-001 | TLS setting, https only | T-TLS-01 |
| NFR-002 | `createRequestRateLimiter`; headroom at F-036 | T-LIM-01, T-LIM-02 |
| NFR-003 | whole suite offline | T-OFF-01 |
| NFR-004 | location rule | T-MODE-03; `check_residency.py` |
| SC-001 to SC-012 | as `test-strategy.md` "Success criteria to tests" | same |

## Architecture views

Context and container views, trust boundaries, data flows and six sequences (publish fail-closed; publish with timeout, retry and throttling; receive with duplicate and malformed; settle, too many deliveries and list held aside; start a workflow; mode selection and start), each with its failure path: `docs/architecture/architecture.md`, section "15. F-040 Azure integration services connector" (added in this step), and three rows in section 3.

## Integration decisions

**Source**: IA-01 matrix; `integration-catalogue.yaml` SYS-020 (`pattern: "connector"`, `acts_as: "service"`).

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Publish to queue or topic | SYS-020 | CON-22 | connector, called by a hub service (no web-app route) | "needs a client secret, certificate, API key or application-only permission" (service identity); "target throttles" | Built in F-040 (`mocks/azure-integration`), before the connector (CF-17) | UST Azure subscription, by a person, after OI-02, OI-03, OI-06 | `azure-integration-services.openapi.yaml` | §15.4 S1, S2 |
| Receive, settle, list held aside | SYS-020 | CON-22 | as above | as above | as above | as above | as above | S3, S4 |
| Start a workflow | SYS-020 | CON-22 | as above | as above; workflow list (ADR-F040-03) | as above | as above, after a row is approved | as above | S5 |
| Service token | SYS-001 (identity mock) | CON-22 (`service-token.ts`); managed identity through `tokenSource` in hosted environments | `client_credentials`, own client | as above (service identity) | F-004 identity mock, extended (ADR-F040-04) | Managed identity (F-011; source not built here, DEC-F040-14) | F-004 `identity-mock.openapi.yaml` 1.1.0 | S2, S6 |

### Direct calls (NFR-INT-06)

None. The web app calls nothing in this feature.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Permissions**: Azure roles (not Graph scopes) proposed for the security lead (DEC-F040-05, OI-02). `check_graph_scopes.py` is unaffected.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| CON-22 connector | radar backend runtime | `general` message fields (none sent while `data_classes: []`) | Workstation / CI now; UST Azure Australian region when hosted (F-011) | Yes |
| SYS-020 (sandbox: Service Bus namespace, held-aside queue, workflow host) | catalogue `residency: "<Australian region>"`; radar "Azure integration services" `trial`, residency `<Australian region>` | none approved | **Not recorded** (OI-03) | Unknown: sandbox refused until recorded |
| Messaging mock | radar: mock services (simulation only) | synthetic | Loopback, workstation or CI, port 3448 | Yes (no hub data) |
| Identity mock (service token) | F-004 | security (token) | Loopback | Yes |
| Pack generator and seeds | F-003 | synthetic | Repository / workstation | Yes |
| Build-time writer (coding agent) of the generator code | WVR-002 | synthetic content only | Outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data; messages are composed by rule, no prose (MSB) |
| Logs and diagnostics | F-002 payload-free | `general` | as the process | Yes |

## Access design

**Source**: FR-002, FR-007, FR-009, FR-017, FR-021; Q4; OI-04, OI-05.

- **Who calls**: hub services and tests only, in-process; no web-app route, so no user role applies. Every call is CON-22's own service identity.
- **What may be put on SYS-020**: nothing while `data_classes: []` (FR-007), a malformed message's bytes included; once a person records `general`, only that class, field by field, from the contract's `x-data-class`.
- **Which records**: only records outside every ring-fenced scope (hub-wide), at General or Sensitive (FR-009); the connector, the seed builder and the mock refuse any other. The connector can judge only the labels it is given, so a future hub caller passes the record's own.
- **Where**: only the four entity names and listed workflows (FR-017, ADR-F040-03).
- **Mock**: service token only; every user and probe token refused (Q4); status view shows no scope, sensitivity or person.
- **No kept reply**: the connector keeps no message, list or copy.

Detail: `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`.

| Threat | Control | Test |
|---|---|---|
| Data sent to SYS-020 with no approved class | `SYS020_APPROVED_DATA_CLASSES = []` equal to the catalogue; refuse before any call | T-DCF-02, T-DCF-03 |
| Test-only class override used outside tests | Simulated mode only; never from the environment | T-DCF-03 |
| User, real, wrong-audience or another connector's token accepted | Own client (ADR-F040-04); MSG-01 checks client and audience | T-ID-02, T-MCK-02 |
| Simulated address points at a real or overseas host | Loopback only; redirects not followed | T-MODE-03 |
| A message about a ring-fenced or restricted record | Record rule in connector, builder and mock | T-SCOPE-01, T-SEED-06, T-MCK-08 |
| Unread bytes sent on while nothing is approved | No forward without an approved class | T-MAL-02 |
| Over-broad service permission | Entity-scoped roles; approval gate | T-MODE-03; T-SBX-00 (by a person) |
| A workflow sends hub data onward | Listed, approved workflows only | T-WFL-01, T-WFL-02 |
| Malformed message lost or processed | Validate; forward then delete, or give back | T-MAL-01, T-MAL-02 |
| Duplicate processed twice, or the only copy deleted | `alreadyReceived`, `inHand`, `SequenceNumber`; duplicate detection | T-DUP-01 to T-DUP-05 |
| Lock tokens or reports lost on a part failure | Partial result; 410 rule | T-REC-04, T-RET-01 |
| "Timed out" misread | `outcome_unknown`; safe re-publish | T-FLT-01 |
| Retry storm / outage | Retry rule, breaker, limiter | T-FLT-02 to T-FLT-04, T-LIM-01 |
| Message content in logs | Names and counts only | T-DCF-04, T-RID-01 |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| SIM-MCK-14: 5-minute ready | Mock loads one seed of 20 items | T-MCK-01 |
| FR-005: attempt limit < 10 s slow mode | 3,000 ms test-only (**Proposal**, OI-06) | T-FLT-01 |
| NFR-PERF-10: request limit enforced in the connector | `createRequestRateLimiter` at a test-only 20 per fixed one-second window; headroom at F-036 | T-LIM-01 |

| Dependency down | What still works | What the caller is told |
|---|---|---|
| SYS-020 or mock down (502, 503, 504 after the cap) | Every hub door (no hub function uses CON-22) | `unavailable` |
| SYS-020 answers 500 or refuses the connection | as above; no retry | `unavailable` at once |
| SYS-020 slow | as above | `timeout` with `outcome_unknown`; re-publish with the same id is safe |
| SYS-020 throttled | as above | `throttled` with the wait, at once when the wait exceeds the budget |
| Failing repeatedly | as above; breaker open 30 s, no call | `unavailable` (`circuit_open`) |
| Held-aside forward fails, or `general` is not approved | the original message is given back | `malformed` with `heldAside: false` |
| A later call of `receive` or `listHeldAside` fails | what was already received stays usable | success with `interruptedBy` |
| Token refused / token endpoint down | no messaging call | `unauthorised` / `unavailable` |
| Messaging mock not ready at start | — | `npm run start:local` exits unsuccessfully |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only (not priced here). Run cost in this build is **zero**: simulated mode uses no tenant and no Azure resource, and live is out of scope. Three-year run cost attributable to F-040: **zero**, for those reasons. Sandbox resources (one Service Bus namespace with a queue, a topic, a subscription and a held-aside queue; a workflow host only if a workflow is approved) are LIC-013 (`held: to_confirm`, `class: build`), priced by the cost owner before a person creates them. No new licence type. Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build only.
- **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring**: payload-free diagnostic per call (F-002); the mock's status view. Production monitoring is F-011's.
- **Rollback**: revert the feature's merge commit. This removes the connector, the mock and its start part (the generic `mock-SYS-020` part returns), the identity mock's second client, the shared limiter export, the generator modules and answer-key entries, and restores the previous pack version and its 25 seeds (then `npm run generate` to confirm; if a later feature has raised the pack since, regenerate at a new version instead). No tenant, store, cloud resource or data migration exists in simulated mode. A partial rollback (keeping the pack, removing the connector) is not supported: seeds and code move together. No later feature consumes CON-22 yet.

## Decisions and waivers

Owners are roles; under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner roles. A decision that needs a person's later action keeps an owner and a gate and is not marked satisfied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| Q2, Q4 to Q8 | Spec decisions (spec feedback 1 and 2) | Product owner | G2, 2026-12-05 | **Decided**, applied |
| G2 notes | OI-04/OI-05 before any seed on the interim rule; fail closed; OI-06 values labelled Proposal; A-03, P-01, P-02, A-06 confirmed | Product owner | G2, 2026-12-05 | **Decided**, applied ("G2 carry-ins") |
| ADR-F040-01 | Service Bus REST and Logic Apps trigger over HTTPS, no SDK | Architect | G3 | Proposed |
| ADR-F040-02 | Malformed → held-aside queue only while `general` is approved, otherwise given back; too many deliveries → service dead-letter | Architect | G3 | Proposed |
| ADR-F040-03 | Enabled workflow list with onward recipients; empty for sandbox (answers OI-01) | Architect; security lead per row | G3 | Proposed |
| ADR-F040-04 | CON-22's own service identity; identity mock change and contract 1.1.0 | Architect; security lead | G3 | Proposed (the separate identity itself is decided, plan feedback 1 B1) |
| DEC-F040-01 | Pack version: the next free minor **at merge time** (2.11.0 belongs to F-051); the product owner writes the new seed review records then | Product owner | At merge | **Decided** (8 Dec 2026) |
| DEC-F040-02 | G2 condition: OI-04 and OI-05 answered before any seed is built | Compliance owner | G3 | **Decided**, met |
| DEC-F040-03 | Exactly once: service duplicate detection on `MessageId`; a duplicate is a second stored message; caller-held `alreadyReceived` (finished ids) and `inHand`, per source; `SequenceNumber` tells a redelivery from a copy; workflow tracking id | Architect | G3 | Proposed |
| DEC-F040-04 | Test-only limits (attempt 3,000 ms, cap 3, budget 12,000 ms per vendor call, waits 400 and 800 ms ±20%, breaker 5 / 30,000 ms, 20 per fixed second, body 1,024 bytes); sandbox refused while `CON22_LIMITS_APPROVED` ≠ `true` | Tech lead (OI-06) | Before sandbox (values for SYS-020) | Test-only values **accepted** (8 Dec 2026); OI-06 **Open** |
| DEC-F040-05 | Service identity permission: entity-scoped Azure Service Bus Data Sender and Data Receiver; Logic Apps run on listed workflows **[Confirm names]**; `CON22_PERMISSION_APPROVED` gate | Security lead (OI-02) | Approve before sandbox | Proposal **accepted** (8 Dec 2026); approval **Open** |
| DEC-F040-06 | Approved classes held as `SYS020_APPROVED_DATA_CLASSES = []`, tested equal to the catalogue; `testOnlyApprovedClasses` factory option, simulated mode only | Architect | G3 | Proposed |
| DEC-F040-07 | Seed build rules MSB-01 to MSB-09 over six added hub-wide records, giving exactly 18 messages | Product owner | G2 (spec change), G3 | Records and kinds **decided** (OI-05 consequence); rules proposed |
| DEC-F040-08 | Messaging mock on loopback port 3448 (3443 to 3447 taken, **Observed**) | Tech lead | G3 | Proposed |
| DEC-F040-09 | **[Confirm]** vendor facts (research R-01, R-03, R-04, R-06, R-07; contract descriptions) checked against Microsoft's documentation | Architect (a person confirms) | Before the first sandbox run | **Open** |
| DEC-F040-10 | Contracts parsed 2026-12-08 (P5 row). Lint not run (Spectral not installed): GTE-ARCH-03 not marked passed; a person runs the lint | Tech lead | G5 (lint) | **Open** (lint) |
| DEC-F040-11 | Retry only time-outs, 429, 502, 503, 504 (the call handed to `retryConnectorCall` throws only those); breaker counts only `timeout`, `unavailable`, `throttled` (as F-019 plan feedback 2) | Architect | G3 | Proposed |
| DEC-F040-12 | A dead-letter item with a reason other than `MaxDeliveryCountExceeded` is not listed and is counted in `unlisted` (data-model §4.1) | Architect | G3 | **Decided** (accepted 8 Dec 2026) |
| DEC-F040-13 | The six hub-wide source records are not loaded into the record store (SYS-006), so no screen, report or assistant answer changes; the alternative is to load them if a message should open a record | Product owner | G3 | Proposed |
| DEC-F040-14 | Sandbox token: the factory takes `tokenSource(audience)` and refuses sandbox without one; no managed-identity source is built here | Architect | Before sandbox (the hosting feature supplies it) | Proposed |
| OI-01 | Answered by ADR-F040-03 (workflow list) with ADR-F040-01 and 02 | Architect; security lead | G3 | Proposed with the ADRs |
| OI-02, OI-03, OI-06 | Permission; sandbox region; limits | Security lead; person running the sandbox; tech lead | As spec | **Open** |
| OI-04 | Data classes for SYS-020: `general` only. A person records it in the integration catalogue, with the matching constant change (T-DCF-02) | Compliance owner | Before anything is sent | **Decided** (8 Dec 2026); catalogue entry **Open** |
| OI-05 | Records a message may be about: option (c) | Compliance owner | — | **Decided** (8 Dec 2026) |
| Spec change | FR-004, FR-009, FR-023 to FR-025 and the places that follow them (`checklists/spec-changes.md`) | Product owner | G2, before this G3 is approved | **Open** |
| REG-001, -002, -009, -010 | Applicability of the candidate obligations | Compliance owner | Before release (G7) | **Open** |
| OI-F040-07 | No semantics mapping specification for SYS-020 exists; `data-model.md` §5 is the only written mapping (CF-03) | Semantics owner | Before sandbox | **Open** |
| E09 | Build-time AI writing review (spec governance flag AI = Yes, WVR-002) | Coordinator (an independent reviewer) | Next review pass, before G3 approval | **Not run** (a builder does not arrange its own review) |
| E12 | Connector specification review (FR-013, Story 6 scenario 7) | Coordinator (an independent reviewer) | Next review pass, before G3 approval | **Not run** |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |

No new waiver is requested.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `connectors/azure-integration/` | FR-001 to FR-017 | None; CF-17 requires a connector |
| Two HTTP clients (Service Bus, workflow) | FR-001 (two interfaces) | One client with both (mixes two audiences and error formats) |
| `mapping.ts` with the class map from the contract | FR-007, FR-015 | Classes written twice (two places to change) |
| Held-aside forward to one queue (ADR-F040-02) | FR-004 | A dead-letter call the real REST interface lacks (mock-only, CF-13) |
| `alreadyReceived` and `inHand` inputs | FR-003, CF-04 | A de-duplication store in the connector (state between calls) |
| Second identity-mock client (ADR-F040-04) | FR-002 | Borrowing CON-01's client (a directory role sent to SYS-020) |
| `createRequestRateLimiter` | NFR-002 | A made-up data class to satisfy the existing function (forbidden) |
| Mock's own request log and two test controls | FR-012, FR-016, Story 2 scenario 6 | F-002's log (100 entries, no identity); fault modes alone cannot answer 400 or 403 |
| Workflow allow-list | FR-017, OI-01 | Any name (would let a workflow send onward unreviewed) |
| `mocks/azure-integration/` | FR-018 to FR-022 | F-002's generic readiness part (cannot copy the real interface or the fault behaviour) |
| `messaging-events.ts`, `messaging-answer-key.ts` | FR-023 to FR-028 | Hand-written seed (forbidden, SYN-SEED-01) |

Not added: a vendor SDK, AMQP, a de-duplication store, a hub table, a queue inside the hub, a web route, a screen.

## Complexity Tracking

No constitution violation; nothing to justify.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/040-azure-integration-services-connector/spec.md` | Changed at this gate; awaiting G2 (approved version `a152ad182385`) | `9975a6e7c998` |
| `specs/040-azure-integration-services-connector/clarifications-pending.md` | 2026-12-08 | `a616e4542604` |
| `specs/040-azure-integration-services-connector/review/spec-feedback-2.md` | Spec feedback 2 | `aa011615131b` |
| `specs/040-azure-integration-services-connector/review/plan-feedback-1.md` | Plan feedback 1 | `0b2c193d2a7d` |
| `specs/040-azure-integration-services-connector/review/plan-feedback-2.md` | Plan feedback 2 (same text) | `ac8fc5623775` |
| `specs/040-azure-integration-services-connector/reviews/plan-review.md` | Pass 1 | `8282814dd71a` |
| `specs/040-azure-integration-services-connector/review/impact.md` | After plan feedback | `a667e643b7f9` |
| `governance/approvals/040-azure-integration-services-connector/G2.yaml` | 2026-12-05 | `415d6822bba9` |
| `.specify/memory/constitution.md` | Current | `973481983343` |
| `docs/architecture/architecture.md` | before this change | `771d4b5c764b` |
| `docs/architecture/architecture.md` | after this change (section 15, §3 rows) | see G3 pack §1 |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/licence-consumption-register.yaml` | Unversioned | `edae012c8463` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `data/synthetic/config/pack.json` (observed only) | Pack 2.10.0 | `508a8c222e9e` |
| `data/synthetic/seeds/sys-020.json` (observed only) | Pack 2.10.0 | `f8d88c882c55` |
| `scripts/local-system/system-definition.ts` (observed only) | F-013/F-019 | `569add26322c` |
| `connectors/shared/retry.ts`, `connectors/shared/types.ts` (observed only) | F-002 | `32e3f5ef86fb`, `ae665efcaa31` |
