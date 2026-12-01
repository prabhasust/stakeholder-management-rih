# Implementation Plan: Background Service and Scheduled Work

**Branch**: `sdd/F-012` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md) (changed at this gate by DEC-F012-05, `c5c7fc6d6cfa`; re-approved at this gate. The G2 record covers the earlier text, `6f912603a308`. Changes: `checklists/spec-changes.md`)

**Input**: Feature specification from `specs/012-background-service-and-scheduled/spec.md`

## Summary

**Source**: F-012 FR-001 to FR-019, NFR-001 to NFR-004, SC-001 to SC-008; decisions D-Q1 to D-Q7, D-CLS, D-B1, D-B2, D-A09.

Turn the `services/background/` placeholder into a small background service that runs jobs on a schedule and on a manual trigger, reaches every backend only through its connector, keeps a run history with no identifier of a person, retries without losing items, holds aside items that keep failing and raises one support alert for each, and never sends anything outside the client. Prove it with one **synthetic test job** (D-Q3). Add the flow connector **CON-09** (`connectors/power-automate/`) and the **flows mock** (`mocks/flows/`) on the F-002 frameworks, and rebuild the flows seed `sys-007.json` by script from new content type 26 items in the synthetic pack, with access metadata, two fault fixtures, an access plant and answer-key entries.

F-012 waits for no other feature except F-002 (D-Q7). Scenarios that need F-004, F-006 or F-008 are proved against four stand-ins kept in `tests/stand-ins/`, and in full when those features land, with the full check at F-036.

## Technical Context

