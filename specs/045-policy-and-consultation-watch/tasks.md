---
description: "Task list for F-045 Policy and consultation watch"
---

# Tasks: Policy and Consultation Watch (F-045)

**Input**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, `architecture/` (ADR-F045-01 to -05, `change-requests.md`), `test-strategy.md`, `threat-model.md`, `nfr-verification-plan.md`, `quickstart.md` in `specs/045-policy-and-consultation-watch/`. G3 passed (`check_gate.py --feature 045 --gate G3`, 2026-12-18).

**Format**: `- [ ] T### [P?] [US?] [requirement ids] description, test ids, files`. `[P]` means different files and no dependency on an unfinished task. Test ids `T-XXX-nn` are rows of `test-strategy.md`; the row is the pass condition. Tasks run in the order they are listed. Task numbers T001 to T111 are that order; T112 and T113 were added after review round 1 and run where they are listed (T112 in Phase 1, T113 in Phase 10), so the numbers were not changed.

**Size**: 113 tasks (T001 to T113) and 6 human actions. The size against the usual 40 is a product owner decision (as for F-033 and F-035), held by the coordinator; no build starts until it is made. No task or story is dropped. The "Tasks by user story" table near the end groups every task by story so that a split can be named quickly.

**Stories** (spec priorities): US5 pack and answer key (P1), US1 watch list (P1, MVP), US2 suggestions and links (P1), US3 receipts (P2), US4 approved sources and failures (P2).

## Rules for every task

- Mode is simulated only. Synthetic data only. Never set a connector to live or sandbox. No new package (P15).
- A test task is written and **seen to fail** before the task that implements it. Record the failing run as Observed in `specs/045-policy-and-consultation-watch/implementation-notes.md`. Where a test checks something already built or approved, say so there instead of claiming a failure.
- A test asserts what a caller observes: a response, a refusal, a value or a log entry. Name the FR id in each `describe` or `it`.
- Every test that checks seeded records reads `data/synthetic/generated/answer-key/policy-watch-answer-key.json`, **counts the cases it ran and fails when the count is zero**.
- One task per commit: `T### [FR-###] short summary`. Change this file only to tick boxes; notes go in `implementation-notes.md`.
- Do not edit anything under `governance/`, `.github/`, `.claude/`, `prompts/`, `.dependency-cruiser.cjs`, `.spectral.yaml`, `AGENTS.md` or `CLAUDE.md`, and do not edit `specs/045-policy-and-consultation-watch/contracts/` (hashed by G3). The one exception is T113, which applies the contract lint findings to `policy-watch-bff.openapi.yaml` under CR-F045-13; the contract is then listed for G3 re-approval at the code gate. A CI workflow, if one is needed, goes under `pipeline/proposed/` with a hand-off note. OI-02, OI-04 and the glossary (P-02) are a person's: see "Human actions". The Catalogue listing (OI-F045-SVC) is already on the base (see H1).
- Test values: no credential-like value anywhere in code, fixtures, logs or notes. Use an obvious fake such as `test-token-not-a-secret`.
- No file under `mocks/`, `connectors/`, `services/` or `apps/` may contain the text `answer-key`, comments included (`tests/security/answer-key-not-loaded.test.ts` scans for it). The generator and tests may.
- Follow `governance/standards/code-readability-standard.md`: small functions, glossary names (`watchItem`, `suggestion`, `watchLink`), comments that say why. The suggestion rule, consultation status and receipt form check are pure modules with no I/O.
- Test runs: after each task run its own tests and `npx vitest run --changed main`. The full suite runs once, in T108. WVR-PERF-01: no long load or soak run.
- Rule numbers `RS-W1` to `RS-W6` are given the next free `RS-` numbers in T010 (DEC-F045-20); the mapping goes in `implementation-notes.md`.

---

## Phase 1: Setup

- [x] T001 [NFR-001] Run `npm ci`, `npm run build`, `npm run lint`, `npm run type-check` before any change and record each result as Observed, with any failure that exists before this feature, in `specs/045-policy-and-consultation-watch/implementation-notes.md` (create it with the sections "Base facts", "Failing-first runs", "How to read this change", "Plan documents updated", "Rule number mapping")
- [x] T002 [FR-019, FR-020, NFR-001] Record under "Base facts" in `implementation-notes.md`: (a) the pack version on the base branch (2.31.0 at plan; F-045 takes the next free minor, DEC-F045-12, tests never hard-code it); (b) the next free `RS-` numbers in `mocks/record-store/description.ts`; (c) that the Catalogue SYS-006 `acts_as` in `governance/semantics/integration-catalogue.yaml` lists "the policy watch read" (OI-F045-SVC; on the base at commit 19ea4778f, merged into this branch at 7c91569d4a), and that `governance/decisions/DECISIONS.md` holds DEC-F045-P03-CON16. If either is missing, stop and report it; do not edit them; (d) the first seeded Network data steward's hub user id (DEC-F037-17 rule, for `policyWatch.itemResponsiblePerson`); (e) the exact engine-run command in `mocks/scenario-engine/cli.ts` (quickstart scenario 6); (f) that `docs/architecture/architecture.md` §34 exists
- [x] T112 [FR-014, FR-013, NFR-003] Close the privacy conditions from the product owner's recorded answers: fill in `privacy-assessment.md` §6 from `DEC-F045-P03-CON16` (cite it by id): REG-004 / DC-09 considered and not applicable to the Q2 rule, the data classes of the new fields (DEC-F045-18) accepted, the P-01 rejection effect accepted and reviewed again at G5, and DEC-F045-03 confirmed (CON-16 is called with its own listed identity only after the hub decides the viewer may see the receipt, never with no user present); mark the G3 conditions P6 (OI-F045-SVC, DEC-F045-03) and P8 (P-03) as met in `plan.md`, citing commit 19ea4778f and DEC-F045-P03-CON16; record the closure of threat L6 (REG-004 / DC-09) in `implementation-notes.md`. Add `privacy-assessment.md` and `plan.md` to "Plan documents updated" in `implementation-notes.md` for re-approval at the code gate. Change nothing else in those files, in `specs/045-policy-and-consultation-watch/privacy-assessment.md` and `plan.md` (check: the section 6 table has no blank Decision cell; `grep` for `DEC-F045-P03-CON16` finds both files)
- [x] T003 [P] [FR-016, NFR-001] Write failing T-CTR-01 (file part, DEC-F045-16): `policy-watch-bff.openapi.yaml` parses and has the 7 operation ids `listWatchItems`, `getWatchItem`, `decideSuggestion`, `linkWatchItem`, `removeWatchLink`, `recordReceipt`, `listLinkedWatchItems`; `policy-watch-answer-key.schema.json` compiles, accepts one good entry and refuses the same entry with one added property; a reply validator helper refuses an undeclared property, in `tests/contract/policy-watch-contract-files.test.ts` and `tests/helpers/policy-watch-contract.ts`. The contracts are approved files, so this passes when written; the added-property cases are its proof (say so in the notes)

---

## Phase 2: Foundational (blocks every story)

**Purpose**: tables, identity, store port, settings, error reasons, the BFF shell and the shared test harness. Door-wide tests are written failing here and pass as each door lands.

- [x] T004 [P] [FR-002, FR-005, FR-008, NFR-003] Write failing T-CTR-02: the five schemas `watch-item`, `watch-item-issue`, `watch-decision`, `watch-receipt`, `watch-read-position` exist with the fields, limits and `x-data-class` of `data-model.md` §1 and the `x-scope-rule` of `record-store-f045-delta.md` §1; `link.schema.json` `x-artefact-tables` lists `srih_watchitem`; the records seed schema accepts one good row of each table and refuses each with an added field; outside simulated mode CON-08 answers `unavailable` (503 at the BFF, never an empty list) for all five tables, in `tests/contract/policy-watch-canonical-model.test.ts` and `tests/unit/policy-watch/store-simulated-only.test.ts`
- [x] T005 [FR-002, FR-005, NFR-003] Add the five canonical schemas and the link artefact table change (CR-F045-01, CR-F045-02), add the five tables to `SIMULATED_ONLY_TABLES` and to F-005's table lists, in `packages/canonical-model/schemas/`, `connectors/record-store/` and `mocks/record-store/` until T004 passes
- [x] T006 [P] [FR-001, FR-002, NFR-SEC-A11] Write failing T-SVC-03 and the rule tests RS-W1 to RS-W6: the watch persona may read `srih_watchitem` by (`sourceId`, `sourceItemId`) and by id, create and update watch items with the §1.1 fields only, and read, create and update `srih_watchreadposition`; every other table, field, filter, `$expand` or action (`contact`, `account`, `srih_issue`, `srih_link`, `srih_watchreceipt`, `srih_watchdecision`, `srih_watchitemissue`) is 403 with nothing read; a user token cannot create or update a watch item (403); a changed `scope`, `sensitivity`, `responsiblePerson`, `sourceId` or `sourceItemId` is 400; nobody archives or deletes a watch item; a repeated (`sourceId`, `sourceItemId`) create is 412; a second `srih_watchdecision` for one (`watchItem`, `targetKind`, `target`) is 412 `duplicate_decision`, and decision rows are never updated or deleted; a second active `srih_watchitemissue` for a pair is 412 and only `state` to `archived` may change, with `removedBy` and `removedOn` set by the store; `srih_watchreceipt` is unique on (`watchItem`, `receiptId`) and only `status`, `lastCheckedAt`, `statusStoredBy` may change; a pair row is returned only to a caller who may open both ends (404 otherwise); a `srih_link` with a `watchitem:` artefact may be archived and an issue link may not; every request log entry carries the caller's `persona`, in `tests/integration/policy-watch/records-mock-rules.test.ts`
- [x] T007 [FR-001, NFR-SEC-A11] Add `MOCK-RECORDS-POLICY-WATCH-PERSONA` and make the shared request log record the caller `persona` on each entry (CR-F045-02, CR-F045-07, DEC-F045-14), in `mocks/shared/persona.ts` and `mocks/shared/request-log.ts` (test: T006 persona and log parts; `tests/unit/persona-viewers.test.ts` and the existing request-log tests still pass unedited)
- [x] T008 [FR-001, FR-002, FR-008] Add rules RS-W2 to RS-W5 and the archive rule for `watchitem:` links (CR-F045-01), in `mocks/record-store/` and `mocks/shared/` until the rule parts of T006 pass
- [x] T009 [FR-001, NFR-SEC-A11] Add RS-W1 (the persona's exact allow list, refused before the store is read) and RS-W6 (persona in the log), in `mocks/record-store/` until T006 passes
- [x] T010 [FR-001] Give RS-W1 to RS-W6 their next free `RS-` numbers in `mocks/record-store/description.ts` and record the mapping in `implementation-notes.md` (DEC-F045-20; as DEC-F022-10 did)
- [x] T011 [P] [FR-001, NFR-SEC-A11, US2-9] Write failing T-CALL-01: `createPolicyWatchCallContext()` returns a branded context whose token is the watch persona's; the port gives this context exactly three operations (`readWatchState`, `upsertWatchItem`, `saveReadPosition`); every other `PolicyWatchStorePort` or record-store operation refuses it (type check by a `// @ts-expect-error` case, and a runtime refusal); `upsertWatchItem` creates once and updates the next time with `created: false`; `saveReadPosition` stores `since`, `seenAtSince`, `lastSuccessAt`, `lastAttemptAt`, `lastOutcome`, `lastFailureCategory`, in `tests/unit/policy-watch/store-port.test.ts`
- [x] T012 [FR-001, FR-002] Build `PolicyWatchStorePort`, `createPolicyWatchCallContext`, `WatchItemWrite`, `StoredReadPosition` and the mapping to the five tables (CR-F045-02), in `connectors/record-store/policy-watch-store.ts`, `connectors/record-store/port.ts` and `connectors/record-store/index.ts` until T011 passes
- [x] T013 [P] [FR-001, FR-013, FR-005] Write failing T-SET-01: the five definitions `policyWatch.readIntervalDays` (days, min 1, max 7, default 1), `policyWatch.approvedSources` (list of text, 0 to 2 items, allowed `SYS-013-feeds-mock` and `SYS-023-portal-mock`, default both), `policyWatch.itemScope` (default `network`), `policyWatch.itemSensitivity` (default `general`), `policyWatch.itemResponsiblePerson` (fixed text, max 36) validate against `setting-definition.schema.json` with `ownedBy: "F-045"`; an interval of 0 or 8 is refused; a missing setting reads as "not set" so the job stores nothing (fail closed), in `tests/unit/policy-watch/settings.test.ts`
- [x] T014 [FR-013, FR-005] Add the five definitions (DEC-F045-06) in `packages/settings-catalogue/` and a typed reader `PolicyWatchSettings` in `services/background/src/jobs/policy-watch-settings.ts` until T013 passes
- [x] T015 [P] [FR-007, FR-008, FR-010, US2-11] Write failing T-PROB-01: the Problem body accepts the reasons `already_decided`, `not_suggested`, `receipt_not_found`, `receipt_other_consultation`, `not_a_consultation` and the optional `decidedByRole`, `decidedOutcome`, `receiptConsultationTitle` only with type `refused`; any of the three on another type, or any other undeclared property, is refused by the validator, in `tests/contract/policy-watch-problem.test.ts`
- [x] T016 [FR-007, FR-010] Add the five reasons and three optional properties to the shared Problem type (CR-F045-03), in `services/bff/src/api/` (the F-006 Problem module; its existing tests pass unedited) until T015 passes
- [x] T017 [P] [FR-001, FR-016, FR-017] Write failing T-HARNESS-01 as the first user of the shared harness: the records mock, feeds mock, portal mock and the BFF doors start on port 0 from the pack seeds with a settable clock, give a signed-in token for each seeded user of `data/synthetic/generated/seeded-hub-users.json`, read the answer key and count cases, and a contract validator checks every reply against `policy-watch-bff.openapi.yaml`, in `tests/integration/policy-watch/harness.test.ts` (the harness itself: `tests/helpers/policy-watch-harness.ts`)
- [x] T018 [FR-016] Build the harness named in T017 from the existing helpers (`tests/helpers/backend-harness.ts`, `contract-validator.ts`, `fake-clock.ts`), in `tests/helpers/policy-watch-harness.ts` until T017 passes. It starts every part the stories add as they exist, and may be extended by later tasks
- [x] T019 [P] [FR-007, FR-008, FR-010, FR-014, NFR-DAT-01, US2-2, US2-11] Write failing T-AUD-01 and T-IDEM-01 for every write door as the doors appear: one access-log entry per event of `data-model.md` §7 (who, when, what, `detail` as listed); a repeat with the same `Idempotency-Key` adds none and takes effect once; the same key after the caller's access was removed is refused and logged, not answered from a kept reply; no receipt id, title or name in any `detail`; a log write failure gives 503 `log_unavailable` with nothing changed. Skipped cases name the door that makes them runnable, in `tests/integration/policy-watch/audit-idempotency.test.ts`
- [x] T020 [FR-014, FR-007, FR-008, FR-010] Build the BFF shell in `services/bff/src/policy-watch/`: `routes.ts` (the seven operations, 501 until each door lands, registered in `services/bff/src/server.ts`), `access.ts` (F-006 decision on the watch item, the Q4 role check `strategy-and-engagement-lead` or `data-steward` with `edit`, hidden = 404), `audit.ts` (access-log entry per event, fail closed), `idempotency.ts` (F-006 pattern), `messages.ts` (UI-F045 ids and words), until the shell parts of T019 pass
- [x] T021 [P] [FR-005, NFR-RF-01, NFR-SEC-D03, US1-7, US2-7] Write failing T-FENCE-01 for every new door and both page sections, as every seeded user: Retail-facing, no-role and uncleared users get 0 watch items, counts, titles, suggestions or links, including by direct link and by id, and a hidden id answers exactly as a missing id. Cases for doors not yet built are skipped with the door named; the count of cases run per user must be above zero, in `tests/security/policy-watch-ring-fence.test.ts`
- [x] T022 [P] [FR-006, FR-010, FR-003] Write failing unit tests for the pure modules: `consultation-status.ts` (Open while `closesAt` is after the clock, Closed at or after it; a closing date equal to now is Closed; dates as "27 Nov 2026" and times as "9:00 am" in Canberra time; T-LIST-06) and `receipt-form.ts` (accepts `RCPT-` plus exactly 8 capital letters or digits; refuses empty, a cast name, a title, an issue reference, `RCPT-` with 7 and 9 characters, one lower-case letter; the refusal text never contains the input), in `tests/unit/policy-watch/consultation-status.test.ts` and `tests/unit/policy-watch/receipt-form.test.ts`
- [x] T023 [FR-003, FR-010] Build the two pure modules in `services/bff/src/policy-watch/consultation-status.ts` and `services/bff/src/policy-watch/receipt-form.ts` until T022 passes

**Checkpoint**: tables, persona, store port, settings, Problem reasons, BFF shell and harness exist. Every story can start.

---

## Phase 3: US5 Answer key, then pack and seeds (P1)

**Goal**: every FR-022 case exists in the pack with an answer-key entry written before the item, and every seed is re-derived under a new minor version.
**Independent test**: `npm run generate && npm run validate`, then `npx vitest run tests/unit/policy-watch/pack-*.test.ts`. US5 comes first because SYN-KEY-01 needs each entry before its item.

- [x] T024 [P] [US5] [FR-018, SYN-KEY-01, SYN-KEY-02, SYN-KEY-06, SYN-PRN-10] Write failing T-PACK-02: the answer key validates against `policy-watch-answer-key.schema.json`; each entry names, per seeded user who tests it, whether the user sees the item, the suggestions they see and must not see (issues and people by id), whether a rejection hides a suggestion, the watch identity's exact allowed and refused reads and writes (never CON-16), the outcome of each accept, reject, hand link, unlink and receipt action, what the issue page and person page show, and `seededBackends` (SYS-013, SYS-023, SYS-006) with the expected result of each test; a generation log shows the answer-key step before the items step, in `tests/unit/policy-watch/pack-answer-key.test.ts`
- [x] T025 [P] [US5] [FR-022, SYN-CHK-18, SYN-CHK-19, SYN-PRN-07] Write failing T-PACK-01: the generated case list names every case of FR-022 (all 19 bullets, each with an id) and each has an answer-key entry; removing one case from a copy of the list fails the test; the test counts the cases and fails on zero, in `tests/unit/policy-watch/pack-cases.test.ts`
- [x] T026 [P] [US5] [FR-019, SYN-SEED-05, SYN-TIM-01, FS-ACC-03] Write failing T-PACK-03 (seed half): every changed seed validates against its schema; every new record carries scope, sensitivity, responsible person and `permittedViewers`; dates are offsets from T and the B4 consultation is open at T and closes 21 days after it; new feed items continue F-037's ranges `72nnnn`, `73nnnn`, `74nnnn` above the highest used; the seed's item counts equal the pack's, in `tests/unit/policy-watch/pack-seeds.test.ts`
- [x] T027 [P] [US5] [FR-020, FR-021, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SIM-DAT-01, SIM-DAT-02, SIM-DAT-04, SIM-DAT-09, FS-DM-07, NFR-SEC-D07, SYN-SEED-04, SYN-CHK-08] Write failing T-PACK-03 (version and build half), T-PACK-05 and T-PACK-06: every seed in `data/synthetic/seeds/` records the new minor version; two builds from the same configuration and seed are identical; every new item uses the screened cast only, real organisation names under SYN §3, the simulated-data marking and no government, financial or health identifier; every text comes from the template file; items earlier features' tests use are still present; the Local counts of 10 organisations, 40 people and 150 interactions reconcile within 5 %; every mock starts from its re-derived seed, in `tests/unit/policy-watch/pack-safety.test.ts`
- [x] T028 [P] [US5] [FR-018, SYN-KEY-04] Write T-PACK-04: dependency-cruiser, run with a rule held in the test's own fixture, finds no import of the answer key or `policy-watch-answer-key` from `mocks/`, `connectors/`, `services/`, `apps/` over a non-zero module count, and reports a planted import. No product code imports the key when this is written, so the first run passes; say so in `implementation-notes.md` instead of claiming a failure, the planted import is its proof, in `tests/security/policy-watch-answer-key-isolation.test.ts` and `tests/fixtures/policy-watch/answer-key-rule.cjs` (`.dependency-cruiser.cjs` is not edited)
- [x] T029 [US5] [FR-020, SYN-PRN-07] Add the fixed templates for titles, questions, paper titles, issue titles and the wrong-form receipt inputs, each marked as simulated, in `data/synthetic/content/policy-watch-templates.json` (test: T027)
- [x] T030 [US5] [FR-022, FR-018, SYN-KEY-01] Write the case list `POLICY_WATCH_CASES` (all FR-022 cases, from existing pack items, organisations and cast: the B4 publishing organisation "City and Environment Directorate" with people and an Open storyline-B issue, and one of its units; an organisation with no people; an organisation whose people link only to Closed issues; a `sensitive` issue; Retail-facing person and issue in the B4 organisation; the Q4 users, an Executive, the Retail-facing probe user and a no-role user; the wrong-form receipt inputs; a closing consultation; the portal receipts including one unknown and one for another consultation; the status change; the two-users-at-once case; the fault runs) in `data/synthetic/policy-watch-plan.ts` (test: T025)
- [x] T031 [US5] [FR-018, SYN-KEY-04, SYN-KEY-06] Build the answer-key entries from the case list **before any item is built**, as `contracts/policy-watch-answer-key.schema.json` says, and write `data/synthetic/generated/answer-key/policy-watch-answer-key.json`, in `data/synthetic/policy-watch-answer-key.ts` (tests: T024, T025)
- [x] T032 [US5] [FR-019, FR-022, SYN-SEED-01] Build the items from the case list with fixed ids and offsets (new `72nnnn`, `73nnnn`, `74nnnn` feed and portal items; people, issues and organisations for SYS-006), reusing `PACK-ITEM-720001`, `720002`, `730001`, `730002`, `730003` and submissions `740001` to `740003`, in `data/synthetic/policy-watch-items.ts` (tests: T026, T027)
- [x] T033 [US5] [FR-019, SYN-SEED-04] Route the new records to SYS-013, SYS-023 and SYS-006 and give the new feed and portal records the access values of F-037's seed schema, leaving every other fixture unchanged, in `data/synthetic/config/seed-routing.json` and `data/synthetic/derive-seeds.ts` (tests: T026, `tests/contract/seed-routing.test.ts`)
- [x] T034 [US5] [FR-020, FR-021, SYN-SEED-04, SIM-DAT-04] Wire the three builders and the answer-key-first order log into `data/synthetic/generate-pack.ts`; set the new minor version in `data/synthetic/config/pack.json` (the next free one, T002 (a)); update the base-version constant in `tests/helpers/pack-version.ts` to the base version, not the new one; run `npm run generate`, `npm run validate`, `npm run reconcile`; commit every re-derived seed and generated file in this commit; T024 to T028 pass
- [ ] T035 [US5] [FR-020] Run `npx vitest run --changed main`; fix only failures caused by the new items or version without weakening any assertion; record in `implementation-notes.md` the new pack version and any failure left for a person

**Checkpoint**: seeds and answer key complete. Every later test reads them.

---

## Phase 4: US1 See policy changes and open consultations in one list (P1) 🎯 MVP

**Goal**: the no-user watch read stores one watch item per source item, and a permitted user sees the list and an item page.
**Independent test**: run the watch read once with no user present, open the list as each seeded user, compare with the answer key.

### Tests first

- [x] T036 [P] [US1] [FR-001, FR-002, FS-R2-19, NFR-INT-03, US1-1, US1-3] Write failing T-READ-01: all items stored once (B4, returned by both reads, is one watch item); the position is saved only after the last upsert; an injected upsert failure leaves the position unchanged and a re-run stores each item once, in `tests/integration/policy-watch/job-read.test.ts`
- [x] T037 [P] [US1] [FR-001, FR-002, US1-4, US4-4] Write failing T-READ-03 and T-LIST-04: a re-published closing date updates the one item and keeps its links and decisions; after its closing date passes in simulated time the next read keeps the item, now `closed`, with links kept, in `tests/integration/policy-watch/job-republish.test.ts`
- [x] T038 [P] [US1] [FR-001, NFR-INT-03] Write failing T-READ-04: a second start during a run is `skipped-overlap` and no item is stored twice, in `tests/integration/policy-watch/job-overlap.test.ts`
- [x] T039 [P] [US1] [FR-001, FR-014, NFR-SEC-A11, US2-9] Write failing T-SVC-01, T-SVC-02, T-HIST-01 and T-SCHED-01: after a read, 0 changed issues, people, positions or links; the job writes 0 entries to the F-006 access log (the job has no access-log writer; its audit is the store's change history, next check); each watch item the read stored or updated has exactly one store change-history entry `watchItemStored` with `MOCK-RECORDS-POLICY-WATCH-PERSONA` (the service identity) as who, the time of the write, and a re-read that changes nothing adds none (FR-014; `data-model.md` §7); the records-mock log for the watch persona shows only `srih_watchitem` and `srih_watchreadposition`; the portal-mock log has 0 entries in the read's time window; the job is refused registration by F-012's `findIdentityProblems` when a test Catalogue fixture lacks "the policy watch read" and registers when it has it; with the test clock, a `policyWatch.readIntervalDays` of 2 runs the job after 2 days and not after 1, a setting of 1 runs it after 1 day, and a missing setting runs it and stores nothing (fail closed), in `tests/integration/policy-watch/job-service-identity.test.ts`, `job-history.test.ts` and `job-schedule.test.ts`
- [x] T040 [P] [US1] [FR-001, FR-017, US1-5] Write failing T-READ-02 and the tick/grant test: `policy.publish` then `tick policy-watch-read` lists `PACK-ITEM-730003` Open with the step's closing date, and a read before the step's time does not; the tick passes the engine run's grants to the job, and with no engine run the started system's credential is used; grants appear in no log or reply, in `tests/integration/policy-watch/job-tick.test.ts`
- [x] T041 [P] [US1] [FR-003, FR-004, FR-002, US1-1, US1-2, US1-6] Write failing T-LIST-01, T-LIST-02, T-LIST-03, T-LIST-05 on `listWatchItems` and `getWatchItem`: each seeded user's list equals the key's `seesItem` set with 0 missing and 0 extra; row fields (kind, title, organisation, publication date, and for a consultation opening date, closing date, Open or Closed); B4 Open with the closing date at T plus 21 days, questions and paper link shown and no request made for the paper; filters by kind, organisation and Open or Closed and the closing-date sort return the key's subset in order; a consultation already closed when first read is stored as `closed` and listed as a policy item only (T-LIST-07); the page limit is 50, in `tests/integration/policy-watch/list-and-item.test.ts`
- [x] T042 [P] [US1] [FR-005, FR-015, US1-7] Write failing T-INJ-01: item text that reads like an instruction is returned and rendered as plain text and changes nothing, in `tests/integration/policy-watch/injection.test.ts`

### Build

- [x] T043 [US1] [FR-001, FR-017] Add `start(jobId, trigger?)` and an optional `JobRunContext.trigger` `{simulatedTime?, grants?}` (CR-F045-08) in `services/background/src/domain/job-runner.ts` and `services/background/src/domain/job.ts`, and pass the run's `connectorAccess()` grants with `tick` (CR-F045-06) in `mocks/scenario-engine/run-controller.ts` and `mocks/scenario-engine/target-map.ts`, additively, until the trigger part of T040 passes and the existing F-012 and F-043 tests pass unedited
- [x] T044 [US1] [FR-001, FR-017] Build `FeedsRunSelector.feedsCredential` (the engine run's grant when the tick carries one that grants SYS-013, else the started system's run; never logged, never stored; not built outside simulated mode) in `scripts/local-system/feeds-run-selector.ts` (test: T040)
- [x] T045 [US1] [FR-001, FR-002, FR-012, NFR-INT-03, NFR-AVL-11] Build the job `policyWatchReadJob` as `policy-watch-ports.md` §1 says: one work item per approved item source, the approved-list check, stored position or `startPosition` 365 days back (DEC-F045-15), every page of policy items then open consultations, merge by `itemId`, one support alert per rejected item, upsert per item, position saved only after every upsert, `listedServiceUseByConnector` "the policy watch read"; it never calls CON-16 and has no access-log writer, in `services/background/src/jobs/policy-watch-read.ts` until T036 to T040 pass (the failure half of T-READ-01 and the alert come with US4)
- [x] T046 [US1] [FR-001, FR-016] Register the job with the background service and the `tick` trigger `policy-watch-read`, on the schedule read from `policyWatch.readIntervalDays`. The repository's real Catalogue lists the watch read (base commit 19ea4778f), so `startSystem()` must register the job: the registered path is the one proved, through `startSystem()` and not through a hand-wired test. A Catalogue fixture without the listing is the negative case only: the job is left unregistered and the start output says so, in `scripts/start-background-simulated.ts` and `scripts/hub-job-triggers.ts` (tests: T039, and T094 for the started system)
- [x] T047 [US1] [FR-003, FR-004, FR-005, FR-015] Build `listWatchItems` and `getWatchItem` without suggestions, receipts or read health: F-006 sight on every row, hidden = 404, filters, sort, page size, `actions` all false for a non-Q4 user, plain text only, in `services/bff/src/policy-watch/list-watch-items.ts`, `get-watch-item.ts` and `routes.ts` until T041, T042 and the list parts of T021 pass
- [x] T048 [P] [US1] [FR-003, US1-1] Write failing T-NAV-01: the navigation catalogue has item `policy-watch` "Policy watch" in group `engagement` with path `/policy-watch` for every role that may see watch items, and none for the Retail-facing and no-role users, in `tests/unit/policy-watch/navigation.test.ts`
- [x] T049 [US1] [FR-003] Add the navigation item and its area (CR-F045-09, DEC-F045-19), in `packages/navigation-catalogue/` and `packages/access-model/areas.ts` until T048 passes and the existing navigation tests pass unedited

### Screens

- [x] T050 [P] [US1] [FR-003, FR-004, FR-015, NFR-UX-04, NFR-UX-09, US1-1, US1-2] Write failing component tests for W1 and W2 (named states of `contracts/policy-watch-ui.md` §2): W1 loaded (table and card), loading, empty ("No policy items or consultations yet."), no match with "Clear filters", error with Try again, Closed row; W2 policy item, consultation Open and Closed, loading, error, not found, read-only user with no action buttons; kind and status each show an icon and a word; the word "scope" appears nowhere; item text is rendered as text, never HTML, in `apps/web/src/features/policy-watch/__tests__/watch-list.test.tsx` and `watch-item.test.tsx`
- [x] T051 [US1] [FR-003, FR-004, FR-015, FE-01] Build W1 and W2 from design-system components only (`Page`, `Toolbar`, `FilterPills`, `FilterSelect`, `DataTable`, `CardGrid`, `ListRow`, `IconTile`, `StatusPill`, `Skeleton`, `EmptyState`, `ErrorState`, `DetailPanel`, `Card`), the api client generated from `policy-watch-bff.openapi.yaml` and routes `/policy-watch` and `/policy-watch/<id>`, in `apps/web/src/features/policy-watch/` until T050 passes

**Checkpoint**: MVP. The read runs with no user, and a permitted user lists and opens items.

---

## Phase 5: US2 Link to the issues and people affected (P1)

**Goal**: suggestions worked out per viewer, accepted or rejected once, links made by hand and removed, and shown on issue and person pages.
**Independent test**: open each item as each seeded user, compare suggestions with the key, accept one, reject one, and look at the issue page, the person page and the access log.

### Tests first

- [x] T052 [P] [US2] [FR-006, NFR-PRV-02, FS-REG-07, US2-1, US2-10] Write failing unit tests T-SUG-01 and T-SUG-09 for `suggestion-rule.ts` with fake readers: organisations by exact trimmed name plus all units at any depth (DEC-F045-09); people `external`, active, same scope as the item; Open issues linked by an active link to those people, same scope; targets with a decision row or an active link removed; people ordered by `fullName` and issues by `title`, at most 50 of each with `moreNotShown`; no people means no suggestion; people linked only to Closed issues give people only; a `hub-wide` item suggests only `hub-wide` people; only `organisation`, `personType`, `personStatus`, `state` and `scope` of a person are read, in `tests/unit/policy-watch/suggestion-rule.test.ts`
- [x] T053 [P] [US2] [FR-006, FR-007, FR-005, US2-1, US2-7, US2-8, US2-10] Write failing T-SUG-01, T-SUG-04, T-SUG-05, T-SUG-06, T-SUG-08 on `getWatchItem` (FS-ACC-01, FS-ACC-02, FS-ACC-04) as each seeded user: suggestions equal the key, links nothing and writes nothing; a `sensitive` issue is absent and not counted (`suggestionCount` excludes it) for the uncleared user and shown to a cleared one; an Executive sees the item and its links with `actions` all false and each write is 403 and logged; a person and issue added after storing are never suggested and a hand link succeeds; an archived, closed or moved-out target is not shown and accept is 409 `not_suggested`, in `tests/integration/policy-watch/suggestions.test.ts`
- [x] T054 [P] [US2] [FR-007, FR-008, FR-014, FS-DM-01, FS-DM-04, FS-ACC-08, US2-2, US2-3] Write failing T-SUG-02 and T-SUG-03 on `decideSuggestion`: accept a person with one Stakeholder-side role makes the link and an audited decision with the user as who; no role is 400 `role`; a client-side role is 409 `role_side_mismatch`; accept an issue needs `edit` on the issue; reject makes no link, remembers the decision, and the pair is not shown to another allowed user nor after a later read; the body carrying `decidedBy` is 400, in `tests/integration/policy-watch/decide.test.ts`
- [x] T055 [P] [US2] [FR-007, FR-014, US2-11] Write failing T-SUG-07 and T-SUG-10 (DEC-F045-23): two users deciding at once in each combination give one decision row, at most one link, one audit entry, and the other gets 409 `already_decided` with `decidedByRole` and `decidedOutcome`; an accept that loses to a reject archives the link it made; a decision-row write failure injected after the link gives 503 with the link kept and no decision row, the pair shows under links and not under suggestions, the next accept (same key, new key, or another Q4 user) is 200 with one link and one decision row, and a reject of that pair is 409 `not_suggested`, in `tests/integration/policy-watch/decide-race.test.ts`
- [x] T056 [P] [US2] [FR-008, FR-005, BRU-10, FS-POS-02, US2-4, US2-6] Write failing T-LNK-01 and T-LNK-03 on `linkWatchItem` and `removeWatchLink`: a hand link in scope succeeds; a Retail-facing or hidden target is 400 `link_target_not_found` with a body identical to a missing id; an issue link also needs `edit` on the issue; removal archives the row, hides it from both pages, is audited, and the watch item remains; nobody can delete an item, in `tests/integration/policy-watch/links.test.ts`
- [x] T057 [P] [US2] [FR-009, FS-REG-09, FS-POS-02, US2-5] Write failing T-LNK-02 on `listLinkedWatchItems`: the issue page and person page lists show, for the viewer, the linked items they may open with kind, title, closing date and Open or Closed; an item the viewer may not open is absent, in `tests/integration/policy-watch/linked-to.test.ts`
- [x] T058 [P] [US2] [FR-006] Write failing T-SPEED-02 (door budgets for list, item, decide, link, unlink, linked-to: 10, 9 or 11, 13 or 11, or 14 when an accept loses the race and archives the link it made, 6, 4, 3 store requests, counted in the records-mock log) and T-SPEED-05 (50 rows each with 50 people and 50 issues to suggest, and an item page with 50 and 50, as a user who may open them all: store calls equal the budget and do not grow with rows, page within 3 seconds), in `tests/integration/policy-watch/store-budgets.test.ts`

### Build

- [x] T059 [US2] [FR-006, NFR-PRV-02] Build `suggestion-rule.ts` as a pure module taking readers that run as the caller, in `services/bff/src/policy-watch/suggestion-rule.ts` until T052 passes
- [x] T060 [US2] [FR-006, FR-007, FR-005] Add batched reads (organisations, people, person links, issues, decisions, watch links; one request each per page, not per row) and the `suggestions`, `suggestionCount`, `moreNotShown` and `actions` parts of `listWatchItems` and `getWatchItem`, in `services/bff/src/policy-watch/suggestion-reads.ts`, `list-watch-items.ts` and `get-watch-item.ts` until T053 and the suggestion parts of T058 pass
- [x] T061 [US2] [FR-007, FR-008, FR-014] Build `decideSuggestion` (re-evaluate at accept, link first and idempotent by pair, then the decision row, archive the link on a lost race, `already_decided` mapping from 412 `duplicate_decision`, role check through `checkPersonLink`, issue `edit` check, access-log entry), in `services/bff/src/policy-watch/decide-suggestion.ts` until T054 and T055 pass
- [x] T062 [US2] [FR-008, FR-014] Build `linkWatchItem` and `removeWatchLink` (same refusal body for hidden and missing, archive not delete, `If-Match`), in `services/bff/src/policy-watch/link-watch-item.ts` and `remove-watch-link.ts` until T056 and the link parts of T019 pass
- [x] T063 [US2] [FR-009] Build `listLinkedWatchItems` (issue or person, items the viewer may open), in `services/bff/src/policy-watch/list-linked.ts` until T057 passes and the budget parts of T058 pass

### Screens

- [x] T064 [P] [US2] [FR-007, FR-008, FR-009, FR-015, NFR-UX-10, US2-2] Write failing component tests for W2 suggestions and links, W3, W4 link dialog and W5: with suggestions (Accept and Reject for Q4 users, none for read-only), no suggestions ("No suggestions. You can link an issue or person by hand."), more not shown, linked; accept dialog open, no role chosen ("Choose one role for this person."), already decided (UI-F045-02), no longer suggested (UI-F045-03), saving, store unavailable (UI-F045-08); link dialog open, not found (UI-F045-04), role missing, saved; W5 with items, none ("No policy items or consultations linked."), loading, error; focus is trapped and returned in each dialog, in `apps/web/src/features/policy-watch/__tests__/suggestions.test.tsx`, `accept-dialog.test.tsx`, `link-dialog.test.tsx` and `linked-section.test.tsx`
- [x] T065 [US2] [FR-007, FR-008, FR-009] Build the suggestions and links sections of W2, the accept dialog (`watch-accept-person`), the link dialog (`watch-link-dialog`, F-022 `LinkDialog` pattern, search limited to records the user may open) and the linked-items section (`linked-watch-items`), in `apps/web/src/features/policy-watch/` until T064 passes
- [x] T066 [P] [US2] [FR-009, US2-5] Write failing T-SLOT-01: the issue page renders the summary sections registered for `srih_issue` after its fixed cards and the existing issue page tests pass unedited; the person page renders the section registered for `person`; with the F-045 registration, both show the linked-items section, in `apps/web/src/features/issues/__tests__/issue-page-slots.test.tsx` and `apps/web/src/features/policy-watch/__tests__/slots.test.tsx`
- [x] T067 [US2] [FR-009] Make the issue page read `recordPageSlotsOf("srih_issue").summarySections` (CR-F045-04) in `apps/web/src/features/issues/IssuePage.tsx`, and register the F-045 section for `srih_issue` and `person` in `apps/web/src/features/policy-watch/registrations.ts`, until T066 passes

**Checkpoint**: US2 works with US1. Suggestions, decisions, links and the page sections are served.

---

## Phase 6: US3 See a submission lodged by hand, and never lodge one (P2)

**Goal**: a Q4 user records a receipt id; the receipt status is read through CON-16 as the viewing user and shown apart from the consultation's own status; nothing is sent when no user is present.
**Independent test**: lodge a pack submission at the portal mock by hand, record its receipt on B4, change its status at the portal, open as another user, run a watch read, then read the portal log.

### Tests first

- [x] T068 [P] [US3] [FR-010, NFR-SEC-A11, US3-7] Write failing unit tests T-RCP-UNIT-01 for `receipt-reader.ts`: `readReceiptForViewer` needs a `DecidedSight` by type (a `// @ts-expect-error` case without one); `throttled` maps to `busy`, `timeout` to `slow`, `unavailable` to `unavailable`, `bad_data` to `bad_reply`, `not_found` to `not_found`; `not_allowed`, `unauthorised`, `forbidden` map to `unavailable`; the receipt id is in no error text or log line, in `tests/unit/policy-watch/receipt-reader.test.ts`
- [x] T069 [P] [US3] [FR-010, FR-014, SIM-CON-04, US3-1, US3-2, US3-3, US3-6] Write failing T-RCP-01, T-RCP-02, T-RCP-03, T-RCP-05 on `recordReceipt`: a lodged receipt is stored with status, lodged time, last checked, labelled "Submission: …" apart from Open or Closed, and audited; an unknown receipt is 409 `receipt_not_found` and nothing is stored; a receipt of another consultation is 409 `receipt_other_consultation` with `receiptConsultationTitle` and nothing stored; a policy item is 409 `not_a_consultation`; each wrong form of the pack's list is 400 `receiptId`, the portal log has no call, the body does not repeat the input and nothing is stored; the same receipt twice is kept once, in `tests/integration/policy-watch/receipt-record.test.ts`
- [x] T070 [P] [US3] [FR-010, FR-012, SIM-CON-08, US3-4, US4-6] Write failing T-RCP-04, T-RCP-07: a status changed at the portal is shown at the next open; a Q4 viewer stores it (`receiptStatusStored`) and an Executive sees it with `statusStored: false`, no stored change and no receipt id (DEC-F045-08); each of the five portal fault modes on open keeps the stored status and time, gives `receiptCheck: failed` and the words of UI-F045-11, and is never an error page, in `tests/integration/policy-watch/receipt-refresh.test.ts`
- [x] T071 [P] [US3] [FR-001, FR-010, US3-7] Write failing T-RCP-06: interval and `tick` reads make 0 portal calls for the receipt, stored status and time are unchanged, and a later open refreshes, in `tests/integration/policy-watch/receipt-no-user.test.ts`
- [x] T072 [P] [US3] [FR-010] Write failing T-RCP-08, T-SPEED-03 and T-SPEED-04: a list of rows holding 12 receipts in all, and a list where one row holds 12, each make at most 10 portal calls (the cap is on calls, not rows) and receipts past it show `not_checked` with their stored status and stored time; a row lists at most 10 receipts; the item page makes one call per receipt, at most 20, in the started system with one credential; in a showcase run with one active engine run, tries per receipt are at most 1 + k, counted apart, and the list stays within 10, in `tests/integration/policy-watch/receipt-calls.test.ts`
- [x] T073 [P] [US3] [FR-010, FR-014, DEC-F045-22] Write failing T-RCP-09, T-RCP-10, T-RCP-11: a Q4 user replaying `getWatchItem` 20 times within 5 minutes with an unchanged status causes no store and no `receiptStatusStored` entry after the first; after a change at the portal, 20 replays store once and log once; after the test clock passes 5 minutes one more store; a log write failure or a store failure returns 200 with the fresh status, `statusStored: false` and a `statusNote`, the stored status and time unchanged; `listWatchItems` by a Q4 user with every receipt changed makes 0 writes to `srih_watchreceipt` and 0 log writes, in `tests/integration/policy-watch/receipt-store-rules.test.ts`
- [x] T074 [P] [US3] [FR-011, NFR-INT-13, US3-5] Write failing T-OPS-01: in a full simulated run the portal log has 0 POST or other writes with origin `service_identity`; the contract has no lodge operation; no screen offers lodging (the component tree has no such action), in `tests/security/policy-watch-no-lodging.test.ts`

### Build

- [x] T075 [US3] [FR-010] Build `FeedsRunSelector.portalCredentials` (in the started system exactly one credential; only while an engine run is active, that one and then each SYS-023 grant in order, stopping at the first that holds the receipt, ADR-F045-04, DEC-F045-24), in `scripts/local-system/feeds-run-selector.ts` (tests: T072)
- [x] T076 [US3] [FR-010, US3-7] Build `receipt-reader.ts` with `DecidedSight` required by type and the failure mapping, and the cap counter of 10 CON-16 calls per list request that counts every try, in `services/bff/src/policy-watch/receipt-reader.ts` until T068 and T072 pass
- [x] T077 [US3] [FR-010, FR-014] Build `recordReceipt` (form check first, `DecidedSight`, CON-16 read, consultation match, store, read back, audit, receipt id only to Q4 roles), in `services/bff/src/policy-watch/record-receipt.ts` until T069 passes
- [x] T078 [US3] [FR-010, FR-012, FR-014] Add the receipt parts to `getWatchItem` (refresh for the viewer, store only for a Q4 viewer when the status differs or the stored time is at least 5 minutes old, log first, `statusStored`, `statusNote`, `receiptCheck`) and `listWatchItems` (refresh within the cap, never store), in `services/bff/src/policy-watch/get-watch-item.ts` and `list-watch-items.ts` until T070, T071, T073 and the receipt parts of T058 pass
- [x] T079 [P] [US3] [FR-010, FR-015, NFR-UX-10, US3-1] Write failing component tests for the submission parts of W1 and W2 and the receipt dialog (W4): "Submission: Received", "Submission: Under review", "Submission: Closed" each with an icon and a word beside the consultation's own status; submission fresh, check failed (UI-F045-11), shown not stored (UI-F045-12); receipt dialog open, wrong form (UI-F045-05), unknown at portal (UI-F045-06), another consultation (UI-F045-07), portal down, saved; no message repeats the receipt id or typed text, in `apps/web/src/features/policy-watch/__tests__/receipt.test.tsx`
- [x] T080 [US3] [FR-010, FR-015] Build the submission section of W2, the submission label on W1 rows and the receipt dialog (`watch-receipt-dialog`), in `apps/web/src/features/policy-watch/` until T079 passes

**Checkpoint**: US3 works. The portal log shows reads only.

---

## Phase 7: US4 Approved sources only, and no loss or doubling when a source struggles (P2)

**Goal**: only the two mocks can be on the list, each fault mode is survived, and users are told in words.
**Independent test**: switch each fault mode on in each mock, run the read, switch it off, run again, and compare with the answer key.

### Tests first

- [x] T081 [P] [US4] [FR-001, FR-012, NFR-INT-03, NFR-AVL-11, SIM-MCK-05, SIM-CON-05, US4-1] Write failing T-FLT-01: with the feeds mock throttled, slow and down, nothing is stored, the position is unchanged, `lastAttemptAt`, `lastOutcome: failed` and `lastFailureCategory` are stored, the list returns `readHealth` with the last success time, and one support alert is raised per failed run; after recovery every missed item is stored once and each suggestion shows once to a viewer; and the W1 banner shows "The public sources were last read on … The latest read did not finish." (UI-F045-10) with an icon and a word, in `tests/integration/policy-watch/job-faults.test.ts` and `apps/web/src/features/policy-watch/__tests__/read-banner.test.tsx`
- [x] T082 [P] [US4] [FR-002, FR-012, US4-2, US4-3] Write failing T-FLT-02 and T-FLT-03: a duplicate in one reply and across reads is one item with each suggestion once; a malformed item among good ones leaves the good stored, the bad absent and one support alert, in `tests/integration/policy-watch/job-bad-data.test.ts`
- [x] T083 [P] [US4] [FR-013, NFR-INT-04, US4-5] Write failing T-SRC-01: with a source not on the list the job refuses before any request (feeds and portal logs have 0 entries), the refusal is in the job's operational log with who (the watch read's service identity), when (the time of the refusal), target, operation, outcome, reason `sourceNotApproved` and no payload (a line missing the service identity or the time fails), and no hub table gains a row (records-mock row counts before and after are equal, access log included), in `tests/integration/policy-watch/job-unapproved-source.test.ts`
- [x] T084 [P] [US4] [FR-013, NFR-INT-04, US4-10] Write failing T-SRC-02: a Hub Administrator adding any other source to `policyWatch.approvedSources` gets 400 with the UI-F045-09 words, the list is unchanged, and an access-log entry with `detail` `sourceNotApproved` records who and when; a list with an allowed item still saves, in `tests/integration/policy-watch/admin-source-list.test.ts`
- [x] T085 [P] [US4] [FR-013, NFR-001, NFR-INT-02, NFR-INT-05, SIM-MCK-08, SIM-ENV-04, SIM-ENV-05, US4-7] Write failing T-MODE-01: CON-15 or CON-16 set to live in simulation is refused and the job does not start; sandbox is refused with the SIM SBX-03 reason, in `tests/integration/policy-watch/mode.test.ts`
- [x] T086 [P] [US4] [NFR-003, NFR-INT-08, SIM-MCK-10, US4-8] Write failing T-DCF-01: across a full run of reads, receipt refreshes, accepted suggestions and hand links, the feeds and portal logs hold only `org`, `since`, `status`, `limit` and `receiptId`, and no person name or hub record id, in `tests/security/policy-watch-outbound-fields.test.ts`
- [x] T087 [P] [US4] [NFR-002, NFR-INT-11, SIM-PRN-09, US4-9] Write failing T-EVD-01: every evidence file under `specs/045-policy-and-consultation-watch/evidence/` that reports a run against the feeds or portal mock carries "simulated early warning" and the "cannot prove" list of `test-strategy.md`; the test counts evidence files and fails on zero, in `tests/unit/policy-watch/evidence-label.test.ts`

### Build

- [x] T088 [US4] [FR-012, NFR-AVL-11] Add the failure path to the job (store nothing from a failed read; `lastAttemptAt`, `lastOutcome`, `lastFailureCategory`; return `failed` so F-012 holds it aside and alerts; `bad_data` alert per rejected item), in `services/background/src/jobs/policy-watch-read.ts` until T081 and T082 pass
- [x] T089 [US4] [FR-012, FR-015] Add `readHealth` (last success, latest outcome, failure in words) to `listWatchItems` and the banner of W1 (UI-F045-10), in `services/bff/src/policy-watch/list-watch-items.ts` and `apps/web/src/features/policy-watch/` until the health and banner parts of T081 pass
- [x] T090 [US4] [FR-013] Make the job refuse an unlisted source before any call and log it only in the operational log (DEC-F045-21), in `services/background/src/jobs/policy-watch-read.ts` until T083 passes
- [x] T091 [US4] [FR-013, NFR-INT-04] Make a `list` setting with `limits.allowed` refuse an item not in it (400 on the field value, nothing changes) and write an access-log `refused` entry with `detail` `sourceNotApproved`, the key and the caller (CR-F045-05), in `packages/settings-catalogue/` and `services/bff/src/admin/` until T084 passes and the existing F-034 tests pass unedited
- [x] T092 [US4] [FR-013, NFR-001] Refuse live and sandbox for CON-15 and CON-16 at the watch's start, with the existing F-037 mode check, in `scripts/start-background-simulated.ts` and `services/background/src/jobs/policy-watch-read.ts` until T085 passes
- [x] T093 [US4] [NFR-003, NFR-002] Fix only what T086 and T087 find in the reads and filters (the F-037 filter is reused, not rebuilt) and write the first evidence file with the label and the "cannot prove" list, in `specs/045-policy-and-consultation-watch/evidence/simulated-run.md` until both pass

**Checkpoint**: US4 works with US1 to US3.

---

## Phase 8: Cross-cutting proofs, start path, engine and probe

- [x] T094 [P] [FR-016, NFR-INT-07, NFR-INT-09, SIM-MCK-14, SIM-MCK-16] Write failing T-START-01 on `startSystem()`: the started system, with the repository's real Catalogue (which lists the watch read), serves all seven operations and the screens and has the job registered with its `tick` trigger `policy-watch-read`, read from `startSystem()`'s own report and not from a test-wired job; with a Catalogue fixture that lacks the listing (negative case, fixture in `tests/fixtures/policy-watch/catalogue-without-watch-read.yaml`) the job is reported as not registered and nothing else changes; no operation is 501, 503 or missing; the new contract is in the served-contracts list, in `tests/system/policy-watch-start.test.ts`
- [x] T095 [FR-016] Serve `policy-watch-bff.openapi.yaml`, register the doors, the job and the `tick` trigger in the one start command (CR-F045-12), in `scripts/local-system/served-contracts.ts`, `scripts/local-system/system-definition.ts` and `scripts/start-background-simulated.ts` until T094 passes and `tests/contract/served-contracts.test.ts` passes unedited
- [x] T096 [P] [FR-016, FR-005, IT-109, US1-7] Write failing T-PROBE-01: `npm run probe` runs `policy-watch-list`, `policy-watch-item` and `policy-watch-linked`, refuses the Retail-facing probe identity and the no-role user, and fails on a planted leak, in `tests/security/policy-watch-probe.test.ts`
- [x] T097 [FR-016, FR-005] Add the three doors to `RECORD_DOORS` (`builtBy` gains `"F-045"`) and the `POLICY_WATCH_SURFACES` rows (CR-F045-11), in `mocks/ring-fence-probe/door-registry.ts` and `tests/security/ring-fencing-surfaces.ts` until T096 passes, and make every skipped case of T021 run and pass (the case count per user stays above zero)
- [x] T098 [P] [FR-017, SC-006, US1-5, US2-1, US2-2, US3-1] Write failing T-SHOW-01: `tests/scenarios/f045/showcase-step-14.yaml` played by the engine (a `policy.publish` of `PACK-ITEM-730003`, a `tick` of `policy-watch-read`) lists the consultation Open with the step's closing date, a Q4 user accepts the suggested issue, a receipt lodged by hand is recorded and its status shown; the same steps by hand; no grant in any log or reply. The engine's `tick` reaches the job registered by `startSystem()` with the real Catalogue; a run that finds the job unregistered fails the test (the unregistered path is T094's negative case only), in `tests/system/policy-watch-showcase.test.ts`
- [x] T099 [FR-017] Write the scenario file in the engine's format and confirm the CLI form from T002 (e), in `tests/scenarios/f045/showcase-step-14.yaml` until T098 passes

---

## Phase 9: Accessibility, observability, speed and pictures

- [x] T100 [P] [NFR-UX-04, NFR-UX-09, NFR-UX-10, FR-015] Write failing T-A11Y-01 and T-KBD-01 for W1 to W5 in every named state of `contracts/policy-watch-ui.md` §2: axe with 0 serious or critical at 1440, 1024 and 390 px; every action reachable by Tab; dialogs trap and return focus; rows are links; and T-UX-01: every message of UI-F045-01 to UI-F045-12 says what happened and what next, none contains "scope", and every status has an icon and a word, in `tests/e2e/policy-watch-a11y.spec.ts` and `tests/unit/policy-watch/messages.test.ts`
- [x] T101 [FR-015] Fix what T100 finds in the F-045 screens and `messages.ts` without moving a check to another size or theme, in `apps/web/src/features/policy-watch/` and `services/bff/src/policy-watch/messages.ts`
- [x] T102 [P] [FR-003, FR-004, FE-31] Write T-SPEED-01: W1 and W2 load within 3 seconds for 95 % on the showcase data, and a planted 4-second delay makes it fail (WVR-PERF-01: short run only; the load targets belong to F-036). It checks a budget the design already meets, so it passes when written; say so in `implementation-notes.md` instead of claiming a failure, the planted delay is its proof, in `tests/e2e/policy-watch-speed.spec.ts`
- [x] T103 [P] [FR-014, FR-012, NFR-AVL-11, NFR-INT-03] Observability: one request id from browser to the target on every door and on each CON-15 and CON-16 call; no receipt id, grant, name or payload in any log; a failed read and a failed receipt check each leave a payload-free diagnostic with the failure category; the job's `sourceNotApproved` line names the service identity and the time as well as target, operation, outcome and reason, and carries no payload, receipt id or grant. Write the failing test first, then add what it finds, in `tests/integration/policy-watch/observability.test.ts` and `services/bff/src/policy-watch/`
- [x] T104 [P] [P21, FR-003, FR-010] T-PIC-01: take pictures of W1 to W5 in the states of the plan's P21 screen list at 1440 × 900, 1024 × 768 and 390 × 844 (light at all three; dark and contrast at 1440 and 390) as seeded users from the started system, compare them with `design/design-system.md` and the design reference, and record each difference in `specs/045-policy-and-consultation-watch/evidence/pictures.md`; a missing picture fails the test, so the first run fails only for the missing pictures; the differences found are recorded, not claimed as a failing test (say so in `implementation-notes.md`), in `tests/e2e/policy-watch-pictures.spec.ts`

---

## Phase 10: Polish, evidence and hand-off (closing tasks)

- [x] T105 [NFR-003, NFR-ARC-02] Residency check: run `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py`; no new component, region or Graph scope appears; record the results as Observed in `implementation-notes.md`
- [x] T106 [FR-016, FR-012] Write the run book (start, ports, the job and its registration condition, read health, diagnostics and request id, what each failure category means, alerting is F-012's, rollback as one revert of seeds and code together as the plan says) in `docs/runbook-f045.md` and the release notes draft in `docs/release-notes/F-045.md`
- [x] T107 [FR-018, NFR-002] Check `docs/architecture/architecture.md` §34, `quickstart.md`, the five ADRs and `contracts/` against what was built; correct in `docs/architecture/architecture.md` only what the build made wrong; list every plan document found wrong in "Plan documents updated" in `implementation-notes.md` for a person to re-approve (a stale G3 for those files only is expected); add the watch job and doors to `connectors/README.md` and `mocks/README.md`
- [ ] T113 [FR-016, NFR-001] Apply the contract lint findings (waits for H4: a person runs Spectral and gives the findings, which are a G5 entry condition; if there are none, record that and stop). Under the named change request CR-F045-13 (added to `architecture/change-requests.md`, owner: this feature, additive, no change to any operation id, path, status code or property name; a finding that needs one is a stop for a person), fix each finding in `contracts/policy-watch-bff.openapi.yaml` and nothing else, re-run T-CTR-01 (`tests/contract/policy-watch-contract-files.test.ts`; it must still pass with the 7 operation ids and refuse an undeclared property) and the contract tests T015 and T017, and list the contract and `architecture/change-requests.md` under "Plan documents updated" in `implementation-notes.md` for G3 re-approval at the code gate (H6). This is the one task that may edit `contracts/`
- [x] T108 [NFR-001, NFR-003, NFR-INT-03, NFR-INT-04, NFR-INT-08, NFR-SEC-A11, NFR-RF-01, NFR-DAT-01] NFR and quickstart verification (D05): run `quickstart.md` scenarios 1 to 9; run `npm run build`, `npm run lint`, `npm run type-check`, the full `npm test`, `npx playwright test --config tests/e2e/playwright.config.ts policy-watch-`, `python3 governance/scripts/check_residency.py`, `python3 governance/scripts/check_graph_scopes.py`; record each result as Observed or `not run` with the reason, in `implementation-notes.md`. SC-008 (the usability walk-through) is a person's and is listed in the pack as not run
- [x] T109 [FR-014, NFR-SEC-D03, NFR-SEC-D07] Security close (D04): confirm each threat S1 to E3a, C1 to C4 and L1 to L5 of `threat-model.md` has a passing test and record the table in `implementation-notes.md`; run the secret scan if the session may, else mark it for a person (H4); list contract lint (Spectral) as not run with the command from DEC-F045-16; its findings, once a person has run it (H4), are fixed by T113
- [x] T110 [NFR-002, NFR-INT-11] Write the sandbox hand-off: what a person must run in the UST tenant or a vendor test system before any live use (real Dataverse enforcement of RS-W1 to RS-W5 after DEC-F005-02; whether a real portal lets a service identity read a receipt lodged by a person; real source format, limits and location, SIM Q7), and a "Carried elsewhere" table with carrier and gate for OI-01 (FS-R2-05), OI-F045-SRC, WVR-PERF-01 loads, FS-R2-14 (F-044), FS-R3-03 (Release 3), SYN-SEED-06 (F-019), and the ids this feature does not build: FS-AIG-01, NFR-AI-11, NFR-AI-12 (no AI behaviour) and FS-NOT-01, FS-NOT-06 (no notification), in `specs/045-policy-and-consultation-watch/sandbox-handoff.md`
- [x] T111 [FR-019, FR-021] "How to read this change" note for each pull request (RD-29): fill the section in `implementation-notes.md` with the reading order (pure modules, then doors, then job, then screens, then pack), the plan documents updated and the Rule number mapping

---

## Human actions (not agent tasks)

| ID | Who | Action | When |
|---|---|---|---|
| H1 | (done) Catalogue owner, security lead, product owner | OI-F045-SVC: approved at G3; catalogue listing on the base at 19ea4778f, merged into this branch at 7c91569d4a. No action is left. The job registers in the started system, and T046, T094 and T098 prove that path; "not registered" is a negative case with a fixture | Done |
| H2 | Catalogue owner, product owner | OI-02 (SYS-023 `purpose`, SIM §3.2, `features.yml`) and OI-04 (class of the receipt status) | Before any sandbox or live use of CON-16 |
| H3 | Glossary owner | P-02: add "watch item", "link suggestion", "watch link" | G5 |
| H4 | A person | Secret scan and Spectral lint if the agent's session may not run them. Give the Spectral findings to T113 | Before G5 (an entry condition) |
| H5 | Product owner | SC-008 usability walk-through on the showcase data | G5 |
| H6 | A person | Re-approve the plan documents T107, T112 and T113 list (`privacy-assessment.md`, `plan.md`, `contracts/policy-watch-bff.openapi.yaml`, `architecture/change-requests.md`, `test-strategy.md`, and any T107 finds), at the code gate | G5 |
| H7 | Coordinator, product owner | Decide the size of F-045 (113 tasks against 40, as for F-033 and F-035) before any build starts; the "Tasks by user story" table shows where a split would fall | Before implement |
| H8 | Spec approver | Re-approve `spec.md` for the spec change request SCR-F045-01: DEC-F045-07 (at most 10 CON-16 calls per list request; receipts past it show their stored status) and DEC-F045-08 (the receipt id shown to Q4 roles only) narrow FR-010 and US3-1. The change narrows and so is the restrictive choice. Raised in the G4 pack; see `review/impact.md` | G4 |

## Dependencies and order

1. Phase 1 → 2 → 3. Phase 2 needs no pack; Phase 3 needs the tables of T005.
2. Phase 4 (US1) after Phase 3. Phase 5 (US2) after Phase 4. Phase 6 (US3) after Phase 5, because T078 edits the same two door files as T047 and T060. Phase 7 (US4) after Phase 4; T088 and T090 edit the job file, so they follow T045.
3. Phase 8 after Phases 4 to 7. Phase 9 after Phase 8. Phase 10 last: T108 and T109 after everything else. T112 runs first, with Phase 1 (it needs only the merged base). T113 waits for H4 and is listed before T108, so that T108's contract checks see the fixed contract; if H4 has not happened, T113 is left open and listed in the G5 pack.
4. T019, T021 and T100 are written early or per door and finished when their last door lands; each names the doors it waits for.

| Story | Needs | Independent test |
|---|---|---|
| US5 | Foundational tables | T024 to T028 with T034 |
| US1 | Foundational, US5 | Phase 4 |
| US2 | US1 | Phase 5 |
| US3 | US1, US2 door files | Phase 6 |
| US4 | US1 | Phase 7 |

**Parallel examples**: Foundational: T004, T006, T011, T013, T015, T022. US5 tests: T024, T025, T026, T027, T028. US1 tests: T036, T037, T038, T039, T040, T041, T042. US2 tests: T052 to T058. US3 tests: T068 to T074. US4 tests: T081 to T087. Phase 9: T100, T102, T103, T104.

**Implementation strategy**: MVP is Phases 1 to 4 (foundation, pack, the read job and the list). Then add US2, US3 and US4, checking each phase's independent test. Seeds and code move together; the feature merges as one (the plan's rollback is one revert).

## Coverage

| Requirement | Test tasks (first) | Build tasks |
|---|---|---|
| FR-001 | T006, T011, T013, T036, T039, T040, T071 | T007, T009, T012, T014, T043, T044, T045, T046 |
| FR-002 | T004, T036, T037, T082 | T005, T045, T088 |
| FR-003 | T022, T041, T048, T050 | T023, T047, T049, T051 |
| FR-004 | T041, T050 | T047, T051 |
| FR-005 | T004, T021, T041, T053 | T005, T014, T047, T060, T097 |
| FR-006 | T052, T053, T058 | T059, T060 |
| FR-007 | T015, T053, T054, T055, T064 | T016, T061, T065 |
| FR-008 | T054, T056, T064 | T061, T062, T065 |
| FR-009 | T057, T064, T066 | T063, T065, T067 |
| FR-010 | T022, T068, T069, T070, T071, T072, T073, T079 | T023, T075, T076, T077, T078, T080 |
| FR-011 | T074 | T077 (no lodge operation exists; no other build task) |
| FR-012 | T070, T081, T082, T103 | T078, T088, T089 |
| FR-013 | T013, T083, T084, T085 | T014, T090, T091, T092, T112 |
| FR-014 | T019, T039 (watch item stored history), T054, T055, T069, T073, T083 (job refusal: who, when, what) | T020, T061, T062, T077, T078, T103, T112 |
| FR-015 | T042, T050, T064, T079, T100 | T047, T051, T065, T080, T101 |
| FR-016 | T003, T017, T094, T096 | T018, T095, T097, T113 |
| FR-017 | T040, T098 | T043, T044, T099 |
| FR-018 | T024, T028 | T031 |
| FR-019 | T026 | T032, T033 |
| FR-020 | T027, T029 | T029, T034 |
| FR-021 | T027 | T034 |
| FR-022 | T025 | T030, T032 |
| NFR-001 | T003, T085 | T092, T108 |
| NFR-002 | T087 | T093, T110 |
| NFR-003 | T004, T086 | T005, T093, T105, T112 |

## Tasks by user story

For naming a split quickly, if the product owner chooses one (H7). Every task is kept; the counts add to 113.

| Group | Tasks | Count |
|---|---|---|
| Setup and foundation (all stories) | T001 to T023, T112 | 24 |
| US5 pack and answer key | T024 to T035 | 12 |
| US1 watch list (MVP) | T036 to T051 | 16 |
| US2 suggestions and links | T052 to T067 | 16 |
| US3 receipts | T068 to T080 | 13 |
| US4 approved sources and failures | T081 to T093 | 13 |
| Cross-cutting: start path, engine, probe | T094 to T099 | 6 |
| Accessibility, observability, speed, pictures | T100 to T104 | 5 |
| Close, evidence, hand-off | T105 to T111, T113 | 8 |
| **Total** | | **113** |

The foundation and US5 are shared by every story. A split after US1 would carry T001 to T051 and T112 (about 52 tasks) as the first feature.

**Baseline ids with no build task (spec "Scope coverage": out of scope or not applicable)**: FS-AIG-01, NFR-AI-11, NFR-AI-12 (no AI behaviour in this feature; the pack is built by script, no AI content); FS-NOT-01, FS-NOT-06 (no notification, spec A-05); FS-R2-14 (contact updates, carried by F-044); FS-R3-03 (policy-to-people positions, Release 3); SYN-SEED-06 (assistant mock seed, carried by F-019); FS-R2-05 (submissions tracker, OI-01, listed in T110). No task adds any of these; T110 records the carriers.

## Required task types

| Type | Where |
|---|---|
| Contract files and contract tests | T003, T004, T015, T017 |
| Unit tests, then the code | T011/T012, T022/T023, T052/T059, T068/T076 |
| Access grant and refusal; ring-fencing pack | T006, T021, T053, T056, T096, T097 |
| Mock service and its seed data | The feeds mock and portal mock exist (F-037, no change). The records-mock rules and seeds: T006 to T010, T024 to T035. No new mock is built |
| Connector work (specification, mapping, contract tests, five fault modes, data class filter) | Not applicable as new work: CON-15 and CON-16 are F-037's and unchanged. The hub's use of them is proved by T081, T082, T070 (five portal fault modes), T086 and T085. CON-08 changes: T005, T011, T012 |
| Note of what a person must still run in sandbox mode | T110 |
| Accessibility for each new screen | T050, T064, T079, T100, T101 |
| Observability | T103 |
| Security: threat-model controls and tests; scans | T109, and the tests T006, T039, T073, T083, T086 |
| Residency check | T105 |
| Performance test for each budget the plan names | T058, T072, T102 |
| Infrastructure code | Not applicable: the plan adds no Azure resource, region or deployment (cost model: run cost 0). A person applies nothing |
| Documents and diagrams | T106, T107 |
| Mandatory closing tasks | NFR verification T108; security and threat-model checks T109; run book T106; docs and release notes T106; "How to read this change" T111 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/045-policy-and-consultation-watch/spec.md` | G2 approved | `1daa23bb656d` |
| `specs/045-policy-and-consultation-watch/plan.md` | G3 approved | `b7f84ba00559` |
| `specs/045-policy-and-consultation-watch/data-model.md` | G3 approved | `71eeeff73faa` |
| `specs/045-policy-and-consultation-watch/test-strategy.md` | G3 approved, rows added at tasks feedback 1 | `e12da25ec389` |
| `governance/decisions/DECISIONS.md` (DEC-F045-P03-CON16) | Base 7c91569d4a | (read only) |
| `governance/semantics/integration-catalogue.yaml` (SYS-006) | Base 19ea4778f | (read only) |
| `specs/045-policy-and-consultation-watch/threat-model.md` | G3 approved | `63cf83cdb38d` |
| `specs/045-policy-and-consultation-watch/nfr-verification-plan.md` | G3 approved | `3a8a491ad4bc` |
| `specs/045-policy-and-consultation-watch/quickstart.md` | G3 approved | `382755406895` |
| `specs/045-policy-and-consultation-watch/contracts/policy-watch-bff.openapi.yaml` | 1.0.0 | `da1854f2e64c` |
| `specs/045-policy-and-consultation-watch/contracts/policy-watch-ports.md` | 1.0.0 | `62ba9cb18530` |
| `specs/045-policy-and-consultation-watch/contracts/record-store-f045-delta.md` | 1.0.0 | `5bf54a97d64c` |
| `specs/045-policy-and-consultation-watch/contracts/policy-watch-ui.md` | 1.0.0 | `53dddb56e46c` |
| `specs/045-policy-and-consultation-watch/architecture/change-requests.md` | G3 approved, CR-F045-13 added at tasks feedback 1 | `edc2ba4b9b38` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | Preset 2.7.0 | `c7ec60700667` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `specs/037-public-feeds-and-consultation/tasks.md` | F-037, merged (format model only) | `97a992e375b0` |

## Phase 11: Convergence

- [x] T114 [NFR-001, FR-006] Meet the store-request budgets of T-SPEED-02 and T-SPEED-05 (list 10, item 9 or 11, decide 13, link 6; a list of 50 rows costs the same as one). Observed 2026-12-19: `tests/integration/policy-watch/store-budgets.test.ts` 5 failed (list 14, accept 32, link 23, 50 rows 21 against 11, item page 18 against 9). Needs a person first: either a product-owner ruling and change request that moves the budgets (OI-F045-BUDGETS, DEC-F022-BUDGETS), or a design that batches the reads; do not raise a budget or loosen a case without that ruling. Completes T060 and the budget cases of T058 per NFR-001 (partial)
- [x] T115 [FR-016, NFR-INT-03] Make `policy-watch-bff.openapi.yaml` pass `tests/contract/record-door-conventions.test.ts` sc_010 (14 findings: RDC-12, views closed with `unevaluatedProperties: false` over an open `WatchItemFields`; RDC-06, `sort` does not point to the field list). Needs a person to choose: inline the shared fields with `additionalProperties: false` (a change request on the G3-approved contract, with T113's CR-F045-13) or teach the checker `unevaluatedProperties` (changes F-013's rule) per FR-016 (contradicts)
- [x] T116 [FR-009, NFR-INT-03] Make the F-034 settings contract accept F-045's `list` and `channel` setting definitions (`policyWatch.approvedSources`, `itemScope`, `itemSensitivity`; `/settings/25` and `/settings/26`): `admin-bff.openapi.yaml` `SettingLimits.allowed` is an array of the closed `Channel` enum, and `tests/contract/admin-live-replies.test.ts` (fr_009, 45 differences) fails. Needs a person: an F-034 contract change request, or a different definition shape, per FR-009 (contradicts)
- [ ] T117 [FR-020] Finish T035: run `npx vitest run --changed 7c91569d --maxWorkers=4 --testTimeout=60000` on an idle machine, name every failure, separate F-045 causes from the rest (`generation-log` and `generate-directory` 5-second timeouts on a pack build of about 10 s; `ai-capture-logging` t_log_08 date clash), and record the result in `implementation-notes.md`; a person decides the timeouts per FR-020 (partial)
- [ ] T118 [FR-016, NFR-001] After T113: run Spectral with the command from DEC-F045-16 (a person's, H4) and give the findings to T113; this closes the G5 entry condition per FR-016 (missing)
