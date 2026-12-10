# Implementation Plan: Public Feeds and Consultation Portal Connectors

**Branch**: `sdd/F-037` | **Date**: 2026-12-08 | **Spec**: [spec.md](./spec.md) (G2 approved 2026-12-05 at `a241ec10b892`; unchanged by this plan, see `checklists/spec-changes.md`)

**Input**: Feature specification from `specs/037-public-feeds-and-consultation/spec.md`. Depends on: none listed. Consumes merged work of F-002, F-003, F-043 and F-048 (A-01).

**Labels**: **Source** (baseline or approved artefact, with ID), **Decision** (a person's, with owner and date), **Proposal** (this plan's, for a person to confirm; approving G3 confirms the ones marked so), **Assumption**, **Observed** (checked in this checkout on 2026-12-08). Every choice is a named decision `DEC-F037-nn` with an owner and a gate ("Decisions and waivers"); none undecided is marked satisfied.

## Summary

**Source**: FR-001 to FR-027, NFR-001 to NFR-004; CON-15, CON-16; SIM v1.5 §5.4, §5.5. F-037 adds:

1. **CON-15** (`PublicFeedsPort`) and **CON-16** (`ConsultationPortalPort`) in one new shared module `connectors/public-sources/`, on F-002's framework. They are read only, act as their own service identity, take a caller-held read position (ADR-F037-03), read only approved sources, send only `public` values, offer `simulated` and `live` modes (live refused here; no sandbox exists), and lose or double no item.
2. **Two mocks**, each with its own loopback listener, request log, status view and fault behaviour (ADR-F037-01): the feeds mock `mocks/sys-013-public-feeds/` (`/directory`, `/policy`, SIM 5.4, port 3448) and the portal mock `mocks/sys-023-consultation-portal/` (`/gov`, SIM 5.5, port 3449). Both have engine intake (F-043), which accepts simulation-cast people only through an explicit mapping. Two fixed service personas (ADR-F037-02). The engine gives the connector's identity a credential on its own run, so what it plays can be read (ADR-F037-05).
3. **Pack additions** by F-003's generator: four new item kinds (`directory-change`, `policy-item`, `consultation`, `submission`), their answer-key entries (written first), identifiers `PACK-ITEM-7nnnnn` (data-model §2), fixed templates, pack `2.18.0` → **`2.19.0`** (T002: the base moved after this plan was written), and all seeds re-derived.
4. **One settings file** `infra/profiles/proposed/public-sources.simulation.json` (mode, approved source list, address, location).
5. **Additive changes to merged features** by change request: two fixed personas (F-002, CR-F037-01), four probe sub-doors (F-043, CR-F037-02), three sample scenarios and the test that names their items (F-043, CR-F037-03), two start parts and ports (F-013, CR-F037-04), new kinds in F-003's pack (CR-F037-05) and the engine's credential grant (F-043, CR-F037-06).

