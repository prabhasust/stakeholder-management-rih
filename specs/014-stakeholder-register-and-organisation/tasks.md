# Tasks: Stakeholder register and organisation structure (F-014)

**Ready for review.**

**Input**: Approved feature documents under `specs/014-stakeholder-register-and-organisation/` (`spec.md`, `plan.md`,
`research.md`, `data-model.md`, `contracts/`, `architecture/`, `test-strategy.md`, `threat-model.md`,
`nfr-verification-plan.md`, `ring-fencing-residency.md`, `connector-impact.md`, `privacy-assessment.md`,
`cost-model.md`, `quickstart.md`).

**Prerequisites**: G3 valid (`python3 governance/scripts/check_gate.py --feature 014 --gate G3` → GATE CHECK PASSED,
**Observed** in this session). The G3 record (`governance/approvals/014-stakeholder-register-and-organisation/G3.yaml`)
approves DEC-F014-01 (CR-F014-01), DEC-F014-09 (CR-F014-05) and DEC-F014-14 (CR-F014-06 part A) and records the D14
confirmation of FR-020 (OI-F014-10, closed). It sets these rules for this list, all applied:
- **TS-01 first** (T001), and any finding fixed before any other task (T002).
- **First tasks** (T002): make the `createAuditCallContext` check transitive, by exporting it only from a
  test-support entry point (the other option, a dependency-cruiser rule, would change `.dependency-cruiser.cjs`, a
  human-owned file); say that `records-audit` uses the run-bound, simulated-only token; correct the plan's P17 row
  wording for S6. These are plan-document edits the G3 record asks for, so G3 will report STALE for `plan.md`,
  `test-strategy.md`, `threat-model.md`, `architecture/CR-F014-01-…md` (and the contract files if T001 finds
  anything). That is expected; a person re-approves them at the code gate (AGENTS.md "Stale approvals").
- **At most 40 tasks; one CR per task.** This list has 40. Each of CR-F014-01 to CR-F014-06 has one test task and
  one build task, and no task builds two CRs.

Open items that do not block these tasks: OI-F014-01 (vendor facts, architect, before G5; T003 and T025 test the
503 fallback), OI-F014-02 (permission register `reason`, security lead, before G5), OI-F014-03 (directory review if
`sys-001.json` changes; T012), OI-F014-04 (hosted directory-sync identity, F-011), OI-F014-05 (SIM 3.2 text, G7),
OI-F014-06 (glossary, G7), OI-F014-07 (E09 check, reviewer), OI-F014-08 (history class, compliance owner),
OI-F014-09 (duplicate timing residual, security lead, before G5; T018 records the measurement it needs).

**Tests**: Included. Every requirement has a task that writes a failing test, placed before the task that makes it
pass. Each test task says what a caller observes. Test ids `TS-nn` are from `test-strategy.md`, which holds each
pass and fail criterion in full; a test task names the TS rows it writes and must meet every criterion in them.

**Organization**: By user story, in **dependency order**, not story number (as F-013 did): the contract check first;
the record store, directory, access-model changes and the pack (US10) before anything that reads records; the shell
change before any screen; the read doors and screens (US1) before the write doors (US2) and owners (US3); then
Roles seen (US4), hierarchy (US5, with CR-F014-05), archive (US6), internal people (US7), unverified (US8) and
reference values (US9).

## Task line format

`- [ ] T### [P?] [US#?] Description — path(s) — trace IDs — test: TS-nn`

`[P]` means different files and no dependency on an incomplete task. Task numbers in "Dependencies" and "Parallel
examples" below match this list.

## Rules that apply to every task

- One task per commit, message `T### [FR-###] short summary` (AGENTS.md).
- Follow `governance/standards/code-readability-standard.md`: small functions, glossary names (person, organisation,
  stakeholder, relationship owner, Roles seen, unit, top organisation), comments that say why.
- A test must be seen to fail before the code that makes it pass is written. Record the first failing run (command
  and the failure seen) in `specs/014-stakeholder-register-and-organisation/implementation-notes.md` as **Observed**.
- Every test that needs the running system uses `startSystem()` from `tests/helpers/started-system.ts` (FR-028, P10).
  Every test that shows records signs in as a seeded user and compares with the register answer key
  (`data/synthetic/answer-key/register-answer-key.json`, FR-031). No hand-written fixture: test data comes from the
  pack generator (F-014 brief). Where a test needs a case the pack lacks, extend the generator in T012, never the test.
- No task writes a human-owned file: nothing under `.github/`, `governance/`, `prompts/`, `policy/`, `.claude/`; not
  `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs`, `.spectral.yaml`, `.gitleaks.toml`, `.specify/memory/`. If a
  task finds it needs one changed (for example `graph-permission-register.yaml`, OI-F014-02), it lists the change in
  `implementation-notes.md` for a person and goes on. A CI workflow, if one is needed, goes under
  `pipeline/proposed/` with a hand-off note.
- Changes to another feature's files only as a CR allows: CR-F014-01 (F-005), CR-F014-02 (F-004), CR-F014-03
  (F-010), CR-F014-04 and CR-F014-06 part A (F-006), CR-F014-05 (F-013), all approved at G3. Each keeps that
  feature's own suites passing unchanged; record the run. Any other edit to another feature's file is listed in
  `implementation-notes.md` with what changed, why, and the owner's tests that pass unchanged.
- No register source file under `services/bff/src/register/` or `services/bff/src/api/register-*.ts` names a role
  (rights come only from F-006 `decideAction`, `ROLE_RIGHTS`, `grantHeld`; TS-28 scans for it).
- Only existing pinned packages. No new package, service, region or model (plan Technical Context).
- Simulated mode only. No tenant, no internet, no deploy, no connector set to `live`. Synthetic data only.
- `tasks.md` is changed only by ticking boxes. Notes go in `implementation-notes.md`, which lists any plan document a
  task updated.

## Phase 1: Setup — contract check first (P5)

**Purpose**: The register contract has never been machine-parsed (plan P5). It is parsed, and its cross-file `$ref`s
resolved, before any code is written against it.

- [ ] T001 Write the failing contract test `tests/contract/register-bff-contract.test.ts`: parse `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` with the existing `tests/helpers/openapi-refs.ts`, resolve every cross-file `$ref` into F-006's `access-bff.openapi.yaml` and F-013's `records-bff.openapi.yaml` to an existing component, and fail naming each unresolved `$ref`; assert it declares exactly the 19 operations of `plan.md` (8 read, 11 write: `listStakeholders` … `changeReferenceValue`) and no path under `/history`; assert every object schema sets `additionalProperties: false`, every operation declares 400, 401, 403, 429 and 503 with F-006's `Problem` body, and every write declares `Idempotency-Key` (and `If-Match` on changes); parse `contracts/register-answer-key.schema.json` with `ajv` 2020. Extend `tests/contract/record-door-conventions.test.ts` so it always reads `register-bff.openapi.yaml` (as it does `records-bff.openapi.yaml`) and reports 0 findings against RDC-01 to RDC-12. Run both; record the first run and every finding as Observed. Spectral is not installed (F-008 OD-4): record `spectral: not run` with that reason. — `tests/contract/register-bff-contract.test.ts`, `tests/contract/record-door-conventions.test.ts` — FR-028, FR-002 — test: TS-01
- [ ] T002 Fix every T001 finding in the contract files (`contracts/register-bff.openapi.yaml`, `contracts/register-answer-key.schema.json`) without changing any operation, field name, status or problem type the plan names; if a fix would change one, stop with a G01 note. Then apply the three tasks-stage items of the G3 record: (a) in `architecture/CR-F014-01-…md` part B, `threat-model.md` T-23 and `test-strategy.md` TS-44, state that `createAuditCallContext` is exported only from the test-support entry point `connectors/record-store/testing/audit-call-context.ts` (never from `connectors/record-store/index.ts`) and that TS-44's import scan is transitive: no module reachable by imports from any file under `services/bff/src` or `apps/web/src` is that entry point; (b) in CR-F014-01 part B (row "mock `store.ts`"), state that `records-audit` proves itself with the same run-bound, simulated-only token as the existing service persona and `records-directory-sync` (`mocks/record-store/SPEC.md`), so a static mock token cannot present it; (c) in `plan.md` the P17 row, say S6 is now the change-history-values sequence (a user's history read and the audit call context, plan feedback 3), not the removed history door. List the files changed in `implementation-notes.md` for re-approval at the code gate. T001 passes. — `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml`, `contracts/register-answer-key.schema.json`, `architecture/CR-F014-01-record-store-change-sets-history-hierarchy-directory-sync.md`, `threat-model.md`, `test-strategy.md`, `plan.md` — FR-028, FR-012, FR-021, FR-025, NFR-DAT-01 — test: T001 (TS-01); the TS-44 transitive scan is written in T003

