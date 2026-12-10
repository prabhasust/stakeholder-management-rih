# Tasks: Administration (F-034)

**Ready for review (G4, after `/speckit.analyze`).**

**Input**: `plan.md`, `spec.md`, `data-model.md`, `contracts/`, `research.md`, `quickstart.md`, `test-strategy.md`, `threat-model.md`, `connector-and-mock-changes.md`, `architecture/`.

**Prerequisites**: G3 valid (**Observed**: `python3 governance/scripts/check_gate.py --feature 034-administration --gate G3` printed `GATE CHECK PASSED` on 2026-12-08, WVR-001 in force).

**Path short form**: `S/` is `specs/034-administration/`. `F005/`, `F006/`, `F010/`, `F013/`, `F014/` are that feature's folder under `specs/`.

## Rules for every task

- **Cap and spec:** 40 tasks (DEC-F034-18). No task edits `spec.md`.
- **Test first (P10):** write the named test, run it, see it fail, record the command and failure in `S/implementation-notes.md`, then write the code. A check that cannot fail first is recorded as `regression guard`, with one change that makes it fail, run once and undone.
- **Test data:** only the pack and `answer-key/admin-answer-key.json`. No hand-typed names, values or expected figures. Sign in as a seeded user.
- **Test meaning:** what each `T-…` id observes, and its pass and fail rule, is in `S/test-strategy.md`.
- **Running tests (WVR-E2E-01, `governance/decisions/WVR-E2E-01-full-test-runs.md`):** inside a task, run its own test files and the existing tests it changes. **Every implement, revision and convergence round** ends with all five of:
  1. `npx vitest run --changed chore/sdd-factory-setup`;
  2. F-034's browser specs (every new or changed file under `tests/e2e/`);
  3. the seven-file smoke set: `sign-in.spec.ts`, `shell-frame.spec.ts`, `shell-navigation.spec.ts`, `route-guard.spec.ts`, `register-list-and-pages.spec.ts`, `framework-form.spec.ts`, `style-guide-access.spec.ts`;
  4. the access, ring-fence and security tests **in full**, because F-034 changes `packages/access-model/`, `services/bff/src/api/` and a mock's access rules: `npx vitest run tests/security/ access ring-fenc`, and `npm run probe`;
  5. the checks that read source files as text, which `--changed` does not select: `npx vitest run design- source-scan theme-threats no-hard-coded-colours build-state-scan bundle-size`.

  The full `npm test` and the full browser suite run once, in the G5 round (T040): F-034 changes the access model, the shell and the record screens. Build, lint, type check and scans are not waived. Full Vitest runs use `--maxWorkers=3`.
- **Other features' files:** an edit under another feature's `specs/` folder or code is allowed only where a CR in `S/architecture/change-requests.md` names it. Update that feature's broken tests in the same task and list them in the notes.
- **Plan documents:** every edit to a file approved at G3 is listed in `S/implementation-notes.md` under "Plan documents updated". A person re-approves them at G5.
- **Never written by a task:** anything under `.github/`, `governance/` or `prompts/`, `AGENTS.md`, `CLAUDE.md`. No CI workflow change is needed (the new tests run under the existing commands).
- **Not allowed:** new packages; any mode other than simulated.
- **Web words and first load:** no visible text or web code uses "rating" or "score" (F-051's scan; the one exception is CR-17's list key). New pages load as their own chunks, so the first load does not grow (`tests/performance/bundle-size.test.ts`).
- **Readability:** glossary names, rule ids (RS-20 to RS-23) and DEC ids in comments where they explain why (`governance/standards/code-readability-standard.md`).

**Speed (WVR-PERF-01):** only the long 95% run is deferred. Quick checks, a planted-delay case (T039) and store-call budgets per door (T025, T030, T033) stay in this feature.

**Base:** `chore/sdd-factory-setup` is merged into this branch (`df36bd5`). It brings F-051, constitution 1.5.0 (P21), WVR-E2E-01, WVR-PERF-01 and DEC-TEST-LOAD-01. If `scripts/list-routes.ts` or `governance/decisions/WVR-E2E-01-full-test-runs.md` is missing, write a G01 stop note and wait.

## Phase 1: Setup — the six items carried from G3

**Purpose**: apply the G3 approval conditions before any feature code.