Nothing is written to the hub, and no BFF route, screen, Graph scope, package, store, region or charge is added.

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json` `engines` and devDependencies).

**Primary Dependencies**: existing pins only: tsx 4.20.6, Vitest 4.0.15, ESLint 9.39.1, typescript-eslint 8.48.0, Prettier 3.7.4, dependency-cruiser 18.9.0, `@types/node` 24.10.1; runtime `yaml` 2.8.0, `ajv` 8.17.1, `ajv-formats` 3.0.1. `node:http` and `node:https`; no SDK. **F-037 adds no package.**

**Storage**: none in the hub. Mock run state in memory, per run (F-002). No queue, cache or copy. The read position is held by the caller.

**Testing**: Vitest unit, contract, integration and security suites under `tests/`; contract tests validate every mock reply against the contract; the five fault modes per mock; fake timers for waits above 2 s; the start path (`startLocalSuite`) for start, access, scenario and probe tests; the ring-fence probe. Detail: `test-strategy.md`.

**Target Platform**: developer workstation and CI runner (simulated mode). No sandbox exists for SYS-013 or SYS-023 (SIM-SBX-03).

**Project Type**: shared connector library, two test-only mocks with their own loopback listeners, build-time generator extension.

**Performance Goals**: both mocks ready within 5 minutes of the one start command (SIM-MCK-14, marked **[Proposed]** in SIM v1.5). No other performance target; request-limit headroom moves to F-036 (A-05; owner rule of 7 Dec, WVR-PERF-01).

**Constraints**: synthetic data only; service identity, read only; only `public` values sent; approved sources only; live refused; no sandbox; per-try limit 5,000 ms (below the 10 s slow mode); whole-call budget 45,000 ms.

**Scale/Scope**: seed minimums of `data-model.md` §4 (about 55 feed items and 2 submissions plus 4 fault fixtures); 26 seed files re-derived (**Observed**: 26 files in `data/synthetic/seeds/`).

**Commands** (all existing, **Observed** in `package.json`; F-037 adds none):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (all suites) | `npm test` |
| Generate pack, seeds, answer key | `npm run generate` |
| Validate pack | `npm run validate` |
| Start all mocks | `npm run start:local` |
| Scenario samples | `npm run scenario:samples` |
| Ring-fence probe | `npm run probe` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check | `python3 governance/scripts/check_graph_scopes.py` |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` 1.4.0, mapped to its control in `governance/gates/gate-catalogue.yaml` 2.7.0 and to its evidence. "No catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 checked at G4 |
| P2 Readable by the pair | GTE-READ-01 | One module per concern; glossary-style names from SIM 5.4/5.5; rule ids PF-01 to PF-10 and PP-01 to PP-09 in code and tests; one limits file | Project Structure; mock specifications | PASS at plan; confirmed at G5 |
| P3 Simplest approved solution; reuse | No catalogue control | **Reused**: F-002 run manager and issued credentials (`findRunByCredential`, the records mock pattern), fault mode setting, seed loader, rebasing, `ConnectorResult`, retry, breaker, limiter, class filter, `selectConnectorMode`; F-003 generator and safety checks; F-008 `ConnectorAnswerKeyEntry`; F-043 intake registry, event catalogue, door registry pattern (F-017 sub-doors); F-017's caller-held state pattern. **Not reused, with reason (research R-01)**: the shared backend router, request log and fault reply helper. **Defined for the first time**: `DirectoryChangeKind`, `SubmissionStatus`, feed modes, `ReadPosition`, rule ids PF/PP, four pack kinds, the public-sources settings schema | "Simplicity check"; research R-01 to R-14 | PASS (reviewed by E06) |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | Background connector (Catalogue `pattern: connector`); no browser or BFF route; no direct call | "Integration decisions"; architecture §15 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | Two OpenAPI files, the ports contract, two JSON schemas written before code | `contracts/` | **Parse PASS, lint NOT RUN**. **Observed** (2026-12-08, after plan feedback 2; temporary Vitest check, since removed): both OpenAPI files parse with `yaml`, their references resolve and schemas load with `ajv`; both JSON schemas compile; the seed schema accepts a good record of every kind and refuses an added field; the repository's data-class, error-body, security and idempotency rules were checked by that script. Spectral itself did not run (`npx` needs an approval this session cannot give). Command for a person, before approving G3: `npx --yes @stoplight/spectral-cli@6.17.1 lint "specs/037-public-feeds-and-consultation/contracts/*.openapi.yaml" --ruleset .spectral.yaml`; CI runs the same version |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-03, GTE-SEC-04, GTE-INT-05 | **Service identity uses listed**: CON-15 as `MOCK-FEEDS-SERVICE-PERSONA` (live: managed identity, not built) reads the three feeds only; CON-16 as `MOCK-PORTAL-SERVICE-PERSONA` reads receipts only. Both because public data is read on a schedule with no user (SIM 3.2, SIM-CON-06, NFR-SEC-A11). Neither identity reads or writes a hub record. User tokens are refused by the mocks' reads (PF-01, PP-01); the CON-16 identity is refused when it lodges (PP-02). No secret in code; no Graph scope | ADR-F037-02; `threat-model.md` S-01 to S-03; T-ACC-01, T-LDG-01 | PASS for simulated scope. **Condition**: live identity designed, not built (RR-01) |
| P7 One access rule on every surface | GTE-RF-01 | Each item has one scope and sensitivity and one viewer; mocks fail closed (missing values fail the seed schema; any other caller refused); four probe sub-doors | `ring-fencing-residency.md`; T-ACC-01, T-RFP-01 | **Condition**: simulated early warning only (CF-21); catalogue control `not_built` |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | Work details of invented officials only; no score, opinion or match; no AI at run or build time | `privacy-assessment.md` | PASS for G3 evidence; compliance owner decides |
| P9 Data stays in Australia | GTE-RES-01 | Connectors and mocks local now, Australia when hosted; a source not recorded in Australia cannot be enabled | "Processing location"; T-LOC-01 | **Condition**: real public sources' location unknown (RF-F037-01, before live) |
| P10 Test first, synthetic data, served when started | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails before its code; seeds generator-built; both mocks served by `npm run start:local` and reached through it (T-STR-01, T-ACC-01, T-LDG-03, T-ENG-04); probe runs the new sub-doors (T-RFP-01) | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job `not_built` |
| P11 Resilience and clear failure | No catalogue control | Each item exactly once or a plain failure; position unchanged on failure; breaker; no partial page | "Performance and reliability"; ADR-F037-03 | PASS |
| P12 Performance within budget | GTE-PERF-01 | 5-minute start (T-STR-01); limiter unit test; headroom F-036 | `nfr-verification-plan.md` | **Condition**: headroom is F-036's (owner rule, 7 Dec) |
| P13 Accessibility | GTE-A11Y-01 | No user interface | — | NOT APPLICABLE: F-037 adds no screen (F-044, F-045, F-047 do) |
| P14 Cost is a design input | GTE-COST-01 | Zero run cost; no licence | `cost-model.md` | PASS |
| P15 Approved technology only | GTE-ARCH-04 | No new package or service | Technical Context | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Sources, addresses, mode and location are settings; scopes are F-002's placeholders (A-02) | data-model §7 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` §15: context, containers, boundaries, seven sequences with failure paths | architecture §15 | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | CON-15, CON-16 and both mocks, mocks first; live refused; mocks never deployed; certification left for a person | connector and mock specifications | PASS for simulated scope; two modes only because no sandbox exists (SIM-SBX-03, IA-19 note) |
| P19 Nothing leaves on its own | GTE-INT-04 | No lodge operation; portal refuses the hub identity; full-run log shows no hub write | T-OPS-01, T-LDG-01, T-LDG-03 | PASS (simulated); catalogue control `not_built` |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | Nothing stored; items go to the caller; F-044/F-045 create hub records through a person | data-model intro | PASS |
| P21 A screen is built when it is seen | No catalogue control | F-037 adds and changes no screen, so there is no design reference, picture or state to compare | — | NOT APPLICABLE: no screen (F-044, F-045, F-047 add them) |

**Catalogue controls not in the table**: GTE-AGT-01 and GTE-AGT-02 are agent controls that no product principle cites; no agent, model or server is added, and no human-owned file is written.

**Post-design re-check**: no breach found; no waiver needed (no F13). Five rows are conditions, not passes: P5 (Spectral lint not run), P6 (live identity), P7 (simulated early warning), P9 (real source location) and P12 (headroom at F-036). The two G2 conditions on this gate (OI-02, OI-04) are open ("Decisions and waivers").

## Cross-feature dependencies

`features.yml` lists none for F-037 ("Depends on: none"). It consumes merged features (A-01):

**F-002 Connector framework and mock framework** (merged). Consumed: `connectors/shared/` (`ConnectorResult`, `SharedErrorCategory`, `retryConnectorCall`, `withTimeout`, `parseRetryAfter`, `CircuitBreaker`, `createRequestContext`, `createPayloadFreeDiagnostic`, `filterDataClassFields`, `selectConnectorMode`, `createTargetRateLimiter`, `loadOpenApiContract`) and `mocks/shared/` (`MockRunManager` with `findRunByCredential` and `issueFixedPersonaCredential`, `FaultMode`, seed loader, `seed-rebase`, `filterByPermittedViewers`, `EngineIntakeRegistry`). **Needed and missing**: fixed personas for the two connectors → CR-F037-01 (additive).

**F-003 / F-048 Synthetic data pack and Local pack** (merged). Consumed: generator, `deriveMockSeed` routing (`seed-routing.json`), safety checks, screened cast (`cast-plan.json`: 40 government people, with organisation, unit, position and acting flag, **Observed**), organisations, rebasing. **Extended here**: four item kinds (CR-F037-05 for the `PackItem.kind` union in `data/synthetic/types.ts`), templates, answer-key entries, pack 2.19.0. **Observed gap, not fixed here**: F-003's published `synthetic-pack.schema.json` `kind` enum lists 9 kinds while the pack holds 26; reported in `review/replanning-items.md` for F-003's owner.

**F-008 Audit, labels and monitoring** (merged). Consumed: `ConnectorAnswerKeyEntry` shape.

**F-043 Scenario engine** (merged). Consumed: event catalogue routing (`directory.change`, `policy.publish` → SYS-013; `lodge-submission` → SYS-023, **Observed**), `EngineEvent`, intake registry, door registry, the simulation cast. **Extended**: four probe sub-doors (CR-F037-02), the item references in the three samples and in `government-side.test.ts` (CR-F037-03), and the engine's credential grant on its own runs (CR-F037-06, ADR-F037-05). Run isolation (F-043 FR-015) is unchanged. **Not changed** (plan feedback 2, B5): F-043's four contracts and schemas, its validator and its run log; the new items use the `PACK-ITEM-` form they already accept.

**Reviewer note** (for the approver): plan feedback 2 says "leave F-043 unchanged" and also asks for CR-F037-03 to be rewritten to the new identifiers. The plan reads this as: no F-043 contract, schema or engine rule changes for B5. CR-F037-03 still edits four F-043-owned files (three sample YAML files and `government-side.test.ts`), item references and the one local-profile case only, because FR-021 and US4-16 need the samples to name items the mocks can serve and `samples.test.ts` fixes the sample count at 14. `samples.test.ts` and `scenario-engine-repeat.test.ts` are not edited. CR-F037-02 and CR-F037-06 are as they were.

**F-005 Record store** (merged). Consumed read-only: the records seed's verified government people (45 with a `gov-sim.example` address, **Observed**), to choose the contradiction and not-in-hub people (DEC-F037-05). No runtime call.

**F-004 / F-009 identity seed reviews** (merged). The pack bump changes `sys-001.json`, which `seed-review-check.ts` accepts only with a person's review record: `GEN-025` and `GEN-009-R15` (DEC-F037-11; the plan named `GEN-017` and `GEN-009-R7`, which F-051 and earlier features have since used).

**Consumers that will build on this** (not dependencies): F-044 (contact updates) and F-045 (policy watch) call `PublicFeedsPort`; F-047 shows both connectors' health; F-012 runs their jobs; F-036 measures headroom. **F-045 note (OI-02)**: by Decision Q1, F-045 reads consultations through CON-15, not CON-16, until its `features.yml` description is changed.

**New shared modules named for later features**: `connectors/public-sources/` (the only way to reach SYS-013 and SYS-023), `mocks/sys-013-public-feeds/`, `mocks/sys-023-consultation-portal/`, `infra/profiles/proposed/public-sources.simulation.json`.

## Project Structure

### Documentation (this feature)

```text
specs/037-public-feeds-and-consultation/
├── plan.md                         # this file
├── research.md                     # Phase 0 (R-01 to R-14)
├── data-model.md                   # Phase 1
├── quickstart.md                   # Phase 1
├── contracts/
│   ├── public-feeds-mock.openapi.yaml          # SIM 5.4; CON-15 and the feeds mock read it
│   ├── consultation-portal-mock.openapi.yaml   # SIM 5.5; CON-16 and the portal mock read it
│   ├── public-sources-ports.md                 # in-process ports 1.0.0
│   ├── public-sources-seed.schema.json         # profile of F-003 mock-seed schema
│   └── public-sources-settings.schema.json     # the settings file
├── architecture/ADR-F037-01..05-*.md
├── connector-specifications/CON-15.md, CON-16.md   # D11
├── mock-specifications/feeds-mock.md, portal-mock.md  # D15
├── threat-model.md (D04)  privacy-assessment.md (D12)  ring-fencing-residency.md (D14)
├── nfr-verification-plan.md (D05)  test-strategy.md (D07)  cost-model.md (D13)
├── checklists/spec-changes.md      # none at this stage
└── review/replanning-items.md, impact.md   # asks for other owners; what a change affects
```

### Source Code (repository root)

```text
connectors/public-sources/            # NEW, CON-15 and CON-16 (production code)
  ├── SPEC.md                         # pointer to connector-specifications/
  ├── port.ts                         # contracts/public-sources-ports.md
  ├── settings.ts                     # reads and checks public-sources.*.json; mode, approved list, location
  ├── limits.ts                       # research R-08 values, one place
  ├── http-client.ts                  # node:http(s), loopback rule, x-request-id, 1 MiB ceiling, contract check
  ├── read-position.ts                # ADR-F037-03
  ├── reply-checks.ts                 # per-item validation, duplicates, rejected
  ├── mapping.ts                      # the one mapping file (data-model §9)
  ├── public-feeds-connector.ts       # CON-15
  ├── consultation-portal-connector.ts# CON-16
  └── index.ts                        # factories: the only place the mode is read
mocks/
  ├── sys-013-public-feeds/           # NEW, test-only: server, routes, state, faults, feeds-engine-intake, description
  └── sys-023-consultation-portal/    # NEW, test-only: server, routes, state, faults, portal-engine-intake, description
mocks/shared/persona.ts               # F-002; two fixed personas (CR-F037-01)
mocks/scenario-engine/local-environment.ts  # F-043; makes the two mocks and registers their intakes (CR-F037-06)
mocks/scenario-engine/run-controller.ts     # F-043; credential grant and connectorAccess() (CR-F037-06)
mocks/ring-fence-probe/door-registry.ts, probe.ts  # F-043; four sub-doors (CR-F037-02)
tests/scenarios/samples/{directory-change,policy-publish,user-action}.yaml  # F-043; item references (CR-F037-03)
tests/integration/government-side.test.ts   # F-043; new item ids and the local lodge step (CR-F037-03)
scripts/local-system/system-definition.ts   # F-013; two start parts and ports replace mock-SYS-013/023 (CR-F037-04)
scripts/local-system/served-contracts.ts    # F-013; the two mock contracts listed as excluded (CR-F037-04)
infra/profiles/proposed/public-sources.simulation.json  # NEW setting
data/synthetic/                       # F-003; public-sources-items.ts, public-sources-answer-key.ts, types.ts (CR-F037-05),
                                      #   content/public-sources-templates.json, config/pack.json 2.19.0, seeds re-derived
tests/{unit,contract,integration,security}/   # F-037 suites (test-strategy.md)
```

**Structure decision**: extend F-002, F-003 and F-043. Connector and mock in separate folders (FR-022, SIM-CON-10); product code never imports `mocks/` and nothing imports the answer key (dependency-cruiser rules, T-SEC-01, T-KEY-03). One connector module for both connectors because they share settings, limits, HTTP client and refusals; each has its own port, factory and specification.

## Requirement-to-design map

| Requirement | Plan section / component | Verification |
|---|---|---|
| FR-001 | `public-feeds-connector.ts` `readDirectoryChanges`; `read-position.ts`; PF-02 | T-DIR-01, T-DIR-02, T-ENG-01, T-FLT-01, T-FLT-05 |
| FR-002 | `readPolicyItems`; PF-03 | T-POL-01, T-ENG-02 |
| FR-003 | `readOpenConsultations`; PF-04; paper reference | T-CNS-01, T-CNS-02, T-ENG-02 |
| FR-004 | no match or decision in connector; feed modes (DEC-F037-05) | T-DIR-05, T-DIR-06 |
| FR-005 | `consultation-portal-connector.ts` `readSubmissionReceipt` | T-RCP-01, T-RCP-02, T-LDG-02, T-ENG-03 |
| FR-006 | no lodge op; PP-02 | T-OPS-01, T-LDG-01, T-LDG-03 |
| FR-007 | ports read only | T-OPS-01, T-DIR-03, T-POL-02 |
| FR-008 | `settings.ts` approved list; refusal order step 2 | T-SRC-01 |
| FR-009 | service personas (ADR-F037-02); credential source | T-ACC-01, T-SHR-01 |
| FR-010 | outbound fields (data-model §8); F-002 class filter; DEC-F037-16 | T-DCF-01, T-PRIV-01 |
| FR-011 | `health()`, `capabilities()`; shared categories | T-SHR-01 |
| FR-012 | `limits.ts`; retry, timeout, whole-call budget, breaker | T-FLT-01, T-FLT-04, T-FLT-05, T-FLT-06, T-FLT-07 |
| FR-013 | `read-position.ts`; no position on failure | T-POS-01, T-POS-02, T-FLT-01, T-FLT-05 |
| FR-014 | `index.ts` mode; `sandbox` refused; address setting | T-MODE-01, T-MODE-02, T-ADDR-01 |
| FR-015 | `reply-checks.ts` duplicates | T-FLT-02 |
| FR-016 | `reply-checks.ts` rejected | T-FLT-03 |
| FR-017 | no partial page on failure | T-FLT-01, T-FLT-04, T-FLT-05 |
| FR-018 | location check; request id | T-LOC-01, T-RID-01 |
| FR-019 | CON-15.md, CON-16.md; contracts; tests | T-CTR-00, T-CTR-01, T-MAP-01, review E12 |
| FR-020 | feeds mock PF-01..10; portal mock PP-01..09 | T-DIR-*, T-CNS-*, T-LDG-*, T-FLT-* |
| FR-021 | intake (`feeds-engine-intake.ts`, `portal-engine-intake.ts`) with cast mappings; engine credential grant; samples; item identifiers F-043 accepts | T-ENG-01 to T-ENG-05 |
| FR-022 | SIM-MCK rules in each mock's own listener, log and status view; descriptions; start parts | T-STR-01, T-CTR-01, T-MCK-01, T-MCK-02, T-SEC-01, T-OFF-01 |
| FR-023 | issued credentials only; `permittedViewers`; PF-01, PP-01 | T-ACC-01, T-RFP-01 |
| FR-024 | generator `public-sources-items.ts`; data-model §4 | T-SEED-07, T-CNS-02 |
| FR-025 | access fields; rebasing; pack version; forms; identifier range | T-SEED-01 to T-SEED-05, T-SEED-09 |
| FR-026 | `public-sources-answer-key.ts` | T-KEY-01 to T-KEY-03 |
| FR-027 | templates; screened cast; pack 2.19.0; re-derivation | T-SEED-06, T-SEED-08 |
| NFR-001 | mode refusals; inventory | T-MODE-01, T-SEC-01 |
| NFR-002 | connector spec §10; mock description | T-MCK-02, review |
| NFR-003 | loopback; location setting | T-LOC-01, `check_residency.py` |
| NFR-004 | deterministic generator | T-SEED-06 |
| SC-001 to SC-008 | as `test-strategy.md` "Success criteria to tests" | same |

## Architecture views

Context, containers, trust boundaries B1 to B4, seven flows and their text sequences (each with its failure path), processing locations and rollback: `docs/architecture/architecture.md` §15 "F-037 public feeds and consultation portal connectors".

## Integration decisions

**Source**: IA-01 matrix (`integration-architecture-standard.md` 2.7.0); Catalogue SYS-013 and SYS-023 (`pattern: "connector"`, `acts_as: "service"`, `sandbox: "none"`).

| Touchpoint | Target | Connector | Pattern | IA-01 row that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Directory changes | SYS-013 | CON-15 | Connector, called by a background job (no browser) | "needs … application-only permission" (service identity) → not a direct call | Built in F-037 (`mocks/sys-013-public-feeds`) | None (SIM-SBX-03) | `public-feeds-mock.openapi.yaml` | S1, S6 |
| Policy items | SYS-013 | CON-15 | as above | as above | Built in F-037 | None | same | S2, S6 |
| Open consultations | SYS-013 | CON-15 (Decision Q1) | as above | as above | Built in F-037 | None | same | S3, S6 |
| Submission receipt | SYS-023 | CON-16 | as above | as above | Built in F-037 (`mocks/sys-023-consultation-portal`) | None | `consultation-portal-mock.openapi.yaml` | S4, S5 |

IA-11 (50 % headroom): no request limit is known for either target (A-05); a test-only limiter is built and headroom moves to F-036. IA-13: paging uses the target's time parameter with `limit` and `hasMore` (ADR-F037-03). IA-19: two modes, not three, because the Catalogue records `sandbox: none`.

### Direct calls (NFR-INT-06)

None. The web app calls no service in this feature.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Graph scopes**: none used or proposed (not Microsoft services).

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| CON-15, CON-16 | radar backend runtime (Node.js) | `public` sent; `public`, `general-personal`, `general` read | caller's process: workstation / CI now; UST Azure Australian region when hosted (F-011) | Yes |
| Feeds mock, portal mock | radar: mock services (simulation only) | synthetic | loopback, own listeners | Yes (no hub data) |
| Settings file | repository | `general` | repository | Yes |
| Pack generator, seeds, answer key | F-003 | synthetic | repository / workstation | Yes |
| Logs and diagnostics | F-002 payload-free | `general` (no item fields) | as the process | Yes |
| Real public sources (live, not in scope) | Catalogue: "n/a (public data is read; nothing is sent)" | `public` sent | unknown (OI-03) | Not recorded; refused until recorded Australia (RF-F037-01) |

No AI model and no build-time writer is used (Decision Q5).

## Access design

**Source**: FR-009, FR-023, FR-025; FS-ACC-03; Decision Q2; A-06.

- **Token**: each mock accepts only a credential issued on a run of its own seed (`findRunByCredential`); anything else is 401. The shared mock-control router is unchanged.
- **One viewer per item**: every seed item names only the reading connector's service persona. A mock refuses every other persona of a run with 403 before reading any item (PF-01, PP-01). Fails closed: an item missing scope, sensitivity, responsible person or viewer fails the seed schema, and the start fails.
- **One scope per item**: public items `network`, `general`, with the Network scope's data steward as responsible person (DEC-F037-17); submissions take the lodger's scope.
- **Writes**: over HTTP only a seeded hub user may lodge. Through the engine intake one named cast person lodges as a mapped seeded user. Every fixed persona, the CON-16 identity included, is refused and logged (PP-02).
- **Engine runs**: the engine grants the connector's identity a credential on its own run, valid for that run only and never logged (ADR-F037-05).
- **Test controls**: feed mode, submission status and status view only for `MOCK-TEST-PERSONA` (PF-08, PP-07).
- **Probe**: four sub-doors under `connector-endpoints`, tried as the service persona, the retail-side probe identity and a seeded hub user (CR-F037-02).
- **Hub records**: none are read or written. When F-044 or F-045 create a hub record from an item, they set its scope (Decision Q2).
- **Evidence**: early warning only (NFR-INT-11, CF-21).

Detail: `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| Another identity reads public items or receipts | Issued credentials only; one viewer per item; 401/403 | T-ACC-01, T-RFP-01 |
| The hub lodges at the portal | No lodge operation; portal refuses every persona that is not a seeded user, and logs | T-OPS-01, T-LDG-01, T-LDG-03 |
| A test or cast persona acts through the engine intake, or the grant leaks | Explicit mappings; one-run credential, never logged | T-ENG-01, T-ENG-03 |
| A person's name or a hub record is sent out | Fixed outbound fields; class filter; every received name recorded | T-DCF-01 |
| Names, emails or receipt ids leak into logs | Payload-free diagnostics; names-only mock log; receipt id redacted | T-PRIV-01, T-MCK-01 |
| The token is sent to another host | Address parsed; user information refused | T-SRC-01 |
| Items lost or doubled at a read boundary or in a fault | ADR-F037-03; no position on failure; duplicate and reject reports | T-POS-01 to T-POS-03, T-FLT-01 to T-FLT-07 |
| Live or sandbox enabled in simulation | `selectConnectorMode`; sandbox refused; location rule | T-MODE-01, T-MODE-02, T-LOC-01 |
| Feed text treated as instructions | Content is data | T-INJ-01 |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| SIM-MCK-14 (5-minute ready) | two small listeners in the start command's process; seeds small | T-STR-01 |
| FR-012 time limit | 5,000 ms per try (< 10 s slow mode); 45,000 ms for the whole call | T-FLT-04, T-FLT-07 |
| CF-07 limiter | 10 per second, test-only (A-05) | T-RATE-01; headroom F-036 |

| Dependency down | What still works | What the caller is told |
|---|---|---|
| Feeds mock throttling | retries after `Retry-After` ≤ 30,000 ms, within the budget | `throttled` with the wait; position unchanged |
| A page cannot advance | — | `bad_data` `no_progress`; position unchanged |
| Feeds or portal slow | nothing returned as complete | `timeout` |
| Feeds or portal down | breaker opens for 30,000 ms after 3 failed reads | `unavailable`; the next read from the old position returns the missed items once |
| A malformed item | the other items | item listed in `report.rejected` |
| Mocks not ready | — | `npm run start:local` exits unsuccessfully |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only; run cost is **0** (local and CI, synthetic data, no licence, no Azure resource, no AI). Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build; no run line. **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support**: health per connector; payload-free diagnostics with duration and retry count (CF-11); mock status views. Job alerting is F-012's.
- **Rollback**: revert the feature's merge commit. This removes both connectors, both mocks, the settings file, the two personas, the four sub-doors, the engine's credential grant, the generator extension and the start parts, and restores pack 2.18.0, its seeds and the F-043 samples in the same revert. The identity seed's earlier review records match the restored seed again. Nothing outside the repository changes. A partial rollback is not supported: seeds and code move together.

## Decisions and waivers

Owners are roles; under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner roles. A decision that needs a person's later action keeps an owner and a gate and is not marked satisfied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| Q1 to Q5, B4 dates, A-07 | Spec feedback 1 and 2 decisions; A-07 confirmed at G2 | Product owner | G2 (2026-12-05) | **Decided**, applied |
| G2 conditions | The whole sentence of `G2.yaml` `notes`: "Conditions carried to G3 (plan): OI-02 (SYS-023 purpose text and F-045 description change requests, product owner and catalogue owner) and OI-04 (receipt identifier class, catalogue owner and compliance owner) answered before the plan relies on them; until then the most restrictive reading applies." | Product owner; catalogue owner; compliance owner | **G3** | **Open**: both are conditions on this gate and neither is answered. The plan keeps the most restrictive reading of each and relies on neither answer (rows OI-02 and DEC-F037-16). The G3 pack puts both to the approver |
| ADR-F037-01 / DEC-F037-01 | Each mock has its own loopback listener (3448, 3449), accepts credentials issued on its run, keeps its own log and status view and implements the faults; shared router unchanged | Architect | G3 | Proposed (plan feedback 1, B1, B4) |
| ADR-F037-02 / DEC-F037-02 | Two fixed service personas; lodging only by seeded users or the engine | Architect; security lead | G3 | Proposed (CR-F037-01) |
| ADR-F037-03 / DEC-F037-03 | Caller-held `ReadPosition` with boundary identifiers; inclusive reads; paging 200; `no_progress` failure | Architect | G3 | Proposed |
| DEC-F037-04 | Directory feed holds change records; every government person has a `new_arrival`; six change kinds | Architect; test lead | G3 | Accepted as proposed (plan feedback 1); recorded by approving G3 |
| DEC-F037-05 | SIM 5.4 fault modes as a mock-own feed mode set only by `MOCK-TEST-PERSONA`; not-in-hub person chosen from pack government people not routed to SYS-006, else one added to the Local cast through name screening | Test lead | G3 (rule); T002 records the choice | Accepted as proposed (plan feedback 1) |
| DEC-F037-06 | Consultation rules; B4 offsets −243 / +21; policy items −60 / −20; closed consultation −120 / −30 | Test lead; product owner (P-01, P-06) | G3 | Accepted as proposed (plan feedback 1) |
| DEC-F037-07 | Lodging rules, `RCPT-` format, one receipt per `Idempotency-Key` (API-08), statuses (P-07) | Architect; product owner (P-07) | G3 | Accepted as proposed (plan feedback 1); the key moved from the request id to `Idempotency-Key` to meet API-08 |
| DEC-F037-08 | Limits: 5,000 ms per try, 2 retries, waits 1,000 and 2,000 ms ±20 %, whole call 45,000 ms, `Retry-After` ≤ 30,000 ms, breaker 3 / 30,000 ms, 10 per second (test-only), page 200, 1 MiB | Architect | G3 | Accepted (plan feedback 1); first wait corrected and budget value added as it asked |
| DEC-F037-09 | Settings file and schema; `not_allowed` for unapproved sources and disabled connectors; `sandbox` refused; address parsed, `http` only for host 127.0.0.1 in simulated mode, no user information; location exactly `Australia` | Architect | G3 | Proposed |
| DEC-F037-10 | Pack 2.19.0 (T002 re-read the base, 2.18.0, and took its minor + 1; the plan said 2.11.0) | Product owner (rule D4) | Before implement | Proposed |
| DEC-F037-11 | Version-only review records `GEN-025` (identity seed) and `GEN-009-R15` (change records; the plan said GEN-017 and GEN-009-R7, now taken) written by a person after re-derivation (human-owned `governance/approvals/`) | Product owner | Before G5 | **Open** (human action) |
| DEC-F037-12 | Engine intake on both mocks with explicit cast mappings (one official, one lodger); person and item mismatch refused; the three F-043 samples name F-037 pack items, whose identifiers are `PACK-ITEM-71nnnn` to `74nnnn` (`79nnnn` mock-made), a range the simulation cast (`001` to `031`) does not use, so F-043's contracts stay as merged | Tech lead; security lead | G3 | Proposed (CR-F037-03; plan feedback 1, B3). Identifier route decided in plan feedback 2, B5 |
| DEC-F037-13 | Four probe sub-doors under `connector-endpoints` | Security lead; tech lead | G3 | Proposed (CR-F037-02) |
| DEC-F037-14 | Answer-key entries in F-008's `ConnectorAnswerKeyEntry` shape, written before items | Test lead | G3 | Proposed |
| DEC-F037-15 | Content from `data/synthetic/content/public-sources-templates.json`; no AI | Product owner (Q5 decided); test lead (file) | G3 | Proposed |
| DEC-F037-16 | OI-04, most restrictive reading: the receipt id is handled as not published. It is sent only in the one read back to the portal that issued it (Decision Q3), never logged (mock logs included) or put in an error. While OI-04 is open it goes to the loopback mock only, and CON-16 is not set to live | Compliance owner; catalogue owner (OI-04) | G3 (G2 condition) | Handling accepted (plan feedback 1); OI-04 **Open** |
| DEC-F037-17 | Responsible person of public items: the first seeded hub user with persona `data-steward` in the Network scope; T002 records the id | Product owner (Q2 decided the role) | G3 | Accepted as proposed (plan feedback 1) |
| ADR-F037-04 / DEC-F037-18 | Four pack item kinds with closed forms | Architect | G3 | Proposed (CR-F037-05) |
| ADR-F037-05 / DEC-F037-19 | The engine issues the connector's service identity a credential on its own run | Architect; security lead | G3 | Proposed (CR-F037-06; plan feedback 1, B2) |
| DEC-F037-20 | How a job in F-045 reads an engine run for the showcase (the grant is in process) | F-045 planner; architect | F-045's G3 | **Open** |
| OI-02 | SYS-023 `purpose` and SIM §3.2 CON-16 row say CON-16 reads consultations; F-045 description names CON-16. Most restrictive reading: CON-16 reads only a submission's receipt, status and the consultation it answers; the portal mock has no consultations interface; no human-owned text is edited or treated as already changed | Catalogue owner; product owner | G3 (G2 condition); the spec asks for the changes before F-045's plan | **Open** (human-owned texts) |
| OI-01, OI-05 | Submissions tracker and content-type-13 drafts have no carrying feature | Product owner | Replanning | **Open** |
| OI-03 | Real approved public sources (SIM Q7) | Client | Before live | **Open** |
| RF-F037-01 | Whether a public source outside Australia may be read when only `public` values are sent | Compliance owner | Before live | **Open** (refused until then) |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |

No new waiver is requested. WVR-002 is not used (no AI content).

## Change requests (schema and public interface)

AGENTS.md requires an ADR and a G3 change request for a schema change and a public-interface change. All are additive; none is breaking (API-10). The architect approves them at G3.

| CR | What changes | Owner of the file | Why | ADR |
|---|---|---|---|---|
| CR-F037-01 | `mocks/shared/persona.ts`: `MOCK-FEEDS-SERVICE-PERSONA`, `MOCK-PORTAL-SERVICE-PERSONA` added to `FIXED_PERSONAS` | F-002 | FR-009, FR-023 | ADR-F037-02 |
| CR-F037-02 | `mocks/ring-fence-probe/door-registry.ts` and `probe.ts`: `PUBLIC_SOURCE_DOORS` sub-doors, `probePublicSourceDoors`, and a run file `public-source-door-run.ts` that starts the two mocks for the probe | F-043 | P10 probe rule, FR-023 | — (pattern of CR-F017-02) |
| CR-F037-03 | Item references only, no contract or schema. `tests/scenarios/samples/directory-change.yaml`: `PACK-ITEM-020` → `718001`, `021` → `718002`. `policy-publish.yaml`: `023` → `730003`. `user-action.yaml`: `024` → `740003`, and its comment. `tests/integration/government-side.test.ts`: line 61 → `730003`, line 67 → `740003`, and the local-profile lodge case at lines 70 to 74 (now `played`). The cast items stay as they are for F-043's other tests | F-043 | FR-021, US4-16 | ADR-F037-04 |
| CR-F037-04 | New public interfaces: `PublicFeedsPort` and `ConsultationPortalPort` 1.0.0; settings schema 1.0.0; `scripts/local-system/system-definition.ts` replaces `mock-SYS-013`/`mock-SYS-023` with two start parts and adds two ports to `PortPlan` (with `tests/helpers/started-system.ts` where it lists ports); `scripts/local-system/served-contracts.ts` lists the two new mock contracts in `EXCLUDED_CONTRACTS` ("Mock contract"), without which its guard test fails | F-037 (new); F-013 (start file) | FR-011, FR-014, FR-022 | ADR-F037-01, ADR-F037-03 |
| CR-F037-05 | `data/synthetic/types.ts` `PackItem.kind` gains `directory-change`, `policy-item`, `consultation`, `submission`; fault fixtures of SYS-013 and SYS-023 in `derive-seeds.ts`; pack version 2.19.0 | F-003 | FR-024 | ADR-F037-04 |
| CR-F037-06 | `mocks/scenario-engine/run-controller.ts`: service credential on SYS-013 and SYS-023 runs, `connectorAccess()`; `local-environment.ts`: makes the two mocks and registers their intakes | F-043 | FR-021 | ADR-F037-05 |

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `connectors/public-sources/` (both connectors) | FR-001 to FR-019 | Two folders duplicating settings, client and refusals |
| `read-position.ts` | FR-013, FR-001 | Time only (loses same-time items) |
| `reply-checks.ts` | FR-015, FR-016 | Whole-reply rejection (fails FR-016) |
| Two mocks with own listeners, logs and faults | FR-020 to FR-023 | Mount on the shared router (cannot accept a user's token; cannot give the evidence of FR-022) |
| Engine credential grant | FR-021 | None smaller that keeps run isolation |
| Cast mappings (two rows) | FR-021, US4-16 | Accept any cast person (would let test identities act) |
| Feed-mode control | SIM 5.4 fault modes, FR-020 | New F-002 fault modes (changes a shared contract) |
| Status control on the portal | P-07 statuses, FR-024 | Seeded statuses only (cannot show a status change) |
| Two fixed personas | FR-009, FR-023 | One shared service persona (broader access) |
| Generator extension and templates | FR-024 to FR-027 | Hand-written seeds (forbidden, SYN-SEED-01) |
| Settings file | FR-008, FR-014, FR-018 | Hard-coded addresses (breaks P16, IT-41) |
| Four probe sub-doors | P10 | None smaller |

Not added: a BFF route, a job, a cache, a store, an SDK, a paper body, a consultations interface on the portal, a third mode. No layer without a requirement remains.

## Complexity Tracking

No constitution violation; nothing to justify.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/037-public-feeds-and-consultation/spec.md` | G2 approved | `a241ec10b892` |
| `specs/037-public-feeds-and-consultation/clarifications-pending.md` | 2026-12-05 | `412fe7bc0209` |
| `specs/037-public-feeds-and-consultation/review/spec-feedback-1.md` | Feedback 1 | `b842005ab3e2` |
| `specs/037-public-feeds-and-consultation/review/spec-feedback-2.md` | Feedback 2 | `d9a620f83772` |
| `specs/037-public-feeds-and-consultation/review/impact.md` | After feedback 2 (as read) | `9d39b31c14fa` |
| `specs/037-public-feeds-and-consultation/review/plan-feedback-1.md` | Plan feedback 1 | `3d145e8c9e27` |
| `specs/037-public-feeds-and-consultation/reviews/plan-review.md` | Plan review pass 1 (as read then) | `4669aba00ded` |
| `specs/037-public-feeds-and-consultation/reviews/plan-review.md` | Plan review pass 2 | `9dcc0bdad578` |
| `specs/037-public-feeds-and-consultation/review/plan-feedback-2.md` | Plan feedback 2 | `9ede33ee6568` |
| `data/synthetic/simulation-cast.ts` | F-043 | `a700dd3b00bb` |
| `mocks/scenario-engine/event-player.ts` | F-043 | `00d7aa532b7b` |
| `mocks/scenario-engine/test-only-target.ts` | F-043 | `3cc7281a3440` |
| `mocks/scenario-engine/cli.ts` | F-043 | `0e3081c7812a` |
| `specs/043-scenario-engine-and-simulation/contracts/scenario.schema.json` | F-043 | `d9ab7ce17ae9` |
| `specs/043-scenario-engine-and-simulation/contracts/mock-control-extensions.openapi.yaml` | F-043 | `fb8cc871aeb9` |
| `specs/043-scenario-engine-and-simulation/contracts/scenario-engine.openapi.yaml` | F-043 | `f513c3b50b16` |
| `tests/integration/samples.test.ts` | F-043 | `586f787d0c12` |
| `tests/integration/scenario-engine-repeat.test.ts` | F-043 | `e2f01fa1cf11` |
| `.spectral.yaml` | Repository ruleset | `0a173359c792` |
| `mocks/shared/run-manager.ts` | F-002 | `c757cafda44f` |
| `mocks/shared/mock-control-server.ts` | F-002 | `d29b29a8e1da` |
| `mocks/shared/request-log.ts` | F-002 | `f369ae99a46c` |
| `mocks/record-store/server.ts` | F-005 (pattern) | `10300f837408` |
| `mocks/scenario-engine/run-controller.ts` | F-043 | `af7124a2ea36` |
| `mocks/scenario-engine/scenario-validator.ts` | F-043 | `c1707243a894` |
| `connectors/shared/retry.ts` | F-002 | `32e3f5ef86fb` |
| `connectors/shared/data-class-filter.ts` | F-002 | `bd8f307b6951` |
| `data/synthetic/generated/simulation/simulation-cast.json` | F-043 cast | `3a9b59b5bc2f` |
| `data/synthetic/generated/seeded-hub-users.json` | Pack 2.10.0 | `d699b1f0b52d` |
| `data/synthetic/derive-seeds.ts` | F-003 | `82e99fcc30c8` |
| `tests/integration/government-side.test.ts` | F-043 | `9a8e6742b31b` |
| `specs/037-public-feeds-and-consultation/reviews/spec-review.md` | Review pass 3 | `1b6444a11edd` |
| `governance/approvals/037-public-feeds-and-consultation/G2.yaml` | 2026-12-05 | `b26e402cb09c` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `docs/architecture/architecture.md` | before this change | `771d4b5c764b` |
| `docs/architecture/architecture.md` | after this change (§15) | see G3 pack |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `governance/standards/README.md` | 2.7.0 | `c5791a4bd9b4` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `package.json` | Unversioned | `98ef4c10c8d3` |
| `data/synthetic/config/pack.json` | 2.10.0 | `508a8c222e9e` |
| `data/synthetic/seeds/sys-013.json` | Pack 2.10.0 | `133856a1e2ad` |
| `data/synthetic/seeds/sys-023.json` | Pack 2.10.0 | `e48593ee9bc8` |
| `data/synthetic/persons/cast-plan.json` | Unversioned | `39818805e5c7` |
| `data/synthetic/directory/generation-log.json` | Unversioned | `de6567fc7bd4` |
| `data/synthetic/types.ts` | F-003 | `b9838652d8c3` |
| `data/synthetic/connector-answer-key.ts` | F-008 | `b02ce660e2cb` |
| `mocks/shared/persona.ts` | F-002 | `e321cb610748` |
| `mocks/shared/backend-router.ts` | F-002 | `abb34b0f8338` |
| `mocks/shared/fault-modes.ts` | F-002 | `38fa4789be25` |
| `mocks/scenario-engine/event-catalogue.ts` | F-043 | `488b47644ebf` |
| `mocks/scenario-engine/local-environment.ts` | F-043 | `4187a4640c30` |
| `mocks/ring-fence-probe/door-registry.ts` | F-043, F-017 | `4c14ee83d158` |
| `scripts/local-system/system-definition.ts` | F-013 | `569add26322c` |
| `connectors/shared/types.ts` | F-002, F-006 | `ae665efcaa31` |
| `connectors/shared/mode.ts` | F-002 | `2959963b86f7` |
| `tests/scenarios/samples/directory-change.yaml` | F-043 | `ce9d44ce5f58` |
| `tests/scenarios/samples/policy-publish.yaml` | F-043 | `b4542661d3c0` |
| `tests/scenarios/samples/user-action.yaml` | F-043 | `71e0317bae8d` |
| `features.yml` | Roadmap | `11669a7267aa` |
| `specs/007-document-store-connector/plan.md` | F-007 (pattern) | `c8c160772b3f` |
| `specs/017-outlook-mail-and-calendar/plan.md` | F-017 (pattern) | `ef189b1e3dd4` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