**Checkpoint**: The contract parses with every `$ref` resolved and 0 convention findings (P5 closed).

## Phase 2: Foundational — record store, directory, access model and the pack

**Purpose**: The store, directory and access changes the register needs (mock before connector), and the pack every
later test reads. All CR test tasks run in parallel; then each CR is built in its own task.

- [ ] T003 [P] Write the failing tests for CR-F014-01 (F-005 record store), mock and connector, with data from the pack generator. Part A `tests/contract/record-store-change-sets.test.ts`: two change sets on one stakeholder version at once → one applied, the other `conflict` with none of its writes stored (reread); a failing third write → no write applied; 1 or 11 writes → `bad_data`; mock and connector give the same result. Part B, the **CON-08 history-values contract test** `tests/contract/record-store-history-values.test.ts`: after a primary-owner change, a rename and a confirmation made through CON-08, `readChangeHistory` read as an `AuditCallContext` (`records-audit` in the mock, presenting the run-bound token) returns entries with who, when and `changes` holding the earlier and new `responsiblePerson`, `name` and `verified`; other columns carry none. Part B negative, `tests/security/audit-call-context.test.ts` (TS-44 store part): a user `CallContext` gets the same entries with no `changes` property; every persona in `seeded-hub-users.json`, each on a record it may read, gets no `changes`; `records-audit` on any read, list, search or write → 403 and store unchanged; a user route or a static mock token presenting `records-audit` → 403; a `CallContext`, `ServiceCallContext` or `DirectorySyncCallContext` does not type-check as an `AuditCallContext`, and a cast gives `isAuditCallContext` false and no `changes`; **transitive import scan**: walking imports from every file under `services/bff/src` and `apps/web/src` never reaches `connectors/record-store/testing/audit-call-context.ts`, and `connectors/record-store/index.ts` does not export `createAuditCallContext`; in a non-simulated profile an `AuditCallContext` read → `unavailable` with no store call. Part C `tests/contract/record-store-directory-sync.test.ts`: each write RS-18 forbids (any read, an external person, organisation, assignment, link, archive, delete, a change of scope, sensitivity, personType, hubUser or responsiblePerson) → 403, nothing changed; an upsert by `hubUser` creates once and then changes directory fields only, adding no history entry when nothing changed; a user token presenting `records-directory-sync` → 403; a `ServiceCallContext` cannot call `writeInternalPerson` and a `DirectorySyncCallContext` cannot append an access-log entry (type test). Part D `tests/contract/record-store-organisation-fields.test.ts`: an organisation with `verified: false`, `source`, `earlierName` and `nameChangedOn` round-trips; seed rows without them read `verified: true` and no earlier name. Part E `tests/contract/record-store-hierarchy.test.ts`: with a hidden middle level, `listAbove` returns the visible top and not the hidden node, `listUnder` returns visible descendants only, no count anywhere; in a non-simulated profile both → `unavailable` with no store call. Part F `tests/contract/record-store-where-in.test.ts`: `whereIn` with 100 values returns matching visible rows; 101 → `bad_data`. Five fault modes `tests/contract/record-store-f014-faults.test.ts`: `applyChangeSet`, `readChangeHistory` (values), `listAbove`, `listUnder`, `listRecords` with `whereIn` and `writeInternalPerson` each under down, slow (10 s), throttled (429), bad data and duplicate give the category `connector-impact.md` names, retry only on 429/503/504/time-out, and a change set is never half applied. — paths as listed — FR-010, FR-012, FR-020, FR-021, FR-023, FR-024, FR-025, FR-028, NFR-DAT-01, NFR-SEC-A11, SIM-CON-04, SIM-CON-06, SIM-CON-08, SIM-MCK-05 — test: TS-34, TS-44 (store part), TS-32 (store part), TS-15, TS-25 and TS-28 (history-values part)
- [ ] T004 [P] Write the failing tests for CR-F014-02 (F-004 CON-01) in `tests/contract/con-01-phone-and-unit.test.ts`: `listUsers` and `getUserAccount` map `businessPhones[0]` to the work phone and `department` to the unit, and tolerate either field absent; the identity mock serves both in `USER_FIELDS` (mock and connector parity); the identity seed validates against `identity-seed.schema.json` with the two optional fields; every seeded phone is in the fictional range (`data/synthetic/phone-safety.ts`); CON-01 `listUsers` with the new fields under the five fault modes gives the F-004 categories; the F-004 and F-009 suites pass unchanged. — `tests/contract/con-01-phone-and-unit.test.ts` — FR-023, FR-028, SIM-MCK-05, SYN-SAF-09 — test: TS-35
- [ ] T005 [P] Write the failing tests for CR-F014-04 (F-006 access model) in `tests/unit/access-internal-people.test.ts`: for every role in `ROLE_RIGHTS`, `decideAction` for `create`, `edit` and `delete` on a `contact` with `personType: internal` → refused `directory_owned` (receipt `action`); `view` by every business role at `general` in `hub-wide` → allowed; the records mock's `role-rights-copy.ts` gives the same answers; `factsOf` reads `personType` from a stored row and from a proposed create; the F-006 access answer key passes unchanged for every other record; `tests/security/ring-fencing-surfaces.ts` accepts `builtBy: "F-014"`. — `tests/unit/access-internal-people.test.ts` — FR-011, FR-023, FS-REG-05, FS-ACC-01, FS-ACC-02 — test: TS-14 (unit part)
- [ ] T006 [P] Write the failing tests for CR-F014-06 part A (F-006 confirm right) in `tests/unit/access-confirm-grant.test.ts`: for every role × {unverified person, unverified organisation}, `decideAction(user, "approve", facts)` is allowed only for `data_steward` (grant condition `unverified-stakeholder`) and only when `edit` is also allowed; on a verified record `approve` is refused for every role; the mock's copy agrees; `getMyAccess` areas are unchanged; the F-006 access answer key passes with exactly one changed value (the data steward's `actions` gains `approve`). — `tests/unit/access-confirm-grant.test.ts` — FR-025, FS-REG-10 — test: TS-28 (unit part)
- [ ] T007 [P] [US10] Write the failing pack tests. `tests/unit/register-pack-items.test.ts`: pack 2.6.0 holds every FR-030 case, counted against the item list in `data/synthetic/config/register-plan.json` (items 1 to 11: a four-level hierarchy with branches holding people; one dated rename; both scopes and each level, including a hidden organisation with a visible unit and a Retail-facing canary; multi-role people including two roles in one meeting, a draft-interaction link, an other-scope link, a retired-role link; every duplicate input including the hidden-ancestor same-name pair; owner cases including no primary owner, secondary-only user, Engager create cases; archived, unverified, Moved and Left people; one internal person per identity-seed account and one title change; a retired group, role and classification); one person record per cast person and one organisation record per organisation and unit of the Local pack; every link names a seeded person; items earlier features' tests rely on are unchanged; seeds carry scope, sensitivity, responsible person, who may see it, the pack version and dates as offsets from T; two builds are byte-identical; Local counts (10 organisations, 40 people, 150 interactions) reconcile within 5%; every person is from the cast, emails use only the two simulation domains, phones are in the fictional range, no barred identifier, every item marked simulated; new invented names (the renamed unit) pass `name-screening.ts` and are in the writing audit under WVR-002; each generation is logged. `tests/unit/register-answer-key.test.ts`: the answer key validates against `register-answer-key.schema.json`, has an entry per (case, seeded user) for every FR-031 field, is written before the items, and names SYS-006 (and SYS-001 for item 10) with each connector test's expected result. `tests/security/answer-key-not-loaded.test.ts`: extended so no module under `services/`, `apps/`, `mocks/` or `connectors/` imports the register answer key. — paths as listed — FR-029, FR-030, FR-031, FR-032, FR-033, SYN-PRN-04, SYN-PRN-07, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06, SYN-SEED-01, SYN-SEED-04, SYN-ORG-01, SYN-ORG-03, SYN-ORG-04, SYN-PPL-05, SYN-TIM-01, SYN-CHK-02, SYN-CHK-04, SYN-CHK-08, SYN-CHK-11, SYN-CHK-15, SYN-CHK-16, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06, SIM-DAT-01, SIM-DAT-03, SIM-DAT-06, SIM-DAT-08, SIM-DAT-10, NFR-SEC-D07 — test: TS-37, TS-38
- [ ] T008 Build CR-F014-01, mock first: `mocks/record-store/` (`operations.ts` `$batch` under one lock, `store.ts` audited earlier and new values for the listed columns only, identity `records-audit` with the run-bound simulated-only token and rule RS-19, persona `records-directory-sync` and rule RS-18, `odata-query.ts` `Above`/`Under` and `In`, organisation fields) and `mocks/record-store/SPEC.md` (RS-18, RS-19 rows); then `connectors/record-store/port.ts` (`applyChangeSet`, `AuditCallContext` with its private mark, `AuditedChangeHistoryEntry`, `DirectorySyncCallContext`, `writeInternalPerson`, `listAbove`, `listUnder`, `ListQuery.whereIn`), `record-store-connector.ts` (`$batch`, values only after the private-mark check, `unavailable` outside simulated mode for the audit read and the hierarchy queries), `mapping.ts`, `connectors/record-store/testing/audit-call-context.ts` (the only export of `createAuditCallContext`), `connectors/record-store/SPEC.md`; `packages/canonical-model/schemas/organisation.schema.json` (optional `source`, `verified`, `earlierName`, `nameChangedOn`); F-005's `specs/005-record-store-connector-and/contracts/record-store-port.md` (service-use table) and `record-store-webapi.openapi.yaml`. F-006's `access-reads.readChangeHistory` and `ChangeHistoryEntry` are not changed. T003 passes except the parts that need FR-030 items (hidden middle level, rename), which pass at T012; F-005 and F-006 suites pass unchanged. — paths as listed — FR-010, FR-012, FR-020, FR-021, FR-023, FR-024, FR-025, FR-028, NFR-DAT-01, NFR-SEC-A11, SIM-CON-04, SIM-CON-06, SIM-MCK-05, SIM-MCK-16 — test: T003
- [ ] T009 Build CR-F014-02: `mocks/identity/graph-routes.ts` (`USER_FIELDS`) first, then `connectors/entra-directory/graph-mapping.ts` and its port type, the CON-01 connector specification and `identity-seed.schema.json` under `specs/004-sign-in-with-entra/`, and the identity seed generator under `data/synthetic/directory/` (fictional-range phones, invented unit names from existing lists, screened). No new Graph scope. T004 passes; F-004 and F-009 suites pass unchanged. — paths as listed — FR-023, FR-028, SYN-SAF-09 — test: T004
- [ ] T010 Build CR-F014-04: `packages/access-model/decide-action.ts` (`RecordFacts.personType`; `directory_owned` for create, edit and delete on an internal person), `packages/access-model/vocabulary.ts` (`RefusalReason` `directory_owned`), `services/bff/src/access/record-facts.ts` (`factsOf` reads `personType`, also from a proposed create), `mocks/record-store/role-rights-copy.ts` (same rule), `tests/security/ring-fencing-surfaces.ts` (`builtBy` accepts `"F-014"`). T005 passes; F-006 suites pass unchanged. — paths as listed — FR-011, FR-023, FS-REG-05, FS-ACC-01, FS-ACC-02 — test: T005
- [ ] T011 Build CR-F014-06 part A: `packages/access-model/role-rights.ts` (`GrantCondition` `unverified-stakeholder`; `data_steward.approve` gains `on("business", "unverified-stakeholder")`), `decide-action.ts` (`RecordFacts.verified`), `services/bff/src/access/record-facts.ts` (reads `verified`), `mocks/record-store/role-rights-copy.ts`, and the F-006 access answer key generator (`data/synthetic/access-answer-key.ts`) for the one changed value. T006 passes; F-006 suites pass with that one value. — paths as listed — FR-025, FS-REG-10 — test: T006
- [ ] T012 [US10] Build pack 2.6.0: `data/synthetic/register-items.ts` (FR-029 records from the organisation reference file and cast: one organisation record per organisation and unit, units with parents, one person record per cast person pointing at its unit; and every FR-030 case), `data/synthetic/register-answer-key.ts` (writes `data/synthetic/answer-key/register-answer-key.json` before the items, computing each expected result under F-006's rule as each seeded user sees the hierarchy), `data/synthetic/config/register-plan.json` (sections, the rename, case list; any invented name written under WVR-002, screened and logged in the writing audit), call both from `data/synthetic/generate-pack.ts`, set pack version 2.6.0 (DEC-F014-06); run `npm run generate`, `npm run validate`, `npm run reconcile` and commit the regenerated pack and seeds. A record that fails a check is fixed in the generator or its configuration and regenerated. If `sys-001.json` changed, record it in `implementation-notes.md` for OI-F014-03; if the start command then refuses to start for lack of a directory review, stop with a G01 note until a person records it. T007 passes, and the T003 parts that need the register items now pass. — paths as listed — FR-029, FR-030, FR-031, FR-032, FR-033, SYN-PRN-07, SYN-KEY-01, SYN-SEED-01, SYN-ORG-03, SYN-ORG-04, SYN-SAF-01, SIM-DAT-10 — test: T007, T003 (parts E and B)
- [ ] T013 [P] Write the failing shell tests for CR-F014-03 in `tests/unit/shell/feature-pages.test.tsx` and `tests/e2e/register-routes.spec.ts`: a registered item shows its page; `/stakeholders/people/<id>` and `/stakeholders/organisations/<id>` decide `item_page` for an item that declares `ownsSubPaths`; an unregistered built item still shows "not ready"; a sub-path of an item without `ownsSubPaths` is still not found; a role that may not see the item gets not found for its sub-paths (T-16); the existing shell suites pass unchanged. — paths as listed — FR-001, FR-003, FR-004 — test: TS-36
- [ ] T014 Build CR-F014-03: `apps/web/src/shared/shell/feature-pages.ts` (`registerFeaturePage`, `featurePageOf`), `apps/web/src/features/shell/components/Shell.tsx` (`pageFor` shows a registered page), `apps/web/src/shared/shell/route-decision.ts` (sub-paths of an item with `ownsSubPaths`; role hiding unchanged), `packages/navigation-catalogue/navigation-catalogue.ts` (`stakeholders`, `organisations` built). T013 passes except the register page content, shown from T017; F-010 suites pass unchanged. — paths as listed — FR-001, FR-003, FR-004 — test: T013

**Checkpoint**: The store, directory and access changes pass their contract and fault tests; pack 2.6.0 and its answer
key are generated; register pages can be routed.

## Phase 3: User Story 1 — Find a stakeholder and see everything about them on one page (Priority: P1) 🎯 MVP

**Goal**: The list, search, person page and organisation page, read as the user, compared with the answer key.

**Independent test**: Sign in as each seeded user of the answer key, run its queries and filters, open each expected
record and compare the page with the answer key.

- [ ] T015 [P] [US1] Write the failing read tests, all through `startSystem()` unless named unit. `tests/unit/register-visible-organisation.test.ts`: `nearestVisible`, `visibleTop` and `requestedOrganisation` over the pack's hidden-organisation case give the visible ancestor, the visible top, `found` or `unknown` (one store call whatever the id; no hierarchy query on `unknown`); with hierarchy queries `unavailable`, a hidden reference gives `null`. `tests/unit/register-linked-records.test.ts` and `tests/unit/register-roles-seen.test.ts`: linked lists, last contact and Roles seen per person and per seeded user equal the answer key (draft and hidden links not counted, retired role shown, links counted per DEC-F014-07). `tests/system/register-list-search.test.ts` (TS-04): for each answer-key query and filter and each seeded user, `listStakeholders` and `searchStakeholders` ids equal the expected ids, archived left out by default, each card has name, title, organisation, status, last contact and primary owner, and a person is found by name, organisation, position title, branch, work email and work phone. `tests/system/register-person-page.test.ts` (TS-06): `getPersonRecord` sections equal the key, linked commitments, issues and risks carry stored status and date and no open filter, documents carry type and date, no timeline or assessment section. `tests/system/register-organisation-page.test.ts` (TS-07): `getOrganisationRecord` linked lists and last contact equal the key over its people and visible units' people, `rollUpComplete: true` for every Local pack organisation, no `rolesSeen` property; `listOrganisationPeople` equals the key, each person with its unit. `tests/system/register-reference-values-read.test.ts`: `listReferenceValues` per list returns active values and marks retired ones. `tests/security/register-ring-fence.test.ts` (TS-05): canary sweep over every register read door for each seeded user finds 0 canaries outside scope; a direct link to a hidden record gives the same 404 body as a random id; totals and filter values count visible rows only. `tests/system/access-probe-register.test.ts` (TS-03): `npm run probe` runs every register read door per seeded user and finds 0 out-of-scope rows. `tests/system/register-door-inventory.test.ts` (TS-02): each of the 19 register operations answers (not route-missing) through `startSystem()`, the inventory lists no other register route and `GET /api/v1/register/{kind}/{id}/history` is route-missing; F-013's "no writes" assertion in `tests/system/door-inventory.test.ts` is limited to F-013's operations. `tests/system/register-read-faults.test.ts` (TS-42 read part): each read door under the five fault modes gives F-013's read message type and no partial page. Web: `tests/unit/register/register-client.test.ts` (backend-for-frontend only, request id per call, search as POST) and `tests/e2e/register-list-and-pages.spec.ts` (list in card and table view, filters by organisation, owner and status, include archived, person and organisation pages show the sections of UI-01 to UI-03, "No primary owner" in words, dates "27 Nov 2026" Canberra time, no word "scope" on any page) and `tests/e2e/register-badges.spec.ts` (TS-08: restricted badge with lock and level name, Archived, Unverified and status each with icon and word on page, card and row). Write now, to pass as screens arrive: `tests/e2e/register-accessibility.spec.ts` (TS-40: axe 0 serious or critical on the list, both pages, the forms and the duplicate warning; keyboard reaches every action including tree expand and collapse; visible focus) and the performance suite `tests/performance/playwright.register.config.ts` with `tests/performance/register-pages.perf.ts` and the script `test:perf:register` in `package.json` (TS-39: at least 95% of list and record page loads within 3 s and searches within 5 s, simulated, Local pack; store calls per door within list ≤ 6, person page ≤ 8, organisation page ≤ 16; an organisation with more than 300 visible people gives `rollUpComplete: false` and still ≤ 16 calls, using a generated wide organisation from the pack generator). — paths as listed — FR-001, FR-002, FR-003, FR-004, FR-005, FR-016, FR-020, FR-024, FR-027, FR-028, NFR-001, NFR-002, NFR-DAT-10, NFR-RF-01, NFR-PERF-02, NFR-PERF-03, NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06, FS-REG-01, FS-REG-03, FS-REG-09, FS-ACC-03, FS-ACC-04, FS-ACC-05, SIM-MCK-15, BI-01 — test: TS-02, TS-03, TS-04, TS-05, TS-06, TS-07, TS-08, TS-24 (module part), TS-39, TS-40, TS-42 (read part)
- [ ] T016 [US1] Build the read side of the backend: `services/bff/src/register/visible-organisation.ts` (`nearestVisible`, `visibleTop`, `requestedOrganisation`, the 503 fallback when hierarchy queries are `unavailable`), `register/linked-records.ts` (linked lists through `whereIn` and last contact, roll-up capped at 3 pages of 100 people), `register/roles-seen.ts`, `register/register-views.ts` (cards, `PersonRecordView`, `OrganisationRecordView`, `registerActions` from F-006 only), `register/reference-values.ts` (lists and the retire flag), `services/bff/src/api/register-doors.ts` read handlers (`listStakeholders`, `searchStakeholders`, `getPersonRecord`, `getOrganisationRecord`, `listOrganisationPeople`, `listReferenceValues`: input limits → F-006 `access-reads.ts` with its logging and fail-closed path → views), `services/bff/src/api/register-problems.ts` (refusal reasons of `data-model.md` §5 → F-006 problem types), the routes in `services/bff/src/server.ts`, the register contract in `scripts/local-system/served-contracts.ts`, the register read door ids in `mocks/ring-fence-probe/door-registry.ts`, and F-014's surface rows in `tests/security/ring-fencing-surfaces.ts`. Unwired write doors answer 501 until their tasks; TS-02 passes fully at T034. T015's backend parts pass. — paths as listed — FR-001, FR-002, FR-003, FR-004, FR-016, FR-020, FR-028, NFR-DAT-10, NFR-RF-01, FS-REG-01, FS-REG-03, FS-REG-09, FS-ACC-03, FS-ACC-04 — test: T015 (backend parts)
- [ ] T017 [US1] Build the register screens: extend `npm run generate:api-types` in `package.json` to write `apps/web/src/features/register/register-types.ts`; `apps/web/src/features/register/register-client.ts`, `register-messages.ts` (UI-07 wording, keyed by problem type and `field`), `register-registrations.tsx` (feature pages through CR-F014-03), `StakeholderListPage.tsx`, `PersonRecordPage.tsx`, `OrganisationRecordPage.tsx` (tree and people sections show F-013's read message on 503, no partial roll-up), `LinkedRecordsSection.tsx`, `RolesSeenSection.tsx`, `OrganisationPeople.tsx`, all on F-013's building blocks (`RecordList`, `RecordPage`, `StatusChip`, `SensitivityBadge`, date format) with no new package. T015's web parts pass; the list and page parts of the accessibility and performance suites pass. — paths as listed — FR-001, FR-003, FR-004, FR-005, FR-024, FR-027, NFR-002, NFR-UX-01, NFR-UX-04, NFR-UX-09, NFR-UX-10, NFR-PERF-02, NFR-PERF-03 — test: T015 (web parts), TS-08, TS-39 and TS-40 (list and page parts)

**Checkpoint (MVP)**: Setup, Foundational and US1 give a started system with the register list, search and both record
pages, ring-fenced, probed and compared with the answer key per seeded user.

## Phase 4: User Story 2 — Add and update people and organisations without creating duplicates (Priority: P1)

**Goal**: Create and update doors, the duplicate check and the forms, with F-013's save conventions through a real
write door (GAP-F013-01).

**Independent test**: Save each of the answer key's duplicate inputs as the seeded user it names and compare the
warning (or its absence) with the key.

- [ ] T018 [P] [US2] Write the failing write and duplicate tests through `startSystem()`. `tests/system/register-create-update.test.ts` (TS-09, TS-10, TS-11 list part): create and update per role exactly as F-006 rights say; a refused request leaves the store unchanged (reread); a new record carries a scope the user belongs to and a level they are cleared for, `verified: true`, `source: hub`; a required field left empty or a value outside its list → 400 naming the field; the person schema and every form have no role, government or financial identifier, health or personal-contact field. `tests/system/register-duplicates.test.ts` (TS-12): each duplicate input per seeded user gives the key's matches (same work email; same name under the same visible top organisation, units included; same organisation name; case and surrounding spaces ignored); the look-alike pair 0; the hidden-ancestor same-name pair 0; a hidden-only match gives a reply byte-identical to a no-match reply; a request naming a hidden unit as `organisation` gives a reply byte-identical to the same request with a random unknown id, and the records mock's call log shows the same calls for both and no hierarchy query; record the reply times with and without a hidden match in `implementation-notes.md` for OI-F014-09. `tests/system/register-idempotency.test.ts` (TS-13): the same `Idempotency-Key` twice → one record; a stale `If-Match` → 412 and the other change intact. `tests/system/register-internal-person-refusals.test.ts` (TS-14 system part): every role: `createPerson` with `personType: internal` → 403 `not_allowed` (not 400) and nothing created; changing a directory field of an internal person → 403 `not_allowed`. `tests/system/register-form-save.test.ts` (TS-26): F-013's form-save cases (in flight, one key per action, busy, outcome unknown, network, conflict, field message, several calls) pass through `updatePerson`. `tests/system/register-write-faults.test.ts` (TS-42 write part): each write door under the five fault modes gives the busy, not-saved or could-not-confirm message type and nothing saved is lost (reread). Web: `tests/unit/register/register-messages.test.ts` (TS-30: each register refusal gives its UI-07 text) and `tests/e2e/register-forms.spec.ts` (required fields in words; the duplicate warning with a link to each match and **Cancel**, **Open the existing record**, **Save anyway**; a 503 from the duplicate check says "The hub could not check for duplicates. You can still save." and Save stays; the create form shows the primary owner read-only as the signed-in user; the organisation picker lists only organisations the user may open) and the journey `tests/e2e/register-journeys.spec.ts` (TS-43: as a seeded engager find, open, create with a duplicate warning and "Save anyway"; as an S&E lead change the primary owner — the owner step passes at T022). — paths as listed — FR-006, FR-007, FR-008, FR-009, FR-010, FR-011, FR-027, NFR-PRV-02, NFR-DAT-06, NFR-SEC-D03, NFR-UX-09, NFR-UX-10, FS-REG-02, FS-REG-03, FS-DM-07, BRU-01, BRU-13, SIM-CON-04, SIM-MCK-05 — test: TS-09, TS-10, TS-11 (list part), TS-12, TS-13, TS-14 (system part), TS-26, TS-30, TS-42 (write part), TS-43
- [ ] T019 [US2] Build the write side: `services/bff/src/register/duplicates.ts` (FR-008 matching over `requestedOrganisation` and `visibleTop`, only the user's own reads, the same reply for "none visible"), and in `services/bff/src/api/register-doors.ts` the handlers `checkDuplicates` (503 when hierarchy queries are `unavailable`), `createPerson`, `updatePerson`, `createOrganisation`, `updateOrganisation` (fields other than parent and name; move and rename are T026): input limits → `requestedOrganisation` for every organisation id → F-006 `decideAction` on the facts read as the user (proposed facts on create) → change logged before the store call → one change set per create (record plus its primary-owner assignment, ADR-F014-02) with `Idempotency-Key` and `If-Match`; a create with no `primaryOwner` or naming oneself makes the creator primary owner. Then the forms: `apps/web/src/features/register/PersonForm.tsx`, `OrganisationForm.tsx`, `DuplicateWarning.tsx` on F-013's `RecordForm` and `useSave`, registered in F-013's quick-create registry. T018 passes except the journey's owner step (T022). — paths as listed — FR-006, FR-007, FR-008, FR-009, FR-010, FR-011, FR-014, FR-027, NFR-DAT-06, NFR-SEC-D03, FS-REG-02, FS-REG-03, FS-DM-07, BRU-01, BRU-13 — test: T018

## Phase 5: User Story 3 — Know who owns each relationship (Priority: P1)

**Goal**: Exactly one current primary owner, secondary owners, ended assignments as history, the "own" rights moving
with the primary owner, and naming another owner only with the edit-by-scope grant.

**Independent test**: For each owner case in the answer key, change owners as the named seeded user, including two
users setting different primary owners at the same moment, and compare owners and history with the key.

- [ ] T020 [P] [US3] Write the failing owner tests through `startSystem()`. `tests/system/register-owners.test.ts` (TS-15, TS-19): an S&E Lead and a Data Steward change a primary owner → the earlier assignment is in `owners.ended` with its end at the same instant as the new one's start, seen by every user who may open the stakeholder; an Engager (even owning it) and a Relationship Owner → 403 `not_allowed`; secondary add and end by any user with edit; ending the primary without naming another → 400 naming `owner`; naming an owner who may not open the stakeholder → 400 naming `owner`; after the change, CON-08 `readChangeHistory` read as the audit call context (test-support entry point, `records-audit`) has who, when and `responsiblePerson` earlier and new equal to the two owners' ids. `tests/system/register-owner-race.test.ts` (TS-16): two `changePrimaryOwner` calls with the same version at once → one 200, one 412, exactly one current primary after, the loser's change absent. `tests/system/register-own-rights.test.ts` (TS-17): after a primary change the new owner (Engager) may edit on "own" and the earlier may not; a secondary-only Relationship Owner's update → 403. `tests/system/register-create-owner.test.ts` (TS-18): every role with create, sending no `primaryOwner` or naming itself → the creator is primary; an Engager naming another → 403 `not_allowed` and nothing created (reread); a Relationship Owner naming another → 403 with the same body as `changePrimaryOwner`'s refusal; an S&E Lead or Data Steward naming another who may open it → 201 with that user as primary; a no-owner stakeholder shows "No primary owner"; an internal person has no owners section. `tests/security/register-history-not-shown.test.ts` (TS-44 door part): after a primary change, a rename and a confirmation, a business user who may open the record calls F-006 `access-reads.readChangeHistory` and gets action, user and time and no `changes` property; no register door's reply contains any `changes` or earlier-owner value from the history. Web: `tests/e2e/register-owners.spec.ts`: "Change primary owner" shown only when `registerActions.mayChangePrimaryOwner`, "Add secondary owner" and "End" when `mayChangeSecondaryOwners`; the user picker lists internal people through `personType=internal`, sends `hubUser`, and an internal person with no pair cannot be chosen; "Earlier owners" with start and end. — paths as listed — FR-012, FR-013, FR-014, FR-015, NFR-DAT-01, FS-REG-06, FS-DM-08, BRU-08, SIM-CON-04 — test: TS-15, TS-16, TS-17, TS-18, TS-19, TS-44 (door part)
- [ ] T021 [US3] Build `services/bff/src/register/owners.ts` (`mayChangePrimaryOwner` from F-006's `edit` grant with condition `any`, no role name; the change set that ends the earlier primary, starts the new one and sets `responsiblePerson` in one write on the stakeholder's version; `canSee` on the named user's access from F-009's membership record via F-006 `accessOf`) and, in `services/bff/src/api/register-doors.ts`, `changePrimaryOwner`, `addSecondaryOwner`, `endSecondaryOwner`; apply DEC-F014-12 to `createPerson` and `createOrganisation` (naming another needs the same grant, refusal `primary_owner_by_scope_only`). T020's backend parts pass. — paths as listed — FR-012, FR-013, FR-014, FR-015, NFR-DAT-01, FS-REG-06, FS-DM-08, BRU-08 — test: T020 (backend parts)
- [ ] T022 [US3] Build `apps/web/src/features/register/OwnersSection.tsx` (primary, secondary, "Earlier owners"; omitted for an internal person, which shows "Responsible person") and `OwnerPicker.tsx` (internal people by `personType=internal`, sends `hubUser`), wired into the person and organisation pages. T020's web parts and the owner step of T018's journey pass. — paths as listed — FR-012, FR-014, FR-027 — test: T020 (web parts), T018 (TS-43 owner step)

## Phase 6: User Story 4 — See the roles a person has played (Priority: P2)

**Goal**: Roles seen worked out from links at the time it is shown, and the role-seen filter on the list.

**Independent test**: For each person in the answer key, open the record as each seeded user and compare Roles seen;
add one link with a new role and look again.

- [ ] T023 [P] [US4] Write the failing tests through `startSystem()`. `tests/system/register-roles-seen.test.ts` (TS-20): Roles seen (role, count, last date, retired) per person per seeded user equals the key; draft and hidden links are not counted; after a link with a new role is added through the records mock, the role shows with 0 edits to the person. `tests/system/register-role-filter.test.ts` (TS-21): the `roleSeen` filter lists people only and equals the key; with `kind=organisation` → 400 naming `roleSeen`; `personType=internal` on list and search → every internal person, each card with `hubUser` equal to the paired account id, readable by every business role; no other card carries `hubUser`; with `kind=organisation` → 400 naming `personType`. — paths as listed — FR-016, FR-017, FS-REG-04, FS-DM-05, FS-INT-06, FS-ADM-02, BRU-03, BRU-09 — test: TS-20, TS-21
- [ ] T024 [US4] Build the `roleSeen` and `personType` filters of `listStakeholders` and `searchStakeholders` in `services/bff/src/api/register-doors.ts` (role seen worked out by `register/roles-seen.ts` for the filtering user; `hubUser` on internal people's cards only, in `register-views.ts`) and the role-seen filter in `StakeholderListPage.tsx`. T023 passes. — paths as listed — FR-016, FR-017, FS-REG-04, FS-DM-05 — test: T023

## Phase 7: User Story 5 — Understand an organisation's structure (Priority: P2)

**Goal**: The tree from any organisation, moves that keep people and units, hidden levels never shown, the stored
earlier name, and F-013's doors fixed by CR-F014-05.

**Independent test**: Open the tree from each organisation of the answer key's hierarchy as each seeded user and
compare; move a branch; try to move an organisation under its own descendant.

- [ ] T025 [P] [US5] Write the failing hierarchy tests through `startSystem()`. `tests/system/register-tree.test.ts` (TS-22): `getOrganisationTree` from each organisation of the four-level hierarchy, per seeded user, equals the key with `truncated: false`; on a generated wide tree (more than 500 visible nodes, from the pack generator) → exactly 500 nodes over ancestors and descendants, breadth first, `truncated: true`. `tests/system/register-move.test.ts` (TS-23): moving a branch keeps its people and units under it; a move under itself or a descendant → 400 naming `parentOrganisation`, nothing changed. `tests/system/register-rename.test.ts` (TS-25): every user who may open the renamed unit sees the new name, `details.earlierName` and `nameChangedOn`; a rename through `updateOrganisation` sets both in the same write; no register view carries a `security` value; CON-08 `readChangeHistory` read as the audit call context has the rename with who, when and `name` earlier and new. `tests/security/register-hidden-levels.test.ts` (TS-24): for the hidden-organisation case, the tree, the parent field, the people list, the unit's page and F-013's `getRecord`, `listRecords` and `searchRecords` return exactly what the same doors return on a seed copy with the hidden level removed (byte compare after id mapping), and no hidden id appears in any body; `createPerson`, `updatePerson` with a hidden unit as `organisation`, and `createOrganisation`, `updateOrganisation` with it as `parentOrganisation`, give a 400 naming the field with a body byte-identical (after the request id) to the same request with a random unknown id, and nothing written; the `organisation` filter with it gives the same empty page as an unknown id; **non-simulated check**: in a non-simulated profile `getOrganisationTree`, `checkDuplicates`, `getOrganisationRecord`, `listOrganisationPeople` and `listStakeholders` with the `organisation` filter each answer 503 with the standard body and no partial body, a hidden and a missing id still give the same 404 on the two record doors, the `organisation` filter gives the same 503 for a visible, hidden and unknown id, and the records mock's call log shows no hierarchy query. `tests/system/record-doors-person-search.test.ts` (CR-F014-05 part B): F-013's `searchRecords` finds a person by position title, branch, work email and work phone. Web: `tests/e2e/register-tree.spec.ts`: the tree is a nested list with expand and collapse by keyboard, no level numbers or hidden counts; `truncated` shows its UI-03 sentence; "Previously called … until 27 Nov 2026" shows when a rename is stored; the move dialog lists only organisations the user may open. — paths as listed — FR-001, FR-018, FR-019, FR-020, FR-021, NFR-DAT-01, NFR-DAT-06, FS-REG-07, FS-ACC-03, FS-ACC-04, SYN-ORG-04 — test: TS-22, TS-23, TS-24, TS-25
- [ ] T026 [US5] Build `getOrganisationTree` (as the user through `listAbove`/`listUnder`, at most 500 nodes breadth first, `truncated`, 503 when `unavailable`) and, in `updateOrganisation`, the move (new parent through `requestedOrganisation`; own-ancestor check → `would_make_own_ancestor`; only the parent changes) and the rename (`earlierName` and `nameChangedOn` set in the same write, Canberra date) in `services/bff/src/api/register-doors.ts` and `register/register-views.ts`; then `apps/web/src/features/register/OrganisationTree.tsx` and the move action in `OrganisationRecordPage.tsx`. T025 passes except the F-013 door parts (T027). — paths as listed — FR-018, FR-019, FR-020, FR-021, NFR-DAT-06, FS-REG-07 — test: T025 (all but the F-013 door parts)
- [ ] T027 [US5] Build CR-F014-05: in `services/bff/src/api/record-doors.ts`, pass `parentOrganisation` (organisation) and `organisation` (person) values through `register/visible-organisation.ts` `nearestVisible`, giving the nearest visible organisation or `null`, never listed in `maskedFields`; describe it in the field descriptions of `specs/013-record-screens-framework/contracts/records-bff.openapi.yaml` (no shape change); in `services/bff/src/records/record-door-fields.ts` add `positionTitle`, `branch`, `workEmail`, `workPhone` to person `searchable`. T025's F-013 door parts pass; F-013 suites pass unchanged. — paths as listed — FR-001, FR-020, FS-ACC-03, FS-ACC-04 — test: T025 (F-013 door parts, TS-24), F-013 suites unchanged

## Phase 8: User Story 6 — Archive a record without losing its history (Priority: P2)

**Goal**: Archive by a data steward or S&E lead; archived records leave default lists; nothing is deleted.

**Independent test**: Archive the answer key's archive cases as each role, then check default lists, search, the
"include archived" choice and the record's links and owners.

- [ ] T028 [P] [US6] Write the failing archive tests. `tests/system/register-archive.test.ts` (TS-27): a Data Steward or S&E Lead who may update the record archives it → gone from the default list and search, present with `includeArchived` marked "Archived", links, owners and history kept; every other role → 403; archiving an internal person → 403 `not_allowed` (TS-14); an organisation's units and people are not archived with it; no delete route exists for a person or organisation. `tests/e2e/register-archive.spec.ts`: "Archive" shown only when `registerActions.mayArchive`, with the UI-06 confirm step; a direct link to an archived record the user may open shows "Archived" in words. — paths as listed — FR-022, FR-011, FS-REG-01, BRU-10 — test: TS-27, TS-14 (archive part)
- [ ] T029 [US6] Build `archiveStakeholder` in `services/bff/src/api/register-doors.ts` (F-006 `delete` = archive; `archive_not_allowed` otherwise; state `archived` only, links and owners untouched) and the archive action and confirm step in the record pages. T028 passes. — paths as listed — FR-022, FS-REG-01, BRU-10 — test: T028

## Phase 9: User Story 7 — The client's own people come from the directory (Priority: P2)

**Goal**: One internal person per hub user account, kept in step from the directory by the listed directory-sync
identity, readable by all, changeable by no user.

**Independent test**: Start the hub on the identity mock's seed, run the sync on demand, compare internal people
with the key; then try to create one by hand.

- [ ] T030 [P] [US7] Write the failing sync tests through `startSystem()`. `tests/system/internal-people-sync.test.ts` (TS-31): after the on-demand trigger `internal-people-sync`, each identity-seed account has exactly one internal person equal to the key (`hub-wide`, `general`, directory fields only, responsible person = the account, no owners); after the key's title change and a second run the new title shows; a second run with no change adds no person and no history entry; every seeded user who may view business records in either scope finds each one. `tests/security/internal-people-sync-identity.test.ts` (TS-32 door part): the sync's call context is a `DirectorySyncCallContext`; a user token presenting `records-directory-sync` on any register door → 403. `tests/system/internal-people-sync-faults.test.ts` (TS-33): CON-01 down, slow, throttled or bad data → run `failed`, internal people unchanged; one CON-08 failure → that account `failed`, the others written, and written again on the next run; no person id or name in any log line; the run result has counts only. — paths as listed — FR-023, FR-011, FR-014, NFR-SEC-A11, FS-REG-05, FS-DM-02, FS-DM-09, SIM-CON-06 — test: TS-31, TS-32 (door part), TS-33
- [ ] T031 [US7] Build `services/bff/src/directory-access/internal-people-sync.ts` (IPS-01 to IPS-04: reads the hub users of F-009's membership record through CON-01 as the service, maps them as `data-model.md` §2, writes each with `writeInternalPerson` under a `DirectorySyncCallContext`, one run at a time, counts-only result), the additive `afterSuccessfulPickup` listener in `services/bff/src/directory-access/directory-pickup.ts`, and the `internal-people-sync` trigger in `scripts/hub-job-triggers.ts`. The sync is not run at start (NFR-INT-09). T030 passes; F-009 suites pass unchanged. — paths as listed — FR-023, NFR-SEC-A11, NFR-INT-09, FS-REG-05, FS-DM-09 — test: T030

## Phase 10: User Story 8 — Unverified records are visible as such until a steward confirms them (Priority: P3)

**Goal**: The Unverified badge everywhere, and a one-action confirm for a permitted data steward.

**Independent test**: Open the pack's unverified records, check the badge, confirm one as a data steward and as a
user without that right.

- [ ] T032 [P] [US8] Write the failing confirm tests. `tests/system/register-confirm.test.ts` (TS-28): the unverified flag shows in list, search and page; a Data Steward who may edit it confirms → flag cleared, and CON-08 `readChangeHistory` read as the audit call context has who, when and `verified` earlier `false` and new `true`; every other role → 403; a Data Steward on a record outside their scope → 404; records created through the register doors are not flagged. `tests/security/register-no-role-names.test.ts` (TS-28 scan part): no file under `services/bff/src/register/` or `services/bff/src/api/register-*.ts` imports or names a role id. `tests/e2e/register-confirm.spec.ts`: "Confirm record" shown only when `registerActions.mayConfirm` on an unverified record. — paths as listed — FR-024, FR-025, NFR-DAT-01, FS-REG-10, FS-MIG-03 — test: TS-28
- [ ] T033 [US8] Build `confirmStakeholder` in `services/bff/src/api/register-doors.ts` (F-006 `approve` with grant condition `unverified-stakeholder` plus `edit`; `confirm_not_allowed` otherwise; sets `verified: true` in one write) and the confirm action in the record pages. T032 passes. — paths as listed — FR-024, FR-025, FS-REG-10 — test: T032

## Phase 11: User Story 9 — Changes to groups, roles and classifications take effect at once (Priority: P3)

**Goal**: Reference values added or retired by the hub administrator take effect at once; retired values stay shown.

**Independent test**: As the seeded hub administrator, add a role and retire another; then, as an engager, check what
can be picked and what shows.

- [ ] T034 [P] [US9] Write the failing reference-value tests in `tests/system/register-reference-values.test.ts` (TS-29, TS-11 retired part): the administrator adds a role → offered at once on the next link pick, with no release; retires a stakeholder group, role or classification → not offered for a new choice, refused on create or change of that field with 400 naming it, and still shown on every record and link holding it; every non-administrator role → 403 `not_allowed` on `addReferenceValue` and `changeReferenceValue`, with the list reread unchanged. The door inventory of T015 (TS-02) now finds all 19 operations answering. — `tests/system/register-reference-values.test.ts` — FR-026, FR-007, NFR-CAP-03, FS-REG-08, FS-DM-06, FS-ADM-02, BRU-09 — test: TS-29, TS-11 (retired part), TS-02
- [ ] T035 [US9] Build `addReferenceValue` and `changeReferenceValue` in `services/bff/src/api/register-doors.ts` (F-006 `create` and `edit` on class `configuration`, decided before the store call) and the retire rule in `register/reference-values.ts` used by every create and change door (`retired_value`). T034 passes, and T015's TS-02 inventory passes for all 19 operations. — paths as listed — FR-026, FR-007, NFR-CAP-03, FS-REG-08, FS-DM-06 — test: T034, T015 (TS-02)

## Phase 12: Polish and closing tasks

- [ ] T036 Update `docs/architecture/architecture.md` §10 for what the tasks stage changed (the test-support entry point for `createAuditCallContext`, the `records-audit` run-bound token, S6 wording) and check each sequence S1 to S6 against the built code, each with its failure path; update the F-005 and F-004 connector specifications if the build differed from CR-F014-01 or CR-F014-02 and say so in `implementation-notes.md`. — `docs/architecture/architecture.md` — FR-020, FR-023, FR-028 — test: none (document; reviewed at the code gate)
- [ ] T037 Security, residency and threat checks, recorded as Observed in `implementation-notes.md`: `npm test -- tests/security`; the security scan `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (record `not run` with the reason if gitleaks is not installed); `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py` (run, never edited; no Graph scope added); run the F-014 suites under `vitest.offline.config.ts` with no tenant and no internet (TS-41); map each threat T-01 to T-23 and P-01 to P-05 in `threat-model.md` to its test and result. — `specs/014-stakeholder-register-and-organisation/implementation-notes.md` — FR-002, FR-023, NFR-003, NFR-RF-01, NFR-SEC-A11, NFR-INT-10, NFR-INT-11 — test: TS-41 and every test named in `threat-model.md`
- [ ] T038 NFR verification per D05: run every row of `nfr-verification-plan.md` (including `npm run test:perf:register` and the start-time budget) and record target, measured value, machine and evidence label in `implementation-notes.md`; write the sandbox note for a person: the CR-F014-01 and CR-F014-02 contract suites in sandbox mode, the OI-F014-01 vendor facts, the directory-sync security role refusing RS-18's list in the real store (OI-F014-04), and that mock results are not proof. — `specs/014-stakeholder-register-and-organisation/implementation-notes.md` — NFR-001, NFR-002, NFR-003, NFR-PERF-02, NFR-PERF-03, NFR-INT-09, NFR-INT-11, FR-028, SIM-MCK-15, SIM-MCK-16 — test: TS-39, TS-40, TS-02
- [ ] T039 Write the run book `docs/runbook-f014.md` (running the sync on demand and reading its counts-only result; the 503 fallback outside simulated mode until OI-F014-01; monitoring by request id; rollback: revert the F-014 merge commits with the six CRs, then `npm run generate` to rebuild pack 2.5.0 and its seeds; no data migration, cloud resource or tenant change) and the release notes draft `docs/release-notes/F-014.md`, including what this feature does not build and who carries it: timeline section and name on the day (FS-INT-04) to F-016; "open" filters to F-021 to F-024; latest assessment and relationship status (FS-ACC-05) to F-025; unverified left out of AI (BRU-06) to F-028; "Brief me" to F-030; Moved and Left of internal people and owner reassignment (NFR-DAT-09) to F-031; owner-changed notification (FS-NOT-07) to F-032; setting the flag on import to F-033; admin screens (FS-ADM-01) to F-034; load at 200 users and year-3 volumes (NFR-PERF-01, NFR-PERF-09) to F-036; duplicate merge (FS-R2-03) to Release 2; the real directorate restructure (SYN-SAF-05, P-02) to a person; the link rule itself (FS-DM-02) stays F-005's. — `docs/runbook-f014.md`, `docs/release-notes/F-014.md` — FR-003, FR-021, FR-022, FR-024, FS-INT-04, FS-ACC-05, BRU-06, NFR-DAT-09, FS-NOT-07, FS-ADM-01, NFR-PERF-01, NFR-PERF-09, FS-R2-03, SYN-SAF-05, FS-DM-02 — test: none (documents)
- [ ] T040 Close: write the "How to read this change" section of `implementation-notes.md` (one paragraph per pull request: what changed, where to start reading, which test proves it), list every plan document updated by T002 for re-approval at the code gate, then run `npm run build`, `npm test`, `npm run lint`, `npm run type-check`, the security scan as T037 names it, `npm run test:e2e` and `python3 governance/scripts/check_traceability.py --feature 014 --stage implement`, and record each result as Observed. — `specs/014-stakeholder-register-and-organisation/implementation-notes.md` — FR-028, FR-031, NFR-003 — test: every suite above

## Dependencies

- **Setup**: T001 → T002. Nothing else starts before T002 (P5; G3 record).
- **Foundational**: T003, T004, T005, T006, T007, T013 in parallel after T002. T003 → T008; T004 → T009; T005 → T010;
  T006 → T011; T007 → T012 (needs T008 for the organisation fields and T009 for the identity seed fields);
  T013 → T014. T003's parts E and B (history of a rename) pass at T012.
- **US1** needs T008 to T012 and T014: T015 → T016 → T017.
- **US2** needs T016 and T017: T018 → T019.
- **US3** needs T019: T020 → T021 → T022 (T022 also completes T018's journey).
- **US4** needs T016 and T017: T023 → T024.
- **US5** needs T019 (update door): T025 → T026 → T027.
- **US6** needs T017: T028 → T029.
- **US7** needs T008, T009, T010 and T016: T030 → T031.
- **US8** needs T011 and T017: T032 → T033.
- **US9** needs T016: T034 → T035 (T035 completes T015's TS-02 inventory).
- **Polish**: T036 to T039 after T035; T040 last.

Story completion order: US10 → US1 → US2 → US3 → US4 → US5 → US6 → US7 → US8 → US9. After US1, US4, US6, US7, US8
and US9 depend only on Foundational and US1, so they can be built beside US2 and US3, except where they share
`register-doors.ts` (one writer at a time).

## Parallel examples

- Setup: T001 alone, then T002.
- Foundational: T003, T004, T005, T006, T007 and T013 together (different folders); then T008, T009, T010, T011 and
  T014 together; then T012.
- US1: T015 alone (it writes every read test), then T016, then T017.
- After T017: the test tasks T018, T023, T028, T030, T032 and T034 can be written together (different test files);
  their build tasks then run one at a time, because each edits `services/bff/src/api/register-doors.ts`.
- After T035: T036, T037, T038 and T039 together; T040 last.

## Implementation strategy

1. **MVP**: Setup, Foundational and US1 (T001 to T017): the contract is checked, the store, directory and access
   changes are in, pack 2.6.0 and its answer key exist, and a started system shows the register list, search and
   both record pages, ring-fenced and compared per seeded user with the key.
2. **Increment 2**: US2 and US3 (T018 to T022): create and update with the duplicate warning, and owners. With these,
   every P1 story is done.
3. **Increment 3**: US4 and US5 (T023 to T027): the role-seen filter, the tree, moves, renames, hidden levels and the
   F-013 door fix.
4. **Increment 4**: US6 to US9 (T028 to T035): archive, internal people, confirm and reference values.
5. **Close**: T036 to T040.

## Required task types (governed-sdd)

| Type | Where |
|---|---|
| Contract files and contract tests, before any code against the interface | T001, T002 (register contract, TS-01 first); T003, T004 (store and directory contracts) |
| Unit tests, then the code | T005/T010, T006/T011, T007/T012, T013/T014, T015 unit parts/T016 |
| Access tests: the grant and the refusal for each rule; new surfaces in the ring-fencing test pack | T015 (ring fence, canary sweep, probe, `ring-fencing-surfaces.ts` rows in T016), T018 (create and update per role; duplicate reply identical for hidden), T020 (owner rules), T025 (hidden levels, hidden ids), T028, T032, T034 (archive, confirm, reference values: grant and refusal), T030 (directory-sync identity) |
| Mock service and its seed data before the connector | No new mock or backend (P18). The records mock and identity mock change before their connectors in T008 and T009; the seeds are regenerated in T012 |
| Connector work in simulated mode: specification, mapping, contract tests, five fault modes, data class filter | T003/T008 (CON-08: contract tests, five fault modes per new operation, `changes` only for the audit call context as the class filter), T004/T009 (CON-01: mapping, five fault modes, class `general-personal`); specifications updated in T008, T009 and checked in T036 |
| Note of what a person must still run in sandbox mode | T038 |
| Accessibility checks for each new screen | T015 (TS-40 suite, written first; passes as T017, T019, T022, T026 add screens) |
| Observability: correlation ID, logs, metrics, alerts | Request id on every register door through F-006's read and change sequences (T016, T019); counts-only sync result and no names in logs (T030, T031); run book monitoring (T039). Metrics and alerts: not applicable, no hosted component (F-011) |
| Security: threat-model controls and their tests; scans | T003 (T-21, T-23), T005 (T-08), T015 (T-01), T018 (T-03, T-04 measurement, T-07, T-19), T020 (T-05, T-06, T-22), T025 (T-02, T-19), T030 (T-09 to T-11), T034 (T-20); T037 for scans and the full threat map |
| Residency check for any new component or region | T037 (no new region; loopback only) |
| Performance test for each budget the plan names | T015 writes TS-39 (3 s, 5 s, store-call budgets); T038 runs it |
| Infrastructure code | Not applicable: nothing is deployed (F-011 hosts; OI-F014-04 hand-off) |
| Documents and diagrams | T002 (plan documents per the G3 record), T036 (architecture and sequences), T039 (run book, release notes); ADRs and CRs written at the plan stage |

Mandatory closing tasks: NFR verification per D05 (T038); security scan and threat-model checks per D04 (T037); run
book, monitoring and rollback (T039); docs and release notes draft (T039, T036); "How to read this change" (T040).

## Coverage

| FR / NFR / SC | Tasks | Test tasks |
|---|---|---|
| FR-001 | T014, T016, T017, T027 | T013, T015, T025 |
| FR-002 | T016 | T001, T015 |
| FR-003 | T014, T016, T017 | T013, T015 |
| FR-004 | T014, T016, T017 | T013, T015 |
| FR-005 | T017 | T015 |
| FR-006 | T019 | T018 |
| FR-007 | T019, T035 | T018, T034 |
| FR-008, FR-009 | T019 | T018 |
| FR-010 | T008, T019 | T003, T018 |
| FR-011 | T010, T019, T029 | T005, T018, T028 |
| FR-012 | T002, T008, T021, T022 | T003, T020 |
| FR-013 | T021 | T020 |
| FR-014 | T019, T021, T022 | T020, T030 |
| FR-015 | T021 | T020 |
| FR-016 | T016, T024 | T015, T023 |
| FR-017 | T024 | T023 |
| FR-018, FR-019 | T026 | T025 |
| FR-020 | T008, T016, T026, T027 | T003, T015, T025 |
| FR-021 | T002, T008, T026 | T003, T025 |
| FR-022 | T029 | T028 |
| FR-023 | T008, T009, T010, T031 | T003, T004, T005, T030 |
| FR-024 | T008, T017, T033 | T003, T015, T032 |
| FR-025 | T002, T008, T011, T033 | T003, T006, T032 |
| FR-026 | T035 | T034 |
| FR-027 | T017, T019, T022 | T015, T018 |
| FR-028 | T002, T008, T009, T016, T036, T038 | T001, T003, T004, T015 |
| FR-029, FR-030, FR-031, FR-032, FR-033 | T012 | T007 |
| NFR-001 | T017, T038 | T015 (TS-39) |
| NFR-002 | T017, T019, T022, T026 | T015 (TS-40), T018 (TS-30) |
| NFR-003 | T037, T040 | T007, T037 (TS-41) |
| SC-001 | T016 | T015, T025 |
| SC-002 | T019 | T018 |
| SC-003 | T021 | T020 |
| SC-004 | T016, T024 | T015, T023 |
| SC-005 | T026, T027 | T025 |
| SC-006 | T029 | T028 |
| SC-007 | T010, T031 | T005, T018, T030 |
| SC-008 | T033 | T032 |
| SC-009 | T035 | T034 |
| SC-010 | T038 | T015 (TS-39) |
| SC-011 | T012 | T007 |
| SC-012 | T008, T009, T016 | T003, T004, T015 |

Baseline ids the spec marks out of scope are carried by T039 only (release notes): FS-INT-04, FS-ACC-05, BRU-06,
NFR-DAT-09, FS-NOT-07, FS-ADM-01, NFR-PERF-01, NFR-PERF-09, FS-R2-03, SYN-SAF-05, FS-DM-02.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/014-stakeholder-register-and-organisation/spec.md` | as approved at G3 | `SPEC_HASH` |
| `specs/014-stakeholder-register-and-organisation/plan.md` | G3 | `PLAN_HASH` |
| `specs/014-stakeholder-register-and-organisation/test-strategy.md` | G3 | `TS_HASH` |
| `specs/014-stakeholder-register-and-organisation/data-model.md` | G3 | `DM_HASH` |
| `specs/014-stakeholder-register-and-organisation/threat-model.md` | G3 | `TM_HASH` |
| `specs/014-stakeholder-register-and-organisation/nfr-verification-plan.md` | G3 | `NFR_HASH` |
| `specs/014-stakeholder-register-and-organisation/connector-impact.md` | G3 | `CI_HASH` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | G3 | `BFF_HASH` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-screens-ui.md` | G3 | `UI_HASH` |
| `specs/014-stakeholder-register-and-organisation/contracts/internal-people-sync.md` | G3 | `IPS_HASH` |
| `specs/014-stakeholder-register-and-organisation/architecture/CR-F014-01-record-store-change-sets-history-hierarchy-directory-sync.md` | G3 | `CR1_HASH` |
| `specs/014-stakeholder-register-and-organisation/reviews/plan-review.md` | pass 4 | `PR_HASH` |
| `governance/approvals/014-stakeholder-register-and-organisation/G3.yaml` | 2026-12-05 | `G3_HASH` |
| `specs/013-record-screens-framework/tasks.md` | merged F-013 (format reference) | `T13_HASH` |
| `.specify/templates/tasks-template.md` | core template | `TT_HASH` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd 2.7.0 | `TG_HASH` |
| `prompts/author-self-check.md` | Unversioned | `SC_HASH` |
