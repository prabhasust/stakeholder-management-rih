# Implementation Plan: SaaS Product Connector

**Branch**: `sdd/F-041` | **Date**: 2026-12-08 | **Spec**: [spec.md](./spec.md) (approved at G2 on 2026-12-05 at `f7b43612dfbd`; changed at the plan stage only to apply the three G2 conditions, listed in `checklists/spec-changes.md`; now `4a54f5d4722f`, see "G2 approval note")

**Input**: Feature specification from `specs/041-saas-product-connector/spec.md`. Depends on: none in `features.yml`; reuses merged F-002, F-003, F-004, F-006, F-008, F-012, F-013 and F-043 (see "Cross-feature dependencies").

**Labels**: **Source** (baseline or approved artefact, with ID), **Decision** (a person's, with owner and date), **Proposal** (this plan's, for a person to confirm; approving G3 confirms the ones marked so), **Assumption**, **Observed** (checked in this checkout on 2026-12-08). Every choice this plan makes is a named decision `DEC-F041-nn` with an owner and a gate ("Decisions and waivers"); none undecided is marked satisfied.

## G2 approval note

`governance/approvals/041-saas-product-connector/G2.yaml` approved `spec.md` at `f7b43612dfbd` and asked the plan stage, as its first step, to: (1) make FR-019 and Story 4 scenario 3 say the mock records every field of every call it receives, including refused calls, and Story 1 scenarios 4 and 5 and SC-002 read "appears in the mock's received-fields record" (SIM-MCK-10); (2) change "the reviewer decides" for A-06 to "the approver confirms"; (3) bring the Sources table and pack §4 to review pass 3.

**Observed**: all three are applied (`checklists/spec-changes.md`, SCH-01 to SCH-07). No other change was made to `spec.md`. So `spec.md` no longer hashes to the approved value and `check_gate.py --feature 041 --gate G2` reports **STALE** (**Observed** 2026-12-08). This is **stale by design**: the changes are the approver's own written conditions, they add obligations and loosen nothing, and approving G3 re-approves the spec (the F-017 precedent: `specs/017-outlook-mail-and-calendar/plan.md` "G2 approval note"). The G3 approver must see this (G3 pack §6).

The approval note's carried items stay with their owners: the catalogue data-class open item (OI-01) and the residency placeholder (OI-02) are the architect's and compliance owner's, "due before G3"; this plan does not decide them, and the connector sends nothing and fails closed until they are decided (DEC-F041-01, DEC-F041-02).

## Due before G3 and not done

**Decision** (plan feedback 1, product owner, 2026-12-08): this gate does not pass until each of these is recorded, or the product owner moves its due gate in writing. None is marked satisfied here.

| Item | Owner | What is needed |
|---|---|---|
| OI-01 (SYS-017's data classes; the linked stakeholder reference) | Architect, compliance owner | Record, or move the due gate |
| OI-02 (SYS-017's processing location) | Architect, compliance owner | Record, or move the due gate |
| REG-001, REG-002, REG-003, REG-009 applicability for this feature | Compliance owner | Record (`privacy-assessment.md` PA-03) |
| Data class approval of the spec's "Data and classification" table (DC-02) | Compliance owner | Approve (`privacy-assessment.md` PA-04) |
| E09 review of this plan | Reviewer (not the author) | Run at the next review pass |

Options and recommendations: `checklists/open-items.md`. Meanwhile nothing can be sent (`data_classes: []`).

## Summary

**Source**: FR-001 to FR-024, NFR-001 to NFR-004; CON-23; SIM §5.9; Decisions Q1 to Q7 (SF-1) and Q8 (plan feedback 1). F-041 adds:

1. **CON-23** `connectors/saas-product/`: `sendRecord`, `readChangedRecords` (paging followed), `health`, `capabilities`, acting as the service with a made-up key in simulated mode; an outbound filter that, with SYS-017's empty approved list, refuses every send before any call (Q1 option C); location check per mode; F-002 retry, time limit, breaker and limiter.
2. **SaaS mock** `mocks/saas-product/` (HTTPS `127.0.0.1:3448`): the two operations from the same contract file, the service-key check, the seed's scope and sensitivity rules for the service identity (Q8), a **received-fields record** of every call including refused ones (SIM-MCK-10), five fault modes, and a control action that sends seeded webhook deliveries to the hub signed, repeated, unsigned, wrongly signed, late or out of order.
3. **Webhook entry point** `POST /webhooks/saas`, served by the backend-for-frontend on the one start command: signature and 5-minute window check, `202` before processing, one inbox entry per event id; **every** refusal (400, 401, 413, 415, 429, 503) writes a `request.refused` log line and is counted in an `access.denied` security event (`door=webhook-entry-point`).
4. **Two F-012 jobs** `saas-send` (delivers user-requested sends, after reading the source again; held aside through F-012, with a support alert naming the item, when the product still fails at the retry limit) and `saas-webhook-readback` (reads a changed record back once and records one outcome: `processed`, `not found`, `rejected` or `superseded`).
5. **Three BFF routes** `/api/v1/saas/send-requests` (with a required `Idempotency-Key`), `/changes` (cursor-paged), `/health` for a hub administrator, returning no record content.
6. **`packages/saas-domain/`**: the send-request, inbox and outcome ports with in-memory adapters, and the domain functions the BFF and the jobs share.
7. **SaaS seed and answer key** by extending F-003's generator: a linked stakeholder, change times and product ids on the 20 records, at least 4 webhook events (2 out of order); pack `2.10.0` → `2.11.0` and every seed re-derived.
8. **The probe's webhook door**: adapter and address registered with F-043, run against a started system through a plan file (`--webhook-door`); with no backend it reports "not run".

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json` engines and devDependencies).

**Primary Dependencies**: existing pins only: tsx 4.20.6, Vitest 4.0.15, ESLint 9.39.1, typescript-eslint 8.48.0, Prettier 3.7.4, dependency-cruiser 18.9.0, `@types/node` 24.10.1; runtime `yaml` 2.8.0, `ajv` 8.17.1, `ajv-formats` 3.0.1. `node:https` for HTTP and `node:crypto` (`createHmac`, `timingSafeEqual`, `randomBytes`) for the signature. No vendor SDK (no product is named). **F-041 adds no package.**

**Storage**: none in the hub's record store. Send requests, accepted deliveries and outcomes are in memory behind ports (data-model §6, DEC-F041-06). The hub keeps no copy of a SaaS record (FR-008, P20). Mock run state in memory (F-002).

**Testing**: Vitest unit, contract, integration and security suites; contract tests validate every mock reply, every webhook body and the seed against the contract files; fault suites for the five modes; F-002 `SimulatedClock` and fake timers for retry waits and the 5-minute window; the ring-fence probe for the webhook door. Detail: `test-strategy.md`.

**Target Platform**: developer workstation and CI runner, simulated mode only. No sandbox exists for the generic product (SIM Q11); live is out of scope.

**Project Type**: one shared library (connector), one shared domain package, BFF module, two background jobs, one test-only mock service, build-time generator extension.

**Performance Goals**: SaaS mock ready within 5 minutes with every other mock (SIM-MCK-14); simulated time limits 2,000 ms per attempt and 9,000 ms per call, both below the 10-second slow mode (Q7); webhook acknowledged before processing (SAAS-08). Headroom (NFR-PERF-10) needs a named product's limit and moves to F-036 (Q7, NFR-002).

**Constraints**: synthetic data only; service identity only (no user token reaches CON-23); nothing sent while SYS-017's list is empty; the linked stakeholder reference never sent (OI-01); no live mode; sandbox refused while the location is a placeholder; TLS 1.2 or higher; no secret in the browser or the repository.

**Scale/Scope**: Local seed: 20 records, ≥ 4 webhook events (2 out of order), 4 filter plants, 2 fault fixtures; 25 seed files re-derived (**Observed** `ls data/synthetic/seeds | wc -l` = 25 on 2026-12-08; the first task recounts).

**Base pack version (FR-022, Story 4 s16)**: **Observed** `2.10.0` in `data/synthetic/config/pack.json` and in `sys-017.json` at the plan-start base `0978795` (Merge R-F-028). F-041 takes **2.11.0** (DEC-F041-09). The first implement task re-reads the base and takes the next minor if another feature merged a pack change first.

**Commands** (all existing scripts, **Observed** in `package.json`; F-041 adds no script, only one probe option):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (all suites) | `npm test` |
| Generate pack, seeds, answer key | `npm run generate` |
| Validate pack against the catalogue | `npm run validate` |
| Reconcile the Local pack | `npm run reconcile` |
| Start all mocks and parts | `npm run start:local` |
| Ring-fence probe (webhook door "not run") | `npm run probe` |
| Ring-fence probe, webhook door against a started system (new option, CR-F041-02) | `npm run probe -- --webhook-door <plan file>` |
| Play a scenario | `npm run scenario -- <file>` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check (no Graph scope in F-041; run to show none added) | `python3 governance/scripts/check_graph_scopes.py` |
| Secret scan | gitleaks with `.gitleaks.toml` (human-owned; CI) |
| Contract parse (first tasks-stage task, T-CTR-00) | F-002 `loadOpenApiContract` on the three OpenAPI files; Ajv 2020 compile of `sys-017-seed.schema.json` |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` 1.4.0 (`973481983343`), mapped to its control in `governance/gates/gate-catalogue.yaml` 2.7.0 (`06b04dc70974`) and to where the evidence is. "No catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 checked at G4 |
| P2 Readable by the pair | GTE-READ-01 | One folder per part; one mapping file; one filter file; rule ids SM-01 to SM-09 for the mock; the spec's words for states and outcomes in code | Project Structure; data-model §3 to §5 | PASS at plan; confirmed at G5 |
| P3 Simplest approved solution (reuse) | No catalogue control | **Reused, not redefined**: F-002 error categories, `retryConnectorCall`, `withTimeout`, `CircuitBreaker`, `createTargetRateLimiter`, `filterDataClasses`, `selectConnectorMode`, `createRequestContext`, `createPayloadFreeDiagnostic`, `LocalVaultStandIn`, `loadOpenApiContract`, `MockRunManager`, fault modes, `MockRequestLog`, status view, seed loader; F-012 `Job`, work items, `holdAside`, job runner, support alerts; F-008 security event path; F-013 started system; F-043 door registry; F-003 generator and answer key. **New**: `packages/saas-domain` (no existing home for state shared by BFF and background outside the security domain), the mock's received-fields record (F-002's request log keeps no field values) | "Simplicity check"; ADR-F041-01, ADR-F041-02 | PASS (reviewed by E06) |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | BFF + connector for SYS-017 (catalogue `pattern: "bff + connector"`); inbound webhook to the BFF; no direct call; product names stay in `connectors/saas-product/mapping.ts` | "Integration decisions"; architecture §15 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | Product slice, webhook, BFF contract, ports and seed profile written before code | `contracts/` | **NOT RUN (contract lint)**: Spectral is not installed (**Observed** absent from `package.json`); P5 is **not** marked passed. Parse is task T-CTR-00 (first task); Spectral lint by G5, owner tech lead (F-007/F-017 precedent) |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04 | CON-23 acts as the service (catalogue `acts_as: service`; why: no user is present for scheduled reads and approved loads, SIM §3.2); narrowest credential (an API key); key and webhook secret from the `SecretStore`, never in code or browser; BFF routes need a hub administrator; webhook needs a valid signature | `contracts/saas-ports.md`; `threat-model.md` | PASS for simulated scope: rotation decided (every 90 days, or the vendor's schedule if shorter, DEC-F041-12); no key vault entry exists for a real product (none named) |
| P7 One access rule everywhere; fail closed | GTE-RF-01 | Filter and location run on request and again at delivery on current settings; the source is read again at delivery and nothing is sent if it is missing, changed or no longer visible; ring-fenced or restricted source → every field `restricted` → never sent; a field class can only be raised; webhook refusals change nothing; mock applies scope rules (Q8) | `ring-fencing-residency.md`; T-DCF-*, T-HLD-02, T-AUTH-*, T-MCK-03 | **Condition**: simulated early warning only (CF-21) |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | No field sent (empty list); the linked stakeholder reference never sent; no AI runs; build-time writing under WVR-002 | `privacy-assessment.md` | **Condition**: REG applicability, DC-02 class approval and OI-01 not yet recorded (due before G3) |
| P9 Data stays in Australia | GTE-RES-01 | Every component's location recorded; CON-23 refuses sandbox and live while SYS-017's residency is the placeholder | "Processing location" | **Condition**: SYS-017 residency not recorded (OI-02, due before G3): blocks sandbox and live, not simulated |
| P10 Test first, synthetic data, served when started | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails first; seed generator-built; the mock and the webhook route are parts of `npm run start:local`, and T-MCK-01, T-WH-10, T-RFP-01 reach them through `startSystem()`; the probe's webhook door registered with an address and adapter | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job is `not_built` |
| P11 Resilience and clear failure | No catalogue control | Retry, breaker, held-aside through F-012 at a named limit with an alert; never "delivered" before `201`; health names the affected function and says `unknown` when it cannot tell | "Performance and reliability"; T-HLD-03, T-HLT-01 | PASS |
| P12 Performance within budget | GTE-PERF-01 | 5-minute ready; 2,000 ms per attempt, 9,000 ms per call; headroom at F-036 | `nfr-verification-plan.md` | **Condition**: headroom is F-036's (Q7) |
| P13 Accessibility | GTE-A11Y-01 | No user interface | — | NOT APPLICABLE: F-041 adds no screen (F-047 does) |
| P14 Cost is a design input | GTE-COST-01 | Cost model; no licence or charge | `cost-model.md` | PASS |
| P15 Approved technology only | GTE-ARCH-04 | Radar items already adopted; no new package | ADR-F041-01 | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Addresses, limits, window and secrets are settings; no product named | data-model §7 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` §15 with context and container deltas, trust boundaries and six sequences with failure paths | architecture §15 | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | CON-23 with its mock, mock first; mock never imported by product code; live refused; certification left for live | `connector-specifications/CON-23.md`; `mock-specifications/saas-mock.md` | PASS for simulated scope |
| P19 Nothing leaves on its own | GTE-INT-04 | Every send traces to a `SendRequest` with `requestedBy` and `requestIdentifier`; the `saas-send` job creates no item; empty list refuses all | T-SEND-01, T-SEND-03 | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | SaaS records stay in SYS-017; outcomes hold no content | data-model §5.4 | PASS |

**Post-design re-check** (after plan feedback 1): no breach found; no waiver needed (no F13). Four rows are conditions, not passes: P7 (simulated early warning), P8 (REG, DC-02, OI-01), P9 (OI-02), P12 (F-036). One row is **not run**: P5 (contract lint).

## Cross-feature dependencies

`features.yml` lists none for F-041. What it consumes from merged features (**Observed** in this checkout):

**F-002 Connector and mock framework** (plan `03b84aa6cf4f`). Consumed: `connectors/shared/` (`ConnectorResult`, `SHARED_ERROR_CATEGORIES`, `mapTargetStatusToErrorCategory`, `retryConnectorCall`, `parseRetryAfter`, `calculateRetryDelay`, `withTimeout`, `CircuitBreaker`, `createTargetRateLimiter`, `filterDataClasses`, `selectConnectorMode`, `createRequestContext`, `createPayloadFreeDiagnostic`, `LocalVaultStandIn`, `loadOpenApiContract`) and `mocks/shared/` (`MockRunManager`, fault modes, `MockRequestLog`, `createMockRunStatus`, `loadMockSeed`, `SimulatedClock`, `BackendRouter`, `createMockControlServer`). **Not provided and not changed**: F-002's `filterDataClasses` sets `refused` whenever a field is dropped and knows no hard-deny or never-sent set; CON-23 wraps it in `outbound-filter.ts` rather than changing it. F-002's request log keeps no field values, so the mock adds a received-fields record of its own.

**F-003 Synthetic data pack** (plan `6b43422e2c4f`). Consumed: `generate-pack.ts`, `derive-seeds.ts`, `config/seed-routing.json`, `config/local-generation-plan.json`, test plants, the answer-key shape, `mock-seed.schema.json`. **Extended**: SaaS record fields, webhook events, answer-key entries (CR-F041-01).

**F-004 Sign-in** (plan `bf37ec6834ed`). Consumed: the BFF token check and the identity mock's test tokens for the three BFF routes. Nothing missing (CON-23 needs no user token).

**F-006 Access model**. Consumed: the hub administrator role check and the `access.ringFencedScopes` setting (`packages/access-model/settings.ts`), read by the outbound filter.

**F-008 Audit and security events** (plan `1e013d676179`). Consumed: the BFF's `request.refused` auth-log line and the security event path (`services/bff/src/access/security-events.ts`, `SecurityEventSender`, `access.denied` with a door, as F-006 DEC-F006-09 already allows) for refused webhook deliveries. Nothing missing.

**F-012 Background service** (plan `886534b096d6`). Consumed: `Job`, `WorkItem`, `ItemOutcome` (`waiting` behind an open breaker), `holdAside` with one support alert, `HeldAsideActions` (send back, discard), the job runner and the `test-runner` trigger. **Not provided**: a way for another process to add an item; F-041 shares in-memory ports inside the started system's one process, as F-008's outbox does (DEC-F041-06). A hosted store is needed before any hosted run (DEC-F041-06). **Also not provided** (**Observed**): an attempt limit, an item ref in the support alert, the run id in the job context, and a way for a job to hear of a send-back or discard. The jobs apply the limit themselves; the other four are additive changes to F-012 (CR-F041-04).

**F-013 Started system** (plan `9b1632e95216`). Consumed: `scripts/local-system/system-definition.ts` (`SystemPart`), `start-system.ts`, `tests/helpers/started-system.ts`, `served-contracts.ts`. **Changed**: one part `saas-product-mock` added; `sys-017` added to `SEEDS_WITH_THEIR_OWN_PART` (**Observed** today `["sys-009"]`) so the generic `mock-SYS-017` part is not also started; the product slice listed in `EXCLUDED_CONTRACTS` (a consumed vendor interface), the webhook and BFF contracts listed as served (CR-F041-02).

**F-043 Scenario engine and probe** (plan `4e2a34329364`). Consumed: `registerDoorAdapter`, `WEBHOOK_DOOR` (`webhook-entry-point`), the probe's unsigned delivery (`mocks/ring-fence-probe/probe.ts`). **Changed**: the webhook door's address in `mocks/simulation-settings/sim-local.json` (**Observed** `null`) set to `https://127.0.0.1:4443/webhooks/saas` (DEC-F041-14), its adapter registered, and a `--webhook-door <plan file>` option added beside `--record-doors` and `--assistant-door` (CR-F041-02). `startSystem()` writes the plan file (`writeWebhookDoorPlan()`), and a test-only state route shows whether anything changed (data-model §7.2). The engine can ask the SaaS mock to deliver through the mock's control action (no new engine event kind).

**Later features that will consume F-041**: F-047 (integration console: health and send screens), F-036 (headroom, Pilot volumes 200 records / 40 events, whole-landscape IT-127), the feature that names a product (OI-01, OI-02, SAAS-11 to SAAS-13, hosted stores).

**New shared modules named for later features**: `connectors/saas-product/` (the only way to reach SYS-017), `packages/saas-domain/` (send requests, webhook inbox and outcomes), `mocks/saas-product/`, `services/bff/src/saas/`.

## Project Structure

### Documentation (this feature)

```text
specs/041-saas-product-connector/
├── plan.md                          # this file
├── research.md                      # Phase 0
├── data-model.md                    # Phase 1
├── quickstart.md                    # Phase 1
├── contracts/
│   ├── saas-product.openapi.yaml    # generic product slice; CON-23 and the mock read it
│   ├── saas-webhook.openapi.yaml    # POST /webhooks/saas
│   ├── saas-bff.openapi.yaml        # /api/v1/saas/*
│   ├── saas-ports.md                # SaasProductPort 1.0.0, saas-domain ports, jobs
│   └── sys-017-seed.schema.json     # profile of F-003 mock-seed schema
├── architecture/ADR-F041-01..04     # D03
├── connector-specifications/CON-23.md   # D11
├── mock-specifications/saas-mock.md     # D15
├── threat-model.md                  # D04
├── privacy-assessment.md            # D12
├── ring-fencing-residency.md        # D14
├── nfr-verification-plan.md         # D05
├── test-strategy.md                 # D07
├── cost-model.md                    # D13
└── checklists/                      # requirements.md, plan.md, open-items.md, spec-changes.md
```

### Source Code (repository root)

```text
connectors/saas-product/              # NEW, CON-23 (production code)
  ├── SPEC.md                         # pointer to connector-specifications/CON-23.md
  ├── port.ts                         # SaasProductPort, SaasCallContext
  ├── settings.ts                     # data-model §7; location per mode
  ├── mapping.ts                      # the only place product names meet hub names
  ├── outbound-filter.ts              # data-model §3 (wraps F-002 filterDataClasses)
  ├── saas-client.ts                  # node:https, TLS >= 1.2, X-Api-Key, X-Request-Id, Idempotency-Key, contract validation
  ├── vendor-errors.ts                # product reply -> shared category
  ├── saas-product-connector.ts       # sendRecord, readChangedRecords, health, capabilities
  └── index.ts                        # factory: the only place the mode is read
packages/saas-domain/                 # NEW shared module
  ├── types.ts                        # OutboundRecord and send result types, used by CON-23 too
  ├── ports.ts, send-requests.ts, webhook-deliveries.ts, outcomes.ts
  ├── in-memory-stores.ts             # simulated adapters
  └── refusing-source-reader.ts       # product SourceRecordReader in this build (DEC-F041-05)
services/bff/src/saas/                # NEW
  ├── webhook-route.ts                # POST /webhooks/saas
  ├── webhook-signature.ts            # parse, window, HMAC, timingSafeEqual
  ├── send-request-route.ts, changes-route.ts, health-route.ts
  └── settings.ts
services/bff/src/api/problem.ts       # + not_sent, payload_too_large, unsupported_media_type; neutral bad_data / timeout titles (CR-F041-03)
services/bff/src/logging/auth-log.ts  # + the webhook refusal reasons (data-model §5.2)
services/bff/src/server.ts            # routes join step 6; /webhooks/saas before step 4 (no user token)
services/background/src/domain/       # job.ts, job-runner.ts, held-aside.ts: the CR-F041-04 additions
specs/012-background-service-and-scheduled/contracts/job-events.schema.json  # 1.1.0: SupportAlert.itemRef (CR-F041-04)
services/background/src/jobs/
  ├── saas-send.ts                    # NEW Job
  └── saas-webhook-readback.ts        # NEW Job
mocks/saas-product/                   # NEW, test-only, never deployed
  ├── SPEC.md, server.ts (HTTPS 127.0.0.1:3448), store.ts, access-rules.ts (SM-01..SM-09)
  ├── received-fields.ts, webhook-sender.ts (own HMAC code; does not import the hub's)
  ├── faults.ts, description.ts
scripts/local-system/system-definition.ts   # + saas-product-mock part; sys-017 in SEEDS_WITH_THEIR_OWN_PART; shared saas-domain stores
scripts/local-system/served-contracts.ts    # product slice excluded; webhook and BFF contracts served
scripts/local-system/start-system.ts        # saas test options (data-model §7.1)
scripts/start-background-simulated.ts       # + the two SaaS jobs with their stores and connector
mocks/ring-fence-probe/                     # webhook door adapter registration, --webhook-door
mocks/simulation-settings/sim-local.json    # webhook-entry-point address
data/synthetic/                             # generator extension, pack.json 2.11.0, all seeds re-derived, answer key
tests/{unit,contract,integration,security}/saas-*.test.ts
tests/helpers/saas-harness.ts               # seed-backed SourceRecordReader; test-only approved list
tests/helpers/started-system.ts             # + writeWebhookDoorPlan()
tests/stand-ins/saas-webhook-state-door.ts  # test-only counts route for the probe
```

**Structure decision**: extend F-002, F-003, F-012, F-013 and F-043 in place. Connector and mock in separate folders (FR-020, SIM-CON-10); product code never imports `mocks/` (dependency-cruiser `product-code-never-imports-mocks`, **Observed**); among connectors CON-23 imports only itself and `connectors/shared/` (`connectors-are-independent`), and it imports the types and the `OutboundGate` and `SaasSender` interfaces that `packages/saas-domain` declares; `packages/saas-domain` imports no connector, mock or service (it takes ports), and the jobs live in `services/background/src/jobs/`, not `domain/` (`domain-imports-nothing-outward`).

## Requirement-to-design map

| Requirement | Plan section / component | Verification |
|---|---|---|
| FR-001 | `SaasProductPort`; F-002 errors; cursor paging (IA-13) | T-OPS-01, T-HLT-01, T-READ-01, T-READ-02 |
| FR-002 | service identity; `X-Api-Key` from `SecretStore`; no user token | T-ID-01, T-ID-02 |
| FR-003 | `mapping.ts` | T-MAP-01 |
| FR-004 | contract validation of replies and webhook bodies; text as data | T-FLT-04, T-WH-07, T-INJ-01, T-READ-03 |
| FR-005 | `webhook-route.ts`, `webhook-signature.ts` | T-WH-01 to T-WH-03 |
| FR-006 | 300 s window; secret per environment; simulated secret made at start-up | T-WH-04, T-SEC-02 |
| FR-007 | `202` before processing; `putOnce`; signature checked on repeats | T-WH-05 |
| FR-008 | `processDelivery`; outcome store; tie rule against `processed` only (DEC-F041-08) | T-WH-01, T-WH-06, T-WH-08 |
| FR-009 | log line and security event for every refusal; probe door; start command | T-WH-02, T-WH-07, T-WH-09, T-WH-11, T-RFP-01 to T-RFP-03, T-WH-10 |
| FR-010 | `outbound-filter.ts`; empty list; test-only list (DEC-F041-03); field-to-class map; never-sent set | T-SEND-01, T-DCF-01 to T-DCF-04 |
| FR-011 | `settings.ts` location; disabled connector | T-LOC-01, T-MODE-03 |
| FR-012 | `SendRequest.requestedBy`, `requestIdentifier`; job creates no item; hub administrator only | T-SEND-02, T-SEND-03, T-AUTH-01 |
| FR-013 | F-002 retry, time limits, breaker; F-012 waiting and held-aside at the retry limit; source read and filter again at delivery; `Idempotency-Key` both ways | T-HLD-01 to T-HLD-03, T-FLT-01 to T-FLT-03, T-FLT-06, T-FLT-07, T-SEND-04 |
| FR-014 | `health()`; `/api/v1/saas/health` | T-HLT-01, T-HLT-02, T-AUTH-03 |
| FR-015 | factory; `selectConnectorMode` | T-MODE-01 to T-MODE-03 |
| FR-016 | `CON-23.md`; one contract with `x-data-class` | Review E12; T-CTR-00, T-CTR-01 |
| FR-017 | fault, filter and request-id tests; one span and three metrics per call | T-FLT-*, T-DCF-01, T-RID-01, T-TEL-01 |
| FR-018 | no web route or secret; dependency rules | T-WEB-01 |
| FR-019 | the mock (store, SM rules, received-fields record, faults, status, description) | T-MCK-02 to T-MCK-06 |
| FR-020 | webhook sender; start command; separate folders | T-MCK-01, T-MCK-07, T-SEC-01 |
| FR-021 | generator extension; counts | T-SEED-03, T-SEED-07 |
| FR-022 | seed fields, offsets, pack 2.11.0, re-derivation, rebuild twice | T-SEED-01, T-SEED-02, T-SEED-04, T-SEED-05, T-SEED-06, T-SEED-09 |
| FR-023 | answer-key entries | T-KEY-01, T-KEY-02 |
| FR-024 | safety checks | T-SEED-08 |
| NFR-001 | TLS ≥ 1.2 on the client, mock and BFF | T-TLS-01 |
| NFR-002 | `createTargetRateLimiter` with a test-only limit | T-RATE-01; headroom F-036 |
| NFR-003 | whole suite offline | T-OFF-01 |
| NFR-004 | threat model lists the entry point | `threat-model.md` element E-01 (threats S-01, T-01, T-03, I-03, D-01) |
| SC-001 to SC-012 | as `test-strategy.md` "Success criteria to tests" | same |

## Architecture views

Context and container deltas, trust boundaries, data flows and six sequences (send refused, send delivered after recovery, change read, webhook accepted and read back, webhook refused, out-of-order and repeat), each with its failure path: `docs/architecture/architecture.md`, section "15. F-041 SaaS product connector" (updated in this step).

## Integration decisions

**Source**: IA-01 matrix (`integration-architecture-standard.md` 2.7.0); catalogue SYS-017 (`pattern: "bff + connector"`, `acts_as: "service"`, `data_classes: []`, `residency: "<must be Australia>"`, `status: not_approved`).

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Send a record | SYS-017 | CON-23 | BFF + connector, delivered by F-012 job (IA-07: must not be lost → asynchronous) | "needs … API key"; "target throttles"; "a SaaS product"; "ring-fenced" (filter) | Built in F-041 (`mocks/saas-product`) | None (SIM Q11) | `saas-product.openapi.yaml` | S1, S2 |
| Read changes | SYS-017 | CON-23 | BFF + connector (and the read-back job) | "needs … API key"; "target throttles"; "a SaaS product" | Built in F-041 | None | same | S3 |
| Webhook in | SYS-017 → hub | CON-23 for the read-back | inbound to BFF, verified, queued, processed asynchronously (SAAS-08, IA-07, IA-08) | not an outbound call; IA-01 decides the read-back ("a SaaS product") | Built in F-041 (the mock delivers) | None | `saas-webhook.openapi.yaml` | S4, S5, S6 |
| Refused-delivery event | SYS-011 | CON-13 | F-008's existing path | as F-008 | F-008 | — | F-008 | S5 |

### Direct calls (NFR-INT-06)

None. The web app calls no SaaS product, mock or webhook processing (FR-018); it would reach CON-23 only through `/api/v1/saas/*`.

| Call | Service | Permission | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Graph scopes**: none; SYS-017 is not a Microsoft service.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| CON-23, BFF SaaS routes, webhook route, `saas-domain`, jobs | radar backend runtime; LIC-007 | `general` (ids, times, outcomes), `general-personal` (requesting user id), in memory | Workstation / CI now; UST Azure Australian region when hosted (F-011) | Yes |
| SYS-017 (sandbox, live) | catalogue `residency: "<must be Australia>"` | none approved | Not recorded (OI-02) | **Not recorded**: CON-23 refuses sandbox and live until it is `Australia` |
| SaaS mock | radar: mock services (simulation only) | synthetic | Loopback, workstation or CI | Yes (no hub data) |
| Pack generator and seeds | F-003 | synthetic | Repository / workstation | Yes |
| Build-time content writer (coding agent) | WVR-002 | synthetic content only | Outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data |
| Logs, diagnostics, telemetry | F-002 payload-free | `general` | as the process | Yes |

## Access design

**Source**: FR-010 to FR-012, FR-018, FR-019; SIM-MCK-16; DC handling table.

- **Who may ask**: the three BFF routes require a hub administrator (F-006); no token is `401`, others get `403 not_allowed`, logged and sent as `access.denied`. Most restrictive choice until F-047 defines console roles (DEC-F041-07).
- **What leaves**: nothing while SYS-017's list is empty (refused before any read). The one order of checks (location, approved list, source read, effective class, hard deny, never-sent, per field) is data-model §3 and runs on request and again at delivery. `prohibited`, `restricted`, `opinion` and `security` never leave; `linkedStakeholderRef` never leaves; a field's class can be raised, never lowered.
- **What comes back to a user**: the change route returns product ids and change times only; health returns state and function names only. No SaaS record content reaches the browser (DEC-F041-07).
- **Webhook**: signature is the only key; no user identity; one `401` for every failure reason.
- **Mock (Q8)**: reads return only items whose `scope` is in the mock's service-identity scopes setting and not ring-fenced, whose `sensitivity` is not `restricted` and whose class is not `restricted` or `opinion`; filter plants are never product records; offers whose `subject` matches a plant or ring-fenced title are refused `403` (SM-04, SM-05, DEC-F041-13). Every call, refused or not, goes to the received-fields record.

Detail: `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| Forged or replayed webhook (S-01, T-01) | HMAC over time and body; 300 s window; `putOnce` by event id; repeat re-checked | T-WH-02 to T-WH-05 |
| Restricted, opinion, security or personal data leaves (I-01, T-04, T-05) | Empty list; hard deny; effective class that only rises; never-sent set; source read and filter again at delivery | T-SEND-01, T-DCF-*, T-HLD-02 |
| Test-only list leaks into product use (EP-02) | Factory throws unless simulated and `NODE_ENV=test`; never in settings | T-DCF-03 |
| Hostile text in a reply or body acted on (T-03) | Contract validation; no field used as an instruction; outcomes hold no content | T-INJ-01, T-WH-07 |
| Double send after a time-out or a repeated request (T-02) | `Idempotency-Key` on the hub route and to the product; F-012 item key | T-FLT-06, T-SEND-04 |
| Webhook flood (D-01) | Rate limit 60/min first; 4,096-byte body; `429`s combined into a counted event; `202` before work | T-WH-09 |
| Secret or key in logs, browser or repo (I-02) | `SecretStore`; payload-free diagnostics; gitleaks; no web import | T-SEC-02, T-WEB-01 |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| SIM-MCK-14 (5-minute ready) | One small seed; same process model as the other mocks | T-MCK-01 |
| Q7 time limit | 2,000 ms per attempt, 9,000 ms per call (< 10 s slow mode) | T-FLT-02 |
| NFR-002 (NFR-PERF-10, CF-07) | Connector limiter; test-only 10 per second | T-RATE-01; headroom F-036 |
| IT-79 nothing lost, nothing doubled | F-012 pending/waiting up to `CON23_RETRY_LIMIT` (2), then held aside; `Idempotency-Key` | T-HLD-01, T-HLD-03, T-FLT-06 |

| Dependency down | What still works | What the caller is told |
|---|---|---|
| Product throttling | Retries after `Retry-After` while it fits the 9,000 ms budget | `throttled` |
| Product slow | Nothing reported sent | `timeout`; item stays `pending` |
| Product down | Breaker opens 30,000 ms; items wait, and are held aside after the third failed run with an alert naming the item (a longer outage needs a send-back, see "Reviewer notes"); sign-in, records, search, every other screen | `unavailable`; health `unavailable` naming "send to the SaaS product", "read from the SaaS product" |
| Bad reply | Nothing passed on | `bad_data`; webhook outcome `rejected` |
| Inbox store failing | Delivery not acknowledged | `503`, logged and sent as an event; the product sends again |
| Connector disabled (mode, location or setting) | The rest of the hub starts and works | `not_allowed` / `connector_disabled`; health `disabled`, `unknown` |
| SaaS mock not ready | Start fails; every started part stopped | `npm run start:local` exits 1 |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only; run cost in this build is zero (local and CI, synthetic data). No licence or usage charge: no product is named (SAAS-11 applies when one is); hosting is LIC-007/LIC-008 (F-011). Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build; no run line.
- **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring**: one support alert, naming the item, per held-aside or not-sent item (F-012); payload-free diagnostics per call, per dropped field and per refused delivery; three call metrics; the mock's status view. Production monitoring is F-011's.
- **Rollback**: revert the feature's merge commit. That removes CON-23, `packages/saas-domain`, the BFF routes and webhook route, the two jobs, the mock and its part, the probe door registration and option (the door returns to "not tested"), the three new problem kinds, the F-012 additions (`job-events.schema.json` back to 1.0.0) and the generator extension, and restores pack `2.10.0` and every seed file in the same revert (`npm run generate` reproduces them). The generic `mock-SYS-017` part returns. No tenant, store or cloud resource is changed; send requests, inbox and outcomes are in memory and vanish on stop; no hub record depends on F-041, so nothing is migrated. Partial rollback (keeping the pack, removing the connector) is not supported.

## Decisions and waivers

Owners are roles; under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner roles. A decision that needs a person's later action keeps an owner and a gate and is not marked satisfied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| Q1 to Q7 | Spec decisions (SF-1), confirmed by approving G2 | Product owner | 2026-12-05 (G2) | **Decided**, applied |
| Q8 | Mock applies scope rules to the service identity | Security lead | G3 | **Decided** (PF-1) |
| ADR-F041-01 / DEC-F041-01 | Generic product slice (`id`, `subject`, `occursOn`, `contactRef`, `modifiedAt`), API key, cursor paging, `Idempotency-Key`; replaced when a product is named | Architect | G3 | Proposed |
| DEC-F041-02 | Location: simulated `Australia`; sandbox/live from catalogue, placeholder = not Australia → disabled connector | Architect | G3 | Proposed (Q2 **Decided**) |
| DEC-F041-03 | Test-only approved list only through the factory's `testOnlyApprovedDataClasses`, refused unless simulated and `NODE_ENV=test` | Security lead | G3 | Proposed |
| ADR-F041-02 / DEC-F041-04 | Webhook signature `SRIH-Signature: t=…,v1=…` HMAC-SHA256 over `t.body`; 300 s window; constant-time compare; served by the BFF | Security lead | G3 | Proposed (Q3 **Decided**) |
| DEC-F041-05 | `SourceRecordReader` port; product implementation refuses (`not_found`) in this build; what a send is made from is decided by the feature that says what SaaS data is for (FS O19) | Product owner | That feature's G2 | Fail-closed reader **accepted** (PF-1); the source is **Open** for that feature |
| ADR-F041-03 / DEC-F041-06 | In-memory ports shared in the started system's one process; F-012 jobs deliver; hosted stores (record store table) not built | Architect | Before any hosted or sandbox run | Proposed; hosted store **Open** |
| DEC-F041-07 | BFF routes for hub administrators only; change route returns ids and times only | Security lead | G3; revisited at F-047 | **Decided** (PF-1) |
| DEC-F041-08 | Out-of-order tie: `changedAt` equal to a **`processed`** change, with a different event id → `superseded`; other outcomes supersede nothing | Product owner | G3 | **Decided** (PF-1) |
| DEC-F041-09 | Pack `2.10.0` (base `0978795`) → `2.11.0`; first task re-reads the base | Product owner (merge order) | Before implement | Proposed |
| DEC-F041-10 | BFF problem kinds: add `not_sent` (422); make `bad_data` and `timeout` titles neutral (they name the assistant today) | Tech lead | G3 | **Decided** (PF-1). `payload_too_large` (413) and `unsupported_media_type` (415) added by PF-1 B9 |
| DEC-F041-11 | Simulated limits: `CON23_ATTEMPT_TIMEOUT_MILLISECONDS` 2,000; `CON23_TOTAL_BUDGET_MILLISECONDS` 9,000; `CON23_RETRY_LIMIT` 2; back-off 200 ms; `throttled` when `Retry-After` does not fit the budget; breaker 5 / 30,000 ms; 10 per second; page 50; at most 20 pages | Architect | G3 | Proposed (Q7: test-only values) |
| DEC-F041-12 | Key and secret rotation: every 90 days, or the vendor's schedule if shorter (closes OI-03); simulated values made at every start | Security lead | G3 | **Decided** (PF-1) |
| DEC-F041-13 | Mock Q8 on offers: refuse an offer whose `subject` equals a seeded plant's or ring-fenced item's title; the hub sends no scope, so other offers are judged by the connector's filter only (listed in the mock's "left out") | Security lead | G3 | **Decided** (PF-1) |
| DEC-F041-14 | Mock port 3448; webhook door address `https://127.0.0.1:4443/webhooks/saas` | Tech lead | G3 | Proposed |
| DEC-F041-15 | A read-back that support discards records no outcome | Product owner | G3 | Proposed (approving G3 confirms) |
| DEC-F041-16 | Order used to "only raise" a class: `public`, `general`, `general-personal`, `sensitive`, `security`, `opinion`, `restricted`, `prohibited` | Compliance owner | G3 | Proposed (approving G3 confirms) |
| DEC-F041-17 | A support alert for a SaaS job also holds the item ref, which F-012 FR-005 does not list | Product owner | G3 | Asked for by PF-1 B2; approving G3 accepts the change to F-012's rule |
| A-04 to A-06 | Spec assumptions | Product owner | G3 | **Accepted** (PF-1) |
| OI-01, OI-02 | Spec open items | Architect, compliance owner | **Before G3** (PF-1) | **Open** |
| OI-04 | Spec open item, unchanged | as spec | as spec | **Open** |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |

PF-1 = `review/plan-feedback-1.md`. No new waiver is requested.

## Reviewer notes (plan feedback 1)

- **B2, retry limit**: the value is `CON23_RETRY_LIMIT` = 2 job runs after the first (research R-10). Source of the rule: F-012 FR-005 ("after the connector's retry limit"); the number is the test-only value already used for the connector (Q7) and by CON-09 (DEC-F012-01). **Consequence to accept**: an outage that lasts three job runs holds the sends aside, and support sends them back. IT-79 and SC-005 are met automatically only for shorter outages.
- **B2, alert contents**: naming the item changes F-012 FR-005's "only the job, run, time and failure category", for the SaaS jobs only (DEC-F041-17).
- **B8, pattern length**: the characters are F-012's, as asked; the length is `{1,64}`, not `{1,128}`, because the item ref is `saas-webhook-readback:` (22 characters) plus the event id and F-012 refuses a ref over 128.
- **B5 and SC-011**: SC-011 says every probe run reports the door tested. A plain `npm run probe` has no backend, so it reports `webhookDoor=not-run` and does not pass, as asked; SC-011 is proved by the run with a plan file. `spec.md` is not changed.

## Change requests (schema and public interface)

AGENTS.md requires an ADR and a G3 change request for a schema change and a public-interface change.

- **CR-F041-01 (data schema, F-003's pack)**: `sys-017` records gain `productId`, `linkedStakeholderRef`, change-time offsets and product-term `realInterfaceForm`s; webhook-event items are added to `records`; profiled by `sys-017-seed.schema.json`; the answer key gains `connectorTests` for SYS-017 items; `pack.json` 2.11.0. **Breaking?**: no for other seeds (only `packVersion` changes); only the SaaS mock reads `sys-017`. **ADR**: ADR-F041-04. **Approver**: architect at G3.
- **CR-F041-02 (shared parts, F-012 wiring, F-013 and F-043)**: `saas-product-mock` part; `sys-017` in `SEEDS_WITH_THEIR_OWN_PART`; the background start gains the two jobs, their stores and the connector; served/excluded contracts; webhook door address and adapter; probe option `--webhook-door`; `startSystem()` `saas` test options and the test-only state route (data-model §7.1, §7.2). **Breaking?**: no. **ADR**: ADR-F041-03. **Approver**: tech lead at G3.
- **CR-F041-03 (public interface, BFF)**: new routes `POST /webhooks/saas`, `/api/v1/saas/*` (required `Idempotency-Key` on the send; `pageSize` and `cursor` on changes); new problem kinds `not_sent` (422, `urn:srih:problem:not_sent`), `payload_too_large` (413, `urn:srih:problem:payload_too_large`) and `unsupported_media_type` (415, `urn:srih:problem:unsupported_media_type`); the status type gains 413 and 415; new log reasons (data-model §5.2); neutral titles for `bad_data` and `timeout` (DEC-F041-10). **Breaking?**: no (additive; titles are not matched by the web app, which reads `type`, **Observed** F-013 CR-F013-02 rule). **ADR**: ADR-F041-02. **Approver**: architect at G3.
- **CR-F041-04 (F-012 interface and event schema)**: `JobRunContext.runId`; optional `Job.alertNamesItem`, `Job.onSentBack(item)`, `Job.onDiscarded(item)`; optional `SupportAlert.itemRef`; `job-events.schema.json` 1.0.0 → 1.1.0. **Breaking?**: no (existing jobs set none; their alerts are unchanged). **ADR**: ADR-F041-03. **Approver**: architect at G3.
- **New public in-process interfaces**: `SaasProductPort` 1.0.0 and the `saas-domain` ports (`contracts/saas-ports.md`). **ADR**: ADR-F041-01, ADR-F041-03. **Approver**: architect at G3.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `connectors/saas-product/` | FR-001 to FR-004, FR-010 to FR-017 | None; CF-17 requires a connector |
| `outbound-filter.ts` | FR-010, FR-011 | Calling F-002's filter directly (no hard deny, no raise for ring-fenced source, no never-sent set) |
| Webhook route in the BFF | FR-005 to FR-009 | A separate webhook service (another process and port for one route) |
| `packages/saas-domain` | FR-007, FR-008, FR-012, FR-013 | State inside the BFF (the jobs could not reach it); a record-store table (a schema change for in-memory needs) |
| Two F-012 jobs | FR-007, FR-013, Q6 | A queue in the connector (forbidden, CF-04); a timer in the BFF (a second scheduler) |
| Three BFF routes | FR-012, FR-014, Story 6 s5 | Tests calling the domain only (would not prove the BFF hop or the request id) |
| The mock and its received-fields record | FR-019, FR-020, SIM-MCK-10 | The generic seeded mock (no operations, no webhook sender) |
| Generator extension | FR-021 to FR-023 | Hand-written seed (forbidden, SYN-SEED-01) |

Not added: a delete or other write, a hub table, a copy or cache of SaaS records, a vendor SDK, a screen, a user-token path, a scheduled send.

## Complexity Tracking

No constitution violation; nothing to justify.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/041-saas-product-connector/spec.md` | G2 + three G2 conditions | `f7b43612dfbd` → `4a54f5d4722f` |
| `specs/041-saas-product-connector/checklists/spec-changes.md` | 2026-12-05 | `3ce224bc3d5e` |
| `specs/041-saas-product-connector/clarifications-pending.md` | 2026-12-08 | `90e4f62e0d7b` |
| `specs/041-saas-product-connector/review/plan-feedback-1.md` | 2026-12-08 | `550cc60b8746` |
| `specs/041-saas-product-connector/reviews/plan-review.md` | Pass 1 | `c65e9ff68055` |
| `specs/041-saas-product-connector/reviews/spec-review.md` | Pass 3 | `3e38c7999e0f` |
| `governance/approvals/041-saas-product-connector/G2.yaml` | 2026-12-05 | `8c102f350fec` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `docs/architecture/architecture.md` | before this change | `771d4b5c764b` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/saas-integration-standard.md` | 2.4.0 | `15442c41b388` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `specs/002-connector-framework-and-mock/plan.md` | F-002 | `03b84aa6cf4f` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 | `6b43422e2c4f` |
| `specs/008-audit-labels-security-monitoring/plan.md` | F-008 | `1e013d676179` |
| `specs/012-background-service-and-scheduled/plan.md` | F-012 | `886534b096d6` |
| `specs/013-record-screens-framework/plan.md` | F-013 | `9b1632e95216` |
| `specs/017-outlook-mail-and-calendar/plan.md` | F-017 (pattern) | `ef189b1e3dd4` |
| `specs/043-scenario-engine-and-simulation/plan.md` | F-043 | `4e2a34329364` |
| `data/synthetic/config/pack.json` | 2.10.0 | `508a8c222e9e` |
| `data/synthetic/seeds/sys-017.json` | Pack 2.10.0 | `5ec1783ee74e` |
| `scripts/local-system/system-definition.ts` | F-013 | `569add26322c` |
| `mocks/ring-fence-probe/door-registry.ts` | F-043 | `4c14ee83d158` |
| `mocks/simulation-settings/sim-local.json` | F-043 | `081bbd7ca2be` |
| `services/background/src/domain/job.ts` | F-012 | `2a28744f97a6` |
| `connectors/shared/data-class-filter.ts` | F-002 | `bd8f307b6951` |
| `connectors/shared/retry.ts` | F-002 | `32e3f5ef86fb` |
| `services/background/src/domain/job-runner.ts` | F-012 | `42ba24ce08b3` |
| `services/background/src/domain/held-aside.ts` | F-012 | `bbfa2dd355ab` |
| `specs/012-background-service-and-scheduled/spec.md` | F-012 | `c5c7fc6d6cfa` |
| `specs/012-background-service-and-scheduled/contracts/job-events.schema.json` | 1.0.0 | `8041027d0f56` |
| `tests/fixtures/con-09-test-limits.json` | F-012 | `f0b9c525a3a8` |
| `services/bff/src/api/problem.ts` | F-013 | `46814c849489` |
| `services/bff/src/api/idempotent-replies.ts` | F-013 | `a0de7cf372e3` |
| `services/bff/src/logging/auth-log.ts` | F-004 | `891460825437` |
| `services/bff/src/access/security-events.ts` | F-006 | `d65b1b7f375a` |
| `mocks/ring-fence-probe/probe.ts` | F-043 | `3215a06e8bb0` |
| `tests/helpers/started-system.ts` | F-013 | `60858f938926` |
| `scripts/local-system/start-system.ts` | F-013 | `7d6af0145b6e` |
| `scripts/start-background-simulated.ts` | F-012 | `484964caca72` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `.dependency-cruiser.cjs` | Unversioned | `0896476c1943` |
| `package.json` | Unversioned | `98ef4c10c8d3` |
| `features.yml` | Draft backlog | `11669a7267aa` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