| Item | Value |
|---|---|
| Language and version | TypeScript `5.9.3`, strict mode (`tsconfig.json`) |
| Runtime | Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`) |
| Primary dependencies | None new. `node:http`, `node:crypto`, global `fetch` from Node.js 24; F-002 `connectors/shared/*` and `mocks/shared/*`; F-003 `data/synthetic/*` |
| Dev tooling (existing pins) | Vitest `4.0.15`, tsx `4.20.6`, ESLint `9.39.1` with typescript-eslint `8.48.0`, Prettier `3.7.4`, dependency-cruiser `18.9.0` |
| Storage | In-memory adapters behind ports in simulated mode and tests. Durable adapters for sandbox and client: **DEC-F012-02** (research R-06), decided at F-011 G3. No operational store (radar: hold) |
| Testing | Vitest unit, contract, integration and security suites under `tests/`; fake timers for schedules, back-off and the 30-second throttled retry time |
| Target platform | Developer workstation and CI runner, loopback only, no tenant, no internet. Hosting in an Australian region is F-011 |
| Project type | Backend service + connector + mock + data generator extension |
| Performance goals | Flows mock ready within 5 minutes with all mocks (SIM-MCK-14); CON-09 ≤ 50% of the platform request limit (NFR-PERF-10); run history makes NFR-PERF-07 (30 min) and NFR-PERF-08 (5 min) measurable |
| Constraints | Simulated mode only; live refused; no secret in code; no person identifier outside audit records; nothing sent outside the client |
| Scale and scope | One synthetic test job; six flow-run seed items and two fault fixtures; three copied Power Automate operations |

### Commands (exact)

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Test (all suites, including `tests/security/`) | `npm test` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | The repository's security scan command stays as F-001 set it |
| Security tests of this feature | `npm test -- tests/security` (confirmed as this feature's security tests, plan feedback 1, 2026-12-01) |
| Contract check (first task) | Spectral per `.spectral.yaml` on the two OpenAPI files; JSON Schema parse of the two schema files |
| Regenerate pack and seeds | `npm run generate` |
| Validate pack and seeds | `npm run validate` |
| Start all mocks | `npm run start:local` |
| Start the background service (simulated) | `npm run start:background` (**new script**, `tsx scripts/start-background-simulated.ts`, which sets the simulation profile and passes the mock-token verifier from `tests/stand-ins/` to `main.ts`) |

## Constitution Check — by principle

Every principle, its gate control from `governance/gates/gate-catalogue.yaml` v2.7.0, and where the evidence is. "Open" means a named decision must close it; it is not marked as passed.

| Principle | Control | Status | How the plan meets it | Evidence |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass | Every FR, NFR and SC maps to a plan section and a test | "Requirement-to-design map" below; `test-strategy.md`; `nfr-verification-plan.md` |
| P2 Readable by the human pair | GTE-READ-01 | Pass (plan) | Three-layer service, one file per responsibility, glossary names, no framework | "Project structure"; ADR-001 |
| P3 Simplest approved solution | none in catalogue (plan review, E06) | Pass | No new package, no queue, no store, no cron library; every addition is tied to a requirement | "Simplicity check" |
| P4 Deliberate system boundaries | GTE-ARCH-01, GTE-INT-05 | Pass | Domain depends on ports; CON-09 is the adapter; no web-app direct call | "Integration decisions"; dependency rules in `.dependency-cruiser.cjs` |
| P5 Contracts before implementation | GTE-ARCH-03 | **Open** (OI-02) | Four contract files written before code. The copied Power Automate shape is accepted as the mock's proposed shape for simulated mode (DEC-F012-03); a person confirms it against the vendor's documentation before sandbox mode, carried to F-036. The contract check has not run; it is the first task | `contracts/*`; `test-strategy.md` "Contract check first" |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | Pass | Job uses the listed service identity only for `acts_as: service` connectors (FR-003); no Graph scope added; mock key from a local secret store standing in for the key vault; no secret in code; the mock-token verifier is outside the deployable service, `main.ts` takes the verifier as a required argument, no profile means rule `client`, and `main.ts` refuses a client profile with the mock-token verifier or the `simulation` rule (DEC-F012-06) | `threat-model.md` T-04, T-07, T-21; TS-39; `connector-specifications/CON-09.md` §4 |
| P7 One access rule on every surface | GTE-RF-01 | Pass (early warning only) | Run history, alerts and held-aside list carry references, not content; content behind elevation; mock applies a copy of access rules | `ring-fencing-residency.md` |
| P8 Privacy and accountable AI | GTE-PRV-01 | Not applicable for AI and scoring (spec flags: No). Privacy threats handled | No AI behaviour; no scoring. Hub-user list (`general-personal`) never logged; person identifier only in audit records | `threat-model.md` LINDDUN table |
| P9 Data stays in Australia | GTE-RES-01 | Pass for F-012 (local only); hosting region is F-011 | CON-09 refuses a target not recorded as Australia (FR-008); SYS-007 residency "Australia geography" | "Processing location"; `ring-fencing-residency.md` |
| P10 Test first, synthetic data | GTE-DATA-01, GTE-TEST-01, GTE-SPEC-02, GTE-ARCH-03 | Pass | Failing test before each behaviour; seed built by script; same contract tests for simulated and sandbox | `test-strategy.md` |
| P11 Resilience and clear failure | none in catalogue (E04/G6) | **Open** (DEC-F012-02): durable restart evidence | Retry, wait behind open circuit, hold aside, one alert, restart recovery | "Performance and reliability"; research R-05, R-06 |
| P12 Performance within budget | GTE-PERF-01 | Pass for what F-012 can measure | Mock readiness and headroom tested; NFR-PERF-07/08 evidence field present | `nfr-verification-plan.md` |
| P13 Accessibility | GTE-A11Y-01 | Not applicable | F-012 adds no user interface | - |
| P14 Cost is a design input | GTE-COST-01 | Pass | Cost classes, owner, zero cloud cost in F-012 with reason | `cost-model.md` |
| P15 Approved technology only | GTE-ARCH-04 | Pass | Only existing pinned tools; runtime chosen by ADR-001 as the radar asks | ADR-001; "Technical context" |
| P16 Client-neutral core | GTE-ARCH-02 | Pass | Trigger rule, schedules, ports, limits and addresses are settings | research R-03, R-08 |
| P17 Architecture artefacts current | none in catalogue (E02/G3) | Pass | `docs/architecture/architecture.md` updated with F-012 views and sequences | `docs/architecture/architecture.md` §F-012 |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Pass | CON-09 with all three modes; live refused; flows mock never in a product package; certification left to a person | `connector-specifications/CON-09.md`; `mock-specifications/flows-mock.md` |
| P19 Nothing leaves on its own | GTE-INT-04 | Pass for F-012's part of IT-127 | No outside-send port; recipient guard; data-class filter; full IT-127 at F-036 | US3 tests in `test-strategy.md` |
| P20 Records in approved homes | GTE-ARCH-02 | **Open** (DEC-F012-02) | Held-aside `content` and item `result` are a copy of a source record held by a custom component. In F-012 they are synthetic and in memory only. That copy is justified by D-Q5 and BE-17 only once DEC-F012-02 names an approved durable home; the radar holds the operational store. Held-aside content stays only as long as the source record's retention | ADR-003; `data-model.md` "Work item"; `ring-fencing-residency.md` |

Additional controls touched: **GTE-SEC-03** (threat model per trust boundary: `threat-model.md`), **GTE-AGT-01** (agent used only approved tools; web search was refused and not used), **GTE-AGT-02** (no human-owned file edited; the catalogue changes are left to the catalogue owner).

**Post-design re-check**: no breach; no waiver needed. DEC-F012-01, -03, -04, -05 and -06 were decided at plan feedback 1 (2026-12-01). Still open: DEC-F012-02 (durable store; P11 durable evidence and P20), OI-01 (closed by a person before G4: the base branch is merged into this branch; T008 only confirms it) and OI-02 (confirm the copied interface, P5, carried to F-036). None is marked as satisfied.

## Cross-feature dependencies

### F-002 Connector framework and mock framework (declared dependency)

| Consumed | Used for |
|---|---|
| `connectors/shared/types.ts` (`SharedErrorCategory`, `ConnectorIdentity`, `TargetLimits`, `validateTargetLimits`, `TargetRateLimiter`) | CON-09 errors, identity, limits, rate limit |
| `connectors/shared/retry.ts` (`retryConnectorCall`, `withTimeout`, `parseRetryAfter`) | Time limit, back-off, retry time |
| `connectors/shared/circuit-breaker.ts` | Stop calling a failing backend; job items wait |
| `connectors/shared/data-class-filter.ts` | Drop fields SYS-007 / SYS-011 may not receive; refuse non-Australian targets |
| `connectors/shared/mode.ts` (`selectConnectorMode`) | Live refused in simulation |
| `connectors/shared/request-context.ts` | UUID v4 request identifier, payload-free diagnostics |
| `mocks/shared/run-manager.ts`, `persona.ts`, `fault-modes.ts`, `request-log.ts`, `status.ts`, `contract-loader.ts` pattern | Flows mock runs, mock tokens, fault modes, request log, reset, status |
| `scripts/start-local.ts` | The one start command; extended to start the flows mock |

**Gaps in F-002 that F-012 needs (stated, not edited in F-002's files)**:

1. **Request identifier in the mock request log.** `mock-control-server.ts` records a fresh `randomUUID()` per request, not the caller's identifier, so IT-47 / SIM-MCK-12 cannot be shown through it. The flows mock records the caller's `x-ms-client-request-id` through the existing `MockRunManager.recordRequest` (which already accepts any `requestIdentifier`). No change to F-002 code.
2. **Seed access filter.** `filterMockRecords` expects `scope` as a list and `sensitivity: "synthetic"`; F-003 seeds use a string scope and `general`/`restricted`. The flows mock checks `permittedViewers` itself (research R-14). F-002 code unchanged; later mock features should reuse the flows-mock function, named `mocks/flows/seed-access-check.ts` here, or move it to `mocks/shared/` by a change request.
3. **Fixed personas.** F-002 has two personas. F-012 **extends the shared module** `mocks/shared/persona.ts` with `MOCK-BACKGROUND-SERVICE-PERSONA` (scope `["flows:run", "flows:read"]`), the identity the background service uses against the flows mock. This is an additive change to a shared module, named here so later features find it.
4. **Copied error format for faults.** F-002 fault replies use `{category, retryable}` bodies. The flows mock keeps F-002's `getFaultBehavior` timings and statuses but renders bodies in the copied Power Automate error format (`contracts/power-automate-flows.openapi.yaml`), as SIM-M365-01 requires.

### F-003 Synthetic data pack and seed files (used, not a declared dependency; merged)

| Consumed | Used for |
|---|---|
| `data/synthetic/generate-pack.ts`, `derive-seeds.ts`, `seed-access.ts`, `types.ts`, `canonical-json.ts` | Extended to build content type 26 and `sys-007.json` |
| `data/synthetic/answer-key/answer-key.json` | Extended with six SYN-KEY-06 entries |
| `reconcileSeedWithPack` | Extended to compare a seed with the pack items **for its target** (`itemsForTarget`) |

**Gaps**: no content type 26, no fault fixtures, no `faults.yaml`, no `accessPlant` marker (C-01). F-012 adds them in the F-003 shared modules (additive; other seeds' records unchanged; pack version DEC-F012-04).

### Not waited for (stand-ins, D-Q7)

| Owning feature | What it will provide | F-012 stand-in in `tests/stand-ins/` |
|---|---|---|
| F-004 | Entra ID token validation; hub-user list in `sys-001.json` (CON-01) | `test-hub-user-list.ts`, `mock-token-caller-verifier.ts` (the F-002 mock-token check; never in the deployable service) |
| F-006 | Hub administrator role check | `test-role-check.ts` |
| F-008 | Audit log, CON-13 and the security monitoring mock; elevation through CON-14 | `con-13-and-audit-log-double.ts`, `test-elevation.ts` |
| F-011 | Australian hosting; durable adapters (DEC-F012-02) | In-memory adapters (product code, simulated mode) |
| F-036 | Full IT-127 and the full check of every stand-in scenario | - |

**New shared modules named for later features**: `services/background/src/domain/ports/*` (the job ports), `services/background/src/domain/job.ts` (the `Job` interface each business feature implements), `connectors/power-automate/` (CON-09), `mocks/flows/` (flows mock), `mocks/flows/seed-access-check.ts`.

## Project Structure

### Documentation (this feature)

```text
specs/012-background-service-and-scheduled/
├── plan.md                         # this file
├── research.md                     # Phase 0
├── data-model.md                   # Phase 1
├── quickstart.md                   # Phase 1
├── contracts/
│   ├── job-control.openapi.yaml
│   ├── power-automate-flows.openapi.yaml
│   ├── job-events.schema.json
│   └── flows-seed.schema.json
├── architecture/
│   ├── ADR-001-service-runtime-and-layout.md
│   ├── ADR-002-background-service-over-flows.md
│   ├── ADR-003-job-state-behind-ports.md
│   └── ADR-004-interval-scheduler.md
├── connector-specifications/CON-09.md     # D11
├── mock-specifications/flows-mock.md      # D15
├── threat-model.md                         # D04
├── nfr-verification-plan.md                # D05
├── test-strategy.md                        # D07
├── cost-model.md                           # D13
└── ring-fencing-residency.md               # D14
```

### Source code (repository root)

```text
services/background/
├── index.ts                      # existing placeholder export, kept
└── src/
    ├── main.ts                   # composition root: takes the CallerVerifier as a REQUIRED argument (no default);
    │                             # refuses to start in a client environment profile with the mock-token verifier or rule simulation
    ├── settings.ts               # ENVIRONMENT_PROFILE, JOB_TRIGGER_RULE (client when no profile), JOB_CONTROL_PORT, schedules, connector modes
    ├── api/                      # BE-03 api layer (node:http)
    │   ├── server.ts
    │   ├── routes.ts             # one handler per contract operation
    │   ├── validate.ts           # contract-shape checks, unknown fields refused
    │   └── problem.ts            # RFC 9457 problem details
    ├── domain/                   # BE-03/BE-04: no HTTP, connector or vendor import
    │   ├── job.ts                # Job interface and WorkItem
    │   ├── scheduler.ts          # due times, missed count, one run per job
    │   ├── job-runner.ts         # claim items, call ports, retry, hold aside, alert
    │   ├── trigger-policy.ts     # simulation/client caller rule and audit records
    │   ├── held-aside.ts         # send-back, discard, elevated content read
    │   ├── recipient-guard.ts    # hub users only; refused counts only
    │   ├── run-history.ts        # builds entries; refuses person fields
    │   └── ports/                # RunHistoryStore, WorkItemStore, AuditLog, SupportAlertSink,
    │                             # HubUserDirectory, NotificationSink, FlowRunner, CallerVerifier,
    │                             # ElevationCheck, Clock
    ├── adapters/                 # in-memory stores; system clock (no caller verifier: it is passed in to main.ts)
    └── jobs/
        └── synthetic-test-job.ts # the only job in F-012 (D-Q3)

connectors/power-automate/        # CON-09
├── index.ts  client.ts  mapping.ts  limits.ts  headroom.ts  credential.ts
└── SPEC.md                       # copy of connector-specifications/CON-09.md

mocks/flows/                      # flows mock (test code; never shipped)
├── server.ts  flow-state.ts  seed-access-check.ts  rebase.ts
└── LIMITS.md                     # what the mock leaves out (SIM-M365-05)

contracts/power-automate/flows.openapi.yaml   # API-01: moved here from specs/ at merge
contracts/background/job-control.openapi.yaml

data/synthetic/                   # F-003 modules extended: flow-run kind, itemsForTarget,
├── faults.yaml                   # fault fixtures (new), answer-key entries
└── seeds/sys-007.json            # regenerated by script

scripts/start-background-simulated.ts   # simulation profile; passes the mock-token verifier to main.ts; not in the service package

tests/
├── stand-ins/                    # four stand-ins (D-Q7) and the mock-token caller verifier; imported only by tests and by the simulated start script
├── fixtures/con-09-test-limits.json   # test-only target limits (DEC-F012-01: real values open to sandbox mode)
├── fixtures/sys-011-catalogue-*.json  # fixture catalogues for TS-09, one with and one without `general`
├── unit/ contract/ integration/ security/
```

**Structure decision**: `services/background/` follows BE-03 (api → domain → ports). Connectors implement domain ports by shape and are wired only in `main.ts`, so `domain/` never imports `connectors/` (rule `domain-imports-nothing-outward`). `mocks/flows/` and `tests/stand-ins/` are reachable only from tests (rule `product-code-never-imports-mocks`, plus a new layout test for `stand-ins`). The one exception is `scripts/start-background-simulated.ts`, a simulation-only start script outside the service package; TS-39 checks that nothing under `services/` imports a stand-in.

## Integration decisions

| Touchpoint | Target (`SYS-…`) | Connector (`CON-…`) | Pattern | Matrix row that decided it (IA-01) | Mock exists? | Sandbox | Contract file | Sequence diagram |
|---|---|---|---|---|---|---|---|---|
| Start a flow, read run status, send a tick | SYS-007 Power Automate | CON-09 (built here) | Background service + connector | Needs an application-only (service) identity; target throttles, needing shared back-off | Built here: `mocks/flows/` | Evo-Sim (run by a person) | `contracts/power-automate-flows.openapi.yaml` | architecture §F-012 S2, S3 |
| Support alert | SYS-011 Security monitoring tool | CON-13 (F-008) | Background service + connector | Service identity; data class must be filtered | Test double here; mock by F-008 | none | `contracts/job-events.schema.json#/$defs/SupportAlert` | architecture §F-012 S4 |
| Audit records | SYS-011 (through the audit log, F-008) | CON-13 (F-008) | Background service + audit log | `security` class; service identity | Test double here | none | `contracts/job-events.schema.json#/$defs/AuditRecord` | architecture §F-012 S5 |
| Hub-user list for recipient check | SYS-001 Entra ID (identity mock seed) | CON-01 (F-004) | Background service + connector | `general-personal`; hub access rule applies | Test list here; seed by F-004 | Evo-Sim (F-004) | F-004 | architecture §F-012 S6 |
| Manual trigger, run history, held-aside actions | Background service itself | none (hub's own interface) | Internal API, reached from BFF only in a client environment | Hub access rules apply (admin role, elevation) | n/a | n/a | `contracts/job-control.openapi.yaml` | architecture §F-012 S1, S5 |

### Direct calls (NFR-INT-06)

None. F-012 adds no call from the web app.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Background service (`services/background`) | Radar backend "Service language and runtime" (ADR-001); hosting radar row, F-011 | `general`, `security` (audit), `general-personal` (in memory, recipient check only), source class for held-aside content | F-012: developer workstation or CI runner, loopback. Hosted: Australian region, F-011 | Yes (local); hosted region decided at F-011 G3 |
| In-memory run history, item and held-aside stores | ADR-003 | as above | Process memory | Yes (local) |
| CON-09 (`connectors/power-automate`) | SYS-007 | `general` | Runs inside the background service | Yes |
| Power Automate (sandbox/live) | SYS-007 residency "Australia geography" | `general` | Australia geography | Yes, per catalogue |
| Flows mock (`mocks/flows`) | Radar "Mock services", SIM 5.16 | `general`, `security` (seed access metadata) | Loopback; shared host F-011 | Yes (local) |
| SYS-011 security monitoring tool | catalogue residency `<client to confirm>` | `general`, `security` | Client to confirm | **Not confirmed**; CON-13 (F-008) refuses a target with no Australian location (FR-008, CF-12) |
| CI runner | F-001 pipeline | synthetic only | GitHub-hosted runner as F-001 | As approved at F-001 |

## Access design

- **Manual trigger**: caller kind from the `CallerVerifier` passed to `main.ts` (required, no default); rule from `JOB_TRIGGER_RULE`, which is `client` when no environment profile is set; `main.ts` refuses to start in a client environment profile with the mock-token verifier or the `simulation` rule; refusals audited (research R-08). Each operation names its allowed callers in the contract, so every 403 has a testable rule (TS-03, TS-14). Role and elevation checks run in the service on every request; nothing in the body is trusted (BE-09).
- **Run history and alerts**: `general`, readable by hub administrators and UST support; no identifier of a person; structural validator refuses undeclared properties.
- **Held-aside items**: list shows references with scope and sensitivity; content only with `X-Elevation-Ref` for an approved elevation; a hub administrator without one is refused (D-Q5).
- **Jobs and connectors**: a job uses only the identity its connector's catalogue row allows (FR-003); scope and sensitivity of each item are carried unchanged.
- **Flows mock**: returns a run only to a persona in `permittedViewers` (SIM-MCK-16), as early warning only (NFR-INT-11).

Details and the surface list: `ring-fencing-residency.md`.

## Threat model summary

`threat-model.md` covers nine elements. Top threats: a client-environment start with the mock-token verifier or the `simulation` rule (T-21, refused at start-up, TS-39); a hostile `nextLink` taking the credential to another host (T-20, same-origin rule, TS-22); a non-administrator using a manual trigger in a client environment (T-01, refused and audited, tested); a person identifier or refused recipient leaking into run history or logs (T-05, structural validator and a search test); business content in a support alert (T-06, schema with five fields only); a real token accepted by the flows mock (T-09); a job sending outside the client (T-11, no outside-send port, recipient guard, IT-127 part); a stand-in reaching a deployable package (T-13, layout tests).

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| SIM-MCK-14 / NFR-INT-09: mocks ready ≤ 5 min | Flows mock is an in-process `node:http` server started by `npm run start:local` | Integration test times the start command offline |
| NFR-PERF-10: ≤ 50% of platform limit | `headroom.ts` allows at most `floor(limit × 0.5)` calls per period; excess waits | Unit test with the test-only limit fixture; sandbox usage report by a person |
| NFR-PERF-07 / NFR-PERF-08 | Run history `triggeringEventTime` and `resultReadyTime` | Synthetic test job test; targets met in F-018 / F-032 |
| NFR-AVL-11, NFR-INT-03 | Connector retry, wait behind open circuit, hold aside, one alert | Five fault tests, part-way failure test |
| NFR-AVL-12 | Recovery run on start-up for `interrupted` runs and `in-progress` items; missed times run once | Restart test (Inferred, store objects outlive service object); durable evidence DEC-F012-02 |
| CON-09 time limit < 10 s (A-07) | A setting from target limits; the test-only fixture sets it below the mock's 10-second slow delay; the real value is open with the catalogue owner until sandbox mode (DEC-F012-01) | Slow fault ends `timeout` |
| Last scheduled time (D-Q4) | Read as the `startTime` of the newest `startedBy: schedule` run history entry through `RunHistoryStore.latestScheduled(jobId)`; the anchor when none | TS-15; a real restart depends on DEC-F012-02 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Power Automate / flows mock | Other jobs; items wait behind the open circuit; nothing is dropped | Run history `partial` with `itemsWaiting`; support alert only for held-aside items |
| Security monitoring (CON-13) | Jobs run; alerts stay in the `SupportAlertSink` outbox and are re-sent under the same `alertId`; the sink dedupes on `alertId`, so a resend leaves one alert (TS-09) | Readiness shows `circuit-open` for CON-13 |
| Hub-user list | A notifying job refuses all recipients (fails closed) and records the count | Run history `refusedRecipientCount`; no message sent |
| Audit log | Manual triggers and held-aside actions are refused (fail closed), because they cannot be recorded | 503 problem details; readiness `not-ready` |

## Cost, run and support impact

- **Cost model (D13)**: build effort only; cloud run cost in F-012 is **zero** because nothing is deployed (no Azure resource, no tenant). Hosted run cost (background service compute, durable adapters) is F-011; Power Automate request capacity at a client reuses the client's licence. Three-year totals are left for the cost owner with the quantities in `cost-model.md`; no price is invented.
- **Proposed build-or-run class**: build: feature development; run: platform hosting (F-011) and licence reuse. Finance confirms.
- **Support model**: support alerts through CON-13 to SYS-011 (D-Q1); run history read by UST support; run book in `connector-specifications/CON-09.md` §11.
- **Rollback**: revert the F-012 merge commit, then run `npm run generate` to rebuild the previous seeds. No data migration, cloud resource or tenant change. Other features do not depend on F-012 yet.

## Decisions and waivers

| ID | Summary | Status |
|---|---|---|
| ADR-001 | TypeScript on Node.js 24.18.0, `node:http`, three-layer service | Proposed |
| ADR-002 | New scheduled work in the background service; flows only where one exists or the client prefers (D18, BE-01) | Proposed |
| ADR-003 | Job state behind ports; in-memory adapters now; durable adapters by DEC-F012-02 | Proposed |
| ADR-004 | In-process interval scheduler with injected clock; missed times run once | Proposed |
| DEC-F012-01 | SYS-007 request limit and CON-09 time limit (A-07): no approved source gives either, so none is invented. Both are settings. Tests use the test-only limits fixture, with the time limit below the mock's 10-second slow delay. Real values stay open with the catalogue owner until sandbox mode; SC-005 is proved in sandbox by a person | **Decided** — product owner (architect role, WVR-001), 2026-12-01 |
| DEC-F012-02 | Durable adapters | Open — architect, by F-011 G3 |
| DEC-F012-03 | Copied Power Automate interface accepted as the mock's proposed shape for simulated mode. A person confirms it against the vendor's documentation before sandbox mode (OI-02, carried to F-036) | **Decided** — product owner (architect role), 2026-12-01; confirmation open as OI-02 |
| DEC-F012-04 | Pack version: additive minor version `1.1.0`. Every existing seed is re-derived from the new pack in the same change, with an acceptance check that every mock still starts (TS-37). Other features in flight also extend the generator, so the seeds are regenerated again after rebasing onto the base branch | **Decided** — product owner (synthetic-data owner role), 2026-12-01 |
| DEC-F012-05 | Discard reason: option (b). The run history holds a fixed reason category; free text is kept only in the audit record. `spec.md` changed to match (US2 scenario 8, FR-004, SC-008), listed in `checklists/spec-changes.md`; contract and threat model P-05 updated. The spec is re-approved at this gate | **Decided** — product owner (compliance owner role), 2026-12-01 |
| DEC-F012-06 | Caller check and trigger rule (blocking finding): (a) no environment profile means rule `client`; (b) `main.ts` refuses to start in a client environment profile with the mock-token verifier or the `simulation` rule; (c) the mock-token verifier moves to `tests/stand-ins/` and `main.ts` takes the verifier as a required argument; (d) threat T-21, security test TS-39, requirement-map lines | **Decided** — product owner (security lead role), 2026-12-01 |
| OI-01 | SYS-011 `general` in this branch (on base branch in `bdacbb6`) | Closed by a person before G4: the base branch is merged into this feature branch, so the catalogue lists `general` for SYS-011 here. T008 only confirms it; it does not rebase (tasks feedback 1) |
| OI-02 | Confirm the copied Power Automate interface against the vendor's documentation | Open — a person, before sandbox mode; carried to F-036 |
| WVR-001 | Single approver (existing) | In force to 2027-03-31 |

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `services/background/src/` three layers | FR-001, BE-03 | One file: unreadable and untestable without network |
| Ten domain ports | FR-001 (same package in all modes), D-Q7 stand-ins | Fewer ports: stand-ins could not replace F-004/F-006/F-008 parts |
| In-memory store adapters | FR-004, FR-005, FR-006 | File store: an operational store on hold |
| Scheduler with injected clock | FR-002, D-Q4 | Cron library: new dependency |
| Job-control HTTP interface | FR-002 (scenario engine, administrator), FR-004, FR-005 | Command line only: the scenario engine and BFF need an interface |
| `connectors/power-automate/` six files | FR-009 to FR-013, CF-03 | Fewer files would mix mapping, limits and HTTP |
| `headroom.ts` | FR-012, NFR-PERF-10 | F-002 `TargetRateLimiter` alone refuses rather than holds back |
| `mocks/flows/` | FR-014 to FR-016 | Reusing mock-control `/operation`: not the copied interface |
| `MOCK-BACKGROUND-SERVICE-PERSONA` | US5 scenarios 3, 4 | Reuse `MOCK-TEST-PERSONA`: the plant needs an identity with flows permission |
| `itemsForTarget` and `faults.yaml` | FR-017, SYN-SEED-05, SYN-CHK-19 | Put flow runs in every seed: breaks other seeds |
| Four stand-ins and the mock-token caller verifier (test-only) | D-Q7, T-21 | Wait for F-004/F-006/F-008: rejected by D-Q7. Keep the mock-token verifier in the service: rejected, plan feedback 1 |
| Start-up profile check in `main.ts` and `scripts/start-background-simulated.ts` | FR-002, T-21 | A default verifier in the service: rejected (unsafe default) |
| `npm run start:background` script | quickstart, SIM-RT-04 | Run with `tsx` by hand: harder to repeat |

## Requirement-to-design map

| ID | Plan section / component | Verification (D05 / D07) |
|---|---|---|
| FR-001 | `domain/` ports; `main.ts` wiring; connector modes by setting | TS-01, TS-04 |
| FR-002 | `scheduler.ts`, `trigger-policy.ts`, `startJobNow`; `main.ts` start-up refusal | TS-01, TS-02, TS-03, TS-15, TS-39 |
| FR-003 | `Job.identityByConnector` check at start-up | TS-06 |
| FR-004 | `run-history.ts`, `RunHistoryEntry` schema (discard reason category, no free text) | TS-01, TS-05, TS-07, TS-14, TS-16, TS-40 |
| FR-005 | `job-runner.ts`, `held-aside.ts`, `SupportAlert` | TS-08, TS-09, TS-14 |
| FR-006 | Idempotency key; one active run; restart recovery | TS-10, TS-11, TS-12, TS-13 |
| FR-007 | `recipient-guard.ts`; no outside-send port | TS-16, TS-17 |
| FR-008 | Data-class filter on every connector call; residency check | TS-18, TS-19 |
| FR-009 | CON-09 `startFlow`, `getFlowRun`, `sendTick`; ADR-002 | TS-20, TS-21 |
| FR-010 | CON-09 on `connectors/shared`; `mapping.ts` | TS-22, TS-23, TS-27 |
| FR-011 | `connector-specifications/CON-09.md`; shared contract file | TS-28 (review), TS-29 |
| FR-012 | `headroom.ts` | TS-24 |
| FR-013 | CON-09 contract tests; live refused | TS-22, TS-25, TS-26 |
| FR-014 | `mocks/flows/` on F-002 framework | TS-22, TS-30, TS-31 |
| FR-015 | Copied interface; real token refused; `LIMITS.md` | TS-25, TS-29 |
| FR-016 | `start-local.ts` extension; layout tests | TS-32, TS-33 |
| FR-017 | Generator `flow-run` items, `faults.yaml`, access plant | TS-34, TS-35, TS-36 |
| FR-018 | Same forms; fixed seed rebuild | TS-37 |
| FR-019 | Answer-key entries; answer key not loaded | TS-38 |
| NFR-001 | as FR-007, FR-008 | TS-16 to TS-19 |
| NFR-002 | as FR-005 | TS-08, TS-09 |
| NFR-003 | as FR-012 | TS-24; sandbox report (person) |
| NFR-004 | Synthetic seeds; evidence labelling | TS-34, `nfr-verification-plan.md` |
| SC-001 | Manual trigger on every job; same result | TS-02 |
| SC-002 | Fault, part-way, restart tests | TS-08 to TS-13 |
| SC-003 | Full simulated run checks | TS-17 |
| SC-004 | IT-110 and CON-09 tests | TS-20 to TS-27 |
| SC-005 | Headroom test; sandbox report | TS-24 |
| SC-006 | Start-up timing | TS-32 |
| SC-007 | Seed checks | TS-34 to TS-38 |
| SC-008 | Client-rule test configuration; start-up refusal | TS-03, TS-14, TS-39 |

## Review follow-ups (plan feedback 1, 2026-12-01)

- The first task in `tasks.md` is to run the contract check on `contracts/*` (see Commands).
- Other features in flight also extend the generator: after the base branch is merged into this branch (OI-01), run `npm run generate` and `npm run validate` again.
- Open items carried: DEC-F012-02 (F-011 G3), OI-01 (closed by a person before G4; T008 confirms), OI-02 (F-036).
- `/health/ready` is unauthenticated (BE-15); T-19 records that it is reachable only from the private network in a client environment (advisory for the security lead at F-011).

## Complexity Tracking

No constitution exception. No waiver requested.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/spec.md` | G2-approved | `c5c7fc6d6cfa` |
| `governance/approvals/012-background-service-and-scheduled/G2.yaml` | 2026-12-01 | `c8719ebfe1dd` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `specs/002-connector-framework-and-mock/plan.md` | merged F-002 | `03b84aa6cf4f` |
| `specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml` | 1.0.0 | `1f87cc543ed0` |
| `specs/003-synthetic-data-pack-and/plan.md` | merged F-003 | `6b43422e2c4f` |
| `docs/architecture/architecture.md` | before this change | `967b5bfe5500` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |
