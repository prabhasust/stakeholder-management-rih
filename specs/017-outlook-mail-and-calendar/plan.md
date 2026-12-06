# Implementation Plan: Outlook Mail and Calendar Connectors

**Branch**: `sdd/F-017` | **Date**: 2026-12-05 | **Spec**: [spec.md](./spec.md) (approved at G2 at `fe2a8e593cfb`; three spec changes at plan feedback 2, listed in `checklists/spec-changes.md`: change 1 adds a heading, change 2 narrows FR-004 so content above the attachment ceiling is refused, change 3 adds Story 1 scenario 8; G2 now binds `spec.md` at `75e5dc642c22`, see "G2 approval note")

**Input**: Feature specification from `specs/017-outlook-mail-and-calendar/spec.md`. Depends on: none in `features.yml` (`depends_on: []`); reuses merged F-002, F-003, F-004, F-005 (patterns), F-006 (seeded users), F-007 (patterns), F-012, F-013 (started system) and F-043 (see "Cross-feature dependencies").

**Labels**: **Source** (baseline or approved artefact, with ID), **Decision** (a person's, with owner and date), **Proposal** (this plan's, for a person to confirm; approving G3 confirms the ones marked so), **Assumption**, **Observed** (checked in this checkout on 2026-12-05), **[Confirm]** (a Microsoft interface fact a person checks before the first sandbox run; Microsoft's documentation is not cited as a source, Decision Q8). Every choice is a named decision `DEC-F017-nn` with an owner and a gate ("Decisions and waivers"); none undecided is marked satisfied.

## G2 approval note

`governance/approvals/017-outlook-mail-and-calendar/G2.yaml` asks for two edits at the plan stage's first step:

1. **A heading between the feedback 3 session and the Q1 to Q8 bullets in `spec.md`.** **Applied at plan feedback 2 (decision 8, OI-F017-01).** An earlier run added it, which made G2 stale (stop note `governance/stops/2026-12-05-017-plan-g2-stale.md`), and it was removed. The coordinator has now decided to add it and have G3 re-approve the spec, so `spec.md` no longer hashes to the G2-approved `fe2a8e593cfb`; G2 was **stale by design** until it was re-approved. The true change is three spec changes (`checklists/spec-changes.md`): change 1 adds this heading; change 2 narrows FR-004 (content above the attachment ceiling is refused); change 3 adds Story 1 scenario 8. G2 now binds `spec.md` at `75e5dc642c22`.
2. **Correct G2-pack line 71** to say pass 3 ran (0 blocking, 3 worth fixing, all fixed). **Observed**: already in `governance/packs/017-outlook-mail-and-calendar/G2-pack.md` line 71.

The approval note's carried items stay open with their owners: OI-09 (IT-06 / Correspondence; catalogue owner and product owner, before F-018's spec gate) and OI-08 (D19 vs NFR-SEC-A07; security lead, before any feature adds matching with no user present).

## Summary

**Source**: FR-001 to FR-039, NFR-001 to NFR-004; CON-02, CON-03; FS-CAP-01 to FS-CAP-05; Decisions Q1 to Q8 and feedback decision 2. F-017 adds:

1. **CON-02** `connectors/outlook-mail/`: read one saved message by reference, with its attachment list, and read a file attachment's content, as the signed-in user from their own mailbox; nothing else (Q1, Q4).
2. **CON-03** `connectors/outlook-calendar/`: list events in a window, read one, report changes since a caller-supplied point, set up, renew and remove a change subscription, answer the address check and take in a notification; stateless, with the opt-in state and change point supplied by the caller on each call, and for notifications a caller lookup giving each subscription's client state and opt-in state, checked per entry (feedback decision 2, ADR-F017-03, plan feedback 2 decision 1); private, confidential and personal events skipped on every route, with deletions passed as a reference only (Q5, DEC-F017-21); no read without the user's own token (Q2).
3. **Two mocks** `mocks/outlook-mail/` (3445) and `mocks/outlook-calendar/` (3446) copying the Graph v1.0 slices from the same contract files (ADR-F017-01), applying rules OM-01 to OM-08, throttling with a retry time, taking in the scenario engine's mail and calendar events, started by `npm run start:local` in place of the generic `mock-SYS-002` and `mock-SYS-021` parts (ADR-F017-02).
4. **Two thin BFF gateways** `services/bff/src/outlook/` that carry the user's token and request id (no HTTP route; F-018 adds routes).
5. **The mail and calendar seeds and answer-key entries**, by extending F-003's generator: content types 1, 2, 3, 22, 23 with attachments (type 7 letters), owners from a fixed cast-to-hub-user mapping (ADR-F017-04), privacy markings, calendar opt-in marks (10 of 20 engagers), Graph-shaped real-interface forms, classes capped by Q3; pack `2.5.0` → `2.6.0` and all 25 seed files re-derived.
6. **Five ring-fence probe sub-doors** for the mail and calendar reads (FR-024).

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json` engines and devDependencies).

**Primary Dependencies**: existing pins only: tsx 4.20.6, Vitest 4.0.15, ESLint 9.39.1, typescript-eslint 8.48.0, Prettier 3.7.4, dependency-cruiser 18.9.0, `@types/node` 24.10.1; runtime `yaml` 2.8.0, `ajv` 8.17.1, `ajv-formats` 3.0.1, `jose` 6.2.19 (identity mock, unchanged). `node:https` for HTTP; no Graph SDK. **F-017 adds no package.**

**Storage**: none in the hub. Mail and events stay in SYS-002 and SYS-021. Mock run state in memory only (F-002). No queue, cache, outbox or copy (D12, P20).

**Testing**: Vitest unit, contract, integration and security suites; contract tests validate every mock reply, notification and seed against the contract files; fault suites for the five modes per mock; F-002 `SimulatedClock` and fake timers for expiry and retry waits; the ring-fence probe for five new sub-doors. Detail: `test-strategy.md`.

**Target Platform**: developer workstation and CI runner (simulated mode). Sandbox is run by a person against the UST simulation tenant.

**Project Type**: two shared libraries (connectors), BFF modules, two test-only mock services, build-time data generator extension.

**Performance Goals**: all mocks ready within 5 minutes (SIM-MCK-14); attempt limit 8,000 ms (< 10 s slow mode, FR-014); the 30-minute capture measure (FS-CAP-03) is F-018's.

**Constraints**: synthetic data only; delegated user identity on every call that reaches Outlook; no service identity, application permission, standing grant or offline token (Q2); no send (Q4); no live mode; TLS 1.2 or higher; mail ≤ `sensitive`, calendar ≤ `general-personal` (Q3); no scope string in code while the scopes are `proposed` (DEC-F017-17).

**Scale/Scope**: 43 seeded hub users (20 engagers); seed minimums of data-model §8; 25 seed files re-derived.

**Base pack version (FR-032)**: **Observed** `2.5.0` in `data/synthetic/config/pack.json` at the base commit `335fc20` (Merge R-F-013). This branch's tip moves with the driver's WIP snapshots (`8d8e1e0`, then `d3421a5`, and later); **Observed** none of them changes `pack.json` (`git diff 335fc20 HEAD -- data/synthetic/config/pack.json` is empty). F-017 takes **2.6.0** (DEC-F017-14); T001 re-reads the base before changing it, so no tip commit is relied on.

**Commands** (all existing, **Observed** in `package.json`; F-017 adds none):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (all suites) | `npm test` |
| Generate pack, seeds, answer key | `npm run generate` |
| Validate pack against the catalogue | `npm run validate` |
| Start all mocks and parts | `npm run start:local` |
| Ring-fence probe | `npm run probe` |
| Play a scenario | `npm run scenario -- <file>` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check | `python3 governance/scripts/check_graph_scopes.py` |
| Secret scan | gitleaks with `.gitleaks.toml` (human-owned configuration; run in CI, not a package script) |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` 1.4.0, mapped to its control in `governance/gates/gate-catalogue.yaml` 2.7.0 (`06b04dc70974`) and to where the evidence is. "No catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 checked at G4 |
| P2 Readable by the pair | GTE-READ-01 | One folder per connector and mock; one mapping file each; rule ids OM-01 to OM-08 and the spec's words for states and errors in code and tests | Project Structure; data-model §6, §7 | PASS at plan; confirmed at G5 |
| P3 Simplest approved solution (with the reuse rule) | No catalogue control | **Reused, not redefined**: F-002's nine error categories (R-08), retry, timeout, breaker, request context, data-class filter, mode selection, per-user limiter, `SecretStore`, `MockRunManager`, fault modes, request log, status view, seed loader, contract loader; F-005's `CallContext` shape; F-007's limits (DEC-F007-08) and `x-mock-token-kind` convention (F-008); F-013's started system; F-043's intake registry and door registry; F-003's generator, seed schema and answer-key shape. **Defined for the first time**: rule ids OM-01 to OM-08 (no merged Outlook mock rules exist), the hub forms `SavedMessage`, `CalendarEvent` and their kin, `privacyMarking`, five probe sub-door names, the `castToHubUser` mapping and the `calendarOptIn` mark. The generic `mock-SYS-002`/`mock-SYS-021` parts are removed so one seed has one serving part | "Simplicity check"; ADR-F017-02 | PASS (reviewed by E06) |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | BFF + connector for SYS-002 and SYS-021 (catalogue pattern); no direct call; Graph names stay inside `connectors/outlook-*` | "Integration decisions"; architecture §10 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | Two Graph slices, the port contract and two seed schema profiles written before code | `contracts/` | **NOT RUN (contract lint)**: Spectral is not installed in this checkout (**Observed** absent from `package.json`), so the two OpenAPI files and two JSON schemas are not linted; P5 is **not** marked passed. Owner: tech lead; Spectral lint by G5 (the F-007 precedent). **Parse (plan feedback 2 decision 3)**: the first task of the tasks stage (T-CTR-00) loads both OpenAPI files with F-002's `loadOpenApiContract` and compiles both seed schemas with the schema validator, and fixes any error before other work |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04 | Every call that reaches Outlook acts as the signed-in user with their own delegated token; **no service identity is used by F-017** (no work without a user: Q2), so no service-identity use is listed; no secret in code; no scope string in code while proposed | `contracts/outlook-ports.md`; `threat-model.md` S-01 to S-07; T-ID-01 to T-ID-04 | **Condition**: the two delegated scopes are `proposed` (OI-01, security lead) and no on-behalf-of exchange exists (OI-F017-03); simulated mode needs neither |
| P7 One access rule on every surface; fail closed | GTE-RF-01 | Own mailbox and calendar on every route; one `not_found` for hidden and missing; unknown privacy marking skipped; missing opt-in refused; no kept reply or cache exists | `ring-fencing-residency.md`; T-ACC-*, T-PRV-02, T-OPT-01, T-RFP-01 | **Condition**: simulated early warning only (CF-21); real evidence is sandbox |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | Only the chosen message; own calendar after opt-in; private events never read in; work details only; no AI runs; build-time writing under WVR-002 | `privacy-assessment.md` | PASS for G3 evidence; compliance owner decides |
| P9 Data stays in Australia | GTE-RES-01 | Every component's location recorded; connectors refuse a target not recorded `Australia` | "Processing location" | **Condition**: SYS-002/SYS-021 residency not recorded (OI-03) — blocks sandbox, not simulated |
| P10 Test first, synthetic data, served when started | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails before its code; seeds are generator-built; both mocks are parts of the one start command and T-MCK-01, T-MCK-07, T-ACC-04, T-RFP-01 reach them through `startSystem()`; the five probe sub-doors run in `npm run probe`. F-017 adds no route, door or job beyond these (the gateways have no route; the receiving route is F-018's) | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job is `not_built` |
| P11 Resilience and clear failure | No catalogue control | Read once or report; never "read" when not; missed calendar changes recovered by change read; breaker; nothing lost silently | "Performance and reliability" | PASS (residual C-03 for the security lead) |
| P12 Performance within budget | GTE-PERF-01 | 5-minute ready; 8,000 ms attempt; headroom measured at F-036 (Q8) | `nfr-verification-plan.md` | **Condition**: headroom is F-036's |
| P13 Accessibility | GTE-A11Y-01 | No user interface | — | NOT APPLICABLE: F-017 adds no screen (F-018 does) |
| P14 Cost is a design input | GTE-COST-01 | Cost model; no new licence or charge | `cost-model.md` | PASS |
| P15 Approved technology only | GTE-ARCH-04 | Graph and Outlook are `adopt`; mocks `adopt`; no new package | ADR-F017-01 | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Addresses, limits, lifetimes and the receiving address are settings; no client value in code | data-model §4 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` gains §10 with context and container deltas, trust boundaries and seven sequences, each with failure paths | architecture §10 | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | CON-02 and CON-03 with their mocks, mocks built first; mocks never imported by product code; live refused; certification left for a person | `connector-specifications/`; `mock-specifications/` | PASS for simulated scope |
| P19 Nothing leaves on its own | GTE-INT-04 | Neither connector can send anything (Q4); T-SEND-01 | Integration decisions | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | Mail and events stay in Outlook; the connectors keep no copy | data-model (no hub table) | PASS |

**Post-design re-check**: no breach found; no waiver needed (no F13). Four rows are conditions, not passes: P6 (OI-01, OI-F017-03), P7 (simulated early warning), P9 (OI-03), P12 (F-036). One row is **not run**: P5 (contract lint).

## Cross-feature dependencies

`features.yml` lists none for F-017. What it consumes from merged features (**Observed** in this checkout):

**F-002 Connector framework and mock framework** (plan `03b84aa6cf4f`). Consumed: `connectors/shared/` (`ConnectorResult`, `SHARED_ERROR_CATEGORIES`, `mapTargetStatusToErrorCategory`, `retryConnectorCall`, `withTimeout`, `CircuitBreaker`, `createRequestContext`, `createPayloadFreeDiagnostic`, `filterDataClassFields`, `selectConnectorMode`, `createPerUserRateLimiter`, `LocalVaultStandIn`, `loadOpenApiContract`) and `mocks/shared/` (`MockRunManager`, `issueMockCredential`, fault modes, `MockRequestLog`, status view, `loadMockSeed`, `SimulatedClock`, route helpers). Nothing missing.

**F-003 Synthetic data pack** (plan `6b43422e2c4f`). Consumed: `generate-pack.ts`, `local-interactions.ts`, `test-plants.ts`, `derive-seeds.ts` (`deriveMockSeed`, `deriveSeedItem`), `validate-safety.ts`, the answer-key shape, `contracts/mock-seed.schema.json`. **Extended here**: content types 2, 22, 23; mail and calendar fields; attachments; owners; privacy markings; opt-in marks; Graph real-interface forms; class caps; `outlook-answer-key.ts`. **Not forked**: the two new seed schemas are profiles of F-003's schema.

**F-004 Sign-in** (plan `bf37ec6834ed`). Consumed: the identity mock and its test tokens (`tokenFor()`), the backend's token check. **Needed and missing**: an on-behalf-of exchange for a delegated Graph token, needed for any sandbox run of any Microsoft connector (OI-F017-03; asked in `review/replanning-items.md`).

**F-005 / F-007 connectors** (plans `412609e38497`, `c8c160772b3f`). Consumed as patterns only (no import: `connectors-are-independent`): `CallContext` shape, `graph-client.ts` pattern (`node:https`, TLS minimum, `x-mock-token-kind`, contract validation with `x-vendor-extra: ignore`), limits DEC-F007-08, the harness and infra-guard test patterns.

**F-006 Access model** (plan `8a189013054f`). Consumed: `data/synthetic/generated/seeded-hub-users.json` and its loader (seeded users, `personaKey`). **Extended**: each engager gains `calendarOptIn` (seed and answer key only).

**F-012 Background service** (plan `886534b096d6`). Not called by F-017. It will run F-018's scheduled work, which makes no calendar read with no user present (Q2).

**F-013 Record screens and the started system** (plan `9b1632e952167`). Consumed: `scripts/local-system/system-definition.ts` (`SystemPart`), `start-system.ts`, `tests/helpers/started-system.ts`, `served-contracts.ts`. **Changed here**: two parts added, two generic parts removed; the two Graph slices are listed in `EXCLUDED_CONTRACTS` (consumed vendor interfaces, not served by the backend), or the guard fails (**Observed** rule).

**F-043 Scenario engine** (plan `4e2a34329364`, spec `cd55dda472ea`). Consumed: `mocks/shared/engine-intake-registry.ts` (`register`), `EngineEvent`, the sample scenarios, `mocks/ring-fence-probe/door-registry.ts`. **Extended**: intakes for SYS-002 `mail.send` and SYS-021 `calendar.invite`, `calendar.end` (F-043 Q2 option A gives these to F-017, plan line 107); five sub-doors under `connector-endpoints`. **Item S1**: F-043's spec says S1 "must be settled before F-017 reaches G3"; Decision Q3 settles F-017's own targets, and S1's remaining effect (Story 3 scenario 3 loses its input) is OI-09 — **the G3 approver must see this** (G3 pack §5).

**Later features that will consume F-017** (not dependencies): F-018 (capture: save routes, matching in the user's session, the notification receiving route, the subscription records, the opt-in record and stopped-user list), F-020 (AI capture), F-032 (notification mail, OI-05), F-036 (headroom, real latency).

**New shared modules named for later features**: `connectors/outlook-mail/` and `connectors/outlook-calendar/` (the only way to reach SYS-002 and SYS-021), `mocks/outlook-mail/` and `mocks/outlook-calendar/`, `services/bff/src/outlook/` (the gateways F-018 calls), `tests/support/notification-receiver.ts` (a test stand-in for F-018's route).

## Project Structure

### Documentation (this feature)

```text
specs/017-outlook-mail-and-calendar/
├── plan.md                         # this file
├── research.md                     # Phase 0
├── data-model.md                   # Phase 1
├── quickstart.md                   # Phase 1
├── contracts/
│   ├── outlook-mail-graph.openapi.yaml      # Graph mail slice; CON-02 and the mail mock read it
│   ├── outlook-calendar-graph.openapi.yaml  # Graph calendar slice + receiving-address webhooks
│   ├── outlook-ports.md                     # MailPort 1.0.0, CalendarPort 1.0.0 (in process)
│   ├── mail-seed.schema.json                # profile of F-003 mock-seed schema
│   └── calendar-seed.schema.json
├── architecture/
│   ├── ADR-F017-01-outlook-mocks-copy-graph-mail-and-calendar.md
│   ├── ADR-F017-02-dedicated-outlook-mocks-replace-generic-seeded-mocks.md
│   ├── ADR-F017-03-stateless-calendar-connector-with-caller-held-state.md
│   └── ADR-F017-04-mail-and-calendar-owners-from-seeded-hub-users.md
├── connector-specifications/CON-02.md, CON-03.md   # D11
├── mock-specifications/mail-mock.md, calendar-mock.md   # D15
├── threat-model.md                 # D04
├── privacy-assessment.md           # D12
├── ring-fencing-residency.md       # D14
├── nfr-verification-plan.md        # D05
├── test-strategy.md                # D07
├── cost-model.md                   # D13
├── checklists/spec-changes.md, open-items.md
└── review/replanning-items.md      # asks for other features' owners
```

### Source Code (repository root)

```text
connectors/
  ├── shared/                         # F-002; used as is
  ├── outlook-mail/                   # NEW, CON-02 (production code)
  │   ├── SPEC.md                     # pointer to connector-specifications/CON-02.md
  │   ├── port.ts                     # MailPort, CallContext (contracts/outlook-ports.md)
  │   ├── settings.ts                 # mode, address, limits, approved classes, location
  │   ├── mapping.ts                  # the only place Graph names meet hub names (data-model §7)
  │   ├── graph-client.ts             # node:https, TLS >= 1.2, client-request-id, contract validation, same-origin links
  │   ├── vendor-errors.ts            # Graph reply -> shared category
  │   ├── outlook-mail-connector.ts   # readSavedMessage, readAttachment, health, capabilities
  │   └── index.ts                    # factory: the only place the mode is read
  └── outlook-calendar/               # NEW, CON-03
      ├── SPEC.md, port.ts, settings.ts, mapping.ts, graph-client.ts, vendor-errors.ts
      ├── privacy-skip.ts             # one skip for every route (FR-008)
      ├── change-point.ts             # encode/decode {deltaToken, window}; rebuild URL from the setting
      ├── notifications.ts            # answerAddressCheck, takeNotification (constant-time compare)
      ├── outlook-calendar-connector.ts
      └── index.ts
mocks/
  ├── outlook-mail/                   # NEW, test-only, never deployed
  │   ├── SPEC.md, server.ts (HTTPS 127.0.0.1:3445), mailbox-store.ts, access-rules.ts (OM-*),
  │   ├── faults.ts, self-throttle.ts, engine-intake.ts (mail.send), description.ts
  └── outlook-calendar/               # NEW, test-only
      ├── SPEC.md, server.ts (3446), calendar-store.ts (+ change log), subscriptions.ts (address check, expiry, delivery),
      ├── access-rules.ts, faults.ts, self-throttle.ts, engine-intake.ts (calendar.invite, calendar.end), description.ts
services/bff/src/outlook/             # NEW: mail-gateway.ts, calendar-gateway.ts (no route)
scripts/local-system/system-definition.ts   # F-013; + outlook-mail, outlook-calendar parts; - mock-SYS-002, mock-SYS-021
scripts/local-system/served-contracts.ts    # F-013; two Graph slices listed as excluded
scripts/simulated-access-services.ts        # F-006/F-013; maps oid -> mail and calendar run tokens (DEC-F017-16)
mocks/ring-fence-probe/door-registry.ts     # F-043; five sub-doors (CR-F017-02)
data/synthetic/                       # F-003; extended (local-interactions, test-plants, derive-seeds,
                                      #   mail-calendar-forms.ts NEW, outlook-answer-key.ts NEW, config/pack.json 2.6.0)
tests/{unit,contract,integration,security}/outlook-*.test.ts   # F-017 suites
tests/helpers/outlook-harness.ts, tests/support/notification-receiver.ts
```

**Structure decision**: extend F-002, F-003, F-013 and F-043 in place. Connector and mock in separate folders (FR-030, SIM-CON-10); product code never imports `mocks/` (dependency-cruiser `product-code-never-imports-mocks`); each connector imports only itself and `connectors/shared/` (`connectors-are-independent`).

## Requirement-to-design map

| Requirement | Plan section / component | Verification |
|---|---|---|
| FR-001 | `MailPort` identity rule; gateway; mock OM-02 | T-ID-01, T-ID-02 |
| FR-002 | `MailPort` operations; contract `/me` only | T-OPS-01 |
| FR-003 | `mapping.ts`; one `not_found` | T-ACC-01, T-ACC-02, T-DUP-01 |
| FR-004 | attachment kinds; `readAttachment` sequence (`getMessage` first, refusal before any `getAttachment`); ceiling (DEC-F017-19) | T-ATT-01, T-ATT-02, T-ATT-03 |
| FR-005 | `CalendarPort` identity rule; no token → `unauthorised` | T-ID-03, T-ID-04, T-ACC-03 |
| FR-006 | `CalendarPort` operations; `removed` changes passed (DEC-F017-21) | T-OPS-02, T-CHG-01 |
| FR-007 | calendar `mapping.ts` | T-EVT-01, T-MAP-02 |
| FR-008 | `privacy-skip.ts` on every route; `removed` bypass (DEC-F017-21) | T-PRV-01, T-PRV-02 |
| FR-009 | `notifications.ts` (per-entry lookup), `change-point.ts`, subscriptions (ADR-F017-03) | T-SUB-01 to T-SUB-05, T-CHG-01, T-CHG-03, T-CHG-04 |
| FR-010 | opt-in refusal; per-entry opt-in on notifications; `removeSubscription` failure path (P-06) | T-OPT-01, T-OPT-02, T-SUB-02 |
| FR-011 | `health()`, `capabilities()`, shared errors | T-HLT-01, T-OPS-* |
| FR-012 | retry, timeout, breaker (R-09); no state | T-FLT-01 to T-FLT-03, T-STL-01 |
| FR-013 | contract validation; duplicate removal | T-FLT-04, T-FLT-05, T-DUP-01 |
| FR-014 | `connector-specifications/CON-02.md`, `CON-03.md` | Review E12 |
| FR-015 | one contract file each; mapping files | T-CTR-00, T-CTR-01, T-CTR-02, T-MAP-01, T-MAP-02 |
| FR-016 | fault, filter and request-id tests; parity by a person | T-FLT-*, T-DCF-01, T-RID-01, T-PAR-01 |
| FR-017 | `index.ts` factory; `selectConnectorMode`; no credential | T-MODE-01, T-MODE-02 |
| FR-018 | `settings.ts` location | T-LOC-01 |
| FR-019 | request context through gateway, connector, mock log | T-RID-01 |
| FR-020 | F-002 filter with catalogue classes | T-DCF-01 |
| FR-021 | content as data | T-INJ-01 |
| FR-022 | no send operation | T-OPS-01, T-SEND-01 |
| FR-023 | payload-free diagnostics | T-LOG-01 |
| FR-024 | five probe sub-doors | T-RFP-01 |
| FR-025 | mail mock (store, OM rules, intake, left-out list) | T-MCK-02, T-MCK-03, T-MCK-07 |
| FR-026 | calendar mock (subscriptions, change log, intake) | T-SUB-*, T-MCK-07 |
| FR-027 | descriptions; Graph shapes; self-throttle setting | T-MCK-02, T-MCK-03, T-MCK-04 |
| FR-028 | mock tokens; start command | T-ID-02, T-ID-04, T-MCK-01 |
| FR-029 | F-002 run state, reset, log, status view | T-MCK-05, T-MCK-06 |
| FR-030 | separate folders; infra guard | T-SEC-01 |
| FR-031 | generator extension | T-SEED-03 |
| FR-032 | seed fields, owners, offsets, pack 2.6.0, re-derivation | T-SEED-01, T-SEED-02, T-SEED-04, T-SEED-06 |
| FR-033 | plants, fixtures, canaries, traps | T-ACC-04, T-CAN-01, T-INJ-01 |
| FR-034 | count test | T-SEED-07 |
| FR-035 | `calendarOptIn` 10 / 10 | T-SEED-11 |
| FR-036 | real-interface and mock-seed forms; markings | T-SEED-05, T-SEED-08 |
| FR-037 | `outlook-answer-key.ts` | T-KEY-01, T-KEY-02 |
| FR-038 | safety checks; cast-only names; screening mark | T-SEED-09 |
| FR-039 | class caps in the generator; check | T-SEED-10 |
| NFR-001 | TLS ≥ 1.2 in connectors and mocks | T-TLS-01 |
| NFR-002 | per-user limiter (test-only limit) | T-RATE-01; headroom F-036 |
| NFR-003 | whole suite offline | T-OFF-01 |
| NFR-004 | location setting; residency script | T-LOC-01; `check_residency.py` |
| SC-001 to SC-013 | as `test-strategy.md` "Success criteria to tests" | same |

## Architecture views

Context and container deltas, trust boundaries, data flows and seven sequences (save-read a message, list events, change read and recovery, subscription set-up with the address check, notification take-in, opt-out removal, scenario-engine intake), each with its failure path: `docs/architecture/architecture.md`, section "10. F-017 Outlook mail and calendar connectors" (updated in this step).

## Integration decisions

**Source**: IA-01 matrix; `integration-catalogue.yaml` 2.7.0 SYS-002 and SYS-021 (`pattern: "bff + connector"`, `acts_as` signed-in user, own mailbox / own calendar).

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Read a saved message and its attachments | SYS-002 | CON-02 | BFF + connector | "Sensitive or higher"; "hub access rules applied"; "target throttles" | Built in F-017 (`mocks/outlook-mail`) | Evo-Sim (person) | `outlook-mail-graph.openapi.yaml` | S1 |
| List and read events; change read | SYS-021 | CON-03 | BFF + connector | "hub access rules applied" (own calendar, privacy skip); "target throttles" | Built in F-017 (`mocks/outlook-calendar`) | Evo-Sim (person) | `outlook-calendar-graph.openapi.yaml` | S2, S3 |
| Subscription set-up, renewal, removal | SYS-021 | CON-03 | BFF + connector | as above | Built in F-017 | Evo-Sim; public receiving address set by a person | same | S4, S6 |
| Change notification in | SYS-021 → hub | CON-03 (`takeNotification`) behind F-018's route | inbound + connector check | "hub access rules applied" (client state, opt-in) | Built in F-017 (mock delivers) | Evo-Sim | same (`webhooks`) | S5 |
| Government mail and meetings played in | scenario engine → mocks | — (simulation only) | intake registry | not an integration (Gov-Sim is simulated inside the mocks, SIM §3.2) | F-043 + F-017 | — | `EngineEvent` (F-043) | S7 |

### Direct calls (NFR-INT-06)

None. The web app calls no Microsoft service in this feature.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Graph scopes**: the register's delegated mail read and calendar read entries exist and are `proposed` (OI-01). They are not used outside simulated mode until the security lead approves them with consent records, and not named in code meanwhile (DEC-F017-17). No application entry is proposed (both are in `banned_application_scopes`).

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| CON-02, CON-03, BFF gateways | radar backend runtime; LIC-007 | general to sensitive (mail), to general-personal (calendar), in transit only | Workstation / CI now; UST Azure Australian region when hosted (F-011) | Yes |
| SYS-002, SYS-021 (sandbox) | catalogue `residency: <confirm tenant location; must be Australia>` | as catalogue | Not recorded (OI-03) | **Not recorded**: the connectors refuse to be enabled outside simulated mode until it is `Australia` |
| Mail and calendar mocks | radar: mock services (simulation only) | synthetic | Loopback, workstation or CI | Yes (no hub data) |
| Pack generator and seeds | F-003 | synthetic | Repository / workstation | Yes |
| Build-time content writer (coding agent) | WVR-002 | synthetic content only | Outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data |
| Logs and diagnostics | F-002 payload-free | general | as the process | Yes |

## Access design

**Source**: FR-001 to FR-010, FR-024; FS-CAP-02, FS-CAP-05; SIM-MCK-16.

- **Own account, structurally**: every contract path is `/me/...` or `/subscriptions`; no operation takes a user, mailbox or calendar name.
- **One answer for hidden and missing**: another user's message or event and a missing one both give `not_found` with the same body (P-01).
- **Privacy marking**: one skip function on every calendar route; unknown or missing marking skipped (P7 fail closed); a single read of a marked event gives `not_found`; lists give a count only. **Deletions (DEC-F017-21; owner security lead, recorded by the coordinator at plan feedback 2, the security lead confirms before G5)**: a `removed` change has no event and no marking; it bypasses the skip and carries only `eventRef` and `changeType`, the same data a `deleted` notification already carries. Every other entry with a missing or unknown marking is still skipped.
- **Opt-in**: every calendar operation that reads or subscribes refuses `opted_out` or a missing state before any request; notification entries are checked against each user's own looked-up opt-in state.
- **Notifications**: each entry is checked on its own against the caller's `lookup(subscriptionRef)`: accepted only if the subscription is found, its client state equals the looked-up one (constant-time) and the user is `opted_in`; refused entries are counted and reported, and never refuse another entry; content never carried.
- **Attachments**: kind and size are learned by `getMessage` first; `attached_item`, `link` and anything above the 4 MiB ceiling are refused before any `getAttachment` (DEC-F017-19).
- **Identity**: the user's own token on every Outlook call; no fallback; real-platform evidence comes from the sandbox suite (NFR-INT-11, CF-21).

Detail: `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| Wider identity reads and filters (S-01), read with no user present (S-02) | `/me` only; signed-in identity only; no token store | T-ID-01, T-ID-03, T-OPS-* |
| Change point or vendor link leaks the token to another host (S-06) | Delta token + window only; URL rebuilt; same-origin links | T-CHG-02 |
| Forged notification (S-04), or one user's state applied to another's entry (S-08) | Per-entry lookup: client state compare and that user's opt-in; reads need the user's token | T-SUB-02 |
| Private event leaks by any route (I-02) | One skip; reference-only notifications; `removed` passes `eventRef` and `changeType` only (DEC-F017-21) | T-PRV-01, T-PRV-02, T-SUB-05 |
| Large attachment exhausts memory (D-03) | 4 MiB ceiling checked before `getAttachment` and on the content (DEC-F017-19) | T-ATT-03 |
| Another user's item or its existence revealed (I-01) | One `not_found` | T-ACC-02, T-ACC-04, T-CAN-01 |
| Content in logs or status views (I-03) | Payload-free diagnostics; counts only | T-LOG-01, T-MCK-06 |
| Delta token expired at Outlook (C-03, residual) | `delta_expired`, nothing passed on; caller re-reads the window | T-CHG-03 (stubbed 410); real lifetime: sandbox check (DEC-F017-11, DEC-F017-20) |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| SIM-MCK-14 (5-minute ready) | Two small seeds; same process model as the documents mock | T-MCK-01 |
| FR-014 attempt limit | 8,000 ms (< 10 s slow mode) | T-FLT-02 |
| NFR-002 (NFR-PERF-10, CF-07) | Per-user limiter; test-only limit | T-RATE-01; headroom F-036 |
| IT-114 no lost or doubled changes | Caller-held change point; mock change log survives down mode | T-SUB-04 |

| Dependency down | What still works | What the caller is told |
|---|---|---|
| Outlook throttling | Retries after `Retry-After` within 30,000 ms | `throttled` with the wait |
| Outlook slow | Nothing reported read | `timeout` |
| Outlook down | Breaker opens 30,000 ms; nothing queued or kept; changes recovered later by change read | `unavailable` |
| Receiving address down (set-up) | No subscription made | `bad_data` `address_check_failed` |
| Delta token unknown at Outlook | Nothing passed on; the caller re-reads the window | `bad_data` `delta_expired` |
| A mock not ready | Start fails; every started part stopped | `npm run start:local` exits 1 |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only; run cost in this build is zero (local and CI, synthetic data). No new licence or usage charge: Outlook is in LIC-001 (`to_confirm`), the sandbox in LIC-009, hosting in LIC-007/LIC-008 (F-011). Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build; no run line.
- **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring**: payload-free diagnostics per call and per refused notification (F-002); the mocks' status views. Production monitoring is F-011's.
- **Rollback**: revert the feature's merge commit. That removes both connectors, both mocks, the gateways, the probe sub-doors, the intake registrations and the generator extension, puts back the generic `mock-SYS-002` and `mock-SYS-021` parts, and restores pack `2.5.0` and its 25 seed files in the same revert (then `npm run generate` reproduces them). No tenant, store or cloud resource is changed in simulated mode, and no hub record depends on F-017, so nothing is migrated. A partial rollback (keeping the pack, removing a connector) is not supported: seeds and code move together. Sandbox subscriptions made by a person expire on their own within 4,230 minutes, or the person removes them.

## Decisions and waivers

Owners are roles; under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner roles. A decision that needs a person's later action keeps an owner and a gate and is not marked satisfied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| Q1 to Q8, D-FB-2 | Spec decisions (feedback 1 to 3), confirmed by approving G2 | Product owner; security lead | 2026-12-05 (G2) | **Decided**, applied |
| ADR-F017-01 / DEC-F017-01 | Graph v1.0 slices, `/me` paths only, `node:https` | Architect | G3 | Proposed |
| ADR-F017-02 / DEC-F017-02 | Dedicated mocks on 3445 and 3446; generic `mock-SYS-002`/`mock-SYS-021` removed | Tech lead | G3 | Proposed |
| ADR-F017-03 / DEC-F017-03 | Stateless calendar connector; caller-held state; random 43-character client state; per-entry notification check through a caller lookup (DEC-F017-22) | Architect | G3 | Proposed (principle **Decided**, feedback decision 2; lookup **Decided**, plan feedback 2) |
| DEC-F017-04 | Receiving address is a setting; the receiving route is F-018's; F-017 adds `answerAddressCheck` and `takeNotification`, no route; mock delivers to loopback only | Architect | G3 | Proposed |
| DEC-F017-05 | Limits reused from DEC-F007-08: 8,000 ms attempt, 30,000 ms call, 2 retries, 500 ms back-off, breaker 5 / 30,000 ms | Architect | G3 | Proposed (reuse) |
| DEC-F017-06 | P-05 mock self-throttle: 30 requests per user per 1,000 ms, `Retry-After: 1` | Tech lead | G3 | Proposed |
| DEC-F017-07 | Stable identity = `internetMessageId`; reference = immutable id | Architect | G3 | Proposed |
| DEC-F017-08 | Graph `sensitivity` → hub `privacyMarking`; anything but `normal`, or unknown, is skipped | Security lead | G3 | Proposed |
| DEC-F017-09 | Change point = base64url `{deltaToken, window}` ≤ 2,048; URL rebuilt; same-origin links only | Security lead | G3 | Proposed |
| DEC-F017-10 | Subscription lifetime asked 4,230 minutes [Confirm]; mock caps at the same | Architect | G3 | Proposed |
| DEC-F017-11 | [Confirm] vendor facts (research R-02, R-03, R-06) checked by a person; each stays marked until then | Architect (a person confirms) | Before the first sandbox run | Open |
| DEC-F017-12 / ADR-F017-04 | Owners through a fixed cast-to-hub-user mapping; plants name two seeded engagers | Test lead; architect | G3 | Proposed |
| DEC-F017-13 | "Engagers" for the opt-in half = the 20 seeded users with `personaKey` `engager`; 10 opted in, 10 not | Product owner | G3 | **Decided** (plan feedback 2 decision 10) |
| DEC-F017-14 | Pack `2.5.0` (base `335fc20`) → `2.6.0`; T001 re-reads the base and takes the next minor if another feature merges first (**Observed**: F-014, F-019, F-034, F-037, F-049 branches are also at 2.5.0) | Product owner (rule D4, merge order) | Before implement | Proposed |
| DEC-F017-15 | Generator class changes under Q3: restricted mail item → `sensitive`; 12 sensitive + 5 restricted calendar items → `general-personal`; canaries only on Retail-facing items (A-08) | Compliance owner | G3 | Proposed (Q3 **Decided**) |
| DEC-F017-16 | Simulated identity: the gateway maps the F-004 `oid` to that user's mail or calendar mock run token (the records-gateway pattern); `x-mock-token-kind: delegated` | Tech lead | G3 | Proposed |
| DEC-F017-17 | No Graph scope string in code while the scopes are `proposed` (`check_graph_scopes.py`); mocks check token kind and user, not a scope claim (listed as left out) | Security lead | G3; ends when OI-01 is approved | Proposed |
| DEC-F017-18 | Five probe sub-doors under `connector-endpoints`: `mail-message`, `mail-attachment`, `calendar-events`, `calendar-event`, `calendar-changes` | Tech lead | G3 | Proposed |
| DEC-F017-19 | Attachment ceiling: `readAttachment` refuses content above it (`bad_data` `attachment_too_large`, nothing returned), checked on the listed size before any `getAttachment` and on the decoded content. Value **Proposal**: 4,194,304 bytes (4 MiB, CON-05's document ceiling; no approved source gives a value), setting `CON02_ATTACHMENT_CEILING_BYTES`, lowered but never raised | Architect | Principle G3; value confirmed or changed before G5 | **Decided** (most restrictive option, plan feedback 2 decision 6); value open for the architect |
| DEC-F017-20 | Delta token unknown at Outlook (410 `SyncStateNotFound`) → `bad_data` `delta_expired`; nothing is passed on; the caller re-reads the window. Residual C-03 | Security lead | Behaviour G3; residual accepted before G5 | **Decided** (plan feedback 2 decision 11); residual acceptance **Open** for the security lead |
| DEC-F017-21 | Deletions and the privacy skip: a `removed` change bypasses the marking skip and carries only `eventRef` and `changeType` (the data a `deleted` notification already carries); every other entry with a missing or unknown marking is skipped (fail closed) | Security lead | Recorded G3 by the coordinator (plan feedback 2 decision 2); the security lead confirms before G5 | **Decided** (coordinator); confirmation **Open** |
| DEC-F017-22 | `takeNotification` takes a per-subscription `lookup(subscriptionRef) → {clientState, optInState} \| null`; each entry is checked on its own (`unknown_subscription`, `client_state_mismatch`, `opted_out`); refused entries counted with one diagnostic each; the connector stays stateless | Architect | G3 | **Decided** (plan feedback 2 decision 1) |
| DEC-F017-23 | Time limit per `lookup` call in `takeNotification` (threat D-04): a lookup that rejects or has not settled within `CON03_LOOKUP_TIME_LIMIT_MILLISECONDS` refuses that entry `unknown_subscription`; other entries are checked as usual; the lookups for one body run together. Value **Proposal**: 1,000 ms (no approved source gives a value), lowered but never raised (a higher value stops the factory) | Architect | Value confirmed before G5 | **Proposal** (tasks feedback 1 item 12); value open for the architect |
| OI-F017-01 | G2 note item 1: the spec heading between the feedback 3 session and the Q1 to Q8 bullets | Product owner | G3 (spec re-approved with it) | **Decided** (plan feedback 2 decision 8): heading added to `spec.md`; G2 becomes stale and G3 re-approves the spec |
| OI-F017-02 | F-043 S1 "must be settled before F-017 reaches G3": Q3 leaves F-043 Story 3 scenario 3 without input | Catalogue owner | Before F-018's spec gate | **Decided** (plan feedback 2 decision 9): stays with the catalogue owner as part of OI-09 |
| OI-F017-03 | No on-behalf-of exchange exists (F-004); needed before any sandbox run of CON-02/CON-03 | F-004 owner; security lead | Before the first sandbox run | **Open** |
| OI-01, OI-03, OI-04, OI-05, OI-07, OI-08, OI-09 | Spec open items, unchanged | as spec | as spec | **Open** |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |

No new waiver is requested.

### Decided now for the tasks stage (plan feedback 2)

- At most 40 tasks.
- The first task is the contract parse (T-CTR-00): both OpenAPI files and both seed schemas, any error fixed before other work.
- One change request per task: no task carries more than one of CR-F017-01, CR-F017-02 and the new port interfaces.
- **Assumption** (plan feedback 2: "anything else, apply the most restrictive option"): where the tasks stage meets a choice this plan leaves open, it takes the most restrictive option and records it as an assumption in `tasks.md`. Two such choices are already taken here: (1) the deleted event for T-CHG-01 is made through the calendar mock's in-process store, not a new HTTP control route, so F-002's control contract is unchanged; (2) the 410 test (T-CHG-03) uses a stubbed reply, so the mock gets no token-expiry control.

## Change requests (schema and public interface)

AGENTS.md requires an ADR and a G3 change request for a schema change and a public-interface change.

- **CR-F017-01 (data schema, F-003's pack)**: the `sys-002` and `sys-021` seed records gain `ownerUserId`, Graph-shaped `realInterfaceForm`s and the hub-side `mockSeedForm` fields of data-model §8, profiled by two new schemas; `seeded-hub-users.json` engagers gain `calendarOptIn`; `pack.json` gains `castToHubUser`; the answer key gains `connectorTests` for these items and a `calendarOptIn` summary. **Why**: FR-031 to FR-037. **Breaking?**: no for other targets (their records change only in `packVersion`); the two seeds change shape, and only the two new mocks read them. **ADR**: ADR-F017-04. **Approver**: architect at G3.
- **CR-F017-02 (shared parts, F-013 and F-043)**: two parts added to and two generic parts removed from `system-definition.ts`; five sub-door names added to F-043's door registry; two contracts listed as excluded in `served-contracts.ts`. **Breaking?**: no (additive, and the removed parts are replaced). **ADR**: ADR-F017-02. **Approver**: tech lead at G3.
- **New public in-process interfaces**: `MailPort` 1.0.0 and `CalendarPort` 1.0.0 (`contracts/outlook-ports.md`). **ADR**: ADR-F017-01, ADR-F017-03. **Approver**: architect at G3.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `connectors/outlook-mail/` | FR-001 to FR-004, FR-011 to FR-023 | None; CF-17 requires a connector |
| `connectors/outlook-calendar/` | FR-005 to FR-023 | None |
| `privacy-skip.ts` (one function) | FR-008 | A check per route (could be missed on one) |
| `change-point.ts` | FR-009, threat S-06 | Pass the delta link through (token leak risk) |
| `notifications.ts` | FR-009, FR-010 | An HTTP route in F-017 (needs F-018's records) |
| Two mocks | FR-025 to FR-030 | One combined mock; the generic seeded mock (R-11) |
| Subscriptions and change log in the calendar mock | FR-026, SIM-M365-03 | Delta only (fails SIM-M365-03 for calendar) |
| Self-throttle in each mock | FR-027, Story 4 s3 | Fault mode only (does not throttle "on its own") |
| BFF gateways (no route) | FR-019 | Calling the connectors from tests only (would not prove the BFF hop) |
| Generator extension | FR-031 to FR-039 | Hand-written seed (forbidden, SYN-SEED-01) |
| Probe sub-doors | FR-024 | None smaller |

Not added: a send operation, a mailbox list or search, mail notifications, rich notifications, a token store, a cache, a hub table, a Graph SDK, an HTTP route. No layer without a requirement remains.

## Complexity Tracking

No constitution violation; nothing to justify.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved, plus the plan feedback 2 changes (`checklists/spec-changes.md`) | `fe2a8e593cfb` → `75e5dc642c22` |
| `specs/017-outlook-mail-and-calendar/review/plan-feedback-2.md` | Plan feedback 2 (coordinator, 2026-12-05; same decisions as plan feedback 1, `372434f5e2be`) | `a9d35c72bcd8` |
| `specs/017-outlook-mail-and-calendar/reviews/plan-review.md` | Pass 1 | `39f0ad935573` |
| `specs/017-outlook-mail-and-calendar/clarifications-pending.md` | 2026-12-05 | `41d41c11f6a3` |
| `specs/017-outlook-mail-and-calendar/review/spec-feedback-1.md` | Feedback 1 | `019092bb3c24` |
| `specs/017-outlook-mail-and-calendar/review/spec-feedback-2.md` | Feedback 2 | `d74e8cd9d815` |
| `specs/017-outlook-mail-and-calendar/review/spec-feedback-3.md` | Feedback 3 | `958050ad0644` |
| `specs/017-outlook-mail-and-calendar/review/impact.md` | After feedback 3 | `80fdf19ad83f` |
| `specs/017-outlook-mail-and-calendar/reviews/spec-review.md` | Pass 3 | `1c800cf8dc15` |
| `governance/approvals/017-outlook-mail-and-calendar/G2.yaml` | 2026-12-05 | `fbf2ad9d25b4` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `docs/architecture/architecture.md` | before this change | `56910bbc11e4` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/semantics/system-of-record-matrix.yaml` | Unversioned | `5e4fb5a35f1d` |
| `governance/semantics/canonical-model-and-mapping.md` | 2.4.0 | `bfdf17b74b49` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/README.md` | 2.7.0 | `c5791a4bd9b4` |
| `specs/002-connector-framework-and-mock/plan.md` | F-002 | `03b84aa6cf4f` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 | `6b43422e2c4f` |
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | F-003 | `db5734ae0c5a` |
| `specs/004-sign-in-with-entra/plan.md` | F-004 | `bf37ec6834ed` |
| `specs/005-record-store-connector-and/plan.md` | F-005 | `412609e38497` |
| `specs/006-access-model/plan.md` | F-006 | `8a189013054f` |
| `specs/007-document-store-connector/plan.md` | F-007 | `c8c160772b3f` |
| `specs/012-background-service-and-scheduled/plan.md` | F-012 | `886534b096d6` |
| `specs/013-record-screens-framework/plan.md` | F-013 | `9b1632e95216` |
| `specs/043-scenario-engine-and-simulation/plan.md` | F-043 | `4e2a34329364` |
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043 | `cd55dda472ea` |
| `data/synthetic/config/pack.json` | 2.5.0 | `17378bc03174` |
| `data/synthetic/seeds/sys-002.json` | Pack 2.5.0 | `af03f0568722` |
| `data/synthetic/seeds/sys-021.json` | Pack 2.5.0 | `ed0086d0a52d` |
| `data/synthetic/generated/plants.json` | Pack 2.5.0 | `eb0fa7c00409` |
| `data/synthetic/generated/seeded-hub-users.json` | Pack 2.5.0 | `28786b99557d` |
| `scripts/local-system/system-definition.ts` | F-013 | `785b2e2da55f` |
| `scripts/local-system/served-contracts.ts` | F-013 | `1f5c8932a338` |
| `mocks/ring-fence-probe/door-registry.ts` | F-043 | `2a3ea045b24b` |
| `mocks/shared/engine-intake-registry.ts` | F-043 | `a0858e5cc64c` |
| `.dependency-cruiser.cjs` | Unversioned | `0896476c1943` |
| `package.json` | Unversioned | `9cfe529c501e` |
| `features.yml` | Draft backlog | `1e6a6a679132` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