- [X] T001 [FR-008, FR-032] G3 item 1, and DEC-F034-23. First write a failing unit test: the probe's reference-values door asks `/api/v1/register/reference-values/category?pageSize=100`, with no `includeRetired`. Then drop `includeRetired=true` from that request; add `mocks/ring-fence-probe/door-registry.ts` to CR-13 and to D-13's file list. Also list `S/contracts/admin-bff.openapi.yaml` in `EXCLUDED_CONTRACTS` with the reason "not served until T034", so TS-06 is green — `tests/unit/admin-probe-requests.test.ts`, `mocks/ring-fence-probe/door-registry.ts`, `S/architecture/change-requests.md`, `S/contracts/cross-feature-deltas.md`, `scripts/local-system/served-contracts.ts` (test: the new test, `tests/contract/served-contracts.test.ts` and `npm run probe` pass)
- [X] T002 [FR-003, FR-005] G3 item 2: in D-15 item 1, class `referenceNames.sentiment` as `x-data-class: opinion`; `interactionType`, `category` and every other new property stay `general` — `S/contracts/cross-feature-deltas.md` (test: T007 asserts the class on the F-013 contract)
- [X] T003 [FR-001] G3 item 3: in `data-model.md` §2.4 step `check`, state the column read permission the service identity needs on `srih_sentiment` and `srih_statusrating` (confirm the secured columns against F-006's hidden-field and column-profile settings), say that without it both totals read as zero and match falsely, and require the tech lead to compare the report totals with the expected non-zero counts before `archive` — `S/data-model.md` (test: T021 asserts the report totals equal the key's non-zero `codeCounts`)
- [X] T004 [FR-001] G3 item 4: state in `data-model.md` §2.4 and in architecture §22 S8 that `--step check` runs where the backend already holds the service identity, never from a workstation, and that the identity's credential is not copied anywhere. Make the migration rows of `plan.md` "Processing location" and `ring-fencing-residency.md` §4 say the same — `S/data-model.md`, `docs/architecture/architecture.md`, `S/plan.md`, `S/ring-fencing-residency.md` (test: read-through; no file still says the check runs from a workstation)
- [X] T005 [FR-022] G3 item 5: add "create only on `srih_weeklyactivity` (no update, no delete)" to the sandbox role checks in `test-strategy.md` "What is not tested here" and in `plan.md` "Cross-feature dependencies → F-005 Record store" — `S/test-strategy.md`, `S/plan.md` (test: T009 asserts the mock's copy of the rule, RS-23)
- [X] T006 [FR-003, FR-005, FR-029, FR-030, FR-036] G3 item 6: add a row to `plan.md` "Not met by this plan": a renamed or retired **issue category** shows only on F-013's simulated-mode record page, with no product screen; carrier F-022 (Issues, positions and message library, `docs/roadmap.md`). The matching row of the G3 pack §3 was added at the tasks stage, so this task writes nothing under `governance/`. **P21:** update the plan's Constitution Check to constitution 1.5.0 with its hash, and add a P21 row (no catalogue control; review at G5) with a table of the screens, states, sizes and themes exactly as T039 lists them. In the same file, say that F-051's families are merged and used, and add CR-16 and CR-17 to the decisions table. Also change each "architecture §15" reference in the plan to §22, the number the base now gives F-034's section — `S/plan.md` (test: read-through against `data-model.md` §1.2, P21 and T039's list)

## Phase 2: Foundational — contracts, store, connector, access rules

**Purpose**: every story needs these. Order: contract tests, model, mock, connector, access rules.

- [X] T007 [P] [FR-001, FR-003, FR-017, FR-032, NFR-INT-06] Failing contract tests T-ACTR-01 (D-03 to D-07 and D-15 against today's files, including `referenceNames.sentiment` = `opinion`) and T-ACTR-02 (the three F-034 contract files parse; every property has `x-data-class`; the RDC check passes). Note which later task turns each part green — `tests/contract/admin-contract-deltas.test.ts`, `tests/contract/admin-contract-files.test.ts` (test: T-ACTR-01, T-ACTR-02)
- [X] T008 [FR-001, FR-002, FR-017, FR-021, FR-027] CR-03, CR-04, CR-05 schema (D-03, D-04, D-05, ADR-F034-02, -04, -06): four entity sets and the two log columns in the F-005 contract (1.4.0); canonical types, schemas and table rules; `interactionType` and `sentiment` from literal union to code pattern, fixing every use that `tsc` reports. Update `KindClass` and `AccessLogEntry` in the F-006 contract — `F005/contracts/record-store-webapi.openapi.yaml`, `F006/contracts/access-bff.openapi.yaml`, `packages/canonical-model/types.ts`, `packages/canonical-model/table-rules.ts`, `packages/canonical-model/schemas/` (test: the F-005 and F-006 parts of T007 pass; `npm run type-check`)
- [X] T009 [P] [FR-006, FR-022, FR-027, FR-034, BRU-09] Failing tests for the records mock and the weeks: RS-20 (no delete on a reference table, any caller), RS-21 (a code must name an active row), RS-22 (a measure result is never changed or deleted), RS-23 (no user token and no update or delete on weekly activity), `$count` with each `CountQuery` filter, a change set of 200 all-or-none (201 refused), FS-DM-02 reading `internalOnly`, T-ACLK-01 and T-AUSE-08. First confirm RS-20 to RS-23 are still free. T-ACLK-01 and the parts of RS-21 and FS-DM-02 that read seeded reference rows stay red until T015; record that as expected — `tests/unit/admin-records-mock-rules.test.ts`, `tests/unit/admin-weeks.test.ts` (test: T-ACLK-01, T-AUSE-08, rules RS-20 to RS-23)
- [X] T010 [FR-006, FR-022, FR-027, FR-034, SYN-TIM-01] Records mock changes (D11/D15 deltas, CR-03, CR-04, CR-06, CR-14): serve the four new entity sets, rules RS-20, RS-22 and RS-23, RS-21 and the `internalOnly` reading of FS-DM-02 written but **not switched on** (the rows they read are seeded by T015, which switches them on, so existing tests that create interactions stay green), `ne null` and date ranges in `$count`, change set of 200, whole-week shift for the three usage tables keeping seeded `createdon` and `modifiedon`, using week maths in one new shared module (`data-model.md` §5.1, §5.1a); update the mock's specification — `mocks/record-store/store.ts`, `mocks/record-store/record-rules.ts`, `mocks/record-store/change-set.ts`, `mocks/record-store/description.ts`, `mocks/record-store/SPEC.md`, `packages/canonical-model/weeks.ts` (test: T009 passes except the parts it names as red until T015; existing record-store tests pass)
- [X] T011 [P] [FR-014, FR-016, FR-017, FR-020, NFR-SEC-L01, NFR-SEC-A03] Failing tests: T-ACTR-04 (count-only); the five connector fault modes on `countRecords(CountQuery)`, `markWeeklyActivity`, `createRecord` with an id and the 200-write change set, with the existing data-class filter test extended to the new columns; the caller's request identifier reaches the mock on every store call of those four operations, each write of the change set included (as `tests/contract/record-store-f014-request-id.test.ts` does); the access-log export carries `oldValue` and `newValue` as two columns; a stored old value over 4,000 characters is logged cut, ending `…(cut)`, and the change completes; when a **later** entry of a reorder cannot be written, the store is not called and a `failed` entry follows each one already written (D-05 item 6); class `totals` grants the hub administrator view and create and refuses every other role; `srih_weeklyactivity` is refused to every user token; T-ALOG-04; one `admin.action` only after a successful create or edit on a `configuration` or `totals` table — `tests/unit/admin-record-store-connector.test.ts`, `tests/unit/admin-access-rules.test.ts`, `tests/contract/admin-record-store-request-id.test.ts`, `tests/integration/admin-log-values.test.ts` (test: T-ACTR-04, T-ALOG-04, the request-identifier and log-value cases)
- [X] T012 [FR-019, FR-021, FR-025] CON-08 changes (CR-04, CR-05, CR-06, `connector-and-mock-changes.md`): `CountQuery` overload with the allowed-table list, create-only `markWeeklyActivity` (412 is success), optional id on `createRecord` and in the records gateway, change-set limit 200, log value columns; update the port comment that says "exactly two operations" — `connectors/record-store/port.ts`, `connectors/record-store/record-store-connector.ts`, `services/bff/src/records/records-gateway.ts` (test: the connector part of T011 passes; existing record-store contract tests pass)
- [x] T013 [FR-014, FR-016, FR-017, FR-020, FR-028, NFR-SEC-L01] F-006 changes (CR-01, CR-02, CR-05; D-01, D-02, D-05): class `totals` and kind `hub-totals`; CR-03 tables classed `configuration`; `record-facts` defaults; `oldValue`, `newValue` and `settingKey` on `ChangeToLog` with the writer guard and the `…(cut)` rule; `withChangesLogged` for several entries before one change set; `admin.action` after success; export columns; keep the mock's role copy and the access answer key equal — `packages/access-model/`, `services/bff/src/access/record-facts.ts`, `services/bff/src/access/access-log.ts`, `services/bff/src/access/access-logging-steps.ts`, `services/bff/src/access/security-events.ts`, `mocks/record-store/role-rights-copy.ts`, `data/synthetic/access-answer-key.ts`, `F006/contracts/access-answer-key.schema.json` (test: T011 passes; existing F-006 and F-014 tests pass after the D-02 update)

**Checkpoint**: the store holds the new tables and the rules are decided in one place.

## Phase 3: User Story 8 — expected results from the pack (P2, built first)

**Goal**: every later test reads generated data and a generated answer key.
**Independent test**: two generator runs give byte-identical admin entries.

- [X] T014 [US8] [FR-008, FR-033, FR-034, SYN-PRN-04, SYN-PRN-07, SYN-KEY-04, SYN-KEY-06, SYN-SEED-01, SYN-SEED-02, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, NFR-SEC-D07, FS-MIG-01, FS-MIG-03] Failing generator tests: open the produced pack and count every FR-033 item (T-APAK-01), byte identity (T-APAK-02), name screening and no baseline name (T-APAK-03), every key part with `seedItemIds` and `testIds` (T-ADKEY-01), key written before items (T-ADKEY-02), key never loaded (T-ADKEY-03, extending the existing scan). **Hidden-link case (threat I-34-09):** the pack holds a retired role carried **only** on an interaction that one named seeded engager cannot open and another can, on a person both engagers see in the register list; the key names both engagers, the person and the role, with "absent" for the first and "offered" for the second. Add `retiredRoleFilter` for it to the key's schema and to `data-model.md` §11 — `tests/unit/admin-pack.test.ts`, `tests/unit/admin-answer-key.test.ts`, `tests/security/admin-answer-key-not-loaded.test.ts`, `S/contracts/admin-answer-key.schema.json`, `S/data-model.md` (test: T-APAK-01 to -03, T-ADKEY-01 to -03, and both engagers' outcomes present in the key)
- [X] T015 [US8] [FR-033, FR-034, SYN-PRN-04, SYN-PRN-07] Extend the generator by script (CR-12, CR-08; `data-model.md` §11): new items (including T014's hidden-link retired role and both engagers' outcomes), the pre-migration form of the records seed for T021, then switch on RS-21 and the `internalOnly` reading of FS-DM-02 in the mock, the answer key before the items, `submittedOffsetMinutes` on the elevation inputs, seed routing and reconcile rows. Re-read `pack.json` and take the next free minor version (DEC-F034-01); no test hard-codes it — `data/synthetic/admin-items.ts`, `data/synthetic/admin-answer-key.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/hub-records.ts`, `data/synthetic/elevation-inputs.ts`, `data/synthetic/config/pack.json`, `data/synthetic/config/seed-routing.json`, `data/synthetic/reconcile-local-pack.ts`, `data/synthetic/seeds/`, `mocks/record-store/record-rules.ts` (test: T014 passes; T009 passes in full, T-ACLK-01 included; existing tests that create interactions pass; `npm run generate`, `npm run validate`, `npm run reconcile`)

## Phase 4: User Story 7 (first part) — the admin area in the shell (P2, built early so screens can be seen)

**Goal**: Admin opens a real page with four sections; the reviewer has "Access report".
**Independent test**: sign in as each seeded user and compare the menu with `navigation` in the key.

- [X] T016 [US7] [FR-015, FR-029, FR-031, FR-036, FS-ACC-01, FS-AIG-01, FS-AIG-02, US7-s1, US7-s2] Failing tests: T-ASHL-01 (four tabs; AI field modes hidden until registered), T-AACC-02 (no Admin item and no admin call for others), T-AREP-01 ("Access report" for the compliance reviewer only) — `tests/unit/admin-area.test.tsx`, `tests/e2e/admin-shell.spec.ts`, `tests/e2e/access-report-navigation.spec.ts` (test: T-ASHL-01, T-AACC-02, T-AREP-01)
- [X] T017 [US7] [FR-015, FR-029, FR-031, FR-036] CR-07 (D-07): Admin `built: true`, new item `access-report`, 15 to 16 items in settings, profile schema and every fixture; `/bff/` paths with `x-correlation-id` and the dev proxy; `AdminArea` with tabs and `registerAdminSection`; page registration (the access-report page is a placeholder until T037); add `admin-types.ts` to `generate:api-types`. Load both pages as their own chunks. **CR-16:** once the pages are registered, run `tests/unit/design-screen-list.test.ts` and see it fail; then add rows 28 and 29 to F-051's Screens table, their entries to `ROW_OF_BUILT_ITEM` and `FEATURES_WITH_ROWS`, and an entry each in `design-screens.ts` (test ids `admin-area`, `access-report`; users: the seeded hub administrator and compliance reviewer). That test is not edited. Build the page and tabs from F-051's families (`apps/web/src/shared/theme-components/`: `Page`, `Card`; `design/design-system.md` §8, §12 and §13), and give the new item an icon from the shared set — `apps/web/src/features/shell/components/navigation-icons.ts`, `packages/navigation-catalogue/navigation-catalogue.ts`, `apps/web/src/shared/config/web-settings.ts`, `services/bff/src/config/environment-profile.ts`, `F010/contracts/environment-profile.schema.json`, `tests/fixtures/environment-profiles/`, `apps/web/src/shared/api/bff-send.ts`, `apps/web/src/shared/api/bff-client.ts`, `apps/web/vite.config.ts`, `apps/web/src/features/shell/components/Shell.tsx`, `apps/web/src/features/admin/AdminArea.tsx`, `apps/web/src/features/admin/admin-section-registry.ts`, `apps/web/src/features/access-report/AccessReportPage.tsx`, `package.json`, `specs/051-design-system-families-for/plan.md`, `scripts/list-routes.ts`, `tests/e2e/design-screens.ts` (test: T016 passes; F-010 tests pass; `tests/unit/design-screen-list.test.ts` and `tests/performance/bundle-size.test.ts` pass unchanged; `npm run test:e2e -- design-theme-checks design-accessibility design-motion-density -g "admin-|access-report"` passes)

## Phase 5: User Story 4 — only the administrator changes anything, and every change is recorded (P1)

**Goal**: grant and refusal for every door, written before the doors exist.
**Independent test**: every door × every seeded user equals `doorOutcomes`.

- [ ] T018 [US4] [FR-014, FR-016, FR-017, FR-018, FR-020, FR-028, FR-032, NFR-SEC-A03, NFR-RF-01, NFR-RF-03, NFR-RF-04, NFR-INT-03, US4-s1, US4-s3, US4-s5, US4-s6, US4-s7, US4-s8, US4-s9] Failing system tests: T-AACC-01 (matrix and logged refusals), T-AACC-03 (reply sweep), T-AACC-04 (the seven access keys refused to all; F-006's own `PUT` still works), T-AACC-05, T-AACC-06 (412), T-ALOG-01, T-ALOG-02 (unwritable log), T-ALOG-03, T-ACTR-03, T-APRB-01. Run the T-AACC-03 sweep a second time with the seeded hub administrator **also holding the engager role** (spec edge case): the test adds the role for that run only, through the group-to-role mapping of its own started system, and no admin reply may carry a business record id, name or field (Reviewer note 1). They turn green as the doors land (T020, T028, T031, T034) and T038 — `tests/security/admin-door-outcomes.test.ts`, `tests/security/admin-reply-sweep.test.ts`, `tests/integration/admin-change-log.test.ts`, `tests/integration/admin-write-conventions.test.ts`, `tests/contract/admin-live-replies.test.ts`, `tests/system/door-inventory.test.ts` (test: T-AACC-01, -03 to -06, T-ALOG-01 to -03, T-ACTR-03, T-APRB-01)

## Phase 6: User Story 1 — the administrator keeps the reference lists (P1) 🎯 MVP

**Goal**: add, rename, describe, reorder, set side or parent for nine lists, with no release.
**Independent test**: run the scripted changes; the engager's next pick list equals the key.

- [ ] T019 [P] [US1] [FR-001, FR-002, FR-004, FR-005, FR-006, FR-007, FR-008, FS-ADM-01, FS-ADM-02, FS-REG-08, FS-INT-01, FS-DM-01, FS-DM-02, FS-DM-06, NFR-CAP-03, NFR-MNT-01, NFR-UX-10, BI-02, BRU-09, US1-s1, US1-s2, US1-s4, US1-s5, US1-s6, US1-s7, US1-s8, US1-s9, US2-s1, US2-s2, US2-s3, US2-s4, US2-s5, US2-s6, US2-s7] Failing system tests for the door rules of both list stories: T-AREF-01, -02, -04, -05, -06, -07 (door), -09, -10, -11, -13, -14 (door) and T-ARET-01 to -07 — `tests/integration/admin-reference-lists.test.ts`, `tests/integration/admin-reference-retire.test.ts` (test: T-AREF-01, -02, -04 to -07, -09 to -11, -13, -14, T-ARET-01 to -07)
- [ ] T020 [US1] [FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-007, FR-008, FS-ADM-01, FS-ADM-02] CR-06 (D-06, ADR-F034-01): four new lists, FS §5.2 fields, `side` filter, set order with new values last, `reorderReferenceValues` (24,000-character body on that route only), reinstate, the refusal rules of `data-model.md` §7, one log entry with old and new values per changed value; register contract 1.2.0; no `DELETE`. Change F-014's "cannot be brought back" test. **CR-17:** first add the planted cases to F-051's banned-pattern test and see the `"status-rating"` case fail, then let through that exact string only — `F014/contracts/register-bff.openapi.yaml`, `services/bff/src/api/register-reference-doors.ts`, `services/bff/src/register/reference-values.ts`, `services/bff/src/api/register-doors.ts`, `services/bff/src/server.ts`, `apps/web/src/features/register/register-types.ts`, `tests/system/register-reference-values.test.ts`, `tests/unit/design-banned-patterns.test.ts` (test: T019 passes; the reference parts of T018 pass; the banned-pattern test passes with its planted cases)
- [ ] T021 [P] [US1] [FR-001, US1-s10] Failing tests T-AMIG-01 and T-AMIG-02 on the pre-migration seed: three steps in order, 14 setting rows, reminders `[7,1,0]`, count-only check by the service identity with totals equal to the key's non-zero `codeCounts` in the report, archive refused without a passing report, second run writes nothing. Also: a live target ends with an explicit error and no store call, and a sandbox target is refused by CON-08's mode guard when an agent's environment runs it — `tests/integration/admin-migration.test.ts` (test: T-AMIG-01, T-AMIG-02, the refused live and sandbox targets)
- [ ] T022 [US1] [FR-001, US1-s10] Write the migration script as `data-model.md` §2.4 describes after T003 and T004: `--step prepare` and `--step archive` as the signed-in hub administrator, `--step check` as the backend service identity where the backend holds it; agents run it with `--target mock` only; a live target is refused with an explicit error; a sandbox run is a person's, under CON-08's existing mode guard — `scripts/migrations/f034-existing-environment.ts` (test: T021 passes)
- [ ] T023 [P] [US1] [FR-002, FR-003, FR-004, FR-018, FR-030, US4-s6, US4-s7, US7-s5] Failing component and browser tests for the Reference lists screen (`S/contracts/admin-area-ui.md` §2): the list picker offers `status-rating` as "Status scale"; all values with "Active" or "Retired" in words and icon; add, rename, details, move, retire, reinstate; every refusal word; whole list read before any action (T-AREF-07, -14 screen parts); 412 words with **Reload** (T-AACC-06); "not saved" words (T-ALOG-02); input kept; hub busy, slow and down on a save, never "Saved" (T-AUX-03) — `tests/unit/admin-reference-lists.test.tsx`, `tests/e2e/admin-reference-lists.spec.ts`, `tests/e2e/admin-save-faults.spec.ts` (test: T-AREF-07, T-AREF-14, T-AACC-06, T-ALOG-02, T-AUX-03)
- [ ] T024 [US1] [FR-001, FR-002, FR-003, FR-004, FR-018, FR-030] Build the Reference lists section from F-051's families (`Card`, `ListRow`, `FilterPills`, `ModalCard`, `FormSection`, `form-fields`, `EmptyNote`; form pattern `design/design-system.md` §12.4) with F-013's behaviour (F-013 FR-038, F-013 FR-039), writes through `useSave` — `apps/web/src/features/admin/reference-lists/ReferenceListsSection.tsx`, `apps/web/src/features/admin/reference-lists/ReferenceValueForm.tsx`, `apps/web/src/features/admin/reference-lists/ReorderControls.tsx`, `apps/web/src/features/admin/api/admin-client.ts`, `apps/web/src/features/admin/admin-messages.ts` (test: T023 passes)

**Checkpoint (MVP)**: an administrator keeps the lists on screen.

## Phase 7: User Story 2 — retired, never deleted, history intact (P1)

**Goal**: retired values still show where they were used, and reach no one else.
**Independent test**: retire each kind the pack uses; check pick list, old record, new save, delete.

- [ ] T025 [P] [US2] [FR-003, FR-005, FR-008, FS-ADM-02, US1-s3, US2-s1] Failing tests: T-AREF-03 (new name and "(Retired)" on every carrier door and screen; none for a masked field; old name in the log), T-AREF-08 (`includeRetired=true` for the administrator only), T-AREF-12 (register filter), T-ARET-08 (retired while a form is open). **Hidden link (I-34-09):** with the key's `retiredRoleFilter`, the retired role is **absent** from `retiredRolesSeen` for the first engager and **offered** to the second, although both list the person. **Store-call budget:** one record request (`getRecord`, and `listRecords` of one page) makes at most three reference reads, counted in the mock's request log. **Failed reference read:** the record is still returned, without `referenceNames` (D-15 item 2). Topics, assessments and a product screen for issue category are not tested (not met) — `tests/integration/admin-reference-names.test.ts`, `tests/security/admin-retired-values.test.ts`, `tests/unit/admin-register-filter.test.tsx`, `tests/e2e/admin-retired-values.spec.ts` (test: T-AREF-03, -08, -12, T-ARET-08, the hidden-link, budget and failed-read cases)
- [ ] T026 [US2] [FR-003, FR-005, FR-008] CR-13 (D-13) and CR-15 (D-15 with T002's class): `includeRetired=true` needs `configuration` edit; `retiredRolesSeen` from links the user may open; the filter stops asking for retired roles; `referenceNames` for unmasked, asked-for fields; the issue page gains "Category". Update the five F-014 tests D-13 lists — `F014/contracts/register-bff.openapi.yaml`, `F013/contracts/records-bff.openapi.yaml`, `services/bff/src/api/register-doors.ts`, `services/bff/src/register/roles-seen.ts`, `services/bff/src/api/record-doors.ts`, `apps/web/src/features/register/StakeholderListPage.tsx`, `apps/web/src/features/register/register-client.ts`, `apps/web/src/shared/records/FieldValue.tsx`, `apps/web/src/features/framework-proving/ProvingRecordPage.tsx`, `tests/security/register-ring-fence.test.ts`, `tests/system/register-reference-values-read.test.ts`, `tests/system/register-reference-values.test.ts`, `tests/system/register-read-faults.test.ts`, `tests/system/register-write-faults.test.ts` (test: T025 passes; T007 passes in full)

## Phase 8: User Story 3 — thresholds, review periods and notification defaults (P1)

**Goal**: every non-access setting is shown and changed by its kind and limits.
**Independent test**: change each kind, read it back as each business role, try refused values.

- [ ] T027 [P] [US3] [FR-009, FR-010, FR-011, FR-012, FR-013, FR-024, FS-ADM-01, FS-DQ-02, FS-DQ-03, FS-DQ-05, FS-PRI-02, FS-PRI-05, FS-RSK-01, FS-NOT-01, FS-NOT-02, FS-NOT-03, FS-NOT-04, FS-NOT-05, FS-NOT-06, FS-NOT-07, FS-ACC-04, FS-ACC-11, NFR-DAT-08, NFR-ARC-10, NFR-MNT-01, US3-s1, US3-s2, US3-s3, US3-s4, US3-s5, US3-s6, US3-s7, US3-s8, US4-s4] Failing tests: T-ASET-01 to -11 and T-ALOG-05 (largest values), plus a catalogue test that fails if an access key is defined — `tests/unit/admin-settings-catalogue.test.ts`, `tests/integration/admin-settings.test.ts`, `tests/unit/admin-settings-section.test.tsx`, `tests/e2e/admin-settings.spec.ts` (test: T-ASET-01 to T-ASET-11, T-ALOG-05)
- [ ] T028 [US3] [FR-009, FR-010, FR-011, FR-012, FR-013, FR-024] Settings catalogue (`data-model.md` §3, §4; ADR-F034-03) and the doors `listAdminSettings`, `changeAdminSetting`, `readSetting`: kinds and limits, read-only keys (`ai.enabled` included) 403, access keys 403 for every caller, Use target 100 only, `setting_unreadable` diagnostic with key and reason only, request id on every reply — `packages/settings-catalogue/index.ts`, `packages/settings-catalogue/kinds.ts`, `packages/settings-catalogue/definitions/`, `services/bff/src/admin/admin-routes.ts`, `services/bff/src/admin/settings-door.ts`, `services/bff/src/server.ts` (test: door parts of T027 pass)
- [ ] T029 [US3] [FR-009, FR-010, FR-011, FR-013] Settings section: one card per setting in the five groups, one editor per kind, read-only reasons, AI switch with no control, "cannot be read" words (`S/contracts/admin-area-ui.md` §3). F-051 families: `Card`, `FormSection`, `form-fields`, `Callout`, `ActionBar`; form pattern `design/design-system.md` §12.4 — `apps/web/src/features/admin/settings/SettingsSection.tsx`, `apps/web/src/features/admin/settings/SettingEditor.tsx`, `apps/web/src/features/admin/api/admin-client.ts`, `apps/web/src/features/admin/admin-messages.ts` (test: T027 passes)

## Phase 9: User Story 5 — how the hub is being used (P2)

**Goal**: whole-hub weekly totals, no person named.
**Independent test**: each pack week's figures equal `usageWeeks`.

- [ ] T030 [P] [US5] [FR-019, FR-020, FR-021, FR-022, FS-ADM-03, NFR-PRV-02, US5-s1, US5-s2, US5-s3, US5-s4, US5-s5] Failing tests T-AUSE-01 to -07 and -09 (marks once and create-only, leaver, no user token, `/api/me` still 200 with the store down, no filter parameter but the week). **Store-call budget (D-34-01):** one usage page makes at most 12 `$count` calls, counted in the mock's request log — `tests/integration/admin-usage.test.ts`, `tests/contract/admin-usage-shape.test.ts`, `tests/security/admin-usage-marks.test.ts`, `tests/unit/admin-usage-section.test.tsx`, `tests/e2e/admin-usage.spec.ts` (test: T-AUSE-01 to -07, -09, the 12-count budget)
- [ ] T031 [US5] [FR-019, FR-020, FR-021, FR-022] Usage marks (CR-09, CR-10; D-09, D-10), the one named in-memory cache cleared each week, `weekly_activity_unwritten` with no user id, and `readUsageReport` from count-only queries after the `hub-totals` view decision — `services/bff/src/admin/usage-marks.ts`, `services/bff/src/admin/usage-report.ts`, `services/bff/src/admin/admin-routes.ts`, `services/bff/src/api/me-route.ts`, `services/bff/src/server.ts` (test: backend parts of T030 pass)
- [ ] T032 [US5] [FR-019, FR-020] Usage section: week heading, previous and next, tiles, "accepted (including edited)", empty-week words. F-051 families: `KpiStrip`, `Card`, `GhostButton`, `EmptyNote` (`design/design-system.md` §8, §12, §13) — `apps/web/src/features/admin/usage/UsageSection.tsx`, `apps/web/src/features/admin/api/admin-client.ts`, `apps/web/src/features/admin/admin-messages.ts` (test: T030 passes)

## Phase 10: User Story 6 — the pilot success measures on one page (P2)

**Goal**: six measures with target, value, period and status.
**Independent test**: compare with the key before and after a target change and a manual result.

- [ ] T033 [P] [US6] [FR-023, FR-024, FR-025, FR-026, FR-027, FR-028, FS-ADM-04, FS-COM-01, FS-DM-08, FS-CAP-10, FS-BRF-01, FS-ASK-01, FS-ACC-06, BI-03, US6-s1, US6-s2, US6-s3, US6-s4, US6-s5, US6-s6, US6-s7, US6-s8] Failing tests T-AMEA-01 to -07. **Refused manual results** (400 naming the field, nothing stored): `checkedOn` after today in Canberra, empty and 201-character `checkedBy`, 1,001-character `note`, an undeclared property. **No data is never "Met":** an empty counted set of commitments gives "Not measured yet" with "No data for this period", not 100%. **Store-call budget (D-34-01):** one measures page makes at most 12 `$count` calls — `tests/integration/admin-success-measures.test.ts`, `tests/unit/admin-measure-rules.test.ts`, `tests/unit/admin-measures-section.test.tsx`, `tests/e2e/admin-success-measures.spec.ts` (test: T-AMEA-01 to T-AMEA-07, the refusals, the empty set, the 12-count budget)
- [ ] T034 [US6] [FR-023, FR-024, FR-025, FR-026, FR-027, FR-028, FR-032] `readSuccessMeasures` and `addManualMeasureResult` (`data-model.md` §6; id chosen before logging). All six operations now exist: move the admin contract from `EXCLUDED_CONTRACTS` to `SERVED_CONTRACTS` with its body and query routes — `services/bff/src/admin/success-measures.ts`, `services/bff/src/admin/measure-results.ts`, `services/bff/src/admin/admin-routes.ts`, `services/bff/src/server.ts`, `scripts/local-system/served-contracts.ts` (test: backend parts of T033, T-ACTR-03, T-AACC-01 and served-contracts pass)
- [ ] T035 [US6] [FR-023, FR-024, FR-026, FR-027] Success measures section: six rows, status word and icon, reason words, AI trust's two parts, change target in place, enter result. F-051 families: `Card`, `ListRow`, `ModalCard`, `form-fields` (`design/design-system.md` §8, §12.4, §13) — `apps/web/src/features/admin/measures/SuccessMeasuresSection.tsx`, `apps/web/src/features/admin/measures/ManualResultForm.tsx`, `apps/web/src/features/admin/api/admin-client.ts`, `apps/web/src/features/admin/admin-messages.ts` (test: T033 passes)

## Phase 11: User Story 9 — the compliance reviewer opens the access report (P2)

**Goal**: F-008's report on screen, nothing new stored, no export.
**Independent test**: each key period matches; every other user is refused.

- [ ] T036 [P] [US9] [FR-035, FR-036, FS-ACC-10, US9-s1, US9-s2, US9-s3, US9-s4, US9-s5, US9-s6, US9-s7] Failing tests T-AREP-02 to -08 (T-AREP-04: refused page and no call; direct call 403 with one queued `access.denied` and no F-006 entry) — `tests/integration/admin-access-report.test.ts`, `tests/unit/admin-access-report-page.test.tsx`, `tests/unit/admin-elevation-seed.test.ts`, `tests/e2e/access-report-page.spec.ts` (test: T-AREP-02 to T-AREP-08)
- [ ] T037 [US9] [FR-035, FR-036] CR-08 (simulated mode only loads the elevation inputs) and the page over `GET /bff/v1/security/access-report` with period checks, paging and F-008's refusal words (`S/contracts/admin-area-ui.md` §6). F-051 families: `Page`, `Card`, `form-fields`, `EmptyNote` (`design/design-system.md` §8, §12.4, §13). **CR-16:** bring row 29 of F-051's Screens table, its entries in `scripts/list-routes.ts` and its `design-screens.ts` entry in line with the finished page (they replace T017's placeholder) — `scripts/simulated-elevation-services.ts`, `apps/web/src/features/access-report/AccessReportPage.tsx`, `apps/web/src/features/access-report/access-report-client.ts`, `apps/web/src/features/shell/components/Shell.tsx`, `specs/051-design-system-families-for/plan.md`, `scripts/list-routes.ts`, `tests/e2e/design-screens.ts` (test: T036 passes; `tests/unit/design-screen-list.test.ts` and `tests/performance/bundle-size.test.ts` pass unchanged; `npm run test:e2e -- design-theme-checks design-accessibility design-motion-density -g "access-report"` passes)

## Phase 12: Polish and cross-cutting

- [ ] T038 [FR-032, NFR-RF-01, NFR-RF-04, US7-s6] CR-11 (D-11): the probe calls the six admin operations and the access-report door as each probe user; five new ring-fencing surfaces with `builtBy` `"F-034"` and a `checkedBy` test that exists — `mocks/ring-fence-probe/door-registry.ts`, `tests/security/ring-fencing-surfaces.ts` (test: T-APRB-01 passes, written failing in T018; `npm run probe` reports `pass` with no `not-tested` door)
- [ ] T039 [US7] [FR-005, FR-029, FR-030, FR-035, FR-036, FS-ADM-01, NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-PERF-02, US7-s3, US7-s4, US9-s8] Accessibility, speed and the P21 picture check (DEC-F034-19), as set out below — `tests/e2e/admin-accessibility.spec.ts`, `tests/e2e/admin-speed.spec.ts`, `tests/e2e/admin-screenshots.spec.ts`, `tests/e2e/design-screens.ts`, `apps/web/src/features/admin/`, `apps/web/src/features/access-report/`, `S/evidence/screens/`, `S/implementation-notes.md` (test: T-AUX-01, -02, T-ASPD-01 and its planted delay pass; T-AUX-03 still passes; `ADMIN_SHOTS=1 npm run test:e2e -- admin-screenshots` writes every listed picture; `npm run test:e2e -- design-theme-checks design-accessibility design-motion-density`, `npm run test:e2e:second-brand` and `tests/unit/design-screen-list.test.ts` pass; every difference in the comparison table is "fixed" or has a reason)
  - **Tests:** write T-AUX-01 (axe at 1440, 768, 390), T-AUX-02 (keyboard) and T-ASPD-01 (5 loads per page under 3 s; the 95% run is deferred, WVR-PERF-01) with a **planted-delay case** (hold one page's reply past 3 s and assert that the same speed check reports it over budget). Then do T-AUX-04 as constitution P21 asks, below.
  - **Screens and named states** (`S/contracts/admin-area-ui.md`):

    | Screen | States pictured |
    |---|---|
    | 1. Reference lists | loading; empty list; read error; list with a retired value; Status scale (no "Add value"); form with a field refusal; save failed with the input kept |
    | 2. Settings | loading; read error; all cards, the read-only AI switch included; a "cannot be read" setting; editor with a refused value; save failed |
    | 3. Usage | loading; read error; week with activity; empty week |
    | 4. Success measures | loading; read error; Met, Not met and Not measured yet rows; result form with a refusal |
    | 5. Access report | before a period is chosen; loading; rows; empty period; refused period; read error |
    | 6. Admin area and access report without the role | refused |
    | 7. Changed: shell menu (CR-07) | "Admin" for the administrator and "Access report" for the reviewer (sidebar; the More panel at 390) |
    | 8. Changed: register list filter (§6a, CR-13) | a retired role offered, "(no longer in use)" |
    | 9. Changed: record page (§6a, CR-15) | a retired name with "(Retired)"; a masked field; the issue page with "Category"; a failed reference read showing the stored value |

  - **Source of the pictures:** the system as `npm run start:local` starts it, in simulated mode (the browser setup uses that command's one start definition). A state the pack cannot give is made by holding or replacing one reply, as `tests/e2e/design-screen-states.ts` does.
  - **Sizes and themes:** every row at 1440×900 and 390×844 in light; rows 1 to 6 (the admin area and the access report) also in dark and contrast.
  - **Complete or failing:** `admin-screenshots.spec.ts` lists every expected picture and fails when one is missing. It writes to `S/evidence/screens/` when `ADMIN_SHOTS=1`. Add every state of rows 1 to 6 **except loading** to `tests/e2e/design-screens.ts`, so F-051's theme checks cover them (CR-16 is not widened; `design-theme-checks.spec.ts` is not changed). The loading states are not in that list: `admin-screenshots.spec.ts` still pictures them in light, dark and contrast, so P21 is met for them.
  - **Compare:** open every picture and compare it with `design/design-system.md` (§8 shared components, §12 screen patterns) and the F-051 theme target (`specs/051-design-system-families-for/design/target.html`).
  - **Record:** a table in `S/implementation-notes.md` (picture, difference, fixed or kept, reason). Each difference is fixed, or kept with its reason for the code gate. A difference is never kept by moving the check to another size, theme or state. The G5 pack step copies the table into the pack.
- [ ] T040 [FR-016, FR-031, NFR-INT-11] Close. (a) Write `docs/runbook-f034.md`: migration steps, monitoring (`setting_unreadable`, `weekly_activity_unwritten`, `admin.action`), rollback (`plan.md`), and the sandbox checks a person runs (no delete on reference rows; create-only measure results and weekly activity; column permission and totals before archive; parity). (b) Draft `docs/release-notes/f034.md`; check `docs/architecture/architecture.md` §22 (F-034 Administration) against the code. (c) Run `npm run build`, `npm run lint`, `npm run type-check`, `npm test -- --maxWorkers=3`, `npm run test:e2e`, `npm run validate`, `npm run reconcile`, `npm run probe`, `python3 governance/scripts/check_residency.py`, `python3 governance/scripts/check_graph_scopes.py` and `python3 governance/scripts/check_traceability.py --feature 034 --stage implement`. This is the G5 round of **WVR-E2E-01**: also run item 1 of "Running tests". (d) Check each row of `S/nfr-verification-plan.md` and `S/threat-model.md` against a test result; for D-34-01 the result is the 12-count budget of T030 and T033. (e) In `S/implementation-notes.md` name WVR-E2E-01 and list which tests ran (changed-code set, F-034 browser specs, smoke set, access, ring-fence and security set, full runs), record US9 scenario 4 and FR-003, FR-005, FR-009, FR-024 as met in part, write "How to read this change", the not-met and not-built list (AI field modes; out of scope and not built: "who saw what" report FS-ACC-08, access recertification NFR-SEC-A08, integration console BI-21, monthly service report NFR-OPS-07, palette capture actions F-013 FR-044; sandbox evidence; usage-mark retention DEC-F034-07) and the hand-offs: the coordinator's browser review of T039's pictures before G5 (`design/design-system.md` §13), the comparison table for the G5 pack, secret scan, Spectral lint if not run, code owners of F-004 to F-014 and F-051 for their CRs — `docs/runbook-f034.md`, `docs/release-notes/f034.md`, `docs/architecture/architecture.md`, `S/implementation-notes.md` (test: every command exits 0, or the failing one is named with its output and the status is `partial`)

## Dependencies and order

- **Phase 1** (T001 → T006) first, in order: several edit the same documents.
- **Phase 2:** T007 → T008 → T010 → T012 → T013; T009 before T010; T011 before T012.
- **Phase 3** (T014 → T015) needs Phase 2. Every later phase needs T015. T015 also finishes T009 (RS-21, FS-DM-02, T-ACLK-01).
- **Phase 4** (T016 → T017) needs T015. **Phase 5** (T018) needs T015; its tests finish green only after T034 and T038.
- **US1:** T019 → T020; T021 → T022; T023 → T024 (needs T017, T020).
- **US2:** T025 → T026 (needs T020, T024).
- **US3:** T027 → T028 → T029 (needs T017, T018).
- **US5:** T030 → T031 → T032 (needs T028 for `admin-routes.ts`).
- **US6:** T033 → T034 → T035 (needs T028, T031).
- **US9:** T036 → T037 (needs T015, T017).
- **Polish:** T038 (needs T034, T037) → T039 → T040.

Build one story at a time: `admin-routes.ts`, `server.ts`, `admin-client.ts` and `admin-messages.ts` are shared.

## Parallel opportunities

Only test-writing tasks that create new files are marked `[P]`:

- **After T006:** T007, T009, T011.
- **After T015 and T017:** T019, T021, T023, T025, T027, T030, T033, T036.

## Implementation strategy

1. **MVP:** Phases 1 to 4, then T018 to T024 (US1). Stop and look at the screen.
2. **Safe to show:** add US2 (T025, T026). US1 is not complete without T-AREF-03.
3. Then US3, US5, US6, US9, each shown on screen before the next, then polish.

## Required task types

| Type | Where |
|---|---|
| Contract files and tests | T007, T008, T018, T020, T026 |
| Unit tests then code | each phase |
| Access grant and refusal; ring-fencing surfaces | T011, T018, T025, T038 |
| Mock and seed before connector | T009, T010, T012 (no new backend) |
| Connector: specification delta, five fault modes, data-class filter | T010, T011, T012 |
| Sandbox checks for a person | T005, T040 |
| Accessibility | T039 |
| Screens seen (P21) | T006 (plan), T017 and T037 (screen list), T039 (pictures and comparison) |
| Observability (request id, diagnostics, events) | T013, T028, T031, T040 |
| Security: threat-model controls; scans | T011, T018, T040 (secret scan by a person) |
| Residency | T040 (no new component or region) |
| Performance | T039 (quick check and planted delay); store-call budgets T025, T030, T033 |
| Infrastructure code | Not applicable: no cloud resource is added |
| Documents and diagrams | T003, T004, T040 |

## Coverage

| Requirement | Test tasks | Build tasks |
|---|---|---|
| FR-001, FR-002 | T007, T019, T021, T023 | T008, T020, T022, T024 |
| FR-003 (**in part**: not assessments or topics) | T007, T025 | T020, T024, T026 |
| FR-004 | T019, T023 | T020, T024 |
| FR-005 (**in part**, as FR-003) | T009, T019, T025 | T010, T015, T020, T026 |
| FR-006, FR-007 | T009, T019 | T010, T020 |
| FR-008 | T001, T014, T019, T025 | T001, T015, T020, T026 |
| FR-009 (**in part**: `ai.enabled` shown only) | T027 | T028, T029 |
| FR-010 to FR-013 | T018, T027 | T028, T029 |
| FR-014 to FR-018 | T011, T016, T018, T023 | T013, T017, T020, T024, T028 |
| FR-019 to FR-022 | T009, T011, T030 | T010, T012, T013, T031, T032 |
| FR-023, FR-025 to FR-028 | T009, T027, T033 | T010, T028, T034, T035 |
| FR-024 (**in part**: Use target held at 100) | T027, T033 | T028, T034, T035 |
| FR-029, FR-031 | T016, T039 | T017 |
| FR-030 | T023, T039 | T024, T029, T032, T035, T039 |
| FR-032 | T001, T007, T018 | T034, T038 |
| FR-033, FR-034 | T014 | T015 |
| FR-035, FR-036 | T016, T036 | T017, T037 |
| SC-001 to SC-007, SC-009 to SC-011 | T014, T018, T019, T027, T030, T033, T036, T039 | as above |
| SC-008 | T039 (quick check only; **not claimed**) | — |
| US9 scenario 4 (**in part**: refused and queued as `access.denied`; no F-006 entry) | T036 | T037 |

## Reviewer notes

1. **Administrator who also holds a business role (T018, not T015).** The pass 1 review asked for a new seeded user. It is not added, for three reasons (**Observed**): the Integration Simulation Specification §6.2 gives one hub administrator; `data/synthetic/config/directory.json` records that no account is given an extra role group; and an extra one would let F-010's `shell-coverage` test "fails when no account holds two or more roles" build successfully, so that test would fail. T018 gives the seeded administrator the engager role for one test run instead, which tests the same edge case. The approver may ask for the seeded user; it then needs a change request on F-010's test.
2. **Ids that stay in task text (analysis T1, T2).** F-013's three ids and the out-of-scope ids are out of the trace tags, but T024 and T040 still name them in words that say what they are. The traceability check (`check_traceability.py`) fails when an id the approved spec names is in no task (**Observed** in this round). The generated trace table therefore lists them; they are not claimed.
3. **Pictures and the G5 pack (T039).** The task writes the table in `implementation-notes.md` only, because a task writes nothing under `governance/`. The G5 pack step copies it. The browser tests start the system from the same definition as `npm run start:local`, in their own process, because they need the run's mock-control credential.
4. **CR-17 (T020)** is new in this round and needs your acceptance: it narrows one F-051 scan by one exact string.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/034-administration/spec.md` | G2-approved | `b3e4a85065f0` |
| `specs/034-administration/plan.md` | G3-approved | `ceb6d5ddbe74` |
| `specs/034-administration/data-model.md` | G3-approved | `b157d6b40dd6` |
| `specs/034-administration/contracts/cross-feature-deltas.md` | G3-approved | `3b6322fd5d98` |
| `specs/034-administration/contracts/admin-bff.openapi.yaml` | G3-approved 1.0.0 | `efc15ffa53f9` |
| `specs/034-administration/contracts/admin-area-ui.md` | G3-approved | `de430796fbc7` |
| `specs/034-administration/threat-model.md` | G3-approved | `4cbc24c98eb9` |
| `specs/034-administration/quickstart.md` | G3-approved | `d64b0cd8e309` |
| `governance/approvals/034-administration/G3.yaml` | 2026-12-08 | read, not hashed |
| `specs/034-administration/review/tasks-feedback-1.md`, `tasks-feedback-2.md` | 2026-12-08 | read, not hashed |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `governance/decisions/WVR-E2E-01-full-test-runs.md` | base merge `df36bd5` | `6a84320bc91a` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | the same | `a67fcde47a33` |
| `design/design-system.md` | version 2 | `36081df7bf72` |
| `specs/051-design-system-families-for/plan.md` | merged F-051 | `e9fecf067cea` |

## Phase 13: Convergence

Open work T018 to T040 is already listed above and is not repeated. These items are gaps no existing task covers (found at converge, 10 Dec 2026).

- [ ] T041 [FR-009, FR-010, FR-001, US1-s10] CRITICAL-path decision first (a person decides, then build): `commitment.reminders` is stored by F-021 as `{"offsetsDays":[-7,-1,0],"overdueEveryDays":7}` but `data-model.md` §4, CR-12, T021, T022 and T028 say `[7,1,0]`; make the settings catalogue, the migration "already set" check and T021's expectations read the object form, or raise a CR to change F-021's contract — `data-model.md` §4, `packages/commitment-rules/reminder-schedule.ts`, `tests/unit/admin-migration.test.ts` (test: the migration check and the Settings editor accept the stored object and F-021's reminder tests stay green) per implementation-notes A-T015-01 (contradicts)
- [ ] T042 [FR-003, FR-005, FR-008] Resolve the two red tests in `tests/system/interaction-types-topics.test.ts` (503 since RS-26 judges types against `srih_interactiontypes` rows while F-016's door still reads setting `interaction.types`); a person chooses (a) add the type through F-034's reference-value door, or (b) keep the setting as a second source in the mock; do not skip or loosen the tests; after T020 — `tests/system/interaction-types-topics.test.ts`, `mocks/record-store/record-rules.ts` (test: both tests pass) per plan: D-03 move of F-016 to the rows (contradicts)
- [ ] T043 [NFR-INT-11, FR-031] Re-run the whole suite after the GEN-025 and GEN-009-R15 review records exist, because T015's roughly 80 reds were only sampled; list each remaining red, fix those F-034 caused, and record the rest in `implementation-notes.md` — `S/implementation-notes.md` (test: `npm run build`, `test`, `lint`, `type-check` and the security scan all pass, or each red is explained) per plan: verification (partial)
