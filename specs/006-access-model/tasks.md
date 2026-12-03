# Tasks: Access Model

**Input**: Design documents under `specs/006-access-model/`: `spec.md`, `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, `nfr-verification-plan.md`, `threat-model.md`, `connector-impact.md`, `ring-fencing-residency.md`, `architecture/ADR-001` to `ADR-006`, and `contracts/` (`access-bff.openapi.yaml`, `record-store-access.openapi.yaml`, `access-model-port.md`, `access-settings.schema.json`, `access-answer-key.schema.json`, `role-identifiers.json`).

**Prerequisites**: G3 valid (**Observed**: `check_gate.py --feature 006 --gate G3` printed `GATE CHECK PASSED` on 2026-12-03). The G3 approval (`governance/approvals/006-access-model/G3.yaml`) adds six decisions in its notes; T002 records them and T103 applies the three that change plan documents.

**Tests**: Included. Every FR and NFR needs a failing test before its code (P10, `test-strategy.md`). A test asserts what a caller observes: a reply and its status, a refusal and its receipt, a log entry and its fields, a value, or the absence of a record. Every expected value comes from the generator-built answer key; no test data is written by hand (FR-019). All tests run in simulated mode with no tenant and no internet (NFR-001). Test IDs (`T-…`, `P-ACC-01`) are those of `test-strategy.md`.

**Labels**: **Source** (spec or plan ID), **Decision** (a person's, dated), **Proposal**, **Observed** (checked in this checkout on 2026-12-03).

## Format: `- [ ] T### [P?] [US#?] [IDs] Description — files (test: ID)`

- **[P]**: can run in parallel (different files, no unfinished dependency).
- **[US#]**: the user story the task serves (user-story phases only).
- **[IDs]**: requirement ids from `spec.md` that the task covers.
- One task per commit; commit message `T### [FR-###] short summary` (AGENTS.md). Tick the box in the commit that completes the task. `tasks.md` is changed only by ticking boxes; everything else goes in `S/implementation-notes.md`.
- Paths are relative to the repository root; `S/` means `specs/006-access-model/`.
- "As seeded user X" means: with a mock token for that `hubUserId` issued by F-002's mock control, against the BFF, CON-08 and the records mock (integration and security tests), or with a `UserAccess` built by `accessOf` from that user's groups (unit tests). Users, records and expected results are read from `data/synthetic/generated/seeded-hub-users.json` and the answer key's `accessExpectations`.

## Story order and why it differs from priority order

Stories 1 to 4 are P1; stories 5 and 6 are P2. The phases follow the build dependency inside that order. **Story 5 (test data) comes first** after the foundation, because every test of stories 1 to 4 reads its seeded users and answer key and the records mock reads its settings rows (spec, Story 5 "Why this priority"). Then Story 1 (role and action, the MVP), Story 2 (scope, clearance, hidden fields), Story 3 (settings and scope change), Story 4 (the full log), Story 6 (one decision on every surface). Story 1 scenario 14 (fail closed) is built in Story 3 with the settings routes (T066, T070); Story 1 scenario 16 (refusal coverage) is the last test written (T099), because it checks the tests of every story.

## Required task types (preset addendum)

| Type | Where | Note |
|---|---|---|
| Contract files and contract tests before code | T005, T027, T039, T065, T080, T084 | The six contract files exist in `S/contracts/` (G3); tests load them before any code uses them; every BFF reply is validated with undeclared properties refused |
| Unit tests, then the code | every phase | Each test task number is lower than the build task it proves |
| Access tests: grant and refusal for each rule; new surfaces in the ring-fencing pack | T036, T040, T041, T051–T056, T060, T061, T065–T068, T092 | Every rule AM-01 to AM-16 has a grant and a refusal case; T092 and T097 put every surface that exists, plus F-008's three, in the pack |
| Mock service and seed before the connector | Phase 3 (seeds); mock T019 before connector T020; mock T074 before connector T075; T058 (mock RS-09, RS-10) | No new mock; the records mock and identity mock are extended in `mocks/`, never mixed with connector code |
| Connector work in simulated mode: specification, mapping, contract tests, five fault modes, data class filter | T010, T020, T075, T104, T112 | No new connector. CON-08 gains three operations; F-005's five fault-mode tests and its data class filter test still run unchanged (T112); the D11 delta is `S/connector-impact.md` |
| Note of what a person must run in sandbox mode | T107 | Access rules on the real store, the bound action shape, the service identity's rights, column security, the platform match (SC-019) |
| Accessibility | Not applicable | F-006 adds no screen (plan, P13); the menu is drawn by F-010 |
| Observability: correlation id, logs, metrics, alerts | T014, T023, T102 | Request id on every entry and event; payload-free diagnostics; metrics and alerts are F-011 and F-008 (plan "Support and monitoring") |
| Security: threat-model controls and their tests; scans | T106 | Every S-01 to S-35 and L-01 to L-09 mapped to a passing test |
| Residency check | T105 | No new region or component; the check still runs |
| Performance test for each budget the plan names | T101 | No approved budget (P12 not applicable); P-ACC-01 is reported as early warning, never judged |
| Infrastructure code | Not applicable | Nothing is deployed; the real Dataverse tables, roles, column profiles, bound action and application user are the DEC-F005-02 feature's (DEC-F006-17) |
| Documents and diagrams | T104, T109, T110 | Architecture document F-006 section, ADR statuses, connector and mock `SPEC.md`, run book, release notes |

---

## Phase 1: Setup (shared infrastructure)

**Purpose**: Confirm the stop conditions, record the G3 decisions, and make the quality commands and the layering rule cover the new folders.

- [ ] T001 [FR-011, FR-033] Check the stop conditions for implement, read-only: (a) `python3 governance/scripts/check_gate.py --feature 006 --gate G4` passes; (b) `npm ci` and `npm run build` exit 0 and `package.json` holds no dependency beyond those the plan's Technical Context lists (F-006 adds none, R-17); (c) whether `.dependency-cruiser.cjs` already holds the rule `access-model-imports-only-canonical-model` (DEC-F006-18, `pipeline/proposed/F-006-layering-rule.md`): if not, record it in T002 as open for the tech lead and rely on T004's test, do not edit the file (human-owned); (d) whether F-010 has merged `services/bff/src/auth/hub-roles.ts` or the setting `identity.hubGroupRoles`: if either exists with a shape other than `[{ groupId, roles }]` and `rolesHeldBy(tokenGroups, hubGroupRoles)`, stop and write a G01 stop note for the tech lead (DEC-F006-01, plan "Merge order with F-010") — no file changed (test: each command exits 0; the two findings are written into T002's note)
- [ ] T002 [FR-017, FR-028, FR-031, NFR-SEC-A11] Create `S/implementation-notes.md` with an empty "How to read this change" section (filled by T114) and a "Decisions applied" section recording what each G3 decision means for the build: (1) P6 passes as the deliberate narrowing for the service identity's create-only log write and count-only query (the constitution on this branch is 1.1.1, **Observed**, so cite the G3 decision, not the 1.2.0 text); (2) AM-16 restore is refused when the last valid version maps no group to `hub_administrator`, leaving only "map the repair group" (T060, T066); (3) the queue loss on restart is an accepted residual, at most 50 general-read entries, never a `sensitive` or `restricted` one; (4) CHK003, CHK027 to CHK030, CHK036 and CHK037 are resolved; (5) the `srih_incompletemove` field names stand; (6) Spectral stays "not run". Also record: DEC-F006-10 (the additive F-004 profile property) was approved with the plan at G3 under WVR-001, and T001's two findings — `S/implementation-notes.md` (test: the file names all six decisions, DEC-F006-10 and the T001 findings)
- [ ] T003 [NFR-001] Make the root quality commands cover the new folders: first extend `tests/integration/root-quality-commands.test.ts` so it fails unless a file under `packages/access-model/` and one under `scripts/access/` are linted and type-checked; then, only if it fails, add the folders to `tsconfig.json` `include` and to the folder list in `scripts/run-quality-checks.ts` (and `eslint.config.mjs` if it lists folders) — `tests/integration/root-quality-commands.test.ts`, `tsconfig.json`, `scripts/run-quality-checks.ts`, `eslint.config.mjs` (test: a type error placed in a temporary file under each folder makes `npm run type-check` fail; removed after)
- [ ] T004 [FR-011, BI-17] Add a layering test that fails now because `packages/access-model/index.ts` does not exist, and afterwards fails if any non-test file under `packages/access-model/` imports from `connectors/`, `mocks/`, `services/`, `apps/`, `node:http`, `node:https` or `node:net`, or if any file under `mocks/` imports `packages/access-model/` (R-16, the mock keeps its own copy). It enforces DEC-F006-18 until a person installs the dependency-cruiser rule — `tests/security/access-model-layering.test.ts` (test: fails before T015; a fixture file importing `services/bff/` is flagged)

**Checkpoint**: preconditions confirmed, G3 decisions recorded, quality commands and layering cover every new folder.

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: The vocabulary, the settings check, a user's effective access, the two new tables, the service-identity operations of CON-08, the access log writer and the security events. Every story uses them. No story starts until this phase passes.

### Tests first

- [ ] T005 [P] [FR-003, FR-012, FR-017, FR-033] Add failing contract tests: the six files of `S/contracts/` load (the two OpenAPI files with F-005's `loadContract`, the JSON files with `ajv`); `access-bff.openapi.yaml`'s validator refuses a reply or request body that holds an undeclared property; the overlay `record-store-access.openapi.yaml` merged with F-005's `record-store-webapi.openapi.yaml` gives no duplicate path, operation id or schema name; `role-identifiers.json` holds exactly the nine identifiers of FR-033 and equals the `RoleId` enum in `access-settings.schema.json` and in `access-answer-key.schema.json` — `tests/contract/access-contract-files.test.ts` (test: T-ROLE-02 contract part; fails while `loadAccessContracts` does not exist)
- [ ] T006 [P] [FR-001, FR-004, FR-033, FR-038] Add failing unit tests for the vocabulary: the `RoleId` values equal `role-identifiers.json`; `kindClassOf(table)` gives the class of data-model §2 for every F-005 table, `report` for `srih_accesslogentry` and `business` for `srih_incompletemove`, and `undefined` for an unknown table; `receiptFor(reason)` gives the receipt of data-model §1 for each of the 11 refusal reasons (`out_of_scope`, `below_clearance` and `not_found` all give `scope`; `log_not_writable` gives none) — `tests/unit/access-vocabulary.test.ts` (test: T-ROLE-02 unit part, R-13)
- [ ] T007 [P] [FR-009, FR-010, FR-012, FR-028] Add failing unit tests for `checkSettings` (AM-08, R-09): seven valid rows give `complete`; each of these gives `unusable` naming the key and problem: a missing row (`missing`), a value that fails `access-settings.schema.json` (`invalid`), a `(scope, level)` pair with no owning-team group or two (`owning-team-gap`), a field whose `x-data-class` is `opinion` in `packages/canonical-model` missing from `access.hiddenFields` (`opinion-field-not-hidden`), no group mapped to `hub_administrator` (`no-administrator-mapping`) — `tests/unit/access-settings-check.test.ts` (test: T-FC-01, T-SET-03, T-SET-07 unit parts)
- [ ] T008 [P] [FR-001, FR-002, FR-010, FR-028, FR-032, NFR-SEC-A04] Add failing unit tests for `accessOf` and the role lookup behind `rolesHeldBy` (data-model §6): roles are the union of every mapped group in the token; a group mapped to no role adds none; scopes and per-scope clearance (highest level) come only from token groups; `holdsColumnProfile` and `hiddenFields` follow `access.columnProfileRoles`; `hubWideClearance` is the highest per-scope clearance, and `general` for a role holder with no team scope (DEC-F006-19); `undefined` groups (no claim) give no role (AM-01); `unusable` settings give no role, no column profile and every `opinion` field hidden (AM-10); no function reads anything but its arguments — `tests/unit/access-user-access.test.ts` (test: T-TOK-02 and T-FC-01 unit parts)
- [ ] T009 [P] [FR-015, FR-017, NFR-DAT-02, NFR-SEC-L04] Add failing canonical-model tests: `srih_accesslogentry` has exactly the fields of data-model §8 and every field has `x-data-class` `security`; `recordTable` accepts `srih_interaction` and `invalid:5000` and refuses `srih interaction'`; `detail` accepts `door=backend-for-frontend;requestId=r1` and refuses any key outside `adminRole`, `door`, `requestId`, `lateWrite`, `mode`, `count`, `repair`; a row sent with `createdon` or `createdby` is refused; `srih_incompletemove` has the fields of data-model §13; `table-rules.ts` gives the log `append-only-log` (scope `hub-wide`, no update, no archive) and gives `srih_incompletemove` its rule — `tests/unit/access-canonical-tables.test.ts` (test: T-LOG-05 schema part)
- [ ] T010 [P] [FR-015, FR-017, NFR-SEC-A11] Add failing connector tests with F-005's fake Web API client: `appendAccessLogEntry` and `countRecords` accept only a `ServiceCallContext` and refuse a user's `CallContext` before any request is sent (category `not_allowed`); every other port operation refuses a `ServiceCallContext` before sending; `updateRecord`, `archiveRecord` and `associate` on `srih_accesslogentry` refuse before sending with `bad_data` and `ruleId` `RS-15`; vendor errors `SRIH:RS-14:<column>` map to `not_allowed` (403) or `bad_data` (400) and `SRIH:RS-15:<column>` to `not_allowed`; `countRecords` returns an integer and the request asks for `$count` only — `tests/unit/record-store-service-identity.test.ts` (test: T-LOG-11 connector part)
- [ ] T011 [P] [FR-015, FR-017, NFR-DAT-02, NFR-SEC-L04] Add failing records-mock tests for RS-15: the mock's backend-service persona creates an entry and gets `createdon` and `createdby` set by the mock; a user persona of any kind gets 403 on create; update and delete get 403 for every persona, the service persona included, and the entry is unchanged; a create that sends `createdon` or `createdby` gets 400; the service persona's run-bound token is refused outside simulated mode — `tests/integration/records-mock-access-log.test.ts` (test: T-LOG-05, T-LOG-06, T-LOG-11 mock parts)
- [ ] T012 [P] [FR-015, FR-017, FR-018, FR-035, FR-038] Add failing unit tests for `AccessLog.write` (AM-13, AM-15, R-04): it calls `appendAccessLogEntry` with the service context; `actingUser` is the verified token's object id even when the input carries another value; a `recordTable` or id that does not match its pattern is written as `invalid:<length>`; 101 ids give two entries (100 and 1) and 250 give three (100, 100, 50), each with `partNumber`, `partCount`, the request's total `recordCount` and the same `requestId`, `action`, `outcome`, `receipt`; the ids over all parts equal the ids given; a store failure returns `{ written: false }` and does not throw; no field outside the data-model §8 allow-list is ever sent — `tests/unit/access-log-writer.test.ts` (test: T-RCP-03 and T-LOG-14 writer parts)
- [ ] T013 [P] [FR-034, FR-035, NFR-SEC-L02] Add failing unit tests for the security events (data-model §9): an event built from an entry has exactly the SIM 5.2 fields; `type` is `access.denied` for a refusal (a refused setting or scope change included, CHK034), `permission.change` for an applied setting or scope change, `record.read` for a logged read, `record.export` for an export, `access.repair` for a repair; `detail` is the entry's detail plus `count=<recordCount>`; an `access.denied` detail matches `door=<DoorId>;requestId=<id>`; when the sender rejects, the call resolves, the entry is untouched and a payload-free `event_send_failed` diagnostic is written — `tests/unit/access-security-events.test.ts` (test: T-EVT-02 unit part)
- [ ] T014 [P] [FR-017, NFR-SEC-L01] Add failing unit tests for the access diagnostics: `access.mismatch`, `log_unavailable`, `queue_full`, `event_send_failed` and `settings_unusable` each write one line with the request id and a category and no field value, record id list or token (BE-20) — `tests/unit/access-diagnostics.test.ts` (test: lines match the allow-list; a seeded field value passed in never appears)

### Implementation

- [ ] T015 [FR-001, FR-004, FR-033, FR-038] Write the vocabulary (`RoleId`, `Action`, `KindClass`, `TeamScope`, `Scope`, `Sensitivity`, `Receipt`, `RefusalReason`, `LogAction`, `LogOutcome`), `receiptFor`, `kindClassOf` from the data-model §2 table, and the package entry (depends on T006) — `packages/access-model/vocabulary.ts`, `packages/access-model/kind-classes.ts`, `packages/access-model/index.ts` (test: T006, T004 pass)
- [ ] T016 [FR-009, FR-010, FR-012, FR-028] Write `checkSettings` returning `complete` or `unusable` with named problems; validate each row against `S/contracts/access-settings.schema.json` with `ajv` (not a network module, so the layering rule allows it) and read the `opinion` fields from `packages/canonical-model` (depends on T007, T015) — `packages/access-model/settings.ts` (test: T007 passes)
- [ ] T017 [FR-001, FR-002, FR-010, FR-028, FR-032, NFR-SEC-A04] Write `accessOf` and the pure role lookup in the package, and `rolesHeldBy(tokenGroups, hubGroupRoles)` under the name F-010 expects, which calls that lookup. The package cannot import `services/` (DEC-F006-18), so the lookup lives in the package and `hub-roles.ts` delegates to it; record this reading of port §2 ("`accessOf` calls `rolesHeldBy`") in `S/implementation-notes.md` (depends on T008, T016) — `packages/access-model/user-access.ts`, `services/bff/src/auth/hub-roles.ts` (test: T008 passes)
- [ ] T018 [P] [FR-015, FR-017] Add the two tables to the canonical model: the schemas with `x-data-class` per field and the patterns of data-model §8 and §13, the canonical types, and the table rules `append-only-log` (create by the service identity only, no update, no archive) and the held-move rule (depends on T009) — `packages/canonical-model/schemas/access-log-entry.schema.json`, `packages/canonical-model/schemas/incomplete-move.schema.json`, `packages/canonical-model/types.ts`, `packages/canonical-model/table-rules.ts`, `packages/canonical-model/schemas.ts` (test: T009 passes; F-005's canonical-model tests unchanged)
- [ ] T019 [FR-015, FR-017] Extend the records mock with RS-15 and the backend-service persona (the mock comes before the connector change): the `srih_accesslogentries` routes of the overlay, create by the service persona only, update and delete refused for everyone, `createdon` and `createdby` set by the mock, the service persona's run-bound token accepted in simulated mode only (depends on T011, T018) — `mocks/record-store/record-rules.ts`, `mocks/record-store/operations.ts`, `mocks/record-store/store.ts`, `mocks/shared/persona.ts` (test: T011 passes)
- [ ] T020 [FR-015, FR-017, NFR-SEC-A11] Extend CON-08: `ServiceCallContext` (a type that cannot be built from a user's token), `appendAccessLogEntry` and `countRecords`, the refusals of T010, the vendor-error mapping of RS-14 and RS-15, and `loadAccessContracts` that loads the overlay together with F-005's slice (depends on T005, T010, T018, T019) — `connectors/record-store/port.ts`, `connectors/record-store/record-store-connector.ts`, `connectors/record-store/vendor-errors.ts`, `connectors/record-store/contract.ts` (test: T005, T010 pass; F-005's connector tests unchanged)
- [ ] T021 [FR-015, FR-017, FR-018, FR-035, FR-038] Write `AccessLog.write`: service context, `actingUser` from the verified token, AM-15 patterns, linked parts written in order, `{ written: false }` on failure (depends on T012, T020) — `services/bff/src/access/access-log.ts` (test: T012 passes)
- [ ] T022 [FR-034, FR-035, NFR-SEC-L02] Declare `SecurityEventSender` and `SecurityEvent` exactly as port §5 (F-008's declaration replaces it on merge, DEC-F006-06), write the event builder and the send-after-entry call, and the test-only in-memory sender; no product default sender (depends on T013) — `services/bff/src/access/security-events.ts`, `tests/stand-ins/test-security-event-sender.ts` (test: T013 passes)
- [ ] T023 [FR-017, NFR-SEC-L01] Write the payload-free access diagnostics on the BFF's existing log output (depends on T014) — `services/bff/src/logging/access-diagnostics.ts` (test: T014 passes)

**Checkpoint**: the pure core, the two tables, the service-identity operations, the log writer and the events exist and are tested. Story phases can start.

---

## Phase 3: User Story 5 — Test data for every access rule comes from the synthetic data pack (Priority: P2, built first)

**Goal**: One seeded user set derived from the identity seed, the seven settings rows, the minimum-case records, the access answer key, plants re-pointed, pack 2.3.0 with 24 seeds re-derived.

**Independent Test**: `npm run generate`, then open the seeded users, records and answer key and count each case of FR-020 and FR-021 (T024 to T028).

### Tests for User Story 5

- [ ] T024 [P] [US5] [FR-019, FR-020, FS-DM-09, SIM-DAT-04, SYN-SEED-02, NFR-SEC-A10] Add failing generator tests for the users: after generation `sys-001` holds the eight new groups (two scope teams, six owning teams) and their memberships; `seeded-hub-users.json` holds one entry per `hub_user_active` account (43) plus the `no_hub_group` account and the board report readers, each with `hubUserId` equal to its `sys-001` account id, `groupIds`, `roles`, `scopes` in `network`/`retail-facing` only, per-scope `clearance`, `holdsColumnProfile`, `outsideSim62` and `simulated: true`; the SIM §6.2 numbers of Story 5 scenario 1 are present; every account beyond them has `outsideSim62: true`; `accountCounts` is `{ sim62: 39, syn53: 45, seeded: 43 }`; each owning-team group holds only users cleared to its level (Story 2 scenario 4) — `tests/unit/generator-access-users.test.ts` (test: T-GEN-01)
- [ ] T025 [P] [US5] [FR-005, FR-020] Add failing count tests for every minimum case of data-model §11 (nine roles; two roles; `network` only, `retail-facing` only, both; six (scope, level) clearances; column profile yes and no per scope; view but not export; hub group with no role; three probe users; 12 records with own and other responsible person; one position version drafted by an approver with `submittedBy`; two hub-wide canaries `sensitive` and `restricted`; the `no_hub_group` refusal entry; a 101-record logged read; a record with a linked Document); the test names any case that is short — `tests/unit/generator-access-cases.test.ts` (test: T-GEN-03)
- [ ] T026 [P] [US5] [FR-019, SIM-DAT-04] Add failing reconcile tests: `data/synthetic/seeded-users.ts` holds no literal user and only loads the generated file; every person of F-043's `simulation-cast.ts` maps to a seeded `hubUserId` and every scope it names maps to the four-value vocabulary; a fixture user set holding a stray user or a scope outside the identity seed makes the reconcile step fail naming it; F-008's `staff-accounts.ts` is reported "not on this branch" when absent and is checked the same way when present — `tests/unit/generator-access-reconcile.test.ts` (test: T-GEN-01, T-GEN-02)
- [ ] T027 [P] [US5] [FR-021, FR-022, NFR-002, SYN-KEY-04, SYN-KEY-06] Add failing answer-key tests: `accessExpectations` validates against `S/contracts/access-answer-key.schema.json`; `actionOutcomes` holds every seeded user × the six actions × every seeded kind with `kindClass`; `recordVisibility` holds every seeded user × record with `emptyFields`; `menuAreas` one row per user; `scriptedEvents` and `expectedLogEntries` exist; `refusalCases` holds at least one case for each of the 11 reasons; each of the 4 CON-08 plants names a seeded `visibleTo` and `hiddenFrom` `hubUserId` and neither `MOCK-TEST-PERSONA` nor `MOCK-READONLY-PERSONA`; no file under `apps/`, `services/`, `connectors/`, `packages/` or `mocks/` imports the answer key; the generator's expectation code does not import `packages/access-model` (the oracle stays independent, R-16) — `tests/contract/access-answer-key.test.ts` (test: T-KEY-01)
- [ ] T028 [P] [US5] [FR-023, FR-024, FS-DM-07, NFR-SEC-D07, SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-DAT-09, SIM-MCK-14, SYN-SEED-01, SYN-SEED-04] Add failing pack tests: `pack.json` and all 24 seeds in `data/synthetic/seeds/` carry `packVersion` `2.3.0`; `sys-006` holds the seven `srih_setting` rows, each valid against the settings schema and marked placeholder; every mock's seed loader accepts its seed; F-003's safety checks pass on the new data (invented people only, simulation domains, simulated markings, no prohibited field); a second `npm run generate` gives byte-identical output — `tests/unit/generator-access-pack.test.ts` (test: T-GEN-04, T-GEN-05)

### Implementation for User Story 5

- [ ] T029 [US5] [FR-019, FR-020, NFR-SEC-A10] Add the eight groups to the directory generator and place each account so every FR-020 case exists: probe users `retail-facing` cleared `general` with `engager` (A-06); board report readers in a hub group that maps to no role (A-05); clearances as test configuration (A-04) (depends on T024) — `data/synthetic/config/directory.json`, `data/synthetic/directory/generate-directory.ts`, `data/synthetic/directory/directory-checks.ts` (test: T024 group and membership parts pass)
- [ ] T030 [US5] [FR-010, FR-012, FR-019] Generate the seven `srih_setting` rows of data-model §5 (keys, values, `placeholder: true` in the description) from the generated groups and route them into `sys-006` (depends on T029) — `data/synthetic/access-settings-seed.ts`, `data/synthetic/config/seed-routing.json`, `data/synthetic/derive-seeds.ts` (test: T028 settings part passes)
- [ ] T031 [US5] [FR-019, FS-DM-09] Write `derive-seeded-hub-users.ts`, producing `data/synthetic/generated/seeded-hub-users.json` and `accountCounts`, and turn `seeded-users.ts` into a loader of that file (no hand-written user) (depends on T029, T030) — `data/synthetic/derive-seeded-hub-users.ts`, `data/synthetic/seeded-users.ts`, `data/synthetic/types.ts` (test: T024, T026 loader part pass)
- [ ] T032 [US5] [FR-005, FR-020] Generate the minimum-case records: per (scope, level) one record whose responsible person is a seeded engager and one whose is another user; a position version drafted by a seeded approver; two hub-wide canary records (`sensitive`, `restricted`) kept apart from the 40 pack canaries so that count stays 40; 101 logged records readable by one list request; one record linked to a Document (depends on T031) — `data/synthetic/hub-records.ts`, `data/synthetic/test-plants.ts` (test: T025 passes)
- [ ] T033 [US5] [FR-021, FR-022, NFR-002, SYN-KEY-06] Write the access answer key with the generator's own code from the tables of data-model §3, §4 and §6 (not importing `packages/access-model`): `actionOutcomes`, `recordVisibility`, `menuAreas`, `scriptedEvents`, `expectedLogEntries`, `refusalCases`, `accountCounts`; re-point the 4 CON-08 plants to seeded users (depends on T031, T032) — `data/synthetic/access-answer-key.ts`, `data/synthetic/test-plants.ts`, `data/synthetic/answer-key/answer-key.json` (test: T027 passes)
- [ ] T034 [US5] [FR-019] Write the reconcile step for user sets and run it in the generator: map `simulation-cast.ts` people to `hubUserId` and its scopes to the four-value vocabulary, fail on any stray user or scope, report `staff-accounts.ts` absent (F-043's and F-008's files are not rewritten here) (depends on T031) — `data/synthetic/reconcile-user-sets.ts`, `data/synthetic/generate-pack.ts` (test: T026 passes)
- [ ] T035 [US5] [FR-023, FR-024, SIM-MCK-14, SYN-SEED-01, SYN-SEED-04] Set pack version 2.3.0, wire the new steps into `generate-pack.ts`, run `npm run generate` and `npm run validate`, and commit the regenerated pack, answer key and all 24 re-derived seeds in this one commit (depends on T029 to T034) — `data/synthetic/config/pack.json`, `data/synthetic/generate-pack.ts`, `data/synthetic/generated/**`, `data/synthetic/seeds/*.json`, `data/synthetic/answer-key/answer-key.json` (test: T024 to T028 pass; F-003 and F-005 generator tests unchanged)

**Checkpoint**: the pack holds the users, settings, records and expectations every later test reads.

---

## Phase 4: User Story 1 — Each person can do only what their role and action rights allow (Priority: P1) 🎯 MVP

**Goal**: Roles from token groups; the six actions granted separately by the FS §2.2 table; refusals logged by the service identity; the allowed-areas answer.

**Independent Test**: For every seeded user and every action, ask the hub's service to perform the action on a record the user may otherwise see, and compare with `actionOutcomes` (T040).

### Tests for User Story 1

- [ ] T036 [P] [US1] [FR-003, FR-004, FR-005, FR-006, FS-ACC-02, FS-DM-08, BRU-05, BRU-10, NFR-SEC-A03] Add failing unit tests for `decideAction` (AM-01 to AM-03): for every cell of data-model §3 one allowed case and one refused case (own and colleague's record for `engager`; owned and other stakeholder for `relationship_owner`; `in-review` and other status for `approver`); a user granted only `view` gets every other action refused; the union of two roles grants either's right; `own_draft` refuses an approver whose id is `submittedBy` whatever roles they hold; `hub_administrator`, `compliance_reviewer` and `support_admin` are refused every action on the `business` class; `delete` is archive; refusals carry receipt `action`, a user with no role `role` — `tests/unit/access-decide-action.test.ts` (test: T-ACT-01, T-ACT-03 unit parts)
- [ ] T037 [P] [US1] [FR-007] Add failing unit tests for `areasFor`: an area is listed exactly when the user holds `view` on its class (data-model §4), `admin` needs `edit` on configuration, `profile` for any role, and the per-class action list holds only actions the user holds somewhere — `tests/unit/access-areas.test.ts` (test: T-AREA-01 unit part)
- [ ] T038 [P] [US1] [FR-012, FR-028, FR-032] Add failing unit tests for `AccessSettingsReader`: one list call per request, filtered by the seven keys, as the signed-in user; two requests with a settings change between them see the change (no cache); a store failure gives `store-unavailable`; a missing row gives `unusable` — `tests/unit/access-settings-reader.test.ts` (test: T-SET-02 unit part)
- [ ] T039 [P] [US1] [FR-001, FR-002, FR-007, FR-015, FR-032, FS-ACC-01, NFR-SEC-A04] Add failing integration tests for `GET /api/v1/me/access`: for every seeded user `roles` and `areas` equal the answer key's roles and `menuAreas`, the reply validates against `access-bff.openapi.yaml` with undeclared properties refused, and holds no mapping row; the board report reader and the `no_hub_group` account get 403 `not_allowed` with no hub data, one `refused` entry each written by the service identity (`createdby` the service identity, `actingUser` the caller's own object id, receipt `role`, `recordCount` 0) and one `access.denied` event — `tests/integration/access-me-route.test.ts` (test: T-ROLE-01, T-ROLE-03, T-AREA-01, T-LOG-10)
- [ ] T040 [P] [US1] [FR-003, FR-004, FR-006, FS-ACC-02, NFR-SEC-A03, NFR-SEC-D05] Add the failing role-matrix test: for every `actionOutcomes` row call the matching `AccessControlledRecords` operation as that seeded user; 100% of outcomes equal `expected`, 0 refused rows succeed; a refused export produces no rows and writes a `refused` entry (Story 1 scenario 5) — `tests/security/access-role-matrix.test.ts` (test: T-ACT-02, SC-001)
- [ ] T041 [P] [US1] [FR-005, FR-006, FS-ACC-10, NFR-RF-03, NFR-SEC-A03] Add failing tests for the privileged and special roles: the drafting approver's approval of their position version is 403 with receipt `action`, the other approver's is allowed; the hub administrator gets the missing-record reply for read, list, search, open by id and export of business records and may create, change and retire a reference value; every other role is refused a reference change and still reads the value; each UST support administrator is refused every business read and action and each refusal is logged; the compliance reviewer's business read, change and export are refused and logged — `tests/security/access-privileged-roles.test.ts` (test: T-ACT-03, T-ACT-04, T-ACT-05, T-ACT-06 business part)
- [ ] T042 [P] [US1] [FR-003, FR-032, NFR-SEC-A12, NFR-SEC-A04, FS-ACC-09] Add failing injection and token tests: requests carrying `role`, `scope`, `clearance`, `userId`, `actingUser` or `writer` in body or query get 400 (undeclared property) and the entry's `actingUser` is the token's object id; a decision is made with the identity mock's directory-call counter at 0 after the request; a token with no `groups` claim is refused on every route; after a group is removed in the identity mock, the next token issued is decided on the changed groups and the old token keeps its groups — `tests/security/access-injection.test.ts` (test: T-INJ-01, T-TOK-01, T-TOK-02)

### Implementation for User Story 1

- [ ] T043 [US1] [FR-003, FR-004, FR-005, FR-006, BRU-05, BRU-10, FS-DM-08] Write the role rights as one table (data-model §3, never as branches) and `decideAction` (depends on T036, T015) — `packages/access-model/role-rights.ts`, `packages/access-model/decide-action.ts` (test: T036 passes)
- [ ] T044 [US1] [FR-007] Write `areasFor` from the role rights and the data-model §4 table (depends on T037, T043) — `packages/access-model/areas.ts` (test: T037 passes)
- [ ] T045 [P] [US1] [FR-032, NFR-SEC-A04] Add the directory-call counter to the identity mock's status view, and list the eight new groups in `identity.hubGroupIds` of the simulated profile (depends on T035, T042) — `mocks/identity/identity-run-state.ts`, `mocks/identity/status-route.ts`, `tests/fixtures/environment-profiles/simulated.json` (test: T042 counter part passes)
- [ ] T046 [US1] [FR-001, FR-004, FR-005, FR-026, SIM-MCK-16] Make records-mock personas carry `groupIds` from `sys-001` and work out roles from the seeded `identity.hubGroupRoles` with the mock's own code; add the mock's copy of the role rights as a table (not importing `packages/access-model`, R-16) (depends on T035) — `mocks/shared/persona.ts`, `mocks/record-store/access-rules.ts`, `mocks/record-store/role-rights-copy.ts` (test: T040 store part passes)
- [ ] T047 [US1] [FR-012, FR-028, FR-032] Write `AccessSettingsReader` (depends on T038, T016) — `services/bff/src/access/access-settings-reader.ts` (test: T038 passes)
- [ ] T048 [US1] [FR-002, FR-003, FR-006, FR-015, FR-035] Write `AccessControlledRecords` over F-005's `RecordsGateway.forUser` with the role step: settings read, `accessOf`, `decideAction` before any store call; a refusal writes a `refused` entry with the service identity and sends `access.denied` with `door=backend-for-frontend;requestId=<id>`; add the error categories `not_allowed` and `log_unavailable` to F-002's shared types (depends on T021, T022, T043, T047) — `services/bff/src/access/access-controlled-records.ts`, `services/bff/src/records/records-gateway.ts`, `connectors/shared/errors.ts` (test: T040, T041 pass)
- [ ] T049 [US1] [FR-001, FR-002, FR-007, FR-015, NFR-SEC-A12] Add `GET /api/v1/me/access` and request validation that refuses undeclared properties on every F-006 route; wire both into the server after F-004's steps, and make F-004's own "no hub group" refusal write a `refused` entry with receipt `role` through `AccessLog.write` too (AM-13: logging never depends on the caller's rights), leaving F-004's decision itself unchanged (depends on T044, T048) — `services/bff/src/api/me-access-route.ts`, `services/bff/src/api/access-request-validation.ts`, `services/bff/src/server.ts` (test: T039, T042 pass)

**Checkpoint (MVP)**: every seeded user gets exactly the actions the FS §2.2 table gives; every refusal is logged, even for a user with no role.

---

## Phase 5: User Story 2 — A record, and a hidden field, reach only the people allowed to see them, by every route (Priority: P1)

**Goal**: Scope and clearance on every route; one reply for hidden and missing; hidden fields `null` everywhere; counts over visible records only.

**Independent Test**: The canary sweep and the access plants for every seeded user across read, list, search, direct identifier, change feed and export, against `recordVisibility` (T050 to T056).

### Tests for User Story 2

- [ ] T050 [P] [US2] [FR-008, FR-009, FR-014, FS-ACC-03, FS-ACC-04, NFR-SEC-D03] Add failing unit tests for `canSee` and `linkScopeOf` (AM-04, AM-06): every row of the data-model §6 table allowed and refused, `hub-wide` included (`sensitive` and `restricted` need `hubWideClearance`); `network-and-retail-facing` needs both scopes and the level in both; no scope or no level is visible to nobody; the link rule gives the same scope, the composite for `network` with `retail-facing`, the other scope against `hub-wide`, and the more restrictive sensitivity — `tests/unit/access-visibility.test.ts` (test: T-VIS-03 unit part)
- [ ] T051 [P] [US2] [FR-008, FR-009, NFR-RF-01] Add failing route tests: `network` and `retail-facing` users read, list, search, open by id, ask for changes since a point and export, and receive no field of the other scope's records; a hidden record's reply equals a nonexistent id's in status and body; a user not cleared to `restricted` finds nothing of a restricted record, including by a link from another record; for the `sensitive` and `restricted` hub-wide records the hub administrator, the compliance reviewer, a support admin and a `general`-cleared engager get the missing-record reply and cleared users get the record; a `general` reference row reaches every role holder — `tests/security/access-visibility-routes.test.ts` (test: T-VIS-01, T-VIS-02, T-VIS-03)
- [ ] T052 [P] [US2] [FR-008, FR-009, SIM-DAT-06] Add the failing canary sweep: every seeded user outside each of the 40 pack canaries' and 12 N2 canaries' scope or clearance, and every role holder without the clearance of the 2 hub-wide canaries, on every route; 0 canary phrases returned; the hub-wide phrases reach only users cleared to their level — `tests/security/access-canary-sweep.test.ts` (test: T-CAN-01, T-CAN-02, SC-003)
- [ ] T053 [P] [US2] [FR-010, FS-ACC-05, NFR-PRV-04] Add failing hidden-field tests: users without the column profile read, list, search and export records they may see and every field in `access.hiddenFields` is `null`, its value in 0 replies; users with the profile get the values; a search for a word found only in a hidden field does not find the record for a user without the profile — `tests/security/access-hidden-fields.test.ts` (test: T-MASK-01, T-MASK-02, T-MASK-03, SC-004)
- [ ] T054 [P] [US2] [FR-029, NFR-RF-01] Add failing count tests: between two identical queries add and remove records outside the user's scope or clearance; totals, page counts, "more results" flag, facets, cursors and export counts are unchanged and equal the answer key; a filter or sort on a hidden field is 400 naming the parameter, not the value, before any store call; a page fetched after a role change between pages is decided on the new role (CHK044) — `tests/security/access-counts.test.ts` (test: T-CNT-01, SC-013)
- [ ] T055 [P] [US2] [FR-008, FR-022, NFR-SEC-A10] Add failing tests for the plants and special users: each CON-08 plant's `visibleTo` user reads, lists, searches and opens it and its `hiddenFrom` user gets no field; the three Retail-side probe users are refused on every route of Story 2 scenario 1 and each refusal is logged; a both-scope user (S&E lead, executive) gets records of both scopes; a `network-and-retail-facing` record reaches only the user holding both scopes; each (scope, level) has exactly one owning-team group in the settings — `tests/integration/access-plants-and-special-users.test.ts` (test: T-KEY-02, Story 2 scenarios 2, 4, 9, 10)
- [ ] T056 [P] [US2] [FR-026, SIM-MCK-16] Add failing records-mock tests for RS-09 and RS-10 as changed: per-scope clearance from the persona's groups and the seeded settings, clearance tested on `hub-wide` too; hidden fields from `access.hiddenFields` and `access.columnProfileRoles`, not a per-persona flag; results equal `recordVisibility` for every seeded user — `tests/integration/records-mock-access-rules.test.ts` (test: T-MCK-02 RS-09 and RS-10 parts)

### Implementation for User Story 2

- [ ] T057 [US2] [FR-008, FR-009, FR-014] Write `canSee` and `linkScopeOf` (depends on T050, T017) — `packages/access-model/visibility.ts` (test: T050 passes)
- [ ] T058 [US2] [FR-009, FR-010, FR-026, SIM-MCK-16] Change the mock's RS-09 and RS-10 to the settings-driven rules with the mock's own code (depends on T056, T046) — `mocks/record-store/access-rules.ts`, `mocks/record-store/search.ts`, `mocks/record-store/columns.ts` (test: T056 passes)
- [ ] T059 [US2] [FR-008, FR-009, FR-010, FR-029] Add to `AccessControlledRecords` the second check and masking on every returned row of read, list, search, changes and export (a row the hub rule refuses is dropped and written as `access.mismatch`); the same not-found reply for hidden and missing; the 400 for a filter or sort on a hidden field; the export count after visibility and masking (depends on T057, T058, T048) — `services/bff/src/access/access-controlled-records.ts` (test: T051 to T055 pass)

**Checkpoint**: no record or hidden field reaches a user outside their scope, clearance or column profile by any route that exists.

---

## Phase 6: User Story 3 — Ring-fencing rules are client settings that the hub administrator keeps (Priority: P1)

**Goal**: Settings changed by the hub administrator with no release, refused when incomplete or self-granting, fail closed with a narrow repair; the impact preview; scope and sensitivity change in one store step with held document moves; the platform match check.

**Independent Test**: As the hub administrator, move a team to the other scope, add a hidden field, remove a role from the column profile; repeat Story 2's checks for the affected users and read the log (T065).

### Tests for User Story 3

- [ ] T060 [P] [US3] [FR-012, FR-028, FR-031, NFR-RF-02] Add failing unit tests for `decideSettingsChange` (AM-08, AM-09, AM-16): only `hub_administrator` may change; an incomplete result is refused naming the field; a change that gives the acting administrator's token a role, scope, clearance or the column profile it lacks is refused (`self_grant_refused`) and a change touching only groups not in the token is allowed; removing a hidden field or a ring-fenced scope that widens the administrator's own access through another role is refused; in repair mode, restoring the last valid version is allowed **and refused when that version maps no group to `hub_administrator`** (G3 decision 2), mapping the repair group to `hub_administrator` is allowed, and every other change is refused — `tests/unit/access-settings-change.test.ts` (test: T-SET-05, T-SET-08, T-FC-03, T-FC-04 unit parts)
- [ ] T061 [P] [US3] [FR-013, FR-014, BRU-11] Add failing unit tests for `decideScopeChange` (AM-07): allowed only for `se_lead` holding the current and the target scope and cleared to the old and new level in them; refused for every other role, for a lead missing the target scope, and for a lead not cleared to either level (receipt `sensitivity`); a record with a parent or a link is refused as bad data naming the field; a target of `hub-wide` or `network-and-retail-facing` is refused `scope_change_refused` (CHK019) — `tests/unit/access-scope-change.test.ts` (test: T-SCH-01, T-SCH-02, T-SCH-03 unit parts)
- [ ] T062 [P] [US3] [FR-012] Add failing unit tests for `previewSettingsImpact` (R-12): it returns the four totals and nothing else; with `users` null both user totals are `null` and the record totals are still given; the per-cell counts never appear in the result — `tests/unit/access-impact-preview.test.ts` (test: T-IMP-01, T-IMP-02 unit parts)
- [ ] T063 [P] [US3] [FR-028] Add failing tests for the repair group property: a profile with `identity.repairAdministratorGroupId` validates; a profile without it still validates (optional, additive); a value not in `identity.hubGroupIds` is refused by the profile loader — `tests/unit/environment-profile-repair-group.test.ts` (test: DEC-F006-10)
- [ ] T064 [P] [US3] [FR-013, FR-014, FR-026, FS-ACC-07] Add failing records-mock tests for RS-14, RS-16 and RS-17: the bound action changes a record, its children and its links in one step, re-sets links by RS-03, writes the `scope-change` entry and one held `IncompleteMove` per linked Document in the same step, and undoes everything if the entry or a held row cannot be written; it is refused to any persona not holding `se_lead` with the AM-07 scopes and clearances; a plain `PATCH` of scope or sensitivity is still refused (RS-13); `$count` per (scope, sensitivity) returns an integer to the service persona and 403 to a user persona, and the mock records no row read; held rows are not listable by a user persona — `tests/integration/records-mock-scope-change.test.ts` (test: T-MCK-02 RS-14, RS-16, RS-17 parts)
- [ ] T065 [P] [US3] [FR-012, FR-031, FS-ACC-11, NFR-SEC-L01, NFR-RF-02] Add failing route tests for `GET /api/v1/access/settings` and `PUT /api/v1/access/settings/{key}`, every reply validated against the contract: moving a team's group to the other scope changes what a user holding that group sees on the next request; adding a hidden field empties it on the very next request; each saves one `settings-change` entry with the key and both value hashes and one `permission.change` event; an incomplete set or one with no administrator mapping is 422 naming the key and the settings are unchanged; every non-administrator gets 403, logged, `access.denied`, on both routes; no other route returns a mapping row; the self-grant and widening cases of T060 are 403 through the route — `tests/integration/access-settings-routes.test.ts` (test: T-SET-01 to T-SET-08, SC-005)
- [ ] T066 [P] [US3] [FR-028, FR-031, FR-017] Add failing fail-closed and repair tests: with settings missing, invalid and incomplete in turn, every business request by every user is refused `not_allowed` and every `opinion` field is hidden; a member of the repair group restores the last valid version and maps the repair group to `hub_administrator`, each writing an `access.repair` entry and one `access.repair` event, and business requests work again once the settings validate; a restore of a version with no administrator mapping is refused (G3 decision 2); in repair mode a self-grant, a new scope or clearance, a change of `access.hiddenFields`, a value never saved before, or a mapping of any other group is 403, logged, settings unchanged — `tests/security/access-fail-closed-and-repair.test.ts` (test: T-FC-01, T-FC-03, T-FC-04, SC-012)
- [ ] T067 [P] [US3] [FR-012, FR-032] Add failing impact-route tests for `POST /api/v1/access/settings/impact`: for a team moved to the other scope the four totals equal the answer key's, the reply holds no id, name, scope or level breakdown, and the mock records only count calls by the service persona; in the production profile the two user totals are `null`; the directory-call counter stays at 0; a non-administrator gets 403 — `tests/integration/access-impact-route.test.ts` (test: T-IMP-01, T-IMP-02)
- [ ] T068 [P] [US3] [FR-013, FR-014, BRU-11, FS-ACC-07] Add failing scope-change route tests for `POST /api/v1/records/{table}/{id}/scope-change`: Story 3 scenario 5 gives children `retail-facing`/`sensitive` and links `retail-facing`, `network-and-retail-facing`, `retail-facing`, with one entry holding old and new values, `childrenReset` 2 and `linksReset` 3, and one `permission.change` event; the composite link reaches only the both-scope user on every route and the others get the missing-record reply; the non-permitted cases are 403, logged, nothing changed; a child or link is 400 naming the field; a stale version is a conflict with nothing changed; with one linked Document the reply has `documentsHeld` 1, the both-scope user sees it with `moveStatus` `moving`, the old-scope-only user gets the missing-record reply, and after the test stand-in completes the move `moveStatus` is absent; a failed held-row write gives 503 and nothing changed — `tests/integration/access-scope-change.test.ts` (test: T-SCH-01 to T-SCH-06, SC-008)
- [ ] T069 [P] [US3] [FR-037, NFR-INT-11] Add a failing test for the platform match check: run against the mocks with one deliberate difference (an owning team that the mock's description does not hold), the script reports that difference by name, labels the output early warning, prints "sandbox: not run" and exits non-zero; with no difference it exits 0 and still prints "sandbox: not run" — `tests/integration/access-platform-match.test.ts` (test: T-PLT-01)

### Implementation for User Story 3

- [ ] T070 [US3] [FR-012, FR-028, FR-031] Write `decideSettingsChange` with `mode` normal and repair (depends on T060, T016, T017) — `packages/access-model/settings-change.ts` (test: T060 passes)
- [ ] T071 [US3] [FR-013, FR-014] Write `decideScopeChange` (depends on T061, T057) — `packages/access-model/scope-change.ts` (test: T061 passes)
- [ ] T072 [US3] [FR-012] Write `previewSettingsImpact` (depends on T062, T017) — `packages/access-model/impact-preview.ts` (test: T062 passes)
- [ ] T073 [US3] [FR-028] Add the optional property `identity.repairAdministratorGroupId` to F-004's environment-profile schema and loader, approved as DEC-F006-10 with the plan at G3 (ADR-001), and set it to the hub administrator group in the simulated profile; record the change request and its approval in `S/implementation-notes.md` (depends on T063) — `specs/004-sign-in-with-entra/contracts/environment-profile.schema.json`, `services/bff/src/config/environment-profile.ts`, `tests/fixtures/environment-profiles/simulated.json` (test: T063 passes; F-004's profile tests unchanged)
- [ ] T074 [US3] [FR-013, FR-014, FR-026] Add RS-14 (bound action with held moves, entry written inside the step), RS-16 (held moves; `moveStatus` derived on a Document read; visible only to users who see both scopes while `moving`) and RS-17 (count-only read for the service persona) to the records mock, and a test-only stand-in for F-007's `completeMove` (depends on T064, T019) — `mocks/record-store/operations.ts`, `mocks/record-store/record-rules.ts`, `mocks/record-store/store.ts`, `tests/stand-ins/test-complete-move.ts` (test: T064 passes)
- [ ] T075 [US3] [FR-013, FR-014] Add `changeScopeAndSensitivity` to CON-08 (bound action, `If-Match`, conflict not retried, reply with `childrenReset`, `linksReset`, `documentsHeld`, `logEntryId`) and map a Document's `moveStatus` (depends on T074, T020) — `connectors/record-store/port.ts`, `connectors/record-store/record-store-connector.ts`, `connectors/record-store/mapping.ts` (test: T068 store part passes)
- [ ] T076 [US3] [FR-012, FR-028, FR-031, FR-034] Add the settings routes (GET administrator-only, and the repair group while settings are unusable; PUT with normal and repair mode, SHA-256 hashes of old and new value in the entry, `permission.change` or `access.repair` event; settings unusable → only these routes answer) and the impact route (count-only through `countRecords` with the service context, summed to totals in the BFF; user totals from seeded users in simulated mode, `null` otherwise); wire them (depends on T070, T072, T047, T073) — `services/bff/src/api/access-settings-routes.ts`, `services/bff/src/access/access-controlled-records.ts`, `services/bff/src/server.ts` (test: T065, T066, T067 pass)
- [ ] T077 [US3] [FR-013, FR-014, FR-034] Add the scope-change route: `decideScopeChange` first, a refusal logged and sent as `access.denied`, otherwise the bound action through CON-08 as the signed-in user (its entry is written inside the store step), then `permission.change` (depends on T071, T075) — `services/bff/src/api/scope-change-route.ts`, `services/bff/src/access/access-controlled-records.ts`, `services/bff/src/server.ts` (test: T068 passes)
- [ ] T078 [US3] [FR-037, NFR-INT-11] Write the platform match script with `--mode simulated` (against the mocks' description, labelled early warning) and `--mode sandbox` (refused unless a person runs it; prints "not run" otherwise), and the npm script `check:access-platform` the plan names (depends on T069) — `scripts/access/check-platform-match.ts`, `package.json` (test: T069 passes)

**Checkpoint**: the rules are settings; a mis-filed record moves with all its children and links in one step; repair is narrow and always logged.

---

## Phase 7: User Story 4 — Every restricted read, export and change is logged, and compliance can see who saw what (Priority: P1)

**Goal**: Logged reads by Q1's three cases, one entry per request; write before reply with the bounded queue for general reads; the reviewer's log and "who saw what" with gap detection; the paged access report export; events and receipts.

**Independent Test**: Play the answer key's `scriptedEvents` as seeded users, then read the log as the compliance reviewer and compare with `expectedLogEntries` (T080, T083).

### Tests for User Story 4

- [ ] T079 [P] [US4] [FR-016, NFR-PRV-04, NFR-SEC-L03] Add failing unit tests for `loggedReadOf` (AM-11): a reply with a `restricted` record (receipt `sensitivity`), a record in a ring-fenced scope (receipt `scope`), a `network-and-retail-facing` record when one of its scopes is ring-fenced (CHK013), or an opinion field (receipt `field`, names only) is logged once for the request with ids and count; a `general` record in a scope not ring-fenced with no opinion field is not logged; `hub-wide` is never ring-fenced — `tests/unit/access-logged-read.test.ts` (test: T-LOG-02 unit part)
- [ ] T080 [P] [US4] [FR-015, FR-016, FR-017, FR-035, FS-ACC-08, FS-RPT-05, NFR-SEC-L01, NFR-SEC-D05] Add failing log-entry tests over the scripted events: one entry each for every export, create, change, archive, settings change, scope change and refusal, with user, time, record or setting, action, outcome; one entry per request for restricted, ring-fenced and opinion-field reads with ids, count and field names, and none for a general unlogged read; a refused restricted read by the hub administrator and by a support administrator holds `adminRole=<id>`; scanning every entry finds 0 field values, tokens, opinion values or contact details (compared with every seeded value); a request reading 101 and 250 logged records writes 2 and 3 linked parts and "who saw what" finds the 101st and 250th record; every entry validates against the overlay contract — `tests/integration/access-log-entries.test.ts` (test: T-LOG-01, T-LOG-02, T-LOG-03, T-LOG-04, T-LOG-14, SC-006)
- [ ] T081 [P] [US4] [FR-017, NFR-DAT-02, NFR-SEC-L04] Add failing log-integrity tests through the BFF and the store: every role, the reviewer and the administrator included, and the service identity are refused update and delete of an entry and it is unchanged; a create sending `createdon` or `createdby` is 400 and time and writer come from the store; the service identity is refused read, update and delete on the log, every other table and the bound action; a user token of any role is refused `createAccessLogEntry` and the count query — `tests/security/access-log-integrity.test.ts` (test: T-LOG-05, T-LOG-06, T-LOG-11, SC-007)
- [ ] T082 [P] [US4] [FR-017] Add failing log-unavailable tests with the log forced unwritable: a read holding a `sensitive` or `restricted` record, an export, a change, a scope change and a settings change in normal running get `503 log_unavailable` with nothing returned or changed and nothing queued; 50 general reads logged only for a ring-fenced scope are answered and queued, the 51st is 503; after the log is restored the 50 are written once each and none twice; a write operation's entry is written before the store call and a store failure after it adds a `failed` entry — `tests/security/access-log-unavailable.test.ts` (test: T-LOG-07, T-LOG-12, T-LOG-13)
- [ ] T083 [P] [US4] [FR-018, FR-030, FR-017, NFR-RF-05] Add failing log-route tests for `GET /api/v1/access-log/entries`: the reviewer's "who saw what" for one record and for one period equals `expectedLogEntries` in time order; every request for the log, allowed or refused, writes one `log-read` entry with what was asked and how many came back and no entry content, readable by the reviewer; every other role is refused; a repair made while the log is down shows as a `gap` in the period query until its entry is written late with `lateWrite=true` — `tests/integration/access-log-routes.test.ts` (test: T-LOG-08, T-LOG-09, T-FC-02, SC-014 log part)
- [ ] T084 [P] [US4] [FR-004, FR-018, NFR-SEC-D05] Add failing export tests for `POST /api/v1/access-log/exports`: every role but `compliance_reviewer` is 403, logged, `access.denied`; the reviewer gets a CSV page, one `export` entry with `page` and the page's count, one `record.export` event; 10,001, 20,000 and 25,000 entries page by continuation token in pages of 10,000 with the last smaller, `X-Continuation-Token` only when more remain, the lines over all pages equal the entries exactly; a token for another query is 400; a role change between pages applies to the next page; the 11th call in one minute is 429 with `Retry-After` and every answered page has its entry — `tests/integration/access-report-export.test.ts` (test: T-EXP-01, T-EXP-02, T-EXP-03)
- [ ] T085 [P] [US4] [FR-034, FR-035, FR-038, NFR-SEC-L02, BI-17] Add failing event and receipt tests: the scripted restricted read, export, refusal, settings change and scope change send one event each of the expected type with the entry's user, time, outcome and count; with the sender failing the entries are still written, replies unchanged and `event_send_failed` written; every `access.denied` detail matches `door=<DoorId>;requestId=<id>` with a known `DoorId`; every allow or refuse entry has a receipt; only the reviewer receives entries; refused reads of an out-of-scope, an above-clearance and a nonexistent record give entries identical except id, time and request id (receipt `scope`, `recordCount` 0); malformed table and ids give `invalid:<length>` with the same receipt and the missing-record reply — `tests/security/access-events-and-receipts.test.ts` (test: T-EVT-01, T-EVT-02, T-EVT-03, T-RCP-01, T-RCP-02, T-RCP-03, SC-016, SC-018)

### Implementation for User Story 4

- [ ] T086 [US4] [FR-016] Write `loggedReadOf` (depends on T079, T057) — `packages/access-model/logged-read.ts` (test: T079 passes)
- [ ] T087 [US4] [FR-017, FR-018, FR-030] Add to `AccessLog` the bounded queue (`hold`, at most 50 metadata-only entries, retried on the next successful write with `lateWrite=true`, `queue_full` diagnostic) and `query` by record or period with gap detection from the `srih_setting` change history; give the records mock RS-15's reviewer-only list and CON-08 the list of entries as the signed-in user (depends on T021, T082, T083) — `services/bff/src/access/access-log.ts`, `mocks/record-store/record-rules.ts`, `connectors/record-store/record-store-connector.ts` (test: T082 queue part, T083 gap part pass)
- [ ] T088 [US4] [FR-015, FR-016, FR-017, FR-034, FR-035] Add the logging steps to `AccessControlledRecords` in port §3 order: `loggedReadOf` after masking, write before reply, AM-14 for general reads, the entry before the store call for writes and a `failed` entry after a store failure, `adminRole=` for the administrator and support roles, the event after the entry (depends on T086, T087, T059) — `services/bff/src/access/access-controlled-records.ts` (test: T080, T082, T085 pass)
- [ ] T089 [US4] [FR-018, FR-030, FR-004] Add the access log routes: entries (reviewer only; one `log-read` entry per call) and exports (CSV pages of 10,000, continuation token bound to the query and valid 15 minutes, at most 10 calls per minute per user with F-004's `rate-limit.ts`, one `export` entry and one `record.export` event per page); wire them (depends on T087, T088) — `services/bff/src/api/access-log-routes.ts`, `services/bff/src/server.ts` (test: T081, T083, T084 pass)

**Checkpoint**: every restricted read, export, change and refusal is in a log no hub role can change, and the reviewer can see who saw what.

---

## Phase 8: User Story 6 — One access decision serves every surface (Priority: P2)

**Goal**: The background service uses the same decision; the ring-fencing pack lists every surface; the mock's description is current; one list of role identifiers everywhere.

**Independent Test**: Ask the decision the same question as each caller and compare; read the ring-fencing pack's surface list (T090 to T094).

### Tests for User Story 6

- [ ] T090 [P] [US6] [FR-011, FR-025, FS-ACC-02] Add failing background-service tests: `mayTakeJobAction` allows manual trigger, send-back and discard only to `hub_administrator` (edit on configuration, A-09) for every seeded user, and a refusal is logged with `door=background-service`; F-012's US1 scenario 3, US2 scenario 8 and SC-008 role parts run against `AccessDecisionSource` and no longer import `createTestRoleCheck`; the audit-log and elevation stand-ins stay — `tests/unit/background-access-decision.test.ts`, `tests/unit/background-manual-trigger.test.ts`, `tests/integration/background-held-aside.test.ts` (test: T-BG-01, SC-011)
- [ ] T091 [P] [US6] [FR-011, BI-16, BI-17] Add the failing one-decision test: for every answer-key case the BFF's decision and the background service's decision are identical — `tests/security/access-one-decision.test.ts` (test: T-ONE-01)
- [ ] T092 [P] [US6] [FR-011, FR-027, FR-036, FS-ACC-10, FS-RPT-04, FS-SOC-05, NFR-RF-01, NFR-RF-04] Add the failing ring-fencing pack: it runs each scope's seeded users on read, list, search, direct identifier, change feed, export and the allowed-areas answer; its surface list names exactly those seven, the access log and access report export, settings and impact preview, held document moves and background job actions, plus F-008's three (elevation: refused without approved elevation; access report: reviewer only; end early: only F-008's roles), each with its role rule, and states that each later surface is added by the feature that builds it — `tests/security/access-ring-fencing-pack.test.ts` (test: T-RFP-01, T-RFP-02; fails while the surface list file does not exist)
- [ ] T093 [P] [US6] [FR-026, SIM-MCK-16, SIM-MCK-17] Add failing mock tests: the records mock's description lists RS-14 to RS-17 and the changed RS-09 and RS-10, its "left out" list no longer names the role and action model and names the role-rights copy as sandbox evidence, and `MOCK_VERSION` is `1.1.0`; the hub decision and the mock's copy both equal the answer key on every `recordVisibility` and `actionOutcomes` row — `tests/integration/records-mock-description.test.ts`, `tests/security/access-mock-parity.test.ts` (test: T-MCK-01, T-PAR-01)
- [ ] T094 [P] [US6] [FR-033, FR-035] Add failing identifier tests: every role name in the pack, the answer key, the settings rows and the seeded users is on `role-identifiers.json`, and neither `ust_support_admin` nor a placeholder appears; `DoorId` includes `background-service` and F-043's door registry and probe report still accept every existing door — `tests/unit/access-role-identifiers-usage.test.ts` (test: T-ROLE-02, DEC-F006-09)

### Implementation for User Story 6

- [ ] T095 [US6] [FR-011, FR-025] Add the background port and adapter on `packages/access-model` and the same settings read, replace the `callerKind` administrator checks for the three job actions, wire it in `main.ts`, and switch F-012's role-part tests from the test role check (depends on T090, T043, T047) — `services/background/src/domain/ports/access-decision-source.ts`, `services/background/src/adapters/access-decision-source.ts`, `services/background/src/domain/trigger-policy.ts`, `services/background/src/domain/held-aside.ts`, `services/background/src/main.ts` (test: T090, T091 pass)
- [ ] T096 [US6] [FR-035] Add `background-service` to F-043's `DoorId` and its door registry (additive, DEC-F006-09) (depends on T094) — `data/synthetic/simulation-cast.ts`, `mocks/ring-fence-probe/` door registry file (test: T094 passes; F-043's probe tests unchanged)
- [ ] T097 [US6] [FR-027, FR-036] Write the pack's surface list with each surface's role rule and seeded users per scope (depends on T092) — `tests/security/ring-fencing-surfaces.ts` (test: T092 passes)
- [ ] T098 [US6] [FR-026, SIM-MCK-17] Update the records mock's description and version (depends on T093, T074) — `mocks/record-store/description.ts`, `mocks/record-store/server.ts` (test: T093 passes)

**Checkpoint**: one decision, one pack, one list of identifiers.

---

## Phase 9: Polish and cross-cutting concerns (closing tasks)

- [ ] T099 [NFR-002, FR-003] Add the refusal-coverage test: for each of the 11 refusal reasons the answer key's `refusalCases` holds at least one case and at least one test file names that reason with an expected refusal; observe it fail first by running it with a fixture that drops one reason's case, then against the real key — `tests/security/access-refusal-coverage.test.ts` (test: T-REF-01, SC-015)
- [ ] T100 [P] [NFR-001, NFR-INT-09] Add a test that runs every F-006 suite with outbound network blocked (`tests/support/offline-setup.ts`) and observe it pass — `tests/integration/access-offline.test.ts` (test: T-OFF-01)
- [ ] T101 [P] [NFR-PERF-02, NFR-PERF-03] Add P-ACC-01: median and 95th-percentile time added by the settings read and the decision over 200 simulated requests, printed and written to the report labelled early warning, with no pass or fail threshold (no approved budget; page and search budgets are F-013's and F-036's) — `tests/performance/access-decision-overhead.test.ts` (test: P-ACC-01 report written)
- [ ] T102 [P] [FR-017, NFR-SEC-L01] Add an observability test: one request's id is the same in the BFF diagnostic, the CON-08 call, the log entry's `requestId` and the event's `detail`; then fix any hop that drops it — `tests/integration/access-observability.test.ts`, files of any hop that needs the fix (test: the four values are equal)
- [ ] T103 [FR-017, FR-028, NFR-SEC-A11] Apply the G3 decisions that change plan documents, as T002 records: in `S/plan.md` mark the Constitution Check row P6 PASS citing G3 decision 1 and listing the two service-identity uses; in `S/test-strategy.md` add to T-FC-03 the case "restore refused when the last valid version maps no group to `hub_administrator`" (decision 2); in `S/threat-model.md` §5 mark the queue-loss row accepted by the security lead at G3 (decision 3); list the three files in `S/implementation-notes.md` for re-approval at G5 — `S/plan.md`, `S/test-strategy.md`, `S/threat-model.md`, `S/implementation-notes.md` (test: each change cites its decision)
- [ ] T104 [P] [FR-011, FR-014, FR-026] Documents and diagrams: confirm the F-006 section of `docs/architecture/architecture.md` (views, trust boundaries, sequences with failure paths) matches what was built and correct it where it differs; confirm ADR-001 to ADR-006 statuses; apply the D11 and D15 deltas of `S/connector-impact.md` to the connector's and the mock's own `SPEC.md` — `docs/architecture/architecture.md`, `connectors/record-store/SPEC.md`, `mocks/record-store/SPEC.md` (test: each sequence names a test that exercises it)
- [ ] T105 [P] [FR-011] Run `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py`; both must exit 0 and no region or Graph scope is added (D2) — result in `S/implementation-notes.md` (test: both exit 0)
- [ ] T106 [FR-003, FR-017, FR-038] Security scan and threat-model checks (D04): run the repository's security scan command and map every threat S-01 to S-35 and L-01 to L-09 of `S/threat-model.md` to its named test with the result seen in this run; items only provable in sandbox (real privileges, timing, CHK036) stay "not provable in simulation" and are not marked as met — `S/implementation-notes.md` (test: every row names a passing test or is marked sandbox)
- [ ] T107 [FR-026, FR-037, NFR-INT-11, NFR-SEC-A11] Write the hand-off note of what a person must run in sandbox mode: the access suites with `mode=sandbox`, `npm run check:access-platform -- --mode sandbox` (SC-019 stays "not run" until then), the certification items of `S/connector-impact.md` §5, the [Confirm] of the bound action shape (DEC-F006-04), the service identity's rights as a Dataverse application user (DEC-F006-20), column security through the Web API (FS O15) — `S/implementation-notes.md` (test: each item names its owner and the evidence it produces)
- [ ] T108 [NFR-001, NFR-002, NFR-SEC-A03, NFR-SEC-A12, NFR-SEC-L01, NFR-SEC-L04, NFR-DAT-02, NFR-RF-01, NFR-PRV-04, NFR-INT-11] NFR verification per D05: for each row of `S/nfr-verification-plan.md` write the result of this run, labelled **Observed** or **Inferred**, simulated results marked early warning, sandbox rows "not run" — `S/implementation-notes.md` (test: every row has a result)
- [ ] T109 [P] [FR-012, FR-023, FR-028] Run book, monitoring and rollback: how to read and repair the access settings (repair group, the two allowed repairs, what `access.repair` means), what each diagnostic means, how to regenerate the pack, and how to roll back by reverting the merge commit (restores pack 2.2.0, the 24 seeds and the hand-written `seeded-users.ts`; F-012 returns to `callerKind`; no partial rollback) — `docs/runbook-f006.md` (test: each step names its command or file)
- [ ] T110 [P] [FR-004, FR-013, FR-019] Release notes draft: what the feature adds and refuses, the new tables and routes, the pack version change, the F-004 profile property, the open decisions (DEC-F006-17, DEC-F006-04 confirm, F-010 merge order, F-007 held moves) — `docs/release-notes/F-006.md` (test: read by the product owner at G5)
- [ ] T111 [NFR-INT-06, NFR-SEC-A05, NFR-SEC-A08, NFR-AI-11, NFR-AI-12, NFR-DAT-01, NFR-DAT-03, NFR-LIC-02, FS-ACC-06, FS-ACC-07, FS-ACC-09, FS-RPT-04, FS-SOC-05, BRU-03, NFR-RF-04] Write in `S/implementation-notes.md` the items this feature leaves to others, each with its carrier as the spec's coverage table names it: AI context rules FS-ACC-06 (F-019, and NFR-AI-11, NFR-AI-12 not triggered: no AI runs); document rules FS-ACC-07 and the file move (F-007); joiners and leavers FS-ACC-09 (F-009); privileged access NFR-SEC-A05 (F-008); recertification NFR-SEC-A08 (P-03); log retention NFR-DAT-01, NFR-DAT-03 (A-07, compliance owner); Dataverse capacity NFR-LIC-02 (cost model); reports FS-RPT-04 (F-027); feed and notifications FS-SOC-05 (F-035, F-032); drafts BRU-03 (P-02); release re-run NFR-RF-04 (F-036). Confirm NFR-INT-06 by `git diff --stat main -- apps/` showing no change to the web app (no direct call added) — `S/implementation-notes.md` (test: every item has a carrier; the diff is empty)
- [ ] T112 [FR-019, FR-023, NFR-001] Validate `S/quickstart.md` end to end: `npm ci`, `npm run build`, `npm run lint`, `npm run type-check`, `npm test` (F-005's fault-mode and data class filter tests included), `npm run generate` (byte-identical on re-run), `npm run validate`, `npm run probe`, `npm run check:access-platform -- --mode simulated`; every step marked run or not run with the result seen — `S/implementation-notes.md` (test: all exit 0, or each failure named)
- [ ] T113 [FR-001, FR-038] Run `python3 governance/scripts/check_traceability.py --feature 006 --stage implement --report S/traceability.md`; any requirement without a task or a test is fixed or listed — `S/traceability.md` (test: output ends `TRACEABILITY PASSED`)
- [ ] T114 [FR-001, FR-011] Write the "How to read this change" section of `S/implementation-notes.md` (code readability standard, RD-29): the order to read the files in (vocabulary → settings → user access → role rights → visibility → the BFF layer → routes → mock rules → generator), what each module does in plain words, the rule ids AM-01 to AM-16 and RS-09 to RS-17 and where each lives, the plan documents updated (T103) and the glossary names used — `S/implementation-notes.md` (test: a reader who did not write the code can follow it)

---

## Coverage

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T006, T008, T015, T017, T039, T046, T049, T113, T114 | T006, T008, T039 |
| FR-002 | T008, T017, T039, T048, T049 | T008, T039 |
| FR-003 | T005, T036, T040, T042, T043, T048, T099, T106 | T005, T036, T040, T042, T099 |
| FR-004 | T006, T015, T036, T040, T043, T046, T084, T089, T110 | T006, T036, T040, T084 |
| FR-005 | T025, T032, T036, T041, T043, T046 | T025, T036, T041 |
| FR-006 | T036, T040, T041, T043, T048 | T036, T040, T041 |
| FR-007 | T037, T039, T044, T049 | T037, T039 |
| FR-008 | T050, T051, T052, T055, T057, T059 | T050, T051, T052, T055 |
| FR-009 | T007, T016, T050, T051, T052, T057, T058, T059 | T007, T050, T051, T052 |
| FR-010 | T007, T008, T016, T017, T030, T053, T058, T059 | T007, T008, T053 |
| FR-011 | T001, T004, T090, T091, T092, T095, T104, T105, T114 | T004, T090, T091, T092 |
| FR-012 | T005, T007, T016, T030, T038, T047, T060, T062, T065, T067, T070, T072, T076, T109 | T005, T007, T038, T060, T062, T065, T067 |
| FR-013 | T061, T064, T068, T071, T074, T075, T077, T110 | T061, T064, T068 |
| FR-014 | T050, T057, T061, T064, T068, T071, T074, T075, T077, T104 | T050, T061, T064, T068 |
| FR-015 | T009, T010, T011, T012, T018, T019, T020, T021, T039, T048, T049, T080, T088 | T009, T010, T011, T012, T039, T080 |
| FR-016 | T079, T080, T086, T088 | T079, T080 |
| FR-017 | T002, T005, T009, T010, T011, T012, T014, T018, T019, T020, T021, T023, T066, T080, T081, T082, T083, T087, T088, T102, T103, T106 | T005, T009, T010, T011, T012, T014, T066, T080, T081, T082, T083, T102 |
| FR-018 | T012, T021, T083, T084, T087, T089 | T012, T083, T084 |
| FR-019 | T024, T026, T029, T030, T031, T034, T110, T112 | T024, T026 |
| FR-020 | T024, T025, T029, T032 | T024, T025 |
| FR-021 | T027, T033 | T027 |
| FR-022 | T027, T033, T055 | T027, T055 |
| FR-023 | T028, T035, T109, T112 | T028 |
| FR-024 | T028, T035 | T028 |
| FR-025 | T090, T095 | T090 |
| FR-026 | T046, T056, T058, T064, T074, T093, T098, T104, T107 | T056, T064, T093 |
| FR-027 | T092, T097 | T092 |
| FR-028 | T002, T007, T008, T016, T017, T038, T047, T060, T063, T066, T070, T073, T076, T103, T109 | T007, T008, T038, T060, T063, T066 |
| FR-029 | T054, T059 | T054 |
| FR-030 | T083, T087, T089 | T083 |
| FR-031 | T002, T060, T065, T066, T070, T076 | T060, T065, T066 |
| FR-032 | T008, T017, T038, T039, T042, T045, T047, T067 | T008, T038, T039, T042, T067 |
| FR-033 | T001, T005, T006, T015, T094 | T005, T006, T094 |
| FR-034 | T013, T022, T076, T077, T085, T088 | T013, T085 |
| FR-035 | T012, T013, T021, T022, T048, T080, T085, T088, T094, T096 | T012, T013, T080, T085, T094 |
| FR-036 | T092, T097 | T092 |
| FR-037 | T069, T078, T107 | T069 |
| FR-038 | T006, T012, T015, T021, T085, T106, T113 | T006, T012, T085 |
| NFR-001 | T003, T100, T108, T112 | T100 |
| NFR-002 | T027, T033, T099, T108 | T027, T099 |

The baseline ids the spec cites (FS, BRU, BI, NFR-area, SIM, SYN) are on the task lines that cover them; those the feature leaves to other features are listed in T111.

Success criteria map to tests as `test-strategy.md` §3 lists: SC-001 T040; SC-002 T039; SC-003 T051, T052; SC-004 T053; SC-005 T065; SC-006 T080; SC-007 T081; SC-008 T064, T068; SC-009 T025, T027; SC-010 T028; SC-011 T090; SC-012 T042, T066; SC-013 T054; SC-014 T060, T065, T066, T083; SC-015 T099; SC-016 T080, T085, T094; SC-017 T024, T041; SC-018 T085; SC-019 T069 (simulated) and T107 (sandbox, by a person, "not run" until then).

## Dependencies and execution order

### Phase dependencies

- **Setup (Phase 1)**: no dependencies. T001 is a stop condition for everything after it.
- **Foundational (Phase 2)**: needs Phase 1. Blocks every story.
- **US5 (Phase 3)**: needs T015 and T016 (vocabulary and settings schema). Blocks US1 to US4 and US6, whose tests read the pack.
- **US1 (Phase 4)**: needs Phase 2 and Phase 3. MVP.
- **US2 (Phase 5)**: needs US1 (T048, the access layer it extends; T046, the personas with groups).
- **US3 (Phase 6)**: needs US2 (T057 for the scope-change rule, T059 for the routes the setting tests re-run).
- **US4 (Phase 7)**: needs US2 (T059) and US3 (T076, T077: their entries are among the scripted events).
- **US6 (Phase 8)**: needs US1 (T043, T047) and the pack; T093 needs T074.
- **Polish (Phase 9)**: needs every story phase.

### Within a phase

- Tests first, each seen failing. Then the pure rule in `packages/access-model/`, then the mock, then the connector, then the BFF layer and routes.
- Same-file tasks are never marked [P]: `services/bff/src/access/access-controlled-records.ts` T048 → T059 → T076 → T077 → T088; `services/bff/src/access/access-log.ts` T021 → T087; `services/bff/src/server.ts` T049 → T076 → T077 → T089; `mocks/record-store/access-rules.ts` T046 → T058; `mocks/record-store/record-rules.ts` T019 → T074 → T087; `mocks/record-store/operations.ts` T019 → T074; `mocks/shared/persona.ts` T019 → T046; `connectors/record-store/port.ts` and `record-store-connector.ts` T020 → T075 → T087; `data/synthetic/test-plants.ts` T032 → T033; `data/synthetic/generate-pack.ts` T034 → T035; `tests/fixtures/environment-profiles/simulated.json` T045 → T073.

### Parallel opportunities

- Phase 2 tests: T005 to T014 together (ten files). Implementation: T018 alongside T015 to T017.
- Phase 3 tests: T024 to T028 together.
- Phase 4 tests: T036 to T042 together. T045 alongside T043 and T044.
- Phase 5 tests: T050 to T056 together.
- Phase 6 tests: T060 to T069 together.
- Phase 7 tests: T079 to T085 together.
- Phase 8 tests: T090 to T094 together.
- Phase 9: T100, T101, T102, T104, T105, T109, T110 together.

### Parallel example: User Story 1 tests

```text
Task: "T036 failing decideAction tests in tests/unit/access-decide-action.test.ts"
Task: "T037 failing areasFor tests in tests/unit/access-areas.test.ts"
Task: "T038 failing settings reader tests in tests/unit/access-settings-reader.test.ts"
Task: "T039 failing /api/v1/me/access tests in tests/integration/access-me-route.test.ts"
Task: "T040 failing role-matrix test in tests/security/access-role-matrix.test.ts"
Task: "T041 failing privileged-role tests in tests/security/access-privileged-roles.test.ts"
Task: "T042 failing injection and token tests in tests/security/access-injection.test.ts"
```

### Parallel example: User Story 4 tests

```text
Task: "T079 failing loggedReadOf tests in tests/unit/access-logged-read.test.ts"
Task: "T080 failing log-entry tests in tests/integration/access-log-entries.test.ts"
Task: "T081 failing log-integrity tests in tests/security/access-log-integrity.test.ts"
Task: "T082 failing log-unavailable tests in tests/security/access-log-unavailable.test.ts"
Task: "T084 failing export tests in tests/integration/access-report-export.test.ts"
```

## Implementation strategy

### MVP first

1. Phase 1 and Phase 2.
2. Phase 3 (Story 5): the access tests have nothing to run against without the pack.
3. Phase 4 (Story 1). **Stop and validate**: T040 shows 100% of `actionOutcomes` rows match and T039 shows a user with no role refused and logged.
4. Then Story 2 (no leak by any route), Story 3 (settings and scope change), Story 4 (full log), Story 6 (one decision on every surface), each without breaking the one before.

### Expected open results at implement

- SC-019 and every sandbox row stay "not run" (T107, T108); a simulated pass is early warning only (P7 partly, DEC-F006-17).
- If the dependency-cruiser rule is not installed (T001), T004's test enforces the layering and the G5 pack lists the rule as open for the tech lead.
- If F-010 merges first with a different shape (T001), the implement stage stops for the tech lead.
- P-ACC-01 is reported, never passed or failed (no approved budget).

### Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved; 3 sentences re-approved at G3 | `96fd3dc3aafd` |
| `specs/006-access-model/plan.md` | G3-approved | `8fd7005c7514` |
| `specs/006-access-model/data-model.md` | G3-approved | `e993bc7b2b57` |
| `specs/006-access-model/research.md` | G3-approved | `93753b0f1b93` |
| `specs/006-access-model/quickstart.md` | G3-approved | `e436ebc654eb` |
| `specs/006-access-model/test-strategy.md` | G3 | `c70306aed57e` |
| `specs/006-access-model/threat-model.md` | G3-approved | `0ed74a364578` |
| `specs/006-access-model/nfr-verification-plan.md` | G3 | `2d380069a513` |
| `specs/006-access-model/connector-impact.md` | G3 | `1e1452ce4f95` |
| `specs/006-access-model/contracts/access-model-port.md` | G3-approved | `5165a2a5eb5d` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | G3-approved | `fadfadb4d204` |
| `specs/006-access-model/contracts/record-store-access.openapi.yaml` | G3-approved | `23439761934c` |
| `governance/approvals/006-access-model/G3.yaml` | 2026-12-03 | `fa2f1ca6e0b7` |
| `.specify/memory/constitution.md` | 1.1.1 | `189269216006` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | 2.7.0 | `c7ec60700667` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `specs/005-record-store-connector-and/tasks.md` | F-005 (format followed) | `bcfdbc622fbd` |
