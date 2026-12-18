# Tasks: Dynamics 365, Power Apps and Power Pages connectors (F-039)

**Input**: `specs/039-dynamics-365-power-apps/` — `spec.md` (G2, `8e0acd978bf1`), `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, `nfr-verification-plan.md`, `threat-model.md`, `privacy-assessment.md`, `ring-fencing-residency.md`, `cost-model.md`, `connector-specifications/CON-19.md`, `CON-20.md`, `CON-21.md`, `mock-specifications/*.md`, `contracts/` (`dynamics-365-webapi.openapi.yaml`, `power-pages-submissions.openapi.yaml`, `f039-bff.openapi.yaml`, `connector-ports.md`, `f039-seed.schema.json`), `architecture/ADR-F039-01` to `ADR-F039-04`.

**Prerequisites**: G3 valid (**Observed**: `python3 governance/scripts/check_gate.py --feature 039 --gate G3` printed `GATE CHECK PASSED` on 2026-12-18; waiver WVR-001 in force). OI-01 is open and the build is fail-closed under DEC-F039-F042-FAIL-CLOSED: SYS-015 and SYS-019 are refused in every mode, SYS-024 replies carry no record content. No connector is set to `live`; sandbox runs are by a person.

**Tests**: Included. Every requirement has a failing test before its code (P10). A test asserts what a caller observes (a response, a refusal reason, a count in a mock's request log, a value in a file a command wrote). Expected values come from the answer key, the seed or the contract, never from what the code returns. Test ids (`T-…`) and their pass and fail criteria are those of `S/test-strategy.md`; read the row before writing the test. Each test name starts with its id and requirement id (for example `T-IT69 [FR-002] …`). Each test is seen failing first and the failing run is recorded in `S/implementation-notes.md` under "First failing run". A test that cannot fail first because earlier tasks already built what it checks is recorded as `regression guard` with the **one mutation** its task names, run once, seen failing, then reverted. Tests on seeded items count the cases they ran and fail on 0. All tests run in simulated mode, offline, with synthetic data.

**Labels**: **Source** (spec or plan ID), **Decision**, **Proposal**, **Observed**.

## Format: `- [ ] T### [P?] [US#?] [IDs] Description — files (test: ID)`

- **[P]**: can run in parallel with the other [P] tasks of its group (different files, no unfinished dependency).
- **[US#]**: the user story the task serves (user-story phases only). Tasks of Story 5 that must sit beside a connector's code (fault, request-id, filter, mode, location tests) carry `[US5]` inside the story phase of that connector.
- Tasks run in the order they appear. Paths are relative to the repository root; `S/` means `specs/039-dynamics-365-power-apps/`.
- One task per commit, message `T### [FR-###] short summary`. `tasks.md` is changed only by ticking boxes; anything else goes in `S/implementation-notes.md` (which has a "How to read this change" section and lists every plan document a task updated; the stale G3 that follows is expected and a person re-approves at G5).
- **No task writes a human-owned file**: nothing under `governance/`, `.github/`, `prompts/`, `.specify/memory/`, and not `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs`, `.spectral.yaml`, `.claude/settings.json`. No CI workflow is needed; if one is, it goes under `pipeline/proposed/` with a hand-off note. **No task edits `S/spec.md`.**
- **No package is added** (ADR-F039-01). No schedule, no write to Dynamics 365 or a site, no reply to a submitter, no screen.
- The Spec Kit feature number for scripts is `039`.

## Size and story task lists (product owner decision, held by the coordinator)

**64 tasks** (T001 to T064) against the usual 40. Whether to split F-039 is a product owner decision, as for F-033 and F-035; no build starts until it is made. Nothing is split and no story is dropped here. If the owner chooses a split, the tasks of each story are:

| Group | Tasks |
|---|---|
| Setup and shared (all stories) | T001 to T013 |
| Story 4, seeds and answer key | T014 to T020 |
| Story 6, mocks | T021 to T029 |
| Story 1, Dynamics 365 read (CON-19) | T030 to T036 |
| Story 3, Power Pages read (CON-21) | T037 to T042 |
| Story 2, Power App actions (CON-20) | T043 to T049 |
| Story 5, cross-connector | T050 to T053 (its per-connector tests sit inside T031, T032, T037, T038, T044) |
| Closing | T054 to T064 |

Cross-links to watch if split: T036, T042 and T048 all edit `services/bff/src/server.ts`; T061 follows every task that reads a seed.

## Phase order and why it differs from story priority

Stories 1 to 4 are P1, Stories 5 and 6 are P2. The phases follow the build order in `plan.md` ("Task order for G4"): shared modules and identity (Phase 2); seeds and answer key, which every later test reads (US4, Phase 3); the three mocks, each before its connector (CF-17; US6, Phase 4); CON-19 and its routes (US1, Phase 5); CON-21 and its job (US3, Phase 6); the caller rule, CON-20 and the app-action routes (US2, Phase 7); cross-connector behaviour (US5, Phase 8); closing work, with the pack version raised last (Phase 9).

## Required task types (preset addendum)

| Type | Where | Note |
|---|---|---|
| Contract files and contract tests before code | T001, T002, T004; T021, T023, T035, T045 | The five contract files exist from the plan; T002 checks them before any code reads them |
| Unit tests, then the code | every phase | Each test task sits before the build task it proves |
| Access tests: grant and refusal; new surfaces in the ring-fencing pack | T021, T035, T043 to T045, T049 | New doors (app actions, Dynamics routes) join the probe at T049 |
| Mock service and its seed before the connector | T014 to T029 before T030 onward | `mocks/dynamics-365/`, `mocks/power-pages/`, `mocks/power-apps-client/`, separate from `connectors/` |
| Connector in simulated mode: specification, mapping, contract tests, five fault modes, data-class filter test | T030 to T034, T037 to T040, T043 to T048 | D11 files are `S/connector-specifications/`; T052 checks them against the code |
| Note of what a person must run in sandbox mode | T053 | `S/sandbox-handoff.md` (T-SBX-01 to 03) |
| Accessibility checks | Not applicable | No screen (P13, P21) |
| Observability: correlation id, logs, diagnostics, alerts | T032, T035, T038, T045, T054 | Payload-free diagnostics; no metric or alert (nothing is hosted; production monitoring is F-011's) |
| Security: threat-model controls and their tests; scans | T043 to T045, T055 | Every row of `S/threat-model.md` mapped to a passing test or a person's check |
| Residency check for any new component or region | T005, T007, T056 | `check_residency.py`, `check_graph_scopes.py` |
| Performance test for each budget the plan names | T027, T032, T038, T057 | 5-minute ready; 2,000 ms and 9,000 ms test-only limits; request-limit headroom is F-036's |
| Infrastructure code | Not applicable | No cloud resource in simulated mode; T029 proves the mocks are not in a deployment inventory |
| Documents and diagrams | T004, T052, T058 to T060 | Architecture §32, ADRs, connector and mock specifications, run book, release notes |

---

## Phase 1: Setup

**Purpose**: Make the served-contract guard know the new files first (so `npm test` is green from the start), check the contracts, then record the base. Do these in order: T001, T002, T003.

- [X] T001 [FR-016, FR-017] **Do this first, before the base check in T003.** Create `S/implementation-notes.md` with the headings "Progress", "First failing run", "Plan documents updated", "Base values", "Hand-offs", "Regression guards" and "How to read this change". Then make the served-contract guard know the F-039 files, so `npm test` is green from the first task (option B of analysis H1; the guard is never left red): (a) list the two vendor slices (`dynamics-365-webapi.openapi.yaml`, `power-pages-submissions.openapi.yaml`) in `EXCLUDED_CONTRACTS` as vendor interfaces the connectors call and the mocks copy; (b) list `f039-bff.openapi.yaml` in `SERVED_CONTRACTS` (`servedBy: "backend"`, feature `F-039`) now, not at T036; (c) so the door checks that read `SERVED_CONTRACTS` stay green, add its five operations to the server's route table answering **501 with no body** (the pattern F-021, F-033 and F-035 use), and a `tests/support/f039-doors.ts` list `F039_DOORS_NOT_BUILT` of the five operation ids, with an F-039 line in the not-built allowance in `tests/system/door-inventory.test.ts` and a test that fails if a built door stays listed (the list only shrinks: T036 removes the four Dynamics ids, T048 the app-action id). Once built and catalogued, the four Dynamics doors answer 503 (fail-closed, OI-01), which that inventory reports as "unavailable with no fault set": add the F-039 Dynamics operation ids to its allowance, with a comment citing DEC-F039-F042-FAIL-CLOSED, and record it under "Plan documents updated" and "Hand-offs" for the reviewer (PROPOSAL). If Spectral is already installed run `spectral lint -r .spectral.yaml` on the three files; if not (**Observed** absent from `package.json`) record the lint as `not run` (DEC-F039-17); do not install it. Test first: run `tests/contract/served-contracts.test.ts` and see "no OpenAPI file under specs/ is left unlisted" fail on the three F-039 files, then pass after (a) and (b); then run `tests/system/door-inventory.test.ts` and `tests/contract/record-door-conventions.test.ts` and see them pass with the 501 allowance. **Done means `npm test` is fully green after T001**, and it stays green after every later task — `scripts/local-system/served-contracts.ts`, `services/bff/src/server.ts`, `tests/support/f039-doors.ts`, `tests/system/door-inventory.test.ts`, `S/implementation-notes.md` (test: `tests/contract/served-contracts.test.ts`, failing before the edit)
- [X] T002 [P] [FR-016, SIM-CON-03, SIM-MCK-01] T-CTR-00: the three OpenAPI files (`S/contracts/dynamics-365-webapi.openapi.yaml`, `power-pages-submissions.openapi.yaml`, `f039-bff.openapi.yaml`) load with F-002 `loadOpenApiContract`, every `$ref` resolves, every property, parameter and header carries `x-data-class`, and a temporary copy with one tag removed fails the load naming it; `S/contracts/f039-seed.schema.json` compiles with Ajv 2020 (`x-data-class` registered as an annotation keyword). The contracts already exist, so record this as a regression guard; mutation: remove one `x-data-class` — `tests/contract/f039-contract.test.ts` (test: T-CTR-00)
- [X] T003 [FR-030, FR-033] Record the base, after T001. Under "Base values" read (do not copy from the plan): `packVersion` in `data/synthetic/config/pack.json` (**Observed** `2.31.0`); the number of files in `data/synthetic/seeds/` (**Observed** 25); runtime and dev package versions in `package.json`; that `npm run build`, `lint`, `type-check`, `generate`, `validate`, `reconcile` and `npm test` pass on the base **with T001's listing in place** (stop with a G01 note if one fails; after T001 none is expected to fail). Then, before any generator change, write the "before" fixture T-SEED-07 and T016 compare with: for each file in `data/synthetic/seeds/` except `sys-015.json`, `sys-019.json`, `sys-024.json` (22 files), the SHA-256 of the parsed content with every `packVersion` property removed, and the Local volumes — `S/implementation-notes.md`, `tests/fixtures/f039-seed/seeds-before.json` (test: none here; T016 reads the fixture)

**Checkpoint**: the F-039 contracts are listed and `npm test` is green, the contracts parse, the base is recorded.

---

## Phase 2: Foundational — shared modules, identity, access-model export

**Purpose**: What every story needs: the catalogue reader, the GET-only client, the caller application claim. **No story starts before this phase is done.**

- [X] T004 [P] [FR-001, FR-007, NFR-SEC-A11] Write CR-F039-02 in the form of F-019's and F-040's change requests: names `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml`, the version change 1.1.0 → 1.2.0, what changes (test-token field `clientApp`, `web-app` default, `power-app`; client `srih-sim-power-app` for user tokens; client `srih-sim-portal-reader` for `client_credentials`; `VerifiedClaims.azp`), that approval is the G3 acceptance of ADR-F039-02 and ADR-F039-03, and that F-004's G3 goes stale when T013 lands and is re-approved at F-039's code gate. **Then change the contract before any code**: version 1.2.0, no new path, `x-data-class` on every new field — `S/architecture/change-requests.md`, `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml`, `S/implementation-notes.md` (test: the existing identity-mock contract tests still pass; the new fields are proved by T012)
- [X] T005 [P] [FR-013, NFR-ARC-02, NFR-INT-08] T-CAT-01 failing: `recordedLocationIsAustralia` accepts `Australia`, `Australia geography` and the four regions; refuses `<must be Australia>`, `""`, `undefined`, `Australia <tbc>` and `New Zealand`; `readCatalogueEntry` reads SYS-015, SYS-019 and SYS-024 as catalogue 2.7.0 holds them (`data_classes: []`; placeholder, placeholder, "Australia geography"); the catalogue is read again on every call (a changed file is honoured on the next call) — `tests/unit/f039-catalogue-entry.test.ts` (test: T-CAT-01)
- [X] T006 [P] [FR-013] T-TOV-01 failing: `testOnlyCatalogueEntry` is accepted only as a code argument, only when the mode is `simulated` and `NODE_ENV=test`; any other combination is refused with an explicit error; no setting and no environment variable can carry it; the environment factories and `startSystem()` never pass it — `tests/security/f039-test-only-catalogue.test.ts` (test: T-TOV-01)
- [X] T007 [FR-013, NFR-ARC-02] Implement `connectors/shared/catalogue-entry.ts` (`readCatalogueEntry`, `recordedLocationIsAustralia`, the `testOnlyCatalogueEntry` guard) per `S/data-model.md` §2 and ADR-F039-04. A placeholder is never Australia — `connectors/shared/catalogue-entry.ts` (test: T-CAT-01, T-TOV-01)
- [X] T008 [FR-013] CR-F039-01: make CON-23's `catalogueDataClasses` and `catalogueResidency` wrappers over the shared reader, behaviour unchanged, `CATALOGUE_PATH` re-exported. First run F-041's own suites unchanged (they are the guard), and add one equivalence case; mutation: make the wrapper return the first entry only — `connectors/saas-product/settings.ts`, `tests/unit/f039-catalogue-wrapper.test.ts` (test: F-041's `con-23-*` suites pass unchanged; regression guard)
- [X] T009 [P] [FR-001, FR-007, FR-011] T-TLS-01 and the paging part of T-PAGE-01 failing, against a stub transport: the client sends GET only (a POST, PATCH, PUT or DELETE call is refused before any request); it refuses `http:` and TLS below 1.2; it follows `@odata.nextLink` to the end within `maxPages`; a next link on another origin gives `bad_data` and 0 further calls — `tests/unit/f039-dataverse-read-client.test.ts` (test: T-TLS-01, T-PAGE-01)
- [X] T010 [FR-001, FR-007, FR-011] Implement `connectors/shared/dataverse-read-client.ts` with `node:https`, no package (ADR-F039-01) — `connectors/shared/dataverse-read-client.ts` (test: T-TLS-01, T-PAGE-01)
- [X] T011 [P] [FR-006] CR-F039-06: export `isRingFenced` from `packages/access-model/logged-read.ts` unchanged. Test: a ring-fenced scope gives `true` and an ordinary scope `false`, through the export; existing F-006 tests pass unchanged. Mutation: invert the return value — `packages/access-model/logged-read.ts`, `tests/unit/f039-is-ring-fenced.test.ts` (test: regression guard)
- [X] T012 [P] [FR-001, FR-007, FR-019, FR-023, NFR-SEC-A11, NFR-INT-10] T-ID-01 failing (recorded as a new row under "Plan documents updated"): a test token with `clientApp: "power-app"` carries `azp` = `srih-sim-power-app`; default tokens carry the web client as `azp`; `client_credentials` for `srih-sim-portal-reader` gives an app token (`idtyp: app`, `simulated: true`, no `scp`); a wrong credential gives 401 `invalid_client`; an unknown scope gives 400 `invalid_scope`; no real-looking token is ever issued; existing clients are unchanged — `tests/security/f039-identity.test.ts` (test: T-ID-01)
- [X] T013 [FR-001, FR-006, FR-007] Implement the identity-mock clients and `VerifiedClaims.azp`; defaults unchanged — `mocks/identity/identity-settings.ts`, `mocks/identity/token-claims.ts`, `mocks/identity/test-token-routes.ts`, `mocks/identity/oidc-routes.ts`, `services/bff/src/auth/token-verifier.ts`, `services/bff/src/auth/jose-token-verifier.ts` (test: T-ID-01; F-004 suites pass unchanged)

**Checkpoint**: shared reader, client, identity and export are in; F-041 and F-004 suites still pass.

---

## Phase 3: User Story 4 — Seeds and answer key built from the pack (Priority: P1)

**Goal**: The pack build produces the CON-19, CON-20 and CON-21 data, three seeds and the answer key, by script, at the branch's pack version.

**Independent Test**: Run `npm run generate`, count the items in each seed, check each against the pack and the answer key.

- [X] T014 [P] [US4] [FR-028, FR-029, FR-030, FR-031, SIM-DAT-01, SIM-DAT-03, SYN-SAF-03, SYN-SAF-04, SYN-SAF-10, SYN-TIM-01, SYN-SEED-02, SYN-CHK-19] T-SEED-01, T-SEED-02 and T-SEED-05 failing: `sys-015` holds 10 `dynamics-account` + 40 `dynamics-contact` + 2 fixtures, exactly 2 out-of-date titles, exactly 2 access plants; `sys-024` holds 20 `power-app-call` + 2 fixtures, at least 4 calls by users without the role; `sys-019` holds 30 `portal-submission` + 2 fixtures. The test counts produced items and fails on a count that differs from these numbers. Every item carries `scope`, `sensitivity`, `responsiblePersonId`, `permittedViewers` and an integer `dateOffset`; every viewer is a seeded user or `SERVICE-CON-21`; none is `restricted`, ring-fenced or holds an `opinion` field; every contact and submitter is in the cast; every submission text is one of the six procedural templates; every item carries the simulated-data marking — `tests/unit/f039-seed-items.test.ts` (test: T-SEED-01, T-SEED-02, T-SEED-05)
- [X] T015 [P] [US4] [FR-032] T-KEY-01, T-KEY-02 and T-CAT-02 failing: every new item and each of the 6 fixtures has an entry with `seededBackends`, `catalogueVersion`, `asCatalogued`, `withTestOnlyCatalogueView` and `faultTests`; every `power-app-call` entry lists `leftOut: ["restricted","opinion"]`; the key's `catalogueVersion` equals the catalogue's `version`; entries validate against `f039-seed.schema.json` `$defs.AnswerKeyEntry` with undeclared properties refused — `tests/unit/f039-answer-key.test.ts` (test: T-KEY-01, T-KEY-02, T-CAT-02)
- [X] T016 [P] [US4] [FR-030, FR-033, SYN-CHK-15, SYN-CHK-18, SYN-SEED-05] T-SEED-04, T-SEED-06 and T-SEED-07 failing: every item is in the pack or is a listed fixture and its `realInterfaceForm` and `mockSeedForm` agree; a hand edit of any of the three seeds is reported by the reconcile check as not matching the pack build; two builds give byte-identical seeds; the 22 other seeds equal `seeds-before.json` once `packVersion` is removed — `tests/contract/f039-seed-routing.test.ts` (test: T-SEED-04, T-SEED-06, T-SEED-07)
- [X] T017 [US4] [FR-028, FR-029, FR-030, FR-031, SYN-EXT-01, SYN-EXT-04, SYN-EXT-05, SYN-SEED-01, SYN-SEED-06, NFR-AI-11, NFR-AI-12] CR-F039-04: add item kinds `dynamics-account`, `dynamics-contact`, `power-app-call`, `portal-submission`, rules DSB-01 to DSB-04, PCB-01, PSB-01, PSB-02, routing R17 to R20 and the two fixtures per seed with real-interface forms. Built from existing pack items only; no new name. The pack version stays `2.31.0` here (raised at T061) — `data/synthetic/f039-items.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/derive-seeds.ts`, `data/synthetic/config/seed-routing.json` (test: T014)
- [X] T018 [US4] [FR-032, SYN-KEY-04, SYN-KEY-06] Implement the answer key: per item, `asCatalogued` (`forbidden:location_not_approved` for CON-19 and CON-21; `allowed:held_back` or `refused:not_allowed` for CON-20) and `withTestOnlyCatalogueView` (`visibleTo`, `notVisibleTo`, `titleOutOfDate`, `handedOnOnce`, `appCallOutcome`, `returnedFields`, `leftOut`), and `faultTests`. U1 and U2 are named in the key, and so is one seeded user who can see no Dynamics 365 record (no item lists that user in `visibleTo`; T035 reads it; if the cast has no such user, use an existing cast user with no Dynamics role and no responsible-person entry) — `data/synthetic/f039-answer-key.ts` (test: T015)
- [X] T019 [US4] [FR-030, FR-033] Make the reconcile and routing checks know the new kinds, then run `npm run generate`, `npm run validate`, `npm run reconcile`. The seeds are written by the script, never by hand. Open each of the three seeds and count the items against T014 — `data/synthetic/reconcile-seeds.ts`, `data/synthetic/seeds/sys-015.json`, `data/synthetic/seeds/sys-019.json`, `data/synthetic/seeds/sys-024.json`, `S/implementation-notes.md` (test: T014, T016)
- [X] T020 [P] [US4] [FR-032] T-KEY-03 guard: no product module imports the answer key, checked by `product-code-never-imports-mocks` and a grep test over `apps/`, `services/`, `connectors/`, `packages/`. Mutation: add an import of `f039-answer-key.ts` to one product file — `tests/security/f039-key-not-imported.test.ts` (test: T-KEY-03; regression guard)

**Checkpoint**: Story 4 sc. 1 to 7 hold; seeds and key exist at `2.31.0`.

---

## Phase 4: User Story 6 — Mocks that look like the real interfaces (Priority: P2, built before the connectors)

**Goal**: Three mocks start with `npm run start:local`, need no tenant, answer like the documented interfaces and apply the seed's access rules.

**Independent Test**: Start everything with the one command; exercise each mock's operations, fault modes, reset and status page.

- [X] T021 [P] [US6] [FR-002, FR-019, FR-020, FR-021, FR-022, FR-023, FR-024, FR-025, NFR-INT-09, NFR-INT-11, SIM-MCK-05, SIM-MCK-06, SIM-MCK-07, SIM-MCK-15, SIM-MCK-16, SIM-MCK-17, SIM-M365-01, SIM-M365-02, SIM-M365-04, SIM-M365-05] Dynamics mock tests failing (T-MCK-02, T-MCK-03, T-MCK-04, T-MCK-05, T-MCK-06, T-CTR-01, T-SEED-03): refuses no token, a token not issued by the identity mock, a real-looking token and an app token; returns exactly the seed's `permittedViewers` view for each seeded user, hidden and missing give the same 404 (DYN-02); throttled gives 429 with `Retry-After`, slow delays 10 s, down gives 503, bad data a malformed reply, duplicate repeats an item; status page, request log and reset to seed; the description states version, copied interface version and left-out list; every reply validates against `dynamics-365-webapi.openapi.yaml` with undeclared properties refused; a seed from another pack version is refused and the mock does not serve; **an item with no readable sensitivity is treated as the most restrictive level** (edge case, P7): in a test copy of the seed one item has its sensitivity removed, only its responsible person gets it, and every other seeded user gets the same 404 as for a hidden item — `tests/contract/f039-dynamics-mock.test.ts` (test: listed ids)
- [X] T022 [US6] [FR-019, FR-021, FR-022, FR-023, FR-024, FR-025, SIM-MCK-03, SIM-MCK-04, SIM-MCK-10, SIM-MCK-13] Implement the Dynamics 365 mock on port 3455 (DEC-F039-15), rules DYN-01 to DYN-06, in-memory state, received-fields record, `description.ts`; imports the F-005 OData helpers; credential from the `SecretStore`, no real-looking token — `mocks/dynamics-365/server.ts`, `mocks/dynamics-365/store.ts`, `mocks/dynamics-365/rules.ts`, `mocks/dynamics-365/faults.ts`, `mocks/dynamics-365/description.ts` (test: T021)
- [X] T023 [P] [US6] [FR-019, FR-020, FR-021, FR-022, FR-023, FR-024, FR-025, NFR-INT-09] Portal site mock tests failing (T-MCK-02 to T-MCK-06, T-CTR-02, T-SEED-03): refuses every token but CON-21's service client (PRT-01; a user token and an unknown token are refused); list and read only, any write method gives 405; fault modes, request log, reset, status page, description; replies validate against `power-pages-submissions.openapi.yaml`; an item with no readable sensitivity is treated as the most restrictive level (edge case, P7): in a test copy of the seed one submission has its sensitivity removed, and the service client gets the same 404 as for a hidden item unless the seed names `SERVICE-CON-21` as its responsible person — `tests/contract/f039-portal-mock.test.ts` (test: listed ids)
- [X] T024 [US6] [FR-019, FR-021, FR-022, FR-023, FR-024, FR-025] Implement the portal site mock on port 3456, rules PRT-01 to PRT-05 — `mocks/power-pages/server.ts`, `mocks/power-pages/store.ts`, `mocks/power-pages/rules.ts`, `mocks/power-pages/faults.ts`, `mocks/power-pages/description.ts` (test: T023)
- [X] T025 [P] [US6] [FR-004, FR-019, FR-020, FR-021, FR-022, FR-023, FR-025] App client mock tests failing (T-MCK-02, T-MCK-05, T-MCK-06, T-SEED-03): it runs the 20 scripted calls as named users (APC-01 to APC-04), each with a `power-app` token from the identity mock, against a stub BFF; "bad data" means a malformed call and "duplicate" the same call twice; no down, slow or throttled fault; it records the fields it received in each reply (`received-fields`); its status page lists the calls and outcomes; description lists the left-out faults (A-03) — `tests/contract/f039-app-client-mock.test.ts` (test: listed ids)
- [X] T026 [US6] [FR-004, FR-019, FR-020, FR-021, FR-022] Implement the app client mock on port 3457 — `mocks/power-apps-client/server.ts`, `mocks/power-apps-client/script-runner.ts`, `mocks/power-apps-client/received-fields.ts`, `mocks/power-apps-client/description.ts` (test: T025)
- [X] T027 [P] [US6] [FR-026, NFR-INT-09, SIM-TEN-08] T-MCK-01 failing: `npm run start:local` with outbound network blocked except loopback serves the three mocks with every other mock within 5 minutes (a timing assertion on the start, SC-005); the parts `dynamics-365-mock`, `portal-site-mock` and `app-client-mock` replace `mock-SYS-015`, `mock-SYS-019` and `mock-SYS-024`; a mock that is not ready makes the command exit unsuccessfully — `tests/integration/f039-start.test.ts` (test: T-MCK-01)
- [X] T028 [US6] [FR-026, SIM-MCK-02] CR-F039-05 (mock part): add the three parts and ports 3455 to 3457; add `sys-015`, `sys-019` and `sys-024` to `SEEDS_WITH_THEIR_OWN_PART`; remove the three generic readiness parts — `scripts/local-system/system-definition.ts`, `scripts/local-system/start-system.ts` (test: T027)
- [X] T029 [P] [US6] [FR-027, NFR-INT-10, SIM-MCK-18, SIM-CON-10] T-MCK-07 guard: no client-environment deployment inventory lists the three mocks, `mocks/` is not imported by product code, and no mock accepts or issues a credential that works on a real system. Mutation: import a mock from a connector file — `tests/security/f039-mocks-separate.test.ts` (test: T-MCK-07; regression guard)

**Checkpoint**: Story 6 sc. 1 to 7 hold with the generic mocks replaced.

---

## Phase 5: User Story 1 — Read Dynamics 365 accounts and contacts as the signed-in user (Priority: P1) 🎯 MVP

**Goal**: A hub user's request reaches the Dynamics mock through the BFF and CON-19 as that user. Today (OI-01 open) it is refused with 503 and the mock receives no call; under the test-only view, exactly the visible records come back.

**Independent Test**: Start the system; call `GET /api/v1/dynamics/contacts` as U1 and U2; compare with the answer key (`asCatalogued` and, under the view, `withTestOnlyCatalogueView`).

- [X] T030 [P] [US1] [FR-003, FR-015, FR-025, FR-034, NFR-INT-08, FS-DM-07, SIM-CON-08] T-MAP-01, T-MAP-02, T-DCF-01 failing (CON-19): the column-to-field mapping equals `S/data-model.md` §3.1; a reply column not in the mapping (`mobilephone`, `birthdate`, `governmentid`) is not passed on and is named in `omittedFieldNames`; with the view (`public`, `general`, `general-personal`) a test-supplied reply holding a planted `restricted` record, an `opinion` field and a `sensitive` field passes **3 of 3** absent to the hub, after the test first checks that all three are in its input. The test fails if a mapped field is missing — `tests/unit/con-19-mapping.test.ts` (test: T-MAP-01, T-MAP-02, T-DCF-01)
- [X] T031 [P] [US1] [US5] [FR-001, FR-010, FR-012, FR-013, NFR-INT-02, NFR-INT-05, SIM-CON-04, SIM-MCK-08, SIM-MCK-11, SIM-CON-09] CON-19 operations and refusals failing: T-OPS-01 (`health()` gives `{unknown, disabled}` today and a disabled connector makes no call; `capabilities()` lists the four reads only); T-ERR-01 (every failure the stub client and faults can raise is one of the nine categories); T-MODE-01 part (a) (`CON19_MODE=live` is refused by the factory and the connector stays off); T-MODE-02 (sandbox changes only settings and gives `setting_missing` without them); T-LOC-01 (location outside Australia, missing or a placeholder gives `forbidden: location_not_approved` in simulated, sandbox and live settings, with 0 calls); a request for any other record type, or a create, change or delete, is refused as an operation not offered and the mock receives no call (Story 1 sc. 3) — `tests/unit/con-19-connector.test.ts` (test: T-OPS-01, T-ERR-01, T-MODE-01, T-MODE-02, T-LOC-01)
- [X] T032 [P] [US1] [US5] [FR-011, FR-014, FR-020, NFR-INT-03, NFR-AVL-11, SIM-CON-05, SIM-MCK-12, SIM-MCK-09] CON-19 fault and request-id tests failing, under the test-only view, against the Dynamics mock: T-FLT-01 (throttled: the next call waits at least `Retry-After`; F-002 `SimulatedClock`), T-FLT-02 (slow: `timeout` at 2,000 ms per attempt, 9,000 ms per call), T-FLT-03 (down repeatedly: breaker open, `unavailable`, no call during the period), T-FLT-04 (bad data: `bad_data`, reported, next item processed), T-FLT-05 (duplicate: one item returned once); 0 lost and 0 twice against `faultTests`; T-PAGE-01 (a `pageToken` that does not verify gives `bad_data` and 0 further calls); T-RID-01 connector part (the request id is in the diagnostic and in the mock's log); **token expiry mid-read** (edge case, FR-001): under the view, a paged read whose test token expires on page 2 (expiry set with the `SimulatedClock`) gives `not_signed_in`, the mock's request log shows **no call after page 1** and no call under any other token or identity, and page 1's items are not presented as a complete result — `tests/integration/con-19-faults.test.ts` (test: T-FLT-01 to T-FLT-05, T-PAGE-01, T-RID-01, token expiry mid-read)
- [X] T033 [US1] [FR-001, FR-003, FR-010, FR-011, FR-012, FR-015, FR-016, FR-013, SIM-CON-06, SIM-CON-07] Implement CON-19, first part: `port.ts` (`DynamicsPort`, four reads), `settings.ts` (`CON19_*`; the mode read nowhere else), `mapping.ts` (one place; `$select` mapped only), `vendor-errors.ts` (vendor error to the nine categories), `page-token.ts` (signed opaque wrapper of the next link) — `connectors/dynamics-365/port.ts`, `connectors/dynamics-365/settings.ts`, `connectors/dynamics-365/mapping.ts`, `connectors/dynamics-365/vendor-errors.ts`, `connectors/dynamics-365/page-token.ts` (test: T030, T031)
- [X] T034 [US1] [FR-001, FR-010 to FR-014, FR-016, SIM-CON-01] Implement CON-19, second part: `dynamics-connector.ts` (the four operations as the user, order of checks per `S/data-model.md` §2 with the catalogue read per call, retry, timeout, breaker, limiter, payload-free diagnostic, `health`, `capabilities`), `index.ts` (factory; refuses `live`), and `SPEC.md` copied from `S/connector-specifications/CON-19.md` with the values the code uses — `connectors/dynamics-365/dynamics-connector.ts`, `connectors/dynamics-365/index.ts`, `connectors/dynamics-365/SPEC.md` (test: T030, T031, T032)
- [X] T035 [P] [US1] [FR-002, FR-013, FR-014, FR-017, FR-018, FR-032, NFR-RF-01, NFR-INT-07] BFF-level tests failing, through `startSystem()` (P10): **T-IT69** as U1 and U2 `GET /api/v1/dynamics/contacts` gives **503 unavailable**, the Dynamics mock's request log has **0** entries, `health()` gives `{unknown, disabled}`, each result equals `asCatalogued.T-IT69` and at least one answer-key case ran; **T-IT69-VIEW [view]** each user gets exactly `visibleTo`, U1 gets 404 or empty for both access plants and U2 gets both, the mock log shows each call with that user's own `oid`, each `titleOutOfDate` contact returns the Dynamics 365 title, and the record store mock's log has **no** write; **the zero-visibility user** of T018 gets the answer key's value for the empty case: **200 with an empty list** (no item in `withTestOnlyCatalogueView.visibleTo` names that user), not an error and not a count, so the reply does not show that records exist, and the mock's log shows the call with that user's own `oid`; **T-RID-01** one `X-Request-Id` from the test client is in the BFF log, the connector diagnostic and the Dynamics mock's log (the test client stands in for the web app because F-039 adds no screen: a PROPOSAL the approver accepts at G4, recorded under "Hand-offs" in `S/implementation-notes.md`); **T-CTR-03** (Dynamics part) 200, 400, 401, 403, 404, 429, 502, 503, 504 replies validate against `f039-bff.openapi.yaml` with undeclared properties refused — `tests/integration/f039-dynamics-routes.test.ts` (test: T-IT69, T-IT69-VIEW, T-RID-01, T-CTR-03)
- [X] T036 [US1] [FR-001, FR-014, FR-017, FR-018] Implement the four BFF routes `/api/v1/dynamics/*` onto CON-19 (user's token passed through; no cache; 503 while disabled), add the log reasons, replace the 501 stubs of T001 with the real handlers for the four Dynamics operations and remove their ids from `F039_DOORS_NOT_BUILT`, and register the routes for the probe's plan (CR-F039-03, CR-F039-05). The contract is already in `SERVED_CONTRACTS` (T001) — `services/bff/src/dynamics/`, `services/bff/src/server.ts`, `services/bff/src/logging/auth-log.ts`, `tests/support/f039-doors.ts`, `scripts/local-system/start-system.ts` (test: T035; `npm test` stays green)

**Checkpoint**: Story 1 sc. 1 to 5 hold as the fail-closed result now and under the view; MVP scope.

---

## Phase 6: User Story 3 — Read Power Pages submissions exactly once (Priority: P1)

**Goal**: The `portal-submission-read` job reads submissions as CON-21's own read-only identity and hands each on once. Today it ends `refused`; under the view it hands on 30 of 30.

**Independent Test**: Start the job twice under the view and count what is handed on.

- [X] T037 [P] [US3] [US5] [FR-007, FR-010, FR-012, FR-013, FR-015, FR-025, FR-034, NFR-INT-08, NFR-SEC-A11, SIM-CON-04, SIM-CON-08, SIM-MCK-11] CON-21 tests failing: T-MAP-03 (mapping equals `S/data-model.md` §3.2); T-DCF-02 (planted `restricted` record, `opinion` field and unapproved-class field: 3 of 3 absent from `handedOn`, input checked first); T-OPS-01, T-ERR-01, T-MODE-01 part (a), T-MODE-02, T-LOC-01 as T031 for CON-21 (placeholder location: `forbidden: location_not_approved`, 0 calls); a user token is refused (PRT-01 and the connector uses only its own service identity); no write method exists on the port — `tests/unit/con-21-connector.test.ts` (test: T-MAP-03, T-DCF-02, T-OPS-01, T-ERR-01, T-MODE-01, T-MODE-02, T-LOC-01)
- [X] T038 [P] [US3] [US5] [FR-008, FR-011, FR-014, FR-020, NFR-INT-03, NFR-AVL-11, SIM-CON-05, SIM-MCK-12] CON-21 exactly-once, fault and request-id tests failing: T-EXO-01 (stub client: a failure on page 2 gives page 1's items plus `interruptedBy`; the next read gives the rest and none twice; an item that fails the contract is `rejected` and not recorded; the identifier is recorded before the item is returned); T-FLT-06 to T-FLT-10 (the five modes under the view: a submission is never lost or handed on twice across a fault and the next read; 2,000 ms and 9,000 ms limits); T-RID-02 (the job run's request id is in the diagnostic and the portal mock's log) — `tests/unit/con-21-exactly-once.test.ts`, `tests/integration/con-21-faults.test.ts` (test: T-EXO-01, T-FLT-06 to T-FLT-10, T-RID-02)
- [X] T039 [US3] [FR-007, FR-010, FR-011, FR-012, FR-015, FR-016, SIM-CON-06, SIM-CON-07] Implement CON-21, first part: `port.ts` (`PortalSubmissionsPort`, list and read only), `settings.ts` (`CON21_*`), `service-token.ts` (own client `srih-sim-portal-reader`, secret from the `SecretStore`), `mapping.ts`, `vendor-errors.ts` — `connectors/power-pages/port.ts`, `connectors/power-pages/settings.ts`, `connectors/power-pages/service-token.ts`, `connectors/power-pages/mapping.ts`, `connectors/power-pages/vendor-errors.ts` (test: T037)
- [X] T040 [US3] [FR-007, FR-008, FR-010 to FR-014, FR-016, FR-018, SIM-CON-01] Implement CON-21, second part: `exactly-once.ts` (skip handed-on and duplicate ids; record before return; no `createdon` cursor, DEC-F039-05), `power-pages-connector.ts` (GET only through the shared client), `index.ts` (factory; refuses `live`), `SPEC.md` copied from `S/connector-specifications/CON-21.md` — `connectors/power-pages/exactly-once.ts`, `connectors/power-pages/power-pages-connector.ts`, `connectors/power-pages/index.ts`, `connectors/power-pages/SPEC.md` (test: T037, T038)
- [X] T041 [P] [US3] [FR-007, FR-008, FR-009, FR-013, FR-018, FR-026, NFR-INT-13, NFR-INT-07] Job tests failing, through `startSystem()`: **T-IT117** the job started by `test-runner` in the started background service ends `refused` with `location_not_approved`, the portal mock's log has **0** entries, the handed-on count stays 0, equal to `asCatalogued.T-IT117`; **T-IT117-VIEW [view]** the first read hands on 30 of 30 once each, the second read hands on 0, under the duplicate fault the duplicated submission is handed on once, the mock log shows the service client only; **T-JOB-01** the started background service lists `portal-submission-read` with no schedule; **T-MCK-08** after a full view read the portal mock's log holds only GET list and read: 0 writes and 0 items addressed to a submitter — `tests/integration/f039-portal-job.test.ts` (test: T-IT117, T-IT117-VIEW, T-JOB-01, T-MCK-08)
- [X] T042 [US3] [FR-007, FR-008, FR-014, FR-018] Add the F-012 `Job` `portal-submission-read` (no schedule, `test-runner` trigger only; job-created request id) and the in-memory `HandedOnSubmissions` port (DEC-F039-07); register the job and CON-21 in the simulated background start (CR-F039-05) — `services/background/src/jobs/portal-submission-read.ts`, `scripts/start-background-simulated.ts` (test: T041)

**Checkpoint**: Story 3 sc. 1 to 4 hold; nothing is written to the site and nothing is sent to a submitter.

---

## Phase 7: User Story 2 — A Power App calls hub actions as a named user (Priority: P1)

**Goal**: A Power App calls four existing read actions as its user, gets no wider access than the web app, never receives `restricted` or `opinion` content, and cannot use any web route.

**Independent Test**: Run the app client mock's 20 scripted calls against the started BFF and compare each outcome with the answer key.

- [X] T043 [P] [US2] [FR-005, FR-006, NFR-SEC-A12, NFR-SEC-L01, NFR-RF-01] Caller-application tests failing (ADR-F039-03, DEC-F039-13): **T-CALLER-01** a `power-app` token (its `azp` listed in `CON20_POWER_APP_CLIENT_IDS`) on every `/api` route in the route table except app actions gives **403 not_allowed**, log reason `caller_not_allowed_on_route` and an `access.denied` event; **T-CALLER-02** a `web-app` token on `/api/v1/app-actions/list-stakeholders` gives 403 with the same reason; **T-CALLER-04** no token, an expired token or a token from another issuer gives 401 on app-action routes exactly as on web routes; **T-CALLER-05** an empty `CON20_POWER_APP_CLIENT_IDS` gives 403 on every app-action call and on every web and Dynamics route for the Power App client's token; **T-CALLER-06** a token whose `azp` is neither the web client nor listed (`test-azp-not-listed`) gives 403 on **every** route built from the route table, so a new route is covered, and no route answers 200; **T-CALLER-07** two listed client ids each get 200 or the action's own refusal on app actions and 403 elsewhere, a third gets 403 everywhere, and a `web-app` token still gets 200 on web routes — `tests/security/f039-caller-application.test.ts` (test: T-CALLER-01, 02, 04, 05, 06, 07)
- [X] T044 [P] [US2] [FR-004, FR-006, FR-013, FR-020, FR-025, FR-034, NFR-INT-08, SIM-CON-08] Offered actions and reply filter tests failing: **T-CALLER-03** `GET /api/v1/app-actions/create-person` gives 403 `action_not_offered`, `POST`, `PATCH` and `DELETE` on `/api/v1/app-actions/*` give 404, the record store mock's log has no write; **T-PAR-01** `filterAppReply` — PAR-01 drops a restricted or ring-fenced record for a cleared caller, PAR-02 to PAR-04 drop `restricted`, `opinion`, masked and unknown-class fields, PAR-05 with an empty catalogue gives `items: []` and `heldBack: no_class_approved`, PAR-06 gives no count; **T-DCF-03** a planted ring-fenced record, `opinion` field and unapproved-class field are absent from the reply and the app client mock's received-fields record shows 0 of them; **T-FLT-11** a malformed call (an unknown parameter) gives **400 `bad_request`**, which is the HTTP form of the error category `bad_data` (FR-010): the test asserts the status and body code `bad_request` **and** that the connector's category for that call is `bad_data` (the mapping, one table), logged, nothing changes; **T-FLT-12** the same call twice is decided twice against the current settings (a settings change between the two is honoured); T-LOC-01 for CON-20 (`heldBack: location_not_approved`); T-MODE-01 part (a) for `CON20_MODE=live` — `tests/unit/con-20-reply-filter.test.ts`, `tests/integration/con-20-actions.test.ts` (test: T-CALLER-03, T-PAR-01, T-DCF-03, T-FLT-11, T-FLT-12, T-LOC-01, T-MODE-01)
- [X] T045 [P] [US2] [FR-005, FR-006, FR-014, FR-032, SC-001, NFR-INT-07, NFR-RF-01] App-action tests failing, through `startSystem()`: **T-IT116** the app client mock runs all 20 scripted calls through the started BFF; each outcome equals `asCatalogued.T-IT116` — allowed calls give **200, `items: []`, `heldBack: "no_class_approved"`**, calls by users without the role give **403 not_allowed** identical to the web app's body for the same user, with one `request.refused` line and one `access.denied` event each; **T-IT116-VIEW [view]** 20 of 20 match `withTestOnlyCatalogueView.appCallOutcome`, allowed replies hold exactly `returnedFields`, **0** `restricted` or `opinion` values appear, including for SEED-USER-002 and SEED-USER-004; **T-CAN-01** every offered action called by a user cleared for the existing restricted canary plant, and by a user outside the other canary's scope: **neither** canary phrase appears in any reply, under the view or as catalogued; **T-RID-03** the app client's request id is in the BFF log and the app client's log; **T-CTR-03** (app-action part) replies validate against `f039-bff.openapi.yaml` and every item property name is in the canonical model and neither `restricted` nor `opinion` — `tests/integration/f039-app-actions.test.ts` (test: T-IT116, T-IT116-VIEW, T-CAN-01, T-RID-03, T-CTR-03)
- [X] T046 [US2] [FR-005, FR-006, NFR-SEC-A12, NFR-SEC-L01] CR-F039-03, caller rule: classify the token's `azp` as `web-app`, `power-app` or `unknown`, in one central check in the token step; `web-app` only on web and Dynamics routes, `power-app` only on `/api/v1/app-actions/*`; any other pairing is refused with `403 not_allowed`, log reason `caller_not_allowed_on_route`, and an `access.denied` event; an empty or mistyped client list refuses, never allows; add the log reasons `action_not_offered` and `caller_not_allowed_on_route` — `services/bff/src/auth/caller-application.ts`, `services/bff/src/server.ts`, `services/bff/src/logging/auth-log.ts` (test: T043)
- [X] T047 [US2] [FR-004, FR-006, FR-010 to FR-013, FR-016, SIM-CON-01] Implement CON-20: `settings.ts` (`CON20_*`, `CON20_POWER_APP_CLIENT_IDS`), `offered-actions.ts` (the closed list of four reads), `error-category.ts` (one table: HTTP `400 bad_request` is the form of category `bad_data`; the other eight categories keep their own codes, as `S/connector-specifications/CON-20.md` states; T052 adds this sentence to that specification if it is missing), `reply-filter.ts` (PAR-01 to PAR-06, pure; the BFF passes in the field-to-class map built from the canonical model, so the connector imports no package), `index.ts`, and `SPEC.md` copied from `S/connector-specifications/CON-20.md` — `connectors/power-apps/settings.ts`, `connectors/power-apps/offered-actions.ts`, `connectors/power-apps/error-category.ts`, `connectors/power-apps/reply-filter.ts`, `connectors/power-apps/index.ts`, `connectors/power-apps/SPEC.md` (test: T044)
- [X] T048 [US2] [FR-004, FR-005, FR-006, FR-014] Implement the route `/api/v1/app-actions/{actionId}` and four adapters that call the F-014 handlers (`listStakeholders`, `getPersonRecord`, `getOrganisationRecord`, `listOrganisationPeople`) in-process as the user, then apply `filterAppReply`; the web app's own role, scope, sensitivity and masking decide first, the filter only narrows; every reply is decided again, none kept; replace the 501 stub of T001 for the app-action operation and remove its id from `F039_DOORS_NOT_BUILT` — `services/bff/src/app-actions/`, `services/bff/src/server.ts`, `tests/support/f039-doors.ts` (test: T044, T045)
- [X] T049 [US2] [FR-006, NFR-RF-01, NFR-INT-08] **T-PROBE-01** failing first (the probe reports the eight doors as missing from the plan before this task registers them), then passing: register the four app actions and the four Dynamics routes as record doors for `npm run probe -- --record-doors <plan>`, with the plan written by `startSystem()`. **The token is stated per door** (DEC-F039-13): the four app actions run as each probe user with a **`power-app`** token; the four Dynamics routes run as each probe user with a **`web-app`** token, because a `power-app` token is refused there and would prove nothing; each door reports `tested` with 0 leaks; a new door that is not in the plan is reported; one `web-app` token on an app action and one `power-app` token on a Dynamics route are each run and must be refused 403. Regression-guard mutation, run once, seen failing, then reverted: remove one door from the plan and see the probe report it missing — `mocks/ring-fence-probe/`, `scripts/local-system/start-system.ts`, `tests/security/f039-probe.test.ts` (test: T-PROBE-01; regression guard for the report-missing part)

**Checkpoint**: Story 2 sc. 1 to 5 hold; a Power App has no route but the four actions.

---

## Phase 8: User Story 5 — Each connector behaves like every other connector (Priority: P2)

**Goal**: The cross-connector rules hold: modes, no direct call, offline, contract and specification agreement. Per-connector tests for this story are in Phases 5 to 7 (marked `[US5]`).

**Independent Test**: Run each connector's contract, fault, mode, data-class and request-id tests in simulated mode.

- [X] T050 [P] [US5] [FR-012, FR-017, NFR-INT-02, NFR-INT-05, NFR-INT-06, SIM-DIR-03] T-MODE-01 part (b) and T-WEB-01 failing: `CON19_MODE`, `CON20_MODE` or `CON21_MODE` set to `live` makes `npm run start:local` fail with `LocalStartRefused` and the connector stays off (SC-007); through the direct-call proxy the web app cannot reach `127.0.0.1:3455`, `:3456`, `:3457` or a Dynamics or Power Pages host, and the same request through `/api/v1/dynamics/*` reaches the BFF. Mutation for the guard: add one of the three addresses to the proxy's allowed list — `tests/integration/f039-modes-and-web.test.ts` (test: T-MODE-01, T-WEB-01; regression guard where the earlier tasks already refuse)
- [X] T051 [P] [US5] [FR-026, SC-005] T-OFF-01: the whole F-039 suite (every `f039-*` and `con-19-*`, `con-20-*`, `con-21-*` file) passes with outbound network blocked except loopback; each F-039 suite imports the offline setup first. The earlier suites already run offline, so this is a **regression guard** with one named mutation, run once, seen failing, then reverted: remove the offline setup import from one F-039 suite, or make one test open a socket to a non-loopback address, and see T-OFF-01 fail — `tests/integration/f039-offline.test.ts` (test: T-OFF-01; regression guard)
- [X] T052 [US5] [FR-016, FR-024, SIM-CON-02, SIM-CON-09, SIM-MCK-01, SIM-M365-03] Check each `SPEC.md` and mock description against the code: operations, permission used, data classes allowed, limits and their test-only values (DEC-F039-11), handling of each vendor error, modes, left-out list. Where the code differs, change the document's text and list the document under "Plan documents updated"; do not change the code to fit the text without a failing test. Mark the D11 certification checklist unticked (NFR-INT-12 is out of scope) — `connectors/dynamics-365/SPEC.md`, `connectors/power-apps/SPEC.md`, `connectors/power-pages/SPEC.md`, `S/connector-specifications/CON-19.md`, `S/connector-specifications/CON-20.md`, `S/connector-specifications/CON-21.md`, `S/implementation-notes.md` (test: T-MCK-06 and T-CTR-01, T-CTR-02 still pass)
- [X] T053 [P] [US5] [FR-035, SIM-SBX-01, SIM-M365-06, SIM-MCK-09] Write the sandbox hand-off: T-SBX-01 (CON-19 against Dynamics 365 in Evo-Sim only if UST holds a licence; otherwise record "no sandbox" and prove CON-19 in the client's Test environment, SIM-SBX-03), T-SBX-02 (CON-21, after OI-01 and the application user of ADR-F039-02), T-SBX-03 (CON-20 with a real Power App, after `CON20_POWER_APP_CLIENT_IDS` and DEC-F039-14); what each proves, the settings a person sets, and that no simulated result is access evidence (NFR-INT-11). The agent does not run sandbox mode — `S/sandbox-handoff.md` (test: none, document only; reviewed at G5)

**Checkpoint**: Story 5 sc. 1 to 7 hold across all three connectors.

---

## Phase 9: Polish, cross-cutting checks and closing

**Purpose**: Observability, security and residency evidence, documents, the pack version last, and the closing tasks.

- [X] T054 [P] [FR-010, FR-014, NFR-SEC-L01] Observability test, a regression guard because the code already exists, seen failing against a named mutation: for each connector the diagnostic holds the request id, operation, outcome category and duration and **no** record content, name, email or token; each Power App refusal produces one `request.refused` line and one `access.denied` event; a disabled connector emits `connector_disabled`. Mutation, run once, seen failing, then reverted: add the contact name to one connector's diagnostic string and see the "no record content" assertion fail — `tests/unit/f039-diagnostics.test.ts` (test: payload-free diagnostics; regression guard)
- [X] T055 [NFR-SEC-A11, NFR-SEC-A12, NFR-INT-13] Threat-model checks (D04): map every row of `S/threat-model.md` to a passing test (S-03 → T-CALLER-*, I-01 → T-IT116-VIEW and T-CAN-01, I-02 and I-03 → T-DCF-* and T-LOC-01, S-04 → T-IT69-VIEW, E-01a → T-MCK-08, E-02a → T-TOV-01, T-01 → T-PAGE-01) or to a person's check; run `tests/security/` in full and the secret scan (`gitleaks detect --config .gitleaks.toml`; a person runs it if the tool is absent here, recorded under "Hand-offs"); confirm no secret or real-looking token in any fixture — `S/implementation-notes.md` (test: `tests/security/` suite)
- [X] T056 [P] [FR-013, NFR-ARC-02] Run `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py` (none added) and record the output; confirm `S/plan.md` "Processing location" matches the connector settings and the three mocks' loopback addresses — `S/implementation-notes.md` (test: both scripts exit 0)
- [X] T057 [P] [FR-026] Performance record: T-MCK-01's timing shows the mocks ready well inside 5 minutes (SIM-MCK-14); the 2,000 ms and 9,000 ms limits are below the 10 s slow mode (T-FLT-02, T-FLT-07); the limiter at 10 per second (T-FLT-01). No load run; request-limit headroom is F-036's — `S/implementation-notes.md` (test: T027, T032, T038 results quoted)
- [X] T058 [FR-016] Compare `docs/architecture/architecture.md` §32 (context, containers, four trust boundaries, three flows, six sequences with failure paths) with the built code; fix only what differs and list it under "Plan documents updated". Confirm ADR-F039-01 to 04 match the code — `docs/architecture/architecture.md`, `S/architecture/ADR-F039-01-dataverse-web-api-read-only.md`, `S/architecture/ADR-F039-02-portal-reader-service-identity.md`, `S/architecture/ADR-F039-03-power-app-caller-and-app-actions.md`, `S/architecture/ADR-F039-04-catalogue-read-at-run-time-fail-closed.md` (test: none, document only)
- [X] T059 [P] [FR-012, FR-013] Run book, monitoring and rollback steps: how to start the system, read the three mocks' status pages, what each refusal message means, the OI-01 switch-over steps (a person records the catalogue entry; rebuild the pack; T-CAT-02 then T-IT69, T-IT116, T-IT117 assert data flow), and the rollback in `S/plan.md` (revert the merge commit; `npm run generate` to confirm the previous pack) — `docs/runbook-f039.md` (test: none, document only)
- [X] T060 [P] [FR-013, FR-035] Docs and release notes draft: what F-039 adds, what is refused until OI-01 closes, what is not built (writes, replies, schedule, live), the open items and who owns them (OI-01, OI-F017-03, DEC-F039-12, DEC-F039-14, DEC-F039-17, PA-01 to PA-04, D19); and the hand-off **"SIM §13 additions, owner: SIM owner"**: the three mocks' left-out behaviour lists (FR-024; `S/mock-specifications/*.md`) are a request to the SIM owner, because the SIM baseline is human-owned and no task edits it — `docs/release-notes/f039.md` (test: none, document only)
- [X] T061 [FR-030, FR-033] **Last build task.** Raise the pack to the next free minor above the base's at merge time (DEC-F039-08): read the base branch's `pack.json` first, then change `packVersion`, run `npm run generate`, `npm run validate`, `npm run reconcile`, and re-derive every seed (25 files). Confirm T-SEED-03 (a mock refuses a seed from another version), T-SEED-06 and T-CAT-02 still pass, and that only `packVersion` changed in the 22 other seeds (T016). **Stop here**: the product owner writes the seed review records; no later task changes a seed — `data/synthetic/config/pack.json`, `data/synthetic/seeds/*.json`, `S/implementation-notes.md` (test: T-SEED-01 to T-SEED-07)
- [x] T062 [NFR-INT-02, NFR-INT-03, NFR-INT-05, NFR-INT-06, NFR-INT-07, NFR-INT-08, NFR-INT-09, NFR-INT-10, NFR-INT-11, NFR-INT-12, NFR-INT-13, NFR-SEC-A11, NFR-SEC-A12, NFR-SEC-L01, NFR-RF-01, NFR-AVL-11, NFR-ARC-02] NFR verification per D05: run each row of `S/nfr-verification-plan.md`, quote the test and its result, and mark NFR-INT-11 as a review item (no simulated result is cited as access evidence in the G5 pack) and NFR-INT-12 as out of scope — `S/implementation-notes.md` (test: the tests the plan names)
- [ ] T063 [FR-001 to FR-035] Final checks in this run, after T061: `npm run build`, `npm run lint`, `npm run type-check`, `npm test` (all suites, once), the secret scan, `check_residency.py`, `check_graph_scopes.py`, `python3 governance/scripts/check_traceability.py --feature 039 --stage implement`. Record each as Observed with its result and `not run` for any that did not run; tick no box for a failing check — `S/implementation-notes.md` (test: all)
- [X] T064 [FR-030, FR-035] "How to read this change" note for each pull request (code readability standard, RD-29): in the order a reviewer reads it (shared modules, identity, seeds, mocks, CON-19, CON-21, caller rule and CON-20, probe), what to run, where the OI-01 switch-over is, what the human owns; list every plan document updated, the stale approvals to re-approve (F-004's identity contract, G3 documents named under "Plan documents updated"), and the open items. Also list, under "Regression guards", each regression guard (T002, T008, T011, T020, T029, T049 report-missing part, T050, T051, T054) with its one mutation and its seen-failing run, for E06 and G5 to decide, not reported as plain P10 passes; and repeat the SIM §13 hand-off of T060 under "Hand-offs" — `S/implementation-notes.md` (test: none, document only)

---

## Coverage

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T004, T010, T013, T033, T034, T036 | T009, T012, T031, T035 |
| FR-002 | T021, T022, T036 | T021, T035 |
| FR-003 | T033 | T030 |
| FR-004 | T025, T026, T047, T048 | T044, T045 |
| FR-005 | T046, T048 | T043, T045 |
| FR-006 | T011, T046, T047, T048, T049 | T043, T044, T045, T049 |
| FR-007 | T004, T039, T040, T042 | T037, T038, T041 |
| FR-008 | T040, T042 | T038, T041 |
| FR-009 | T042 | T041 |
| FR-010 | T033, T034, T039, T040, T047 | T031, T037, T044, T054 |
| FR-011 | T010, T034, T040 | T032, T038 |
| FR-012 | T033, T039, T047 | T031, T037, T044, T050 |
| FR-013 | T007, T008, T034, T040, T047 | T005, T006, T030, T031, T037, T044, T056 |
| FR-014 | T034, T036, T042, T048 | T032, T035, T038, T045, T054 |
| FR-015 | T033, T039 | T030, T037 |
| FR-016 | T001, T002, T034, T040, T047, T052, T058 | T002, T021, T023 |
| FR-017 | T001, T036 | T001, T050 |
| FR-018 | T036, T040, T042 | T035, T041 |
| FR-019 | T012, T022, T024, T026 | T021, T023, T025 |
| FR-020 | T022, T024, T026 | T021, T023, T025, T032, T038, T044 |
| FR-021 | T022, T024, T026 | T021, T023, T025 |
| FR-022 | T022, T024, T026 | T021, T023, T025 |
| FR-023 | T012, T022, T024 | T012, T021, T023 |
| FR-024 | T022, T024, T052 | T021, T023, T025 |
| FR-025 | T022, T024, T026 | T021, T030, T037, T044 |
| FR-026 | T028, T051 | T027, T051 |
| FR-027 | T029 | T029 |
| FR-028 | T017, T019 | T014 |
| FR-029 | T017 | T014 |
| FR-030 | T003, T017, T019, T061 | T014, T016, T021, T023, T025 |
| FR-031 | T017, T019 | T014 |
| FR-032 | T018, T020 | T015, T020, T035, T045 |
| FR-033 | T003, T019, T061 | T016 |
| FR-034 | T030, T037, T044 | T030, T037, T044 |
| FR-035 | T053 | — (a person runs sandbox; T-SBX-01 to 03) |
| NFR-INT-02 | T033, T034, T047 | T031, T050 |
| NFR-INT-03 | T034, T040 | T032, T038 |
| NFR-INT-05 | T033, T039 | T031, T037, T050 |
| NFR-INT-06 | T036 | T050 |
| NFR-INT-07 | T036, T042, T048 | T035, T041, T045 |
| NFR-INT-08 | T007, T047 | T005, T030, T037, T044 |
| NFR-INT-09, NFR-INT-10 | T022, T024, T026, T028, T029 | T027, T029 |
| NFR-INT-11 | T053, T062 | review at G5 (no test) |
| NFR-INT-12 | T052, T062 | out of scope (live refused) |
| NFR-INT-13 | T042 | T041 |
| NFR-SEC-A11 | T004, T013, T039 | T012, T037 |
| NFR-SEC-A12, NFR-SEC-L01 | T046 | T043, T054 |
| NFR-RF-01 | T046, T049 | T043, T045, T049 |
| NFR-AVL-11 | T034, T040 | T032, T038 |
| NFR-ARC-02 | T007 | T005, T056 |
| Request-limit headroom (not a spec NFR; F-036's) | T057 | T032 (test-only limiter) |

| Success criterion | Tasks |
|---|---|
| SC-001 | T035, T041, T045 |
| SC-002 | T032, T038, T044 |
| SC-003 | T014 |
| SC-004 | T015 |
| SC-005 | T027, T051, T057 |
| SC-006 | T030, T037, T044 |
| SC-007 | T031, T037, T050 |
| SC-008 | T041 |

## Dependencies & Execution Order

- **Phase 1** (T001 to T003) first, in order; T001 first so `npm test` is green from the start. **Phase 2** depends on T003; T004 (contract) precedes T012 and T013; T005 and T006 precede T007; T007 precedes T008; T009 precedes T010. **No story starts before T013.**
- **Phase 3** (US4) depends on Phase 2; tests T014 to T016 precede T017 to T019. **Every later test reads the seeds and key**, so Phase 3 comes before Phases 4 to 7.
- **Phase 4** (US6): each mock's tests precede its code (T021 → T022, T023 → T024, T025 → T026, T027 → T028). **Each mock is built before its connector** (CF-17).
- **Phase 5** (US1) depends on T010, T013, T007, T022, T028. **Phase 6** (US3) depends on T010, T013, T007, T024, T028. **Phase 7** (US2) depends on T011, T013, T026, T028 and on T036 (the route table the caller rule is tested against). Phases 5 and 6 are independent of each other.
- **Phase 8** (US5) depends on Phases 5 to 7. **Phase 9**: T054 to T060 after Phase 7; **T061 after every task that reads a seed**; T062 to T064 last.
- Stories 1, 3 and 2 can be built in parallel by different developers once Phase 4 is done, except that T036, T042 and T048 each edit `services/bff/src/server.ts` or `scripts/local-system/*` and must be committed one after the other.

## Parallel opportunities

- Phase 1: none; T001, T002, T003 run in that order (T003 reads the base after T001 has made `npm test` green).
- Phase 2: T004, T005, T006 together; T009, T011, T012 together.
- Phase 3: T014, T015, T016 together; T020 once T018 is done.
- Phase 4: T021, T023, T025, T027, T029 (tests) together; each mock's code task after its tests.
- Phase 5: T030, T031, T032, T035 (tests) together, then T033 → T034 → T036.
- Phase 6: T037, T038, T041 (tests) together, then T039 → T040 → T042.
- Phase 7: T043, T044, T045 (tests) together, then T046 → T047 → T048 → T049.
- Phase 8: T050, T051, T053 together. Phase 9: T054, T056, T057, T059, T060 together.

```text
# Example, Phase 5 tests (all [P], different files):
Task: "T030 mapping and filter tests in tests/unit/con-19-mapping.test.ts"
Task: "T031 operations and refusals in tests/unit/con-19-connector.test.ts"
Task: "T032 faults and request id in tests/integration/con-19-faults.test.ts"
Task: "T035 started-system tests in tests/integration/f039-dynamics-routes.test.ts"
```

## Implementation Strategy

- **MVP**: Phases 1 to 5 (US1). Fail-closed CON-19 on the BFF with its mock, seeds and answer key: T-IT69 passes now and T-IT69-VIEW proves the data-flowing machinery.
- **Incremental**: add US3 (Phase 6), then US2 (Phase 7), then the cross-connector checks (Phase 8); each story is tested on its own through `startSystem()`.
- **OI-01**: nothing here waits for it. When a person records classes and locations in the catalogue, the pack is rebuilt and T-CAT-02 then T-IT69, T-IT116 and T-IT117 assert data flow with no code change (ADR-F039-04). If OI-01 closes without a class or an Australian location, the spec returns to G2 for that connector.
- **Stops for a person**: the pack raise and seed review records (T061, DEC-F039-08); the sandbox runs (T053); the re-approval of F-004's identity contract and the G3 documents at the code gate; the contract lint (DEC-F039-17); the OI-01 and other open items in `S/plan.md` "Decisions and waivers".

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/039-dynamics-365-power-apps/spec.md` | G2 2026-12-05 | `8e0acd978bf1` |
| `specs/039-dynamics-365-power-apps/plan.md` | G3 2026-12-18 | `7ca24e8b5083` |
| `specs/039-dynamics-365-power-apps/test-strategy.md` | G3 2026-12-18 | `ed325d7f0d8b` |
| `specs/039-dynamics-365-power-apps/nfr-verification-plan.md` | G3 2026-12-18 | `d746730543ba` |
| `specs/039-dynamics-365-power-apps/data-model.md` | G3 2026-12-18 | `b917a637e934` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | preset | template |
| `specs/040-azure-integration-services-connector/tasks.md` | F-040 (pattern) | pattern only |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |

## Phase 10: Convergence

- [x] T065 [FR-001 to FR-035] After a person writes the human-owned directory review records for seed `GEN-035` (`governance/approvals/004-sign-in-with-entra/directory-review-GEN-035.yaml`) and change record `GEN-009-R25`, re-run the started-system test files that cannot start today (`tests/security/f039-caller-application.test.ts`, `tests/integration/f039-app-actions.test.ts`, `tests/integration/f039-dynamics-routes.test.ts`, `tests/integration/f039-portal-job.test.ts`, `tests/system/record-cursor.test.ts`, `tests/integration/f039-start.test.ts`); record each result as Observed. If the records are still missing, record `not run` and do not write them — `S/implementation-notes.md` (test: those files) per FR-001 to FR-035 (partial)
- [ ] T066 [NFR-INT-02, NFR-INT-03, NFR-INT-05 to NFR-INT-13, NFR-SEC-A11, NFR-SEC-A12, NFR-SEC-L01, NFR-RF-01, NFR-AVL-11, NFR-ARC-02] Complete T062 and T063 once T065 passes: run each row of `S/nfr-verification-plan.md` and the final checks, quote results, and tick T062 and T063 only on a pass — `S/implementation-notes.md` per T062 and T063 (partial)

## Phase 11: Convergence

- [ ] T067 [NFR-INT-09, NFR-INT-10, FR-030, FR-033] Find out why four earlier-feature tests fail in the full run and record the answer in the notes. Re-run `tests/system/relationship-budgets.test.ts` (`listNeedsAttention` makes 94 store calls against 62, twice; the holder register list runs over its 5,000 ms timeout) and `tests/system/document-store-calls.test.ts` (role filter makes 34 against 25) on the base branch in a separate git worktree, and record whether they fail there. If they fail on the base, record that as Observed and hand the decision to a person. If they pass on the base, find the F-039 change that raised the call count and fix it in F-039 code. Do not raise a budget or weaken a test, because a budget is another feature's contract. T063 and T066 cannot be ticked until this is settled — `S/implementation-notes.md` (test: both files) per T063 (partial)
