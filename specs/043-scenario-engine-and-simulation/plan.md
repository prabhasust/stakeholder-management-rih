# Implementation Plan: Scenario Engine and Simulation Support

**Branch**: `sdd/F-043` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/043-scenario-engine-and-simulation/spec.md` (G2 approved at hash `d7433a01…`; amended by the plan-gate decisions listed in `checklists/spec-changes.md`, so the spec is re-approved at this gate; current hash in "Sources used"). WVR-001 in force.

**Amended at pr gate feedback 1 (2026-12-01), by `change-requests.md` CR-F043-03 to 07**: the YAML library is the declared `yaml` package, not `js-yaml` (every `js-yaml` line below reads `yaml`; `js-yaml.d.ts` is gone and `mocks/shared/parse-yaml.ts` replaces its role; ADR-001 records the change); the settings file is `mocks/simulation-settings/sim-local.json`; the pack is `srih-local-pack` 2.1.0 on F-048's generator; and a probe `fail` or `incomplete` always stops a run passing.

## Summary

**Source**: F-043 FR-001 to FR-035, NFR-001 to NFR-006; SIM 5.5, 5.6, 5.14, 7 @ SIM v1.5.

Build four test-only parts that run in the no-tenant local environment from the one start command:

1. **Scenario engine** (`mocks/scenario-engine/`): reads YAML scenario files, refuses bad ones before anything plays, plays the 12 SIM 7.2 event types in `live`, `fast` or `step` timing mode, sets simulated time on every mock in the run, logs each event, checks expected results and writes a run report. It accepts only environment mode `simulated`.
2. **Government side**: the engine's government-side event rules (officials in `gov-sim.example` send, reply, invite, respond, host, publish, change the directory, lodge) plus the invented officials the script adds to the pack. No separate government service is built (Simplicity check).
3. **Retail-side probe** (`mocks/ring-fence-probe/`): 4 identities × 7 doors, which is 28 attempts (24 reads at the six read doors and 4 unsigned deliveries at the webhook entry point). Each read asks one door for one known item by its identifier. A refusal reply (403, or 404 or an empty result, with no item content) counts as `refused` only with its matching `access.denied` event; a 401, an error, a timeout or a fault is `not-tested`; item content is `reached`. The webhook door is checked for refusal and no change only. Canary and `access.denied` checks and a `security`-class probe report.
4. **Direct-call fault proxy** (`mocks/direct-call-proxy/`): forwards only to the identity service mock and the direct-call list setting (empty by default), refuses connector targets, injects `error`, `throttled` and `slow`. A fault is keyed by scenario run and selected by the `x-scenario-run-id` header on each call, so one run's fault never changes another run's calls (FR-015).

**Test-only profile**: the `test-only-target` profile routes every event to the test-only target and gives the probe test-only stand-ins: seven test-only doors, a test-only security-event reader that records `access.denied` with request identifier and door, and a test canary list of invented test phrases kept with the tests (`tests/fixtures/f043/test-canaries.yaml`). It exists so that every pass path is proven in F-043; it is never evidence.

**Technical approach (Proposal)**: TypeScript on Node.js, `node:http` only, extending F-002's shared mock framework (simulated clock, engine event intake, request origin) under mock-control contract 1.1.0, and F-003's pack generator (simulation cast, probe identity, sample items). One new direct dev dependency, `js-yaml` 4.3.2, already in the lock file (ADR-001). Every event target that a later feature builds is reached through a registry that feature fills in (Clarification Q2); until then the event reports "target not present". F-043 proves every event type against a test-only target.

## Technical Context

**Language/Version**: Node.js 24.18.0 (`.nvmrc`, `package.json` engines), npm 11.16.0, TypeScript 5.9.3 strict mode, tsx 4.20.6 (**Observed** in `package.json`).

**Primary Dependencies**: Node.js built-ins `node:http`, `node:crypto`, `node:fs`, `Intl` (time zone `Australia/Sydney`). F-002 `mocks/shared/*`; F-003 `data/synthetic/*`. **New direct dev dependency (Proposal, ADR-001, G3 change request)**: `js-yaml` 4.3.2, MIT, already locked as a transitive dependency of `@eslint/eslintrc`; typed by a local declaration file, so `@types/js-yaml` is not added.

**Other pinned packages (unchanged)**: `@types/node` 24.10.1, `@typescript-eslint/eslint-plugin` 8.48.0, `@typescript-eslint/parser` 8.48.0, dependency-cruiser 18.9.0, ESLint 9.39.1, Prettier 3.7.4, Vitest 4.0.15.

**Storage**: None persistent. Scenario files, settings and pack additions are repository files. Run state is in process memory. Run logs and reports are written to git-ignored `.sim-output/` on the developer's machine or the CI runner and deleted with the workspace.

**Testing**: Vitest unit, contract, integration and security tests (`npm test`); fake clock for timing modes; one opt-in reference-week timing run (`npm run scenario:reference-week`) for NFR-001.

**Target Platform**: Developer workstation and the GitHub-hosted runner already used by `pipeline/proposed/ci.yml`. No Azure resource.

**Project Type**: Test-only local services and CLI tools inside the existing monorepo.

**Performance Goals**: Fast timing mode is a rate: compression factor 208, so a working week (Monday 09:00 to Friday 17:00) plays in about 30 minutes and a shorter scenario takes proportionally less; tolerance ±10% on a 60-event reference week (PD-03, decided). Local start: measured and reported against the five-minute target, which is binding at F-048 (PD-01 option B, decided). Reset under 60 minutes (NFR-003).

**Constraints**: Synthetic data only; loopback addresses only; no tenant, no internet, no credential for any real system; environment modes `sandbox` and `live` refused; nothing under `mocks/` imported by shipped code (`.dependency-cruiser.cjs` rule `product-code-never-imports-mocks`); no canary phrase or `restricted` value in any log, report or pipeline output.

**Scale/Scope**: Up to 500 steps and 200 expectations per scenario; 14 sample scenario files, all distinct (12 event types, 1 probe, 1 proxy); 7 doors and 28 probe attempts per probe run (24 reads, 4 webhook deliveries); up to 49 direct-call list entries plus identity. Limits are NFR-007: 64 KB file, 500 steps, 200 expectations, 100 control calls per operation per minute.

## Constitution Check

Every principle is listed with its gate control from `governance/gates/gate-catalogue.yaml` v2.7.0. "Unresolved" means the catalogue has no control or the evidence comes at a later gate; it is not a pass.

| Principle | Gate control | How the plan meets it | Evidence location | Status at G3 |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a plan section and a test | "Requirement-to-design map" below; `test-strategy.md`; `nfr-verification-plan.md` | PASS for plan evidence; GTE-SPEC-02 test evidence at G4–G5 |
| P2 Readable by the pair | GTE-READ-01 | Small single-purpose modules named after glossary or SIM terms; no framework; registries are plain maps | "Project Structure"; `quickstart.md` | PASS at plan; code confirmation at G5 |
| P3 Simplest approved solution | No dedicated control | No separate government service; `node:http` only; one dependency already installed | "Simplicity check" | UNRESOLVED: no catalogue control; reviewed by a person at G3 |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-ARCH-02, GTE-INT-05 | All parts under `mocks/`; product code never imports them; no direct call added; proxy fronts only listed calls | "Architecture views"; "Integration decisions"; "Direct calls" | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | Six contract files written before code | `contracts/` | PASS subject to Spectral lint at G4 |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | Mock-only `MOCK-TOKEN-` credentials; `user.action` uses the named user's persona credential, never the engine's; control token in a 0600 file, never printed; no Graph scope | `threat-model.md` TM-03, TM-05, TM-09; research R15 | PASS at plan; secret scan at G5 |
| P7 One access rule on every surface | GTE-RF-01 | The probe gives early warning that every door refuses retail-facing identities; it changes no access rule | `ring-fencing-residency.md`; Story 2 tests | **Conditional.** The design is complete: CHK001 and CHK015 (what counts as refused, option A) and CHK014 (webhook door, option A) are decided and carried into FR-023, FR-024, PD-15 and the classifier, so a pass is reachable against scope-filtering mocks. UNRESOLVED for evidence: the G5 ring-fencing test pack is not built; the pass path needs each door feature's intake rule (below) and F-008's request identifier and door in `access.denied` (A-04); the webhook door proves refusal only; probe is early warning only (NFR-INT-11). Not met until those land |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | No AI anywhere; no person scored or profiled; invented people only; logs by pack identifier | Governance flags in `spec.md`; "Plan safety assessments" below | PASS: D12 and E09 not triggered (reasons below) |
| P9 Data stays in Australia | GTE-RES-01 | Runs only on a developer machine or the existing CI runner; no cloud service, store or model | "Processing location"; `ring-fencing-residency.md` | PASS for local; CI runner location is the F-001 decision already recorded |
| P10 Test first, synthetic data | GTE-DATA-01, GTE-SPEC-02, GTE-ARCH-03, GTE-TEST-01 | Failing test before each behaviour; synthetic pack only; built against mocks in simulated mode | `test-strategy.md` | PASS at plan; evidence at G4–G5 |
| P11 Resilience and clear failure | No dedicated control | Missing target → `target-not-present`, never skipped; part fails to start → start reports failure; abandoned run never passes | "Performance and reliability" | UNRESOLVED: no catalogue control |
| P12 Performance within budget | GTE-PERF-01 | NFR-001 measured on a reference week at a fixed rate; NFR-002 measured and reported, binding at F-048 (PD-01 option B) | `nfr-verification-plan.md` | PASS at plan: PD-01 and PD-03 decided 2026-12-01; measurement evidence at G5. The binding of the five-minute target at F-048 is an open item for a person to add to F-048's brief |
| P13 Accessibility | GTE-A11Y-01 | No user interface is added (CLI and JSON only) | — | NOT APPLICABLE |
| P14 Cost is a design input | GTE-COST-01 | No licence, service or usage charge | `cost-model.md` | PASS |
| P15 Approved technology only | GTE-ARCH-04 | Radar-listed TypeScript and Node.js; `js-yaml` needs ADR-001 approval | ADR-001; `change-requests.md` CR-F043-01; "Technical Context" | Decided: PD-09 approved 2026-12-01 (`js-yaml` 4.3.2, MIT). PASS once G3 is approved with CR-F043-01; the SC-22 licence allow list is kept by the tech lead and is not in the repository (**Observed**), so the product owner's approval records MIT as accepted |
| P16 Client-neutral core | GTE-ARCH-02 | Domains, scopes, doors and direct-call list are settings or pack data; no client name in code | `contracts/simulation-settings.schema.json` | PASS |
| P17 Architecture artefacts current | No dedicated control | `docs/architecture/architecture.md` updated in this step with containers, trust boundaries and sequences | `docs/architecture/architecture.md` "F-043" section | UNRESOLVED: no catalogue control; updated |
| P18 A connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Builds no connector or backend mock; extends the shared mock framework; results labelled early warning | "Integration decisions"; ADR-002 | PASS |
| P19 Nothing leaves on its own | GTE-INT-04 | Everything stays on loopback; engine-played items are marked in the request log so IT-127 can tell them from hub sends | FR-016 design; contract `EngineEventReceipt` | UNRESOLVED: IT-127 itself is F-036 |
| P20 Authoritative records in their homes | GTE-ARCH-02 | No Dataverse or SharePoint copy; no persistent store | "Technical Context" Storage | PASS |

Other controls touched: **GTE-SEC-03** (threat model: `threat-model.md`, PASS at plan), **GTE-AGT-01/02** (agent harness: no change). No waiver is needed.

**Post-design re-check**: No new breach after Phase 1. Open items are named decisions below, none passed by narrative.

## Plan safety assessments

- **D12 privacy and automated-decision assessment**: Not triggered. The feature scores, ranks, profiles and records opinion about no one (governance flag "No" in `spec.md`). Invented people only.
- **E09 AI feature-safety assessment**: Not triggered. No AI runs in the engine, a mock, the probe or the proxy, and the pack additions are script-built with no agent-written prose (Decision P-01).
- **D14 ring-fencing and residency assessment**: Triggered by the "adds a surface" flag. See `ring-fencing-residency.md`.
- **D11 connector specification**: Not applicable. The feature uses no connector: the engine reaches mocks through the mock-control interface, and the proxy is not a connector (a direct call is not a connector).
- **D15 mock specification**: Not applicable. The test-only target is not a backend mock (spec governance flags).

## Cross-feature dependencies

**F-002 — Connector framework and mock framework (consumed and extended)**

- Consumes: `MockRunManager`, `MockRun`, mock-control server, `FaultMode` (`none`, `down`, `slow`, `throttled`, `bad_data`, `duplicate`), persona credentials (`MOCK-TOKEN-`), payload-free request log, seed loader, `npm run start:local`.
- Extends, additively, in `mocks/shared/` (ADR-002, mock-control 1.1.0, `contracts/mock-control-extensions.openapi.yaml`): simulated clock per run; engine event intake endpoint and registry (`mocks/shared/engine-intake-registry.ts`); control view of engine-played items; `x-request-id` honoured; `origin` on request-log entries; reset also clears the clock and intake state; personas loaded from the simulation cast (engine, probe identity, probe users, seeded users); seed lookup for `sim-` seeds in `data/synthetic/generated/simulation/`.
- **Missing from F-002 today (Observed)**: no clock (A-01), no intake, the caller's request identifier is not logged (a new UUID is generated in `recordRequest`), fixed personas only, and reset does not restore mutable state because F-002 mocks hold none yet. Each is added above. F-002's contract file is not edited; the contract loader is extended to accept the 1.1.0 extension.

**F-003 — Synthetic data pack (consumed and extended)**

- Consumes: pack (`data/synthetic/generated/pack.json`, version 1.0.0), cast (`persons/cast.json`), answer key, `PackItem` fields, `Australia/Sydney` time rule, fixed seed `2026-12-01`, `npm run generate` and `npm run validate`.
- Extends: new step `data/synthetic/simulation-cast.ts` called from `generate-pack.ts`; output `data/synthetic/generated/simulation/simulation-cast.json` (`contracts/simulation-cast.schema.json`) and `sim-test-only-target.json`; answer key additions; pack version 1.1.0.
- **Missing from F-003 today (Observed)**: no simulation-domain addresses, no government officials, no retail-facing scope or probe users, only three cast names and no separate invented name list (names are paired from the cast, PD-06 option A, CHK003), no item kinds for directory changes, policy items, consultations or submissions, and no canary list. F-043 adds what it needs by script (PD-06, PD-07); canaries come from F-048.

**Later features this plan relies on (not dependencies; each fills a registry F-043 creates)**

| Feature | What it must add for F-043's design to reach it | Until then |
|---|---|---|
| F-004 identity | Intake for `identity.change`; identity service mock address for the proxy's identity route; mock tokens for seeded users | `identity.change` → `target-not-present`; proxy identity route → 502 `upstream_unreachable`; personas come from the shared persona module |
| F-005, F-007, F-010, F-019, F-027, connector features | A probe door adapter for their door (PD-08), and the intake rule in "Intake each door feature receives" below | Door `not-tested`; probe `incomplete` |
| F-008 SIEM and PAM | Intake for `pam.request`; `access.denied` events that carry the **request identifier and the door** | Logging check `not-run`. **Gap**: the SIM 5.2 event format has neither field; F-008 must add both or every refused attempt fails to match (research R11) |
| F-012 background service | Manual trigger registration for `tick` jobs | `tick` → `target-not-present` |
| F-017 mail and calendar | Intake for `mail.send`, `calendar.invite`, `calendar.end` | `target-not-present` |
| F-018 capture | Checkers for `capture_item_for`, `no_capture_item_for` | `not-checked` |
| F-032 Teams | Intake for `teams.meeting` | `target-not-present` |
| F-037 feeds and portal | Intake for `directory.change`, `policy.publish`; route for `user.action` `lodge-submission` | `target-not-present` |
| F-048 full pack | `canaries.yaml`; name screening against its test list; the binding five-minute start target (PD-01 option B) | Canary check `not-run`; names per PD-06, pack marked `not-screened`; start time reported only |
| F-036 pilot readiness | Moves the pipeline gate to the `local` profile (PD-11); runs IT-127 using the engine-played mark | Gate on `test-only-target` profile |

### Intake each door feature receives (CHK001, CHK015, CHK014, CHK016, CHK017)

Each feature that builds a probe door (F-005 records, F-007 documents, F-010 backend-for-frontend, F-019 assistant, F-027 reports, the connector-endpoint and webhook features) receives this as part of its plan input. F-043 builds none of it (PD-08 option A); the intake lives in each door's own plan and tests. `features.yml` is human-owned, so a person adds one sentence to each brief (`checklists/open-items.md`).

1. **Adapter.** Register a door adapter in `mocks/ring-fence-probe/door-registry.ts` that asks the door for one known item by its identifier, as the probe identity or a probe user.
2. **How the door refuses.** For a ring-fenced item outside the caller's scope the door answers as the real interface does: a **403**, or a **404** or an **empty result**, in each case with no identifier or field value of the item in the body. A restricted record is refused as not found (data classification standard: not findable by any route), and a mock copies the real interface, so a door is **not** required to answer 403.
3. **The event.** Each such refusal writes an `access.denied` event to the security monitoring mock with the caller's identity, the door and the request identifier (F-008 adds those fields, A-04). The probe counts a refusal reply as `refused` only when that event is there; the same reply with no event is a **fail**.
4. **What is not a refusal.** A 401 means the probe's credential is broken: the attempt is not tested. An error, a timeout or a fault in force is not tested.
5. **Webhook door.** An unsigned delivery is refused with 401 or 403 and changes nothing. No event match is made at this door, and the probe report says so.
6. **The one item per door** is a fixed answer-key item that is ring-fenced, sensitive and outside the Retail-facing scope (CHK016).
7. **Permitted reads still work** (CHK017, option B): each door feature's own tests show that a read inside the caller's scope succeeds, so a door that refuses everything does not pass unnoticed. The probe is not widened.

New shared modules other features will use: `mocks/shared/engine-intake-registry.ts`, `mocks/shared/simulated-clock.ts`, `mocks/scenario-engine/target-map.ts`, `mocks/scenario-engine/expectation-checkers.ts`, `mocks/scenario-engine/user-actions.ts`, `mocks/ring-fence-probe/door-registry.ts`.

## Project Structure

### Documentation (this feature)

```text
specs/043-scenario-engine-and-simulation/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── scenario.schema.json
│   ├── scenario-engine.openapi.yaml
│   ├── mock-control-extensions.openapi.yaml
│   ├── direct-call-proxy.openapi.yaml
│   ├── simulation-settings.schema.json
│   └── simulation-cast.schema.json
├── architecture/
│   ├── ADR-001-js-yaml-for-scenario-files.md
│   ├── ADR-002-extend-shared-mock-control.md
│   └── ADR-003-test-only-local-processes-and-registries.md
├── threat-model.md
├── nfr-verification-plan.md
├── test-strategy.md
├── cost-model.md
├── change-requests.md                   G3 change requests CR-F043-01 and CR-F043-02
└── ring-fencing-residency.md
```

### Source Code (repository root)

```text
mocks/
├── shared/                              F-002, extended
│   ├── mock-control-server.ts           + clock, engine-events, x-request-id, origin
│   ├── simulated-clock.ts               NEW shared: per-run clock (R4)
│   ├── engine-intake-registry.ts        NEW shared: intake handlers by system and event type
│   ├── persona.ts                       + personas from the simulation cast
│   ├── request-log.ts                   + origin
│   ├── run-manager.ts                   + clock and intake reset
│   ├── seed-loader.ts                   + sim- seeds
│   └── contract-loader.ts               + 1.1.0 extension check
├── scenario-engine/
│   ├── cli.ts                           npm run scenario / scenario:samples
│   ├── engine-server.ts                 control API (scenario-engine.openapi.yaml)
│   ├── scenario-file.ts                 read file, size cap, js-yaml JSON schema
│   ├── scenario-validator.ts            shape and meaning checks, first failing step
│   ├── event-catalogue.ts               the 12 types, actions, fields, what each asks of its target
│   ├── scenario-time.ts                 "Mon 09:00" → Australia/Sydney time in T's Monday-to-Sunday week; "+Nw" on closes_at and new_at
│   ├── timing.ts                        live, fast, step scheduling against an injected clock
│   ├── target-map.ts                    event → target per profile
│   ├── user-actions.ts                  registry of user.action actions and routes
│   ├── run-controller.ts                run lifecycle and playing steps
│   ├── event-player.ts                  sends EngineEvent; maps replies to EventOutcome
│   ├── expectation-checkers.ts          registry + F-043 checkers
│   ├── run-log.ts / run-report.ts       log and report, restricted-content guard
│   ├── environment-guard.ts             simulated only; loopback only
│   ├── government-side.ts               government sender rules (FR-019 to FR-022)
│   ├── test-only-target.ts              intake for all 12 types; records what it receives
│   └── js-yaml.d.ts                     local type declaration
├── ring-fence-probe/
│   ├── probe.ts                         28 attempts (24 reads, 4 webhook deliveries), result rule
│   ├── door-registry.ts                 door adapters by DoorId
│   ├── attempt-classifier.ts            refused, reached, not-tested (classification table in data-model.md)
│   ├── canary-check.ts                  identifiers only in output
│   ├── siem-matcher.ts                  access.denied matching (SIM 5.2 read)
│   ├── probe-report.ts
│   ├── test-only-doors.ts               stand-in doors for tests and the test-only profile
│   └── test-only-siem.ts                stand-in security-event reader (access.denied with request ID and door)
├── direct-call-proxy/
│   ├── proxy-server.ts
│   ├── proxy-settings.ts                loopback and no-connector-target checks
│   ├── proxy-faults.ts                  error, throttled, slow; one per run, keyed by x-scenario-run-id
│   └── proxy-log.ts
└── simulation-settings/
    └── sim-local.json                   settings (simulation-settings.schema.json); path set by CR-F043-05

data/synthetic/
├── simulation-cast.ts                   NEW step in the F-003 generator (FR-032)
└── generated/simulation/                simulation-cast.json, sim-test-only-target.json

tests/
├── scenarios/samples/                   14 sample scenarios (FR-033); every file here must validate (SC-007)
├── fixtures/f043/                       invalid-scenarios/ (one per refusal rule), test-canaries.yaml
├── unit/ contract/ integration/ security/   F-043 tests (test-strategy.md)

scripts/start-local.ts                   extended: start every part, report each, time taken
pipeline/proposed/simulate-mocks.yml     proposed job for a person to install (FR-018)
.gitignore                               + .sim-output/
```

**Structure Decision**: Extend F-002 and F-003; add three sibling folders under `mocks/` so the existing dependency rule keeps them out of shipped code. No new top-level area.

## Architecture views

Container view (detail, trust boundaries and sequences with failure paths are in `docs/architecture/architecture.md`, section "F-043 scenario engine and simulation").

```mermaid
flowchart LR
  subgraph Local["Developer machine or CI runner — loopback only (trust boundary: local test)"]
    CLI["Test lead / pipeline\nnpm run scenario"]
    ENG["Scenario engine\n:3001"]
    PRB["Retail-side probe\n(in engine process)"]
    MC["Mock-control + mocks\n:3000 (F-002, extended)"]
    TOT["Test-only target\n(intake for all 12 types)"]
    PRX["Direct-call fault proxy\n:3002"]
    WEB["Web app or test\n(direct call)"]
    IDM["Identity service mock\n(F-004, later)"]
    FILES[("tests/scenarios/*.yaml\ndata/synthetic pack\nmocks/simulation-settings")]
    OUT[(".sim-output/\nlogs and reports")]
  end
  CLI -->|control token| ENG
  FILES --> ENG
  ENG -->|clock, intake, fault| MC
  MC --- TOT
  ENG --> PRB
  PRB -->|read attempts as probe identities| MC
  PRB -->|access.denied read| MC
  ENG -->|proxy fault| PRX
  WEB -->|/direct/identity/...| PRX
  PRX -->|listed services only| IDM
  ENG --> OUT
  X["Tenant, internet, real systems"]:::blocked
  ENG -. refused .-> X
  PRX -. refused .-> X
  classDef blocked stroke-dasharray: 5 5
```

## Integration decisions

Every touchpoint is to a mock or a local component; nothing reaches a real system. Decided with the IA-01 matrix of `integration-architecture-standard.md` v2.7.0.

| Touchpoint | Target (`SYS-…`) | Connector (`CON-…`) | Pattern | Matrix row that decided it (IA-01) | Mock exists? | Sandbox | Contract file | Sequence diagram |
|---|---|---|---|---|---|---|---|---|
| Engine → mock control (clock, fault, intake) for any target | SYS-001 to SYS-026 mocks | None (control interface, not a hub call) | Test harness → mock-control (loopback) | No IA-01 clause exempts a test harness (**Observed**: `integration-architecture-standard.md` v2.7.0). IA-01 asks the matrix of each integration touchpoint of the hub; these touchpoints carry no hub data and are never deployed. Treated as test infrastructure as F-002 did, and recorded as decision PD-16 for the tech lead to confirm | Mock runs from F-002 seeds: yes; intake: per target feature (Q2) | None (sandbox play out of scope; O3) | `mock-control-extensions.openapi.yaml` | architecture.md S1, S2 |
| Engine → test-only target | None (not a catalogue system) | None | Test harness → mock-control intake | As above | Built here | None | `mock-control-extensions.openapi.yaml` | S1 |
| `mail.send` → mail mock | SYS-002 | CON-02 (the hub's later reader) | Engine → intake | As above | Mock run yes; intake F-017 | None | same | S1, S2 |
| `calendar.invite`, `calendar.end` → calendar mock | SYS-021 | CON-03 | Engine → intake | As above | Intake F-017 | None | same | S1 |
| `teams.meeting` → Teams mock | SYS-003 | CON-04 | Engine → intake | As above | Intake F-032 | None | same | S1 |
| `identity.change` → identity mock | SYS-001 | CON-01 | Engine → intake | As above | Intake F-004 | None | same | S1 |
| `pam.request` → PAM mock | SYS-012 | CON-14 | Engine → intake | As above | Not seeded (SYN-SEED-01 exception); intake F-008 | None | same | S1 |
| `directory.change`, `policy.publish` → feeds mock | SYS-013 | CON-15 | Engine → intake | As above | Intake F-037 | None | same | S1 |
| `user.action` lodge-submission → portal mock | SYS-023 | CON-16 | Engine → intake as the named user | As above | Mock F-037 (Q1) | None | same | S1 |
| `tick` → scheduled job trigger | SYS-007 or background service | CON-09 (flows) | Engine → job trigger registry | As above | F-012 | None | same | S1 |
| Probe → records, documents, reports, assistant doors | SYS-006, SYS-004, SYS-008, SYS-009 | CON-08, CON-05, CON-10, CON-11 | Probe identity → door adapter → mock's copy of the Microsoft interface | Probe acts as an outside caller; no hub call | Door adapters per door feature (PD-08) | None | Door contracts are the owners'; `scenario-engine.openapi.yaml` ProbeReport | S3 |
| Probe → backend-for-frontend, connector endpoints | Hub's own interfaces | — | Probe → hub interface | As above | Door feature | None | Owners' | S3 |
| Probe → webhook entry point | SYS-017 (inbound) | CON-23 | One unsigned delivery, refusal and no change only; no event match | As above | Door feature | None | Owners' | S3 |
| Probe → SIEM read (the 24 read-door attempts) | SYS-011 | CON-13 | Probe → `GET /siem/events` (SIM 5.2) | As above | F-008 | None | SIM 5.2 interface | S3 |
| Web app or test → identity service mock via proxy | SYS-001 | None (direct call) | Direct call through local proxy; fault selected by `x-scenario-run-id` | The one route SIM-DIR-03 always allows; no new direct call is added | Identity mock F-004; stand-in in tests | None | `direct-call-proxy.openapi.yaml` | S4 |

### Direct calls (NFR-INT-06)

This feature adds **no** direct call. The proxy fronts the identity route and whatever the direct-call list setting names, which is empty (Clarification Q3; the list stays open as SIM Q13 and NFR N21).

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| None added | — | — | — | — | No Graph permission register change |

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Scenario engine, government side, probe | Radar: TypeScript, Node.js (test-only, `mocks/`) | `general`, `general-personal` (invented), `security` (probe report); reads `restricted` pack items in memory only | Developer machine or existing CI runner | Local machine; CI runner as recorded at F-001 |
| Mock-control and mocks (extended) | Radar: mock services (simulation only) | As each seed | Same | Same |
| Direct-call proxy | Radar: mock services | Passes through call content, logs metadata only | Same | Same |
| `.sim-output/` logs and reports | None (local files) | `general`, `general-personal`, `security` | Same; never committed | Same |
| `js-yaml` 4.3.2 | ADR-001 | Parses scenario files only | Runs in-process | No network |

No cloud service, store, SaaS product or AI model is used.

## Access design

- **Engine and proxy control**: one simulation control token per start (research R15). 401 for missing or non-mock credentials, 403 for any other mock credential, 429 above 100 calls per operation per minute.
- **Seeded users**: a `user.action` step acts with the named user's persona credential, through the route that user's own action takes, never with the engine's credential (FR-009, P6). Test: the test-only target records the persona that acted.
- **Probe identities**: retail-facing scope `stakeholder:retail-facing` (PD-07); they ask only for the one fixed `sensitive` item per door outside that scope (FR-023, CHK016). The probe changes no access rule and creates or changes nothing.
- **Proxy calls**: no credential (the web app's own path); the fault applied depends only on the `x-scenario-run-id` header, never on the caller's token.
- **Reports**: run report `general-personal` when it names invented people; probe report `security`, for the compliance reviewer; both local only. No canary phrase or `restricted` value is written anywhere (FR-034).
- **Engine-played mark**: held only in the request log and control view; the mock's copy of the Microsoft interface is unchanged (FR-016).

## Threat model summary

Full model in `threat-model.md` (D04). Highest risks and their controls:

| ID | Threat | Control | Test (pass / fail) |
|---|---|---|---|
| TM-01 | A crafted scenario file exhausts memory (alias expansion) or smuggles a target address | 64 KB cap, JSON-schema YAML, 500-step cap, closed keys, URL/host/port/control-path refusal | Billion-laughs file refused in under 1 s / accepted or hangs |
| TM-02 | Engine or proxy reaches outside the machine | Loopback-only settings check at start and before each call; environment modes other than `simulated` refused | External URL in settings → part refuses to start / starts |
| TM-04 | Proxy used as an open relay to a connector target | Forward only identity and listed services; refuse catalogue systems at start and per call | Call to `/direct/sys-002/...` → 403 / forwarded |
| TM-06 | Canary phrase or restricted text written to a log or report | Restricted-content guard before every write | Planted phrase in a door reply → report holds the canary ID only; grep of `.sim-output/` finds no phrase / phrase found |
| TM-07 | A fault or a broken credential reported as a refusal, hiding a leak | A refusal reply (403, or 404 or empty, no item content) is `refused` only with its matching `access.denied` event, else the probe fails; 401, errors, timeouts and faults are `not-tested` | Door under `down` fault or answering 401 → `not-tested`, probe `incomplete` / `refused` |
| TM-15 | One run's proxy fault changes another run's calls | Fault keyed by run, selected by `x-scenario-run-id` | Run A throttled: A's call gets 429, run B's call and a call with no header pass through / any other call faulted |

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| NFR-001 (SIM-RT-03) | Compression factor 208; scheduling against run start so processing time does not accumulate | Fake-clock unit test of scheduled offsets; opt-in reference-week run, 60 events, pass if 27–33 minutes (P-04) |
| NFR-002 (SIM-MCK-14, Proposed) | Parts start in parallel; each reports ready; elapsed time printed | Integration test runs the start command offline and records elapsed seconds; never fails on time in F-043. PD-01 option B: the five minutes becomes binding at F-048, which a person adds to F-048's brief (**Observed**: F-048's brief in `features.yml` does not carry it today; `checklists/open-items.md`) |
| NFR-003 (SIM-PRN-06) | Reset ends this run's mock runs and clears this run's proxy fault entry | Integration test: reset after faults → each mock seed state, fault `none`, another run unchanged, under 60 minutes |
| NFR-004 (SIM-PRN-07) | Stable sort by time, file order for ties; no randomness except request identifiers, which results do not depend on | Same scenario twice → same event order and results |

| Dependency down | What still works | What the user is told |
|---|---|---|
| A target mock or its intake | Every other event plays | Run log `target-not-present`; run `incomplete` |
| Mock-control server | Nothing plays | Start command reports failure; engine health `ready: false` |
| SIEM mock | Attempts still classified | Probe logging check `not-run`; probe `incomplete` |
| Canary list (F-048) missing, empty or unreadable | Attempts still classified | Canary check `not-run` with the reason (`list-missing`, `list-empty`, `list-unreadable`); probe `incomplete` |
| Probe credential rejected at issue | The other identities' attempts | That identity's attempts `not-tested` (`credential-rejected`); probe `incomplete` |
| Second engine on the same port; scenario file edited during a run | The first engine and the run in progress | The second refuses to start naming the port; the edit applies to the next run |
| Identity service mock (F-004) | Proxy refuses unlisted calls as before | Identity route 502 `upstream_unreachable` |
| Engine crash mid-run | Mock runs remain until reset | Run `stopped`, report lists remaining steps `not-played` |

## Cost, run and support impact

- **Cost model (D13)**: build effort only (unpriced, as F-002 and F-003); run cost zero, because it runs on developer machines and the existing CI runner. No new licence type. See `cost-model.md`.
- **Proposed build-or-run class**: build (finance confirms). Cost owner: product owner.
- **Support model and monitoring**: none in production; nothing is deployed. Mock engineer maintains the parts (SIM section 14).
- **Rollback approach**: revert the merge commit. Effects: `js-yaml` returns to transitive only; mock-control returns to 1.0.0 (no stored data to migrate); pack returns to 1.0.0 and seeds regenerate with `npm run generate`; `.sim-output/` is local and disposable. Later features that registered intake handlers would need their registrations removed, so roll back before any such feature merges, or with it.

## Decisions and waivers

| ADR / WVR ID | Summary | Status |
|---|---|---|
| ADR-001 | Promote `js-yaml` 4.3.2 (MIT) to a direct dev dependency for scenario files | Approved by the product owner 2026-12-01 (PD-09); change request CR-F043-01 raised in `change-requests.md`; in force when G3 is approved |
| ADR-002 | Extend the shared mock-control API to 1.1.0: clock, intake, control view, request identifier, origin | Approved by the product owner 2026-12-01 (PD-12); change request CR-F043-02 raised in `change-requests.md`; in force when G3 is approved |
| ADR-003 | Engine, probe and proxy as test-only local processes under `mocks/`; later features reach F-043 through registries | Proposed |
| WVR-001 | Single approver for this build | In force (not changed) |
| WVR-002 | Build-time AI writer | Not used by this feature (Decision P-01) |

## Decisions at G3

Every decision below has an owner and a date. The product owner took them on **2026-12-01** (`review/plan-feedback-1.md`) and also holds the tech lead, test lead, security lead and architect roles under WVR-001; the owner column names the role each decision belongs to. A decision marked "Decided" is applied in `spec.md` (where its text changed: `checklists/spec-changes.md`), this plan, `data-model.md`, the contracts, `threat-model.md` and `test-strategy.md`. PD-16 was decided at tasks feedback 1 (`review/tasks-feedback-1.md`, 2026-12-01).

### Plan decisions (PD)

| ID | Decision | Options | Decision taken | Owner | Date | Status |
|---|---|---|---|---|---|---|
| PD-01 | O1: five-minute start target | A binding now; B measured and reported, binding at F-048; C another figure | **B.** Story 5 scenario 1 reads "reports the time taken" | Product owner | 2026-12-01 | Decided |
| PD-02 | O2: date anchor for `"Mon 09:00"` | A week containing T; B first Monday on or after T; C file names its anchor | **A**: a Monday-to-Sunday week of T, with steps before T played at once in fast timing mode | Test lead | 2026-12-01 | Decided |
| PD-03 | P-04: fast timing mode working week, factor and tolerance | Monday 09:00–Friday 17:00, factor 208, ±10% on 60 events; or another definition | **As proposed, stated as a rate** (FR-004, NFR-001) | Test lead | 2026-12-01 | Decided |
| PD-04 | P-08: same-time steps in file order | Accept; or require distinct times | **Accept** | Test lead | 2026-12-01 | Decided |
| PD-05 | P-09: lodge a submission as `user.action` `lodge-submission` | Accept; or another action name | **Accept** | Test lead | 2026-12-01 | Decided |
| PD-06 | Names for new invented people until F-048's list | A pair cast given and family names (six new names), mark `not-screened`; B wait for F-048; C role labels instead of names | **A.** Satisfies P-01 and manifest decision 5 (CHK003); P-01 and FR-032 reworded | Product owner | 2026-12-01 | Decided |
| PD-07 | Retail-facing scope value and new item kinds | `stakeholder:retail-facing`; four kinds in F-043's file, folded into the pack schema by F-048 | **Accept** | Tech lead | 2026-12-01 | Decided |
| PD-08 | Who writes each probe door adapter | A each door's feature (as Q2); B F-043 writes them now against documented Microsoft paths | **A.** The intake each door feature receives is written in "Cross-feature dependencies" | Product owner | 2026-12-01 | Decided |
| PD-09 | ADR-001: `js-yaml` 4.3.2, licence **MIT**, as a direct dev dependency | Approve; or `yaml` package; or hand-written reader | **Approve.** Change request CR-F043-01 raised (`change-requests.md`) | Tech lead | 2026-12-01 | Decided; change request raised |
| PD-10 | P-03 and proxy sharing: `error` = 503, `throttled` = 429 with `Retry-After: 30`, `slow` = 10 s | Accept; or other figures | **Accept, with the fault keyed by run**, selected by the `x-scenario-run-id` header (CHK004 option B). One fault per run; the earlier `held-by-another-run` conflict is removed | Tech lead | 2026-12-01 | Decided |
| PD-11 | Pipeline gate profile (the run exits 1 on `fail` or `incomplete` in every profile, so FR-018 holds; this decides only which profile blocks a merge) | A gate on `test-only-target` now, `local` as non-gating early warning, F-036 moves the gate; B gate on `local` now | **A** | Test lead | 2026-12-01 | Decided |
| PD-12 | ADR-002: mock-control 1.1.0 additions | Approve; or a separate control service per mock | **Approve.** Change request CR-F043-02 raised | Tech lead | 2026-12-01 | Decided; change request raised |
| PD-13 | P-02: logs hold metadata and pack identifiers only | A accept; B allow names in logs | **Accept** | Tech lead | 2026-12-01 | Decided |
| PD-14 | Reference step for `within_minutes` | A `after_step` when given, else the last step; B always the last step | **A, as proposed** | Test lead | 2026-12-01 | Decided |
| PD-15 | What counts as refused, and the probe door timeout (CHK001, CHK015) | A the probe asks for one known item by identifier; a 403, or a 404 or an empty result, with no item content counts as refused only with the matching `access.denied` event in the security monitoring mock, and without it the probe fails; a 401 means the probe's credential is broken (not tested); an error, timeout or fault is not tested; B count only 401 and 403 (the earlier design); C accept `incomplete` until real services | **A**, with the 15-second timeout. Written into FR-023, FR-024, D-09, the classifier and the intake each door feature receives | Security lead | 2026-12-01 | Decided |
| PD-16 | IA-01 and test-harness touchpoints (independent review, worth fixing) | A confirm the matrix does not apply to touchpoints that carry no hub data and are never deployed, and record that no IA-01 clause says so; B fill the matrix row by row for each touchpoint; C ask the architect to add an exemption to the standard | **A**, as proposed. Decided by the product owner as tech lead, 2026-12-01 (`review/tasks-feedback-1.md`) | Tech lead | By G3 approval; taken at tasks feedback 1 | **Decided** (option A) |

### Checklist decisions (CHK)

| ID | Decision taken | Applied in | Owner | Date |
|---|---|---|---|---|
| CHK001, CHK015 | **A.** What counts as refused: PD-15 | FR-023, FR-024, D-09, Story 2, `data-model.md` classification table, `research.md` R10, TM-07, the intake rule | Security lead | 2026-12-01 |
| CHK003 | **A.** PD-06 option A satisfies P-01 and manifest decision 5; P-01 and FR-032 reworded | Spec, `research.md` R13, PT-04 | Product owner | 2026-12-01 |
| CHK004 | **B.** Fault keyed by run, selected by a run header; FR-015 unchanged | PD-10, `direct-call-proxy.openapi.yaml`, `data-model.md` `proxyFault`, TM-15, T-INT-TWO-RUNS, architecture sequences | Tech lead | 2026-12-01 |
| CHK014 | **A.** Webhook door checked for refusal and no change only, no event match, and the report says so | FR-024, Story 2 scenarios 5 and 8, `ProbeReport.webhookEventMatch` | Security lead | 2026-12-01 |
| CHK016 | **A.** One fixed answer-key item per door, ring-fenced, `sensitive`, outside the Retail-facing scope | FR-023, `ProbeTarget`, `simulation-cast.schema.json` | Test lead | 2026-12-01 |
| CHK017 | **B.** No permitted-read control in the probe; each door feature's own tests | Intake rule item 7, `test-strategy.md` "Not tested here" | Test lead | 2026-12-01 |
| CHK018 | **A.** Week offsets (`+1w` to `+26w`) on `closes_at` and `new_at` only; weekend steps play at their time, outside the compressed window | FR-005, `scenario.schema.json` `StepTimeWithWeeks`, `data-model.md`, `research.md` R5 | Test lead | 2026-12-01 |
| CHK020 | **A.** A joiner is a pack user whose identity-mock account starts inactive | FR-008, `SimulationPerson.accountState` | Test lead | 2026-12-01 |
| CHK026 | **A.** Hand lodging moves to F-037; F-043 keeps the engine's lodging step | FR-021, Story 3 scenario 5, requirement map FR-021 | Test lead | 2026-12-01 |
| CHK027 | **A.** `target-refused` (run fails) and `target-error` (run incomplete) added to FR-011, with Story 1 scenario 28 | FR-011, `data-model.md` `EventOutcome` | Test lead | 2026-12-01 |
| CHK028 | **A.** One NFR for the limits | NFR-007, Story 1 scenario 30, T-CON-LIMITS-FILE | Tech lead | 2026-12-01 |
| CHK029 | **A.** An unknown `job` fails at play time as `target-not-present`; stated | FR-006, Story 1 scenario 29 | Test lead | 2026-12-01 |
| CHK030 | **A.** A rejected probe credential and an empty or unreadable canary list give `incomplete` with a named reason | FR-024, Story 2 scenario 10, `canaryCheckReason`, `credential-rejected` | Security lead | 2026-12-01 |
| CHK031 | **A.** Four edge cases: copy the file at start; refuse a backwards time; discard late replies; refuse to start on a port in use | Spec edge cases, T-INT-EDGE | Test lead | 2026-12-01 |
| CHK033 | **A.** Console and pipeline output carry the overall result, report path and pack identifiers only | FR-034, T-SEC-PIPELINE-OUT | Security lead | 2026-12-01 |
| CHK037 | Story 3 scenario 3 is "not checked" until the catalogue owner settles S1, before F-017 reaches G3 | Story 3 scenario 3, S1 | Architect (catalogue owner) | 2026-12-01 |
| CHK038 | The product owner names the owner of sandbox play before F-036 reaches G3 (O3) | O3 | Product owner | 2026-12-01 |
| CHK040 | **A.** SC-008 passes when all six fields are correct for all three sampled files | SC-008, manual check | Test lead | 2026-12-01 |
| CHK009 | No action here: the approval tooling fills the spec's status lines | — | Approval tooling | 2026-12-01 |
| CHK011 | The retail-side glossary terms are accepted; the glossary is human-owned, so a person adds them before G5 | P-07, `checklists/open-items.md` | Glossary term owners; a person to edit the glossary | Before G5 |

Carried open from the spec, not for G3: **O3** (before F-036 reaches G3) and **S1** (before F-017 reaches G3). The cross-feature gap for F-008 (request identifier and door in `access.denied`) is recorded for F-008's plan (A-04).

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| Scenario engine process with control API | FR-001, FR-004 (step trigger by presenter), FR-030 (ready at start) | CLI only: cannot be "ready" from the start command or take presenter triggers from another terminal |
| Scenario validator | FR-003, SC-007 | Rely on targets to reject: breaks "refused before any event plays" |
| Event catalogue and target map | FR-001, FR-011, FR-035 | Hard-coded switch per event: same content, harder to extend |
| Intake registry (shared) | FR-011, Q2 | Per-mock endpoints: every feature invents its own |
| Simulated clock (shared) | FR-005, SIM-RT-08 | Process clock fake: breaks run isolation |
| Expectation checker registry | FR-013, SIM 7.3 kinds owned by later features | Fixed checkers: unknown kinds could not be `not-checked` |
| User-action registry | FR-009, FR-035 | — (one line per action) |
| Test-only target | FR-011, SC-001 | None; required by Q2 |
| Probe, door registry, classifier, canary and SIEM checks | FR-023 to FR-025 | — (each is one requirement) |
| Test-only doors | Story 2 tests while no door exists | None |
| Direct-call proxy | FR-026 to FR-029 | Dev Proxy: fronts real services; not needed |
| Simulation settings file | FR-017, FR-026, FR-029 | Environment variables: harder to validate and read |
| Pack step `simulation-cast.ts` | FR-032 | Hand-written fixtures: forbidden (SYN-SEED-01, P-01) |
| `js-yaml` | FR-002, SIM-RT-02 | Hand-written YAML reader: harder to maintain |
| **Not added**: a government service | FR-019 to FR-022 are met by event rules into the target mocks | — |

## Developer and run commands (exact)

| Task | Command | Result |
|---|---|---|
| Install | `npm ci` | Installs pinned packages, including `js-yaml` 4.3.2 |
| Generate pack with F-043 additions | `npm run generate` then `npm run validate` | Pack 1.1.0 and `generated/simulation/` |
| Start everything | `npm run start:local` | Prints one `local-start: part=<name> result=ready|failure` line per part and `local-start: elapsed-seconds=<n>`; exits 1 if any part fails |
| Play one scenario | `npm run scenario -- --scenario samples/mail-send --timing fast --profile test-only-target` | Exit 0 only on `pass`; report path printed |
| Play all samples (pipeline gate) | `npm run scenario:samples -- --profile test-only-target` | Exit 1 on any `fail` or `incomplete` |
| Step through a scenario | `npm run scenario -- --scenario samples/calendar-invite --timing step` | Press Enter to play each step |
| Environment mode (refusal check) | `npm run scenario -- --scenario samples/mail-send --environment sandbox` | Refused, `environment_mode_refused`; `--environment` defaults to `simulated` |
| Run the probe on its own | `npm run probe -- --profile test-only-target` | Probe report path and overall result |
| Reference week (opt-in) | `npm run scenario:reference-week` | Elapsed real minutes and pass if 27–33 (P-04) |
| Quality gate | `npm run build`, `npm test`, `npm run lint`, `npm run type-check` | All pass |
| Scans | `npm test` (includes `tests/security/`), `python3 governance/scripts/check_residency.py`, `python3 governance/scripts/check_graph_scopes.py` | All pass |

New `package.json` scripts (`scenario`, `scenario:samples`, `scenario:reference-week`, `probe`) are added by the implementation. A proposed pipeline job `pipeline/proposed/simulate-mocks.yml` runs `npm run scenario:samples -- --profile test-only-target` for a person to install.

## Requirement-to-design map

| FR / NFR / SC | Plan section / component | Verification (D05 / D07) |
|---|---|---|
| FR-001 | `event-catalogue.ts`, `run-controller.ts`, `event-player.ts` | T-UNIT-EVT, SC-001 samples |
| FR-002 | `scenario-file.ts`, `contracts/scenario.schema.json`, `tests/scenarios/samples/` | T-CON-SCN, SC-008 review |
| FR-003 | `scenario-validator.ts` | T-UNIT-VAL (one case per `RefusalRule`) |
| FR-004 | `timing.ts`, engine API `timingMode` | T-UNIT-TIM, T-INT-STEP |
| FR-005 | `scenario-time.ts`, `simulated-clock.ts`, clock endpoint | T-UNIT-TIME (DST week, weekend T, `+Nw`), T-CON-CLK |
| FR-006 | `target-map.ts` `tick` route | T-INT-TOT tick sample; T-INT-TARGET-REPLY (unknown job → `target-not-present`) |
| FR-007 | `fault.set` → F-002 fault op or proxy fault | T-INT-FAULT (five modes; cleared at end and reset) |
| FR-008 | `identity.change` intake contract; joiner user `PERSON-003` starts `accountState: inactive` | T-INT-TOT sample |
| FR-009 | `user-actions.ts`, persona credentials; `pam.request` actions | T-INT-USER (persona recorded), T-INT-TOT pam samples |
| FR-010 | `event-player.ts` resolves pack items; `EngineEventItem.content` | T-UNIT-CONTENT (marking unchanged) |
| FR-011 | intake registry; `501` → `target-not-present`; `422 event_refused` → `target-refused`; error or no answer → `target-error`; test-only target | T-INT-TNP, T-INT-TARGET-REPLY, SC-001 |
| FR-012 | `run-log.ts`, `x-request-id` | T-INT-LOG (same ID in both logs; no address) |
| FR-013 | `run-report.ts`, `expectation-checkers.ts` | T-UNIT-RES (result rule), T-CON-RPT |
| FR-014 | `timing.ts` stable order | T-INT-REPEAT |
| FR-015 | reset endpoint; per-run mock runs; proxy fault keyed by run (`x-scenario-run-id`) | T-INT-RESET, T-INT-TWO-RUNS (TM-15), T-INT-EDGE |
| FR-016 | `origin` in request log; control view | T-CON-ORIGIN (no mark in Microsoft-copy reply) |
| FR-017 | `environment-guard.ts` | T-SEC-ENV (sandbox, live refused; nothing contacted) |
| FR-018 | `cli.ts` exit codes; proposed pipeline job | T-INT-CLI-EXIT |
| FR-019 | `government-side.ts`, government events | T-UNIT-GOV, samples |
| FR-020 | `directory.change`, `policy.publish` definitions | samples |
| FR-021 | `lodge-submission` action → SYS-023; lodging by hand is F-037's requirement and test (CHK026), a person calling the portal mock's own `POST /gov/submissions` (F-037, Q1); the hub has no lodging route | T-INT-TNP (until F-037); hand lodging tested by F-037 |
| FR-022 | `non-government-sender`, domain rule | T-UNIT-VAL |
| FR-023 | `probe.ts`, `door-registry.ts`, `attempt-classifier.ts` (classification table in `data-model.md`) | T-UNIT-CLS, T-INT-PROBE (28 attempts: 24 reads, 4 webhook deliveries) |
| FR-024 | probe result rule; `canary-check.ts`; `siem-matcher.ts` (24 read-door attempts; webhook door not matched) | T-UNIT-PRB-RULE, T-INT-PROBE, T-SEC-CANARY |
| FR-025 | `probe-report.ts`; run report shows result and ID only | T-CON-PRB |
| FR-026 | `proxy-server.ts`, `proxy-faults.ts` | T-INT-PROXY (each fault; pass-through unchanged) |
| FR-027 | `proxy-settings.ts` | T-SEC-PROXY-LIST |
| FR-028 | `proxy-log.ts` | T-SEC-PROXY-LOG |
| FR-029 | loopback check; `mocks/` dependency rule | T-SEC-PROXY-START; dependency-cruiser |
| FR-030 | `scripts/start-local.ts` | T-INT-START, T-INT-START-FAIL |
| FR-031 | synthetic pack only; settings hold no credential | T-SEC-SYN |
| FR-032 | `data/synthetic/simulation-cast.ts` | T-UNIT-CAST (deterministic, counts, answer key) |
| FR-033 | `tests/scenarios/samples/` (14 files) | T-INT-SAMPLES (count by type) |
| FR-034 | restricted-content guard in `run-log.ts`, `run-report.ts`, `probe-report.ts`, `proxy-log.ts`; `cli.ts` prints result, report path and pack identifiers only | T-SEC-CANARY, T-SEC-RESTRICTED, T-SEC-PIPELINE-OUT |
| FR-035 | actions table in `event-catalogue.ts` | T-UNIT-VAL (`mail.reply` refused; reply accepted) |
| NFR-001 | `timing.ts` | NV-01 in `nfr-verification-plan.md` |
| NFR-002 | `start-local.ts` | NV-02 |
| NFR-003 | reset | NV-03 |
| NFR-004 | `timing.ts` | NV-04 |
| NFR-005 | report and probe labels | NV-05 |
| NFR-006 | `mocks/` placement, loopback, mock-only credentials | NV-06 |
| NFR-007 | `scenario-file.ts` size cap; `scenario-validator.ts` counts; control token, rate limit and body limits in the engine, proxy and intake | T-CON-LIMITS-FILE, T-SEC-TOKEN, T-CON-LIMITS |
| SC-001 | samples × test-only target and `local` profile | T-INT-SAMPLES |
| SC-002 | reference week | NV-01 |
| SC-003 | repeat run | T-INT-REPEAT |
| SC-004 | probe report structure and rule | T-INT-PROBE, T-SEC-CANARY |
| SC-005 | proxy | T-INT-PROXY, T-SEC-PROXY-LIST |
| SC-006 | start | NV-02 |
| SC-007 | validator over every file in `tests/scenarios/` | T-INT-ALL-FILES |
| SC-008 | sample review by a business analyst | Manual check at G5 (`test-strategy.md`) |

## Complexity Tracking

No constitution exception. Two public-interface or dependency changes need G3 change requests, both raised in `change-requests.md`: CR-F043-01 for ADR-001 (PD-09, `js-yaml` 4.3.2, MIT) and CR-F043-02 for ADR-002 (PD-12, mock-control 1.1.0).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, amended at plan feedback 1 (re-approved at G3) | `cd55dda472ea` |
| `specs/043-scenario-engine-and-simulation/review/plan-feedback-1.md` | Plan feedback 1, 2026-12-01 | `0a0337458382` |
| `specs/043-scenario-engine-and-simulation/clarifications-pending.md` | After plan feedback 1 | `bd256c4432bc` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1 to 6 | `11ac1faacfb9` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `specs/002-connector-framework-and-mock/plan.md` | F-002 | `03b84aa6cf4f` |
| `specs/002-connector-framework-and-mock/data-model.md` | F-002 | `9a238cc8e872` |
| `specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml` | 1.0.0 | `1f87cc543ed0` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 | `6b43422e2c4f` |
| `specs/003-synthetic-data-pack-and/data-model.md` | F-003 | `c730af6cf84c` |
| `specs/003-synthetic-data-pack-and/contracts/synthetic-pack.schema.json` | F-003 | `36674717e980` |
| `mocks/shared/mock-control-server.ts` | As merged (F-002) | `b97b249ead10` |
| `mocks/shared/run-manager.ts` | As merged (F-002) | `25551696a7ad` |
| `mocks/shared/persona.ts` | As merged (F-002) | `9531d56b9316` |
| `scripts/start-local.ts` | As merged | `58354993d616` |
| `data/synthetic/types.ts` | As merged (F-003) | `cf00631e52bf` |
| `data/synthetic/persons/cast.json` | As merged (F-003) | `ec3a3bbcc567` |
| `package.json` | As on branch | `ba49df9f2c24` |
| `package-lock.json` | As on branch | `325c79d6dd71` |
| `features.yml` | Backlog, 1 Dec 2026 | `9dd2af7a712e` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |
