---
description: "Task list for F-025 Priority, relationship status and heat map"
---

# Tasks: Priority, relationship status and heat map (F-025)

**Ready for review.** 97 tasks in 11 phases, written from the G3-approved plan (`governance/approvals/025-priority-relationship-status-and/G3.yaml`, 9 Dec 2026). The count is above the 40 of a small feature because the plan adds 13 doors, 7 change requests on merged features, 4 screens, page parts, a Home row, a form and a 594-assessment pack extension. F-023 (88 tasks) is the nearest size.

**Input**: `specs/025-priority-relationship-status-and/` — `plan.md`, `spec.md`, `data-model.md`, `research.md`, `contracts/`, `architecture/` (ADR-F025-01 to -03, CR-F025-01 to -07), `test-strategy.md` (TS-nn), `nfr-verification-plan.md`, `threat-model.md`, `quickstart.md`.

## Base, decisions and open items

| ID | Decision or open item | What it means for the tasks (**Source**: `plan.md` "Decisions and waivers", `checklists/open-items.md`) |
|---|---|---|
| OI-F025-04 | The product owner accepts CR-F025-06's scatter and count-grid patterns **before the tasks are approved (G4)**. | T004 writes them into `design/design-system.md` only if G4 records that acceptance. If it does not, the web tasks that build the map and heat map (T069, T070, T075) wait: stop with a G01 note, do not invent local styling. |
| DEC-F025-10 | SYN 9.4's exact 4 stakeholders needing attention. The existing pack's stale count is not yet measured. | T019 measures it before any generator work. If earlier items already make other stakeholders stale, stop with a G01 note; the product owner chooses (a) or (b). Recommended: (a). |
| OI-F025-01 | D12: Q2, Q3 not delegated at G2. Restrictive interims stand. | No task shows a score or widens who sees an opinion value. A task that seems to need either stops with a G01 note. |
| OI-F025-02, -03 | Sandbox store roles; D14 confirmation. | T089 writes the sandbox hand-off for a person. Nothing here is recorded as confirmed. |
| OI-F025-05 | E09 writing-audit check on agent-written pack comments. | T023 writes the comments under WVR-002, logged and screened; T093 lists the check for G5. |
| WVR-PERF-01 | Quick speed checks only. | T086 runs quick loads; the 95% measure is recorded as deferred, not passed. |
| WVR-E2E-01 | Full browser suites once, in the G5 round. | Each task runs only its own e2e specs. |
| DEC-F025-11 | Pack version is the next free minor version. | T002 records it; T026 uses it. |

**Reviewer notes** (for the approver):

1. The human approver of G4 should read OI-F025-04 first. T004 and the three map and heat-map web tasks depend on it.
2. T001 may find a defect in a G3-approved contract. The fix goes in `contracts/` and is noted; G3 then shows STALE for that file, which `AGENTS.md` allows for plan documents a task told the implementer to update.
3. No task writes under `governance/`, `.github/`, `prompts/`, or `AGENTS.md`. No CI workflow is needed. The packs under `governance/packs/` are the pack stage's job, not a task here.

## Format and rules for the implementer

`- [ ] T### [P?] [US?] [trace IDs] description — files — Test: …`

- **[P]**: touches different files from its neighbours and needs no unfinished task.
- **Test first (P10)**: a task starting "Failing test" is written, run and seen to fail. Record the command and the failure in `implementation-notes.md` before the build task starts. A test that first ran against code already built is reported as a gap, never recorded as a failing run.
- Each test file's header comment names the requirement IDs it proves. Each test asserts what a caller observes: a reply, a refusal, a value, a word on a screen.
- All expected values come from the pack and `data/synthetic/answer-key/relationship-answer-key.json`. No hand-written fixture and no value typed into a test.
- A test that compares with the answer key counts the expectations it ran and fails when that count is 0.
- Between Phase 4 and T083, the cross-door tests of Phase 4 fail as expected for the doors not yet built. A task in that span runs the suites it names, never all of `npm test`.
- Every door test goes through `startSystem()` (`tests/helpers/started-system.ts`).
- One task per commit: `T### [FR-###] short summary`.
- Tick boxes only in this file. Everything else goes in `implementation-notes.md`, which has a "How to read this change" section and lists each plan document you updated.
- Commands: build `npm run build`; test `npm test`; lint `npm run lint`; type check `npm run type-check`; scan `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (`not run` with the reason if gitleaks is absent).
- Abbreviations: `rel/` = `services/bff/src/relationships/`; `api/` = `services/bff/src/api/`; `web/` = `apps/web/src/features/relationships/`; `shared/` = `apps/web/src/shared/`; `key` = the relationship answer key.

## Phase 1: Setup

- [ ] T001 [FR-023, NFR-003, SC-009] **First task (P5, TS-01).** Failing test: the three F-025 contract files parse; every cross-file `$ref` into F-006, F-013, F-014 and F-023 resolves; F-013's convention rules RDC-01 to RDC-13 give 0 findings (add the contract to the convention test); every object sets `additionalProperties: false`; every operation lists 401, 429 and 503, and each with an access decision lists 403; no schema has a property named `priorityScore`, `score` or `rating`. A defect found is fixed in `contracts/` and noted — `tests/contract/relationship-bff-contract.test.ts`, `tests/contract/record-door-conventions.test.ts` — Test: `npm test -- tests/contract/relationship-bff-contract.test.ts`
- [ ] T002 [NFR-003, FR-027] Baseline: run `npm ci` and `npm test`; record the result, the next free pack minor version (from `data/synthetic/config/pack.json`; 2.15.0 is current) and whether F-051 and F-052's shared parts named in `contracts/relationship-screens-ui.md` UI-01 exist in this checkout. If a part differs from what a task names, use the part as it is and note it. If a named shared part is missing altogether, stop with a G01 note — `specs/025-priority-relationship-status-and/implementation-notes.md` — Test: `npm test`
- [ ] T003 [NFR-001, FR-023] Add script `test:perf:relationships` (`playwright test --config tests/performance/playwright.relationships.config.ts`), the config (copy of `playwright.register.config.ts`, `testMatch: "relationship-pages.perf.ts"`), and the relationship contract to `generate:api-types`; generate the web types — `package.json`, `tests/performance/playwright.relationships.config.ts`, `apps/web/src/features/relationships/relationship-types.ts` — Test: `npm run generate:api-types`, `npm run type-check`
- [ ] T004 [FR-012, FR-013, FR-024, SC-010] CR-F025-06 part A: add the scatter map and the count grid patterns to `design/design-system.md` using the text of `architecture/CR-F025-06-design-system-map-and-heat-grid-patterns.md`, placed under the components section. **Only if the G4 record shows the product owner accepted CR-F025-06 (OI-F025-04).** If not, tick nothing, write a G01 stop note, and do not start T069, T070 or T075 — `design/design-system.md` — Test: read the new subsection against the CR text; `npm run lint`

## Phase 2: Foundational — access model, record store, shared modules (blocks every story)

- [ ] T005 [P] [FR-001, FR-003, FR-004, SC-001] Failing test (TS-07, TS-08 unit part): `decideAction` for `create` on an assessment allows only when the caller is in the supplied current-owner facts; a missing owner fact grants nothing; `edit` and `delete` on an assessment are refused for every role (the five roles of `ROLE_RIGHTS`, hub administrator included); rules for every other table are unchanged — `tests/unit/assessment-access-rules.test.ts` — Test: this file
- [ ] T006 [P] [FR-023, FR-004, FR-003, SIM-CON-08, SIM-MCK-05, SIM-MCK-15, SIM-MCK-16] Failing test (TS-27): CON-08 assessments: create with caller id; a repeated id gives a conflict that reads back the same row; read; list with `whereIn` stakeholder; update and archive of `srih_assessments` get 403 for every persona (RS-22); the assessment takes its stakeholder's scope and sensitivity and is hidden from a user who cannot open the stakeholder; each shape under the five fault modes (down, slow, throttled, bad_data, duplicate); the test file also runs in sandbox mode when a person sets it — `tests/contract/record-store-f025.contract.test.ts` — Test: this file
- [ ] T007 [P] [FR-021, NFR-DAT-01, FS-ACC-08] Failing test (TS-28): read as the audit call context (as F-014 and F-023 do), each assessment create and each settings change appears in the change history with who and when — `tests/contract/record-store-f025-history.test.ts` — Test: this file
- [ ] T008 [FR-001, FR-004, FR-019, FS-ACC-03, FS-ACC-04] CR-F025-01 (F-006): rule `owned-stakeholder-assessment` in `decideAction` (create only for a current primary or secondary owner), no edit or delete on assessments for any role, assessment facts (current owners read as the user), and the `RELATIONSHIP_SURFACES` entries with `builtBy: "F-025"`; update the F-006 data model note — `packages/access-model/role-rights.ts`, `packages/access-model/decide-action.ts`, `services/bff/src/access/record-facts.ts`, `specs/006-access-model/data-model.md`, `tests/security/ring-fencing-surfaces.ts` — Test: T005; F-006 suites stay green (`npm test -- tests/unit/access- tests/security/access-`)
- [ ] T009 [FR-004, FR-023, SIM-MCK-16] CR-F025-02, mock first: rule RS-22 (the records mock refuses update and archive of assessments), its copy of the role rights, SPEC row and rule description; extend the description unit test — `mocks/record-store/table-privileges.ts`, `mocks/record-store/role-rights-copy.ts`, `mocks/record-store/SPEC.md`, `mocks/record-store/description.ts`, `tests/integration/records-mock-description.test.ts` — Test: T006, T007; F-005 suites stay green
- [ ] T010 [P] [FR-010, FR-014, FR-021] Failing test (TS-39): the shared settings-change function gives 412 on a stale `If-Match`, creates the row on the first write with `If-Match: new`, refuses every persona except the hub administrator with 403 and leaves the setting unchanged; F-023's own settings door tests (its TS-06) run unchanged — `tests/unit/setting-change-shared.test.ts` — Test: this file plus `npm test -- tests/system/risk-settings`
- [ ] T011 [FR-010, FR-014] CR-F025-07: move `changeSetting` and `SettingIfMatch` from F-023's risk settings door into the shared module, with no behaviour change; F-023's door imports it — `services/bff/src/api/setting-change.ts`, `services/bff/src/api/risk-settings-doors.ts` — Test: T010
- [ ] T012 [P] [FR-022, NFR-UX-09, SC-001] Failing test (TS-32): every refusal reason of `data-model.md` §5 (`assessment_not_allowed`, `assessments_are_kept`, `out_of_range`, `not_on_scale`, `required`, `too_long`, `not_settable`, `weights_invalid`, `statuses_invalid`, `days_invalid`, `stakeholder_archived`) maps to one problem kind, status and named field, and one UI-06 message that says what happened and what to do next; the two 403 refusals have byte-identical bodies per reason — `tests/unit/relationship-problems.test.ts` — Test: this file
- [ ] T013 [FR-022] Refusal reason to problem map and the web message table — `api/relationship-problems.ts`, `web/relationship-messages.ts` — Test: T012
- [ ] T014 [P] [FR-010, FR-014, SC-002] Failing test (TS-12 unit part): reading the three settings (`relationships.priorityWeights`, `relationships.attentionStatuses`, existing `stale.days`) returns the values; weights must be whole numbers 0 to 10 with at least one above 0 and exactly the four keys; statuses 1 to 4, no repeat, never empty; days a whole number 1 to 3,650; a missing row returns null (fail closed); an invalid change names the key — `tests/unit/relationship-settings.test.ts` — Test: this file
- [ ] T015 [FR-010, FR-014] Read and check the three settings; schema from `relationship-settings.schema.json` — `rel/relationship-settings.ts` — Test: T014
- [ ] T016 [P] [FR-006, SC-005] Failing test (TS-18 part): the latest assessment is the one with the latest `assessedOn`; equal `assessedOn` is broken by `createdOn`, then by id; one assessment is its own latest; none gives null — `tests/unit/relationship-latest-assessment.test.ts` — Test: this file
- [ ] T017 [FR-006] The one "latest assessment" — `rel/latest-assessment.ts` — Test: T016
- [ ] T018 [P] [FR-001, FR-002, FR-003, FR-006, SC-001] Failing test (TS-09, TS-10 unit part): each score of 0 and 6 gives `out_of_range` naming it; unknown status or sentiment `not_on_scale`; each missing required field `required`; a 4,001-character comment `too_long`; a body naming `assessedBy`, `assessedOn`, `priorityScore`, `scope`, `sensitivity` or `stakeholder` gives `not_settable`; empty sentiment and comment pass; the column profile check (`hiddenFieldsOf` non-empty refuses); the assessment id is a UUID v5 that is the same for the same key, caller and stakeholder and different otherwise — `tests/unit/relationship-assessment-rules.test.ts` — Test: this file
- [ ] T019 [FR-001, FR-002, FR-003, FR-006] Column profile check, input checks and the UUID v5 id — `rel/assessment-rules.ts` — Test: T018

## Phase 3: User Story 7 — every case is in the synthetic pack (P1; first, because every other story tests with it)

**Goal**: FR-025's cases and the relationship answer key, by script. **Independent test**: two builds are identical, the counts match and each case has an answer-key entry.

- [ ] T020 [US7] [FR-025, SC-008, SYN 9.4] **First generator task (TS-36, DEC-F025-10).** Failing test: from the pack, count the stakeholders needing attention at T under the default thresholds for the S&E Lead with both scopes. Expected exactly 4 (`ASM-ATRISK`, `ASM-STALE-61`, `ASM-STALE-74`, `ASM-DRAFT-ONLY`). **Run it first against the pack as it is, before any generator change**, and record how many earlier items already make stakeholders stale. If one or more do, stop with a G01 note for DEC-F025-10 — `tests/integration/relationship-attention-count.test.ts` — Test: this file
- [ ] T021 [US7] [FR-025, FR-027, FR-028, NFR-003, NFR-SEC-D07, SIM-DAT-01, SIM-DAT-03, SIM-DAT-05, SIM-DAT-06, SIM-DAT-08, SYN-CHK-02, SYN-CHK-08, SYN-CHK-11, SYN-CHK-15, SYN-CHK-16, SYN-SAF-01, SYN-SAF-06, SYN-SAF-08, SYN-SAF-09, SYN-SAF-10, SYN-SEED-01, SYN-SEED-04, SYN-TIM-01, SYN-PRN-07] Failing test (TS-34): exactly 600 assessments in the records seed (the 6 placeholders unchanged plus 594), all within 731 days before T; both scopes, all three sensitivity levels, people and organisations, four statuses, three sentiments and empty, every score 1 to 5; every named case of FR-025 items 2 to 9; steward assignments added; two builds identical; `npm run validate` and `npm run reconcile` pass (Local counts within 5%); every person from the cast, emails on the two simulation domains, every item marked simulated; agent-written text in the writing audit, screened, each generation logged; every earlier item unchanged (diff of earlier answer keys); the pack version is the next free minor version and every seed records it — `tests/integration/relationship-pack.test.ts` — Test: this file
- [ ] T022 [P] [US7] [FR-026, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06] Failing test (TS-35): every FR-025 case has an entry written before its item (generation-log order); the key validates against `contracts/relationship-answer-key.schema.json`; every case has the parts its type needs and none of those is empty ("Answer-key minimum" below); across the key, `priorityOrder` and `mapPoints` cover each filter kind (owner, role, organisation, relationship status) and each weights configuration, `heatCells` each role and owner filter, `needsAttention` each threshold configuration; nothing under `services/`, `mocks/` or `apps/` imports or loads the key. **Show it failing first on a key with one needed part emptied** (the test empties it in memory) and record that failure — `tests/integration/relationship-answer-key.test.ts`, `tests/security/relationship-answer-key-isolation.test.ts`, `specs/025-priority-relationship-status-and/contracts/relationship-answer-key.schema.json` — Test: these files; `npm test -- tests/contract/relationship-bff-contract.test.ts` stays green
- [ ] T023 [US7] [FR-025, FR-028, SYN-GEN-03, SYN-GEN-06, SIM-DAT-10] Write the generator configuration under WVR-002: assessment comments (professional, factual, about invented cast people only), the case plan (`ASM-COOLING` over at least five assessments Strong → Steady → Cooling with the change about 7 months before T; `ASM-ATRISK`, `ASM-STALE-60`, `ASM-STALE-61`, `ASM-STALE-74`, `ASM-DRAFT-ONLY`, `ASM-NEVER`, `ASM-TIE-A/B`, `ASM-SHARED-A/B`, the ownership cases, `ASM-RESTRICTED`, `ASM-CANARY`, `ASM-ORG-HIDDEN`, `ASM-HEAT-ALL`, `ASM-HEAT-ONE`, `ASM-RETRY`, `ASM-CONCURRENT`), the test weights and threshold configurations; reuse the F-005 assessment canary where it fits — `data/synthetic/config/relationship-plan.json`, `data/synthetic/plants/canary-phrases.json` — Test: T021
- [ ] T024 [US7] [FR-026, FR-027, SYN-KEY-04] Answer-key builder: expected results per case and seeded user (`data-model.md` §6), worked out from the plan file and not from the hub's code, so a hub defect cannot hide itself; every entry holds the parts of "Answer-key minimum" — `data/synthetic/relationship-answer-key.ts` — Test: T022
- [ ] T025 [US7] [FR-025, FR-028] Item generator for assessments (594), the steward assignments and the interactions and links the cases need, as `register-items.ts` does; every item from the cast — `data/synthetic/relationship-items.ts` — Test: T021
- [ ] T026 [US7] [FR-027, FR-028, NFR-003] Wire into the generator (answer key first, then items), seed derivation, writing audit and screening; bump the pack to the next free minor version; run `npm run generate`, `npm run validate`, `npm run reconcile`; count the seeded rows and note them. Update earlier count expectations only where the new rows change them, never weakening a check — `data/synthetic/generate-pack.ts`, `data/synthetic/config/pack.json`, `data/synthetic/seeds/`, `data/synthetic/answer-key/relationship-answer-key.json` — Test: T020 (now exactly 4), T021, T022 green; `npm test`

**Answer-key minimum** (T022, T024). A part that is needed holds at least one entry.

| Case (`caseId`) | Parts of `expected` that must not be empty |
|---|---|
| `ASM-COOLING` | `relationshipStatus`, `latestAssessmentId`, `historyIds`, `trend`, `assessmentAccess` (holder and non-holder) |
| `ASM-ATRISK`, `ASM-STALE-60`, `ASM-STALE-61`, `ASM-STALE-74`, `ASM-DRAFT-ONLY`, `ASM-NEVER` | `needsAttention` (default and each threshold configuration), `relationshipStatus`, `assessmentAccess` |
| `ASM-TIE-A/B`, `ASM-SHARED-A/B` and the weights configurations | `priorityOrder` (default and each weights configuration), `mapPoints` |
| `ASM-HEAT-ALL`, `ASM-HEAT-ONE`, `ASM-ORG-HIDDEN` | `heatCells` (each role and owner filter), `surfacesEmpty` |
| `ASM-OWN-PRIMARY`, `-SECONDARY`, `-STEWARD`, `-NONE`, `-NOPROFILE`, `-LOST` | `save` (saved, or refused with the reason), `historyIds` |
| `ASM-RESTRICTED`, `ASM-CANARY` | `surfacesEmpty`, `canaryVisible` |
| `ASM-RETRY`, `ASM-CONCURRENT` | `save`, `latestAssessmentId`, `assessmentsAfter` |
| validation inputs (0 and 6 for each score, off-scale values, empty required field, 4,001-character comment) | `save` naming each field or reason |
| refused settings (all weights 0, 11, -1, 0 days) | `save` naming the key |

**Checkpoint**: the pack and the key exist.

## Phase 4: Foundational — shared reads, door plumbing and cross-door tests (blocks the stories below)

- [ ] T027 [P] [FR-023, SC-009] Failing test (TS-02): each of the 13 operations answers (not a route-missing 404 or 501) through `startSystem()`; the door inventory lists exactly them under `/api/v1/relationships`; the contract is in `SERVED_CONTRACTS`; `/priority-map`, `/priority-map?view=map`, `/priority-map/heat-map` and `/priority-map/needs-attention` are served by the started web app; the "Priority map" navigation item is built — `tests/system/relationship-door-inventory.test.ts`, `tests/system/door-inventory.test.ts` — Test: this file; expected to fail until T083 (see "Dependencies and order")
- [ ] T028 [P] [FR-019, FR-023, FR-029, SC-006, IT-30, IT-115] Failing test (TS-03): the access probe's record-door list gains `relationship-assessments`, `relationship-priority`, `relationship-map`, `relationship-heat-map`, `relationship-heat-cell`, `relationship-needs-attention`, `relationship-settings`; run through `runProbeCli --record-doors` for each seeded user with targets that user may not open: every attempt refused or empty of them, exit 0 — `tests/system/access-probe-relationships.test.ts` — Test: this file
- [ ] T029 [P] [FR-019, SC-006, NFR-RF-01, BI-017, FS-ACC-03, FS-ACC-04, IT-30] Failing test (TS-04): sweep over every F-025 read door and `listStakeholders` for each seeded user: `ASM-CANARY` and the F-005 assessment canaries never reach a user outside their scope; a Network user's direct link to a Retail-facing stakeholder's assessments gets a 404 body byte-identical to a random id's; every `total`, count, point and cell counts visible records only; `ASM-RESTRICTED` is absent for users not cleared; `ASM-ORG-HIDDEN` gives no heat-map row; the surfaces are in `RELATIONSHIP_SURFACES` — `tests/security/relationship-ring-fence.test.ts` — Test: this file
- [ ] T030 [P] [FR-007, FR-015, FR-018, SC-006, FS-ACC-05] Failing test (TS-05): for each seeded user without the column profile, on every surface: `assessmentAccess: false`; no opinion value, no `total`, no position, no point, no cell; `maskedFields` names the opinion fields; needs-attention reasons are `no-contact` only in name order; `listStakeholders?relationshipStatus=` gives 400 naming it; the mock's request log shows no assessment read for that request — `tests/system/relationship-no-profile.test.ts` — Test: this file
- [ ] T031 [P] [FR-008, SC-006] Failing test (TS-06): each read that returns opinion fields writes exactly one F-006 access-log entry with caller, time, `fieldNames` and `recordCount` equal to what was returned and no value; a read of `ASM-RESTRICTED` logs user, time and record; with the log write failing the door answers 503 `log_unavailable` and returns no assessment content — `tests/system/relationship-access-log.test.ts` — Test: this file
- [ ] T032 [P] [FR-022, FR-023, IT-121] Failing test (TS-26 backend part): each of the 13 operations under each of the five fault modes: reads give 503 or 429 with `Retry-After` and never a partial reply; writes give 503, 429 or `outcome_unknown` and nothing is half written — `tests/system/relationship-faults.test.ts` — Test: this file
- [ ] T033 [P] [FR-007, FR-017, FR-018, FR-019] Failing test (TS-19): with a stub reader holding 1,001 assessments or people the views answer `complete: false`; assessments for a page of cards are read in `whereIn` batches of at most 100 ids; relationship status of many stakeholders gives the status of each latest assessment, `not-assessed` for none, and for a caller without the profile a masked value and no assessment read — `tests/unit/relationship-caps.test.ts`, `tests/unit/relationship-status.test.ts` — Test: these files
- [ ] T034 [P] [FR-008, FR-020, FS-SOC-05, Story 6 sc. 6] Failing test (TS-31, TS-38): no file under `services/bff/src/relationships/`, `services/bff/src/api/relationship-*.ts` or `apps/web/src/features/relationships/` names a role key (`se_lead`, `engager`, `relationship_owner` and the rest of `ROLE_RIGHTS`); during the system suite no backend log line, notification, feed item or access-log entry holds an answer-key assessment value or comment — `tests/security/relationship-no-role-names.test.ts`, `tests/security/relationship-no-values-logged.test.ts` — Test: these files
- [ ] T035 [FR-007, FR-019, NFR-001] Reads as the user: tables read with the caller's token, at most 1,000 rows per table (10 pages), `complete: false` beyond, `whereIn` batches of at most 100 ids, a second per-row access check, refused rows treated as missing — `rel/relationship-reads.ts` — Test: T033
- [ ] T036 [FR-006, FR-007, FR-017, FR-018] Relationship status of one or many stakeholders from the latest assessment; `not-assessed`; masked and no assessment read for a caller without the profile — `rel/relationship-status.ts` — Test: T033
- [ ] T037 [FR-019, FR-023, FR-008] Door plumbing: one 404 body for hidden and missing, F-006 decision on every door, the opinion-read logging step (fail closed `log_unavailable`), problem mapping, `BUILT_RELATIONSHIP_DOORS`, the 13 routes in the server table, the contract in `SERVED_CONTRACTS`, the read-door ids in `DoorRegistry` — `services/bff/src/server.ts`, `api/relationship-doors.ts`, `api/relationship-write-doors.ts`, `api/relationship-settings-doors.ts`, `scripts/local-system/served-contracts.ts`, `mocks/ring-fence-probe/door-registry.ts` — Test: T028, T031 for the doors built so far
- [ ] T038 [FR-024, FR-012] CR-F025-05: navigation item `priority-map` becomes built, one value — `packages/navigation-catalogue/navigation-catalogue.ts` — Test: the navigation part of T027

## Phase 5: User Story 1 — record an assessment (P1)

**Goal**: a relationship owner saves a new assessment; nothing earlier changes. **Independent test**: for each seeded user of the key's ownership and validation cases, save and compare the outcome and the history.

- [ ] T039 [P] [US1] [FR-001, FR-003, FS-PRI-01, SC-001, Story 1 sc. 1, 6, 7] Failing test (TS-07): `recordAssessment` for `ASM-OWN-PRIMARY` and `ASM-OWN-SECONDARY` holding the profile gives 201 with `assessedBy` the caller and `assessedOn` within the request's time, and the earlier assessments reread unchanged (same versions); `ASM-OWN-STEWARD`, `ASM-OWN-NONE` (an S&E Lead, an Executive), `ASM-OWN-NOPROFILE` and `ASM-OWN-LOST` give 403 `assessment_not_allowed` with byte-identical bodies and nothing saved; `ASM-OWN-LOST`'s earlier assessment still names that user as "assessed by" — `tests/system/relationship-record.test.ts` — Test: this file
- [ ] T040 [P] [US1] [FR-004, BRU-010, SC-001, Story 1 sc. 4] Failing test (TS-08): `refuseAssessmentChange` and `refuseAssessmentDelete` by every persona give 403 `assessments_are_kept` after the stakeholder is found (hidden gives 404); F-013's generic record doors refuse the assessment table; every assessment's version is unchanged after the run — `tests/system/relationship-refusals.test.ts` — Test: this file
- [ ] T041 [P] [US1] [FR-002, NFR-DAT-06, SC-001, Story 1 sc. 3] Failing test (TS-09): the key's validation inputs: 0 and 6 for each score give 400 `out_of_range` naming the score; unknown status and sentiment `not_on_scale`; each required field missing `required`; a 4,001-character comment `too_long` naming `comment`; a body naming a field that is not settable gives `not_settable` naming it; an archived stakeholder gives `stakeholder_archived`; empty sentiment and comment give 201; after every refusal the assessment count is unchanged — `tests/system/relationship-validation.test.ts` — Test: this file
- [ ] T042 [P] [US1] [FR-006, SC-001, Story 1 sc. 5] Failing test (TS-10): `ASM-RETRY`: the same `Idempotency-Key` twice gives one assessment, the second reply after a fresh access decision; the same request after a backend restart (kept replies lost) still gives one (read back by the UUID v5 id); a repeat by a user whose ownership has since ended is refused and logged; `ASM-CONCURRENT`: two owners saving at once give two assessments and the latest is the one the key names — `tests/system/relationship-retry.test.ts` — Test: this file
- [ ] T043 [P] [US1] [FR-005, FR-022, BRU-014, NFR-UX-10, Story 1 sc. 2, 8] Failing test (TS-21 form part, TS-26 browser part): the form shows the reminder M-01 at the top; each field error shows its M-03 message naming the field and keeps every entry; a refusal shows M-02; under throttled, down, slow and `outcome_unknown` the form shows F-013's words and keeps every entry; one column under 768 px; status and sentiment each as choices with icon and word — `tests/e2e/relationship-form.spec.ts` — Test: this file
- [ ] T044 [US1] [FR-001, FR-002, FR-003, FR-006, FS-PRI-01] `recordAssessment`: read the stakeholder as the user (hidden gives 404), F-006 `create` with the current owners read as the user, the column profile check, input checks, change logged before the store call, `Idempotency-Key` decided again before any kept reply, `assessedBy` and `assessedOn` set by the backend, id UUID v5 — `api/relationship-write-doors.ts` — Test: T039, T041, T042
- [ ] T045 [US1] [FR-004] The two refusal doors, `refuseAssessmentChange` and `refuseAssessmentDelete`, after the stakeholder is found — `api/relationship-write-doors.ts` — Test: T040
- [ ] T046 [US1] [FR-001, FR-005, FR-022, BRU-014] Assessment form dialog and the client call; one column under 768 px; reminder M-01; entries kept on every failure — `web/AssessmentForm.tsx`, `web/relationship-client.ts`, `web/relationship-messages.ts` — Test: T043

## Phase 6: User Story 2 — relationship status and how it has moved (P1)

**Goal**: pill, latest assessment, history, trend, list chip and filter. **Independent test**: compare each key stakeholder's page parts and the stakeholder list with the key.

- [ ] T047 [P] [US2] [FR-006, FR-017, FS-PRI-06, FS-REG-09, SC-005, Story 2 sc. 2, 3, 4, 5] Failing test (TS-11): `getStakeholderAssessments` for each key stakeholder and holder: `relationshipStatus`, `latest.id`, `history` ids in order, `trend` and `canRecord` equal the key; `not-assessed` for none; `ASM-COOLING`'s trend is Strong, Steady, Cooling in date order with the change about 7 months before T; equal `assessedOn` orders by `createdOn`; `historyComplete: false` beyond 200 — `tests/system/relationship-page-reads.test.ts` — Test: this file
- [ ] T048 [P] [US2] [FR-018, FS-REG-01, Story 2 sc. 6] Failing test (TS-20 backend): `listStakeholders` for each seeded user: each card's `relationshipStatus` equals the key (holders) or is null and masked (non-holders); the `relationshipStatus` filter for each value lists exactly the key's ids for holders and gives 400 for non-holders; hidden or unknown ids never change a status; status of many stakeholders read in `whereIn` batches — `tests/system/relationship-stakeholder-list.test.ts` — Test: this file
- [ ] T049 [P] [US2] [FR-020, FR-024, FR-013, SC-010] Failing test (TS-30 part, TS-22 part): `RELATIONSHIP_STATUS_TONES` maps strong → good, steady → steady, cooling → cooling, at-risk → risk; the pill and chip render icon and word for each status, "Not assessed" and "Hidden" (lock icon) in the neutral card colour; no colour literal — `tests/unit/relationship-status-tones.test.ts` — Test: this file
- [ ] T050 [P] [US2] [FR-005, FR-017, FR-018, SC-005, Story 2 sc. 1 to 7] Failing test (TS-17, TS-20 browser, TS-21): for the key's stakeholders: the pill reads "Owner-assessed: <status>" with an icon; an organisation's header facts include relationship status and no "Priority"; "Latest assessment" and "Assessment history" equal the key; the trend shows each point's word and its table; a one-assessment stakeholder shows its point and M-08; "Record an assessment" shows only when `canRecord`; the list chip shows icon and word and the status filter is offered only to holders; the register page shows the key's order unchanged — `tests/e2e/relationship-page.spec.ts`, `tests/e2e/relationship-register.spec.ts` — Test: these files
- [ ] T051 [US2] [FR-006, FR-017, FR-007, FR-008] `getStakeholderAssessments`: latest, history (cap 200), trend, `canRecord`, `assessmentAccess`, `maskedFields`; one opinion-read log entry for the request — `api/relationship-doors.ts` — Test: T047
- [ ] T052 [US2] [FR-018] CR-F025-03 part A: the stakeholder list's `relationshipStatus` on each card and as a filter, through `relationship-status.ts`; 400 for non-holders — `services/bff/src/api/register-doors.ts`, `services/bff/src/register/stakeholder-cards.ts` — Test: T048; F-014 suites stay green
- [ ] T053 [US2] [FR-020, FR-024] CR-F025-06 part B: `RELATIONSHIP_STATUS_TONES` beside `PERSON_STATUS_TONES` — `shared/components/status-tones.ts` — Test: T049
- [ ] T054 [US2] [FR-017, FR-020, FR-024, NFR-002, FS-PRI-06] Page parts: pill, latest assessment, history, trend (F-013 `TrendChart` with its table); masked and not-assessed states with M-05, M-06, M-08, M-13 — `web/RelationshipStatusPill.tsx`, `web/LatestAssessment.tsx`, `web/AssessmentHistory.tsx`, `web/RelationshipTrend.tsx` — Test: T050
- [ ] T055 [US2] [FR-017, FR-018] CR-F025-03 part B: place the pill on the roles line, the organisation header fact, the Summary-tab sections and the list chip and filter in F-014's pages; change F-014's two tests that assert "no assessment section" (`register-person-page.test.ts` line 57 and `register-list-and-pages.spec.ts` line 109) to assert that section for a holder and its absence for a non-holder; register the page parts in `relationship-registrations.tsx` — `shared/records/record-page-slots.ts`, `apps/web/src/features/register/PersonRecordPage.tsx`, `apps/web/src/features/register/OrganisationRecordPage.tsx`, `apps/web/src/features/register/RegisterBadges.tsx`, `apps/web/src/features/register/StakeholderCards.tsx`, `web/relationship-registrations.tsx`, `tests/system/register-person-page.test.ts`, `tests/e2e/register-list-and-pages.spec.ts` — Test: T050; F-014 suites stay green

## Phase 7: User Story 6 — opinion stays with the people allowed to see it (P1)

**Goal**: no opinion value, count, order or placement reaches a user who may not have it, on any surface. The backend half is built in Phases 4 to 6; this phase proves it across the doors built so far and finishes the browser half.

- [ ] T056 [P] [US6] [FR-007, FR-019, SC-006, Story 6 sc. 1, 2] Failing test (TS-05 browser): for each seeded user without the profile, Playwright network capture on every F-025 screen: no response body holds an answer-key assessment value or comment; "Hidden" with a lock icon, M-06 and M-07 show; the stakeholder list offers no status filter; a Network user's direct link to a Retail-facing stakeholder shows the same message as a record that does not exist — `tests/e2e/relationship-masked.spec.ts` — Test: this file
- [ ] T057 [US6] [FR-007, FR-008, FR-019, SC-006] Make the cross-door tests green for the doors built so far: run T028 to T031, T034; fix the doors; confirm one access-log entry per opinion-returning request and none for a non-holder's request; add each built surface to `RELATIONSHIP_SURFACES` and the app canary sweep, with the check that proves it — `api/relationship-doors.ts`, `rel/relationship-reads.ts`, `tests/security/ring-fencing-surfaces.ts` — Test: `npm test -- tests/system/access-probe-relationships.test.ts tests/security/relationship-ring-fence.test.ts tests/system/relationship-no-profile.test.ts tests/system/relationship-access-log.test.ts tests/security/relationship-no-values-logged.test.ts`
- [ ] T058 [US6] [FR-007, FR-020, FR-022] Masked states in the web: one rendering of "Hidden" with lock, M-06 and M-07 shared by every F-025 screen; nothing derived from an assessment shown to a non-holder — `web/RelationshipStatusPill.tsx`, `web/relationship-client.ts`, `web/relationship-messages.ts` — Test: T056

## Phase 8: User Story 3 — who matters most: the priority list and the map (P1)

**Goal**: ranked list and power-against-interest map, weights changed by the hub administrator. **Independent test**: compare order, points and sizes with the key under the default weights and each test configuration; change the weights and compare again.

- [ ] T059 [P] [US3] [FR-009, FR-011, FS-PRI-02, SC-002] Failing test (TS-18 part): the integer weighted sum orders the same as the weighted average (FR-009) for every weights configuration of the key; one non-zero weight orders by that score alone; ties break by name then id; positions run 1, 2, 3 with no gap; no score is returned — `tests/unit/relationship-priority-order.test.ts` — Test: this file
- [ ] T060 [P] [US3] [FR-012, SC-002] Failing test (TS-14 unit part): points are placed by power and interest of the latest assessment; two stakeholders at the same power and interest share one point whose count is 2; the point's size step is the highest urgency among its members; a point lists at most 20 members and the rest through the filtered list — `tests/unit/relationship-map-points.test.ts` — Test: this file
- [ ] T061 [P] [US3] [FR-009, FR-011, FR-020, FS-PRI-03, FS-DM-05, SC-002, Story 3 sc. 1, 2, 7] Failing test (TS-13): `listPriority` for each holder, each key filter (owner, role, organisation, relationship status) and each accepted weights configuration: ids in order and `position`s equal the key; `ASM-TIE-A/B` in name order; `total` equals the rows listed; archived stakeholders absent; JSON scan of every F-025 reply finds none of `priorityScore`, `score`, `rating`, `tier`, `grade` — `tests/system/relationship-priority.test.ts` — Test: this file
- [ ] T062 [P] [US3] [FR-012, FS-PRI-03, SC-002, Story 3 sc. 4, 5] Failing test (TS-14): `getPriorityMap` per holder and filter: points (power, interest, `urgencyStep`, count) equal the key; `ASM-SHARED-A/B` share one point with count 2; a point over 20 members holds 20 and the list filtered by its power and interest lists all of them; `total` equals stakeholders placed — `tests/system/relationship-map.test.ts` — Test: this file
- [ ] T063 [P] [US3] [FR-010, FR-021, FS-ADM-01, SC-002, Story 3 sc. 3, 9] Failing test (TS-12, TS-28 door part): the hub administrator applies `reversing` and the next `listPriority` follows the key with no restart; `all-zero`, `eleven`, `minus-one` give 400 `weights_invalid` naming the key and the earlier weights stay; every other persona gets 403 and the setting is unchanged; a stale `If-Match` gives 412; with the row removed (mock test control) `getRelationshipSettings` gives null and the views give `settingsReady: false` with no rows; `changeAttentionStatuses` and `changeStaleDays` accept `cooling-added` and `thirty-days` and refuse `zero-days` (`days_invalid`) and an empty statuses list (`statuses_invalid`) — `tests/system/relationship-settings.test.ts` — Test: this file
- [ ] T064 [P] [US3] [FR-011, FR-012, FR-020, NFR-002, NFR-UX-04, NFR-UX-05, Story 3 sc. 5, 6] Failing test (TS-24 map, TS-22): the list shows position, name with type, organisation, status with icon and word, primary owner and date, and no number beside a person except the four scores in their four allowed places; every map point is reachable by arrow keys with visible focus and Enter opens the stakeholder or the shared point's list; the "Show as a table" twin holds the same content and sorts by each column; dates read "27 Nov 2026"; the words "scope" and "rating" are absent; M-07, M-09, M-10 and M-12 show in their states — `tests/e2e/relationship-priority.spec.ts` — Test: this file
- [ ] T065 [US3] [FR-009, FR-011, FS-PRI-02] Priority order: integer weighted sum, ties, positions — `rel/priority-order.ts` — Test: T059
- [ ] T066 [US3] [FR-012] Map points, urgency steps, shared points — `rel/map-points.ts` — Test: T060
- [ ] T067 [US3] [FR-009, FR-011, FR-012, FR-019, FS-PRI-03, FS-DM-05] `listPriority` and `getPriorityMap`: filters over rows read as the user, role filter through F-014 `peopleSeenInRole`, owner filter through `currentAssignments`, `assessmentAccess: false` for non-holders, settings missing gives `settingsReady: false` — `api/relationship-doors.ts`, `rel/relationship-reads.ts` — Test: T061, T062
- [ ] T068 [US3] [FR-010, FR-021, FS-ADM-01] `getRelationshipSettings`, `changePriorityWeights`, `changeAttentionStatuses`, `changeStaleDays` through `setting-change.ts` — `api/relationship-settings-doors.ts` — Test: T063
- [ ] T069 [US3] [FR-011, FR-020, FR-024, NFR-002] Priority page with the three view tabs (List, Map, Heat map) and a "Needs attention" link; the list with filters (F-014 `OwnerPicker`), counts in the heading; registration of `/priority-map` — `web/PriorityPage.tsx`, `web/PriorityList.tsx`, `web/relationship-registrations.tsx` — Test: T064 (list part). Needs T004
- [ ] T070 [US3] [FR-012, FR-020, FR-024, NFR-002] The map as inline SVG buttons sized by `urgencyStep`, legend in words, status marker with icon and word, shared point panel, and the table twin (first under 768 px) — `web/PriorityMap.tsx`, `web/PriorityMapTable.tsx` — Test: T064 (map part). Needs T004

## Phase 9: User Story 4 — the heat map (P2)

**Goal**: organisations by relationship status, each cell a count of people. **Independent test**: compare each cell and the people behind it with the key for each role and owner filter.

- [ ] T071 [P] [US4] [FR-013, SC-003] Failing test (TS-15 unit part): one row per organisation with at least one person the user may open; five columns; each person counted in their current organisation only; an organisation's own assessment is not counted; a person with no assessment falls in Not assessed; colour is the column's status tone for a count of 1 or more and the neutral card colour for none and for every Not assessed cell — `tests/unit/relationship-heat-map.test.ts` — Test: this file
- [ ] T072 [P] [US4] [FR-013, FR-019, FS-PRI-04, FS-REG-04, FS-DM-05, SC-003, Story 4 sc. 1 to 4] Failing test (TS-15): `getHeatMap` per holder and each role and owner filter of the key: every row and cell count equals the key; `ASM-HEAT-ALL` has people in every column, Not assessed included; `ASM-HEAT-ONE` in one column only; a person who moved is counted in their current organisation; `listHeatMapCell` lists exactly the key's people and its `total` equals the cell count; `ASM-ORG-HIDDEN` gives no row — `tests/system/relationship-heat-map.test.ts` — Test: this file
- [ ] T073 [P] [US4] [FR-013, NFR-002, NFR-UX-03, NFR-UX-04, NFR-UX-05, Story 4 sc. 4] Failing test (TS-24 heat map, TS-29): every cell, an empty one too, is reachable by arrow keys and Enter lists its people, each a link; counts read in words ("1 person", "3 people", "No people"); the table twin holds the same content; text on every coloured cell, status pill and map marker is at least 4.5:1 (3:1 for large text and parts) in the light, dark and contrast themes — `tests/e2e/relationship-heat-map.spec.ts` — Test: this file
- [ ] T074 [US4] [FR-013, FS-PRI-04] Rows and cells over people the user may open — `rel/heat-map.ts` — Test: T071
- [ ] T075 [US4] [FR-013, FR-019] `getHeatMap` and `listHeatMapCell` — `api/relationship-doors.ts` — Test: T072
- [ ] T076 [US4] [FR-013, FR-020, FR-024, NFR-002] Heat map page, grid and table twin; cell panel as a `DetailPanel`; status tones for colour — `web/HeatMapPage.tsx`, `web/HeatMapGrid.tsx`, `web/HeatMapTable.tsx`, `web/relationship-registrations.tsx` — Test: T073. Needs T004

## Phase 10: User Story 5 — who needs attention (P2)

**Goal**: At risk stakeholders and stale stakeholders on a list and on Home. **Independent test**: compare the list and the Home row for each seeded user with the key under the default thresholds and each test configuration.

- [ ] T077 [P] [US5] [FR-014, FS-INT-06, SC-004] Failing test (TS-18 part): days are counted in Canberra time across the daylight-saving change; 60 days is not flagged and 61 is; a draft interaction does not count; a stakeholder never contacted is not flagged for the no-contact reason; an organisation's last contact is the latest of its people the user may open; a holder gets both reasons, a non-holder only `no-contact` — `tests/unit/relationship-needs-attention.test.ts` — Test: this file
- [ ] T078 [P] [US5] [FR-014, FR-015, FS-PRI-05, SC-004, Story 5 sc. 1 to 3, 5] Failing test (TS-16): `listNeedsAttention` per seeded user and each accepted threshold configuration equals the key (ids, order, `owned`, reasons, days); `ASM-STALE-60` not listed, `ASM-STALE-61` listed; `ASM-DRAFT-ONLY` listed (the draft does not count); `ASM-NEVER` not listed; owned first, then name, then id, never by status — `tests/system/relationship-needs-attention.test.ts` — Test: this file
- [ ] T079 [P] [US5] [FR-016, FR-020, FR-041, FR-055, SC-004, Story 5 sc. 4] Failing test (TS-23): Home's "Needs your attention" row for each seeded user equals the first 5 of the key's list (owned first) with reason words and links; "See all" opens the full list; a user with none sees F-051's empty state and no number; the full list shows M-11 when empty and M-12 when a setting is missing — `tests/unit/relationship-home-row.test.ts`, `tests/e2e/relationship-needs-attention.spec.ts` — Test: these files
- [ ] T080 [US5] [FR-014, FS-PRI-05] Reasons, Canberra days, owned first — `rel/needs-attention.ts` — Test: T077
- [ ] T081 [US5] [FR-014, FR-015, FR-019] `listNeedsAttention` — `api/relationship-doors.ts` — Test: T078
- [ ] T082 [US5] [FR-016, FR-041, FR-055] CR-F025-04: reason words on a Home item — `shared/records/home-card-registry.ts`, `apps/web/src/features/shell/HomeRowCards.tsx`, `apps/web/src/features/shell/HomeBoard.tsx` — Test: T079 (Home part); F-051 suites stay green. If those two shell paths differ in this checkout, use the real paths and note them
- [ ] T083 [US5] [FR-015, FR-016, FR-024] Needs-attention page and the Home row registration through `registerHomeCard` — `web/NeedsAttentionPage.tsx`, `web/use-needs-attention-row.tsx`, `web/relationship-registrations.tsx` — Test: T079

## Phase 11: Polish and closing

- [ ] T084 [FR-023, FR-024, SC-009] Run the cross-door tests of Phase 4 end to end: every door answers, the four paths are served by the started web app and the navigation item is built (T027), then the probe, sweep, no-profile, access-log, fault and no-value tests (T028 to T034). Fix any failure in the door or screen that causes it, never in the test — `tests/system/relationship-door-inventory.test.ts`, `tests/system/door-inventory.test.ts` — Test: `npm test -- tests/system/relationship-door-inventory.test.ts tests/system/door-inventory.test.ts tests/system/access-probe-relationships.test.ts tests/security/relationship-ring-fence.test.ts tests/system/relationship-no-profile.test.ts tests/system/relationship-access-log.test.ts tests/system/relationship-faults.test.ts tests/security/relationship-no-role-names.test.ts tests/security/relationship-no-values-logged.test.ts` (all green here)
- [ ] T085 [P] [NFR-002, NFR-UX-01, NFR-UX-06, SC-010] Failing test (TS-25): axe (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) on every F-025 screen and the form at 1280, 1024 and 375 px gives 0 violations; forms are one column under 768 px; the map and heat map show their tables first under 768 px — `tests/e2e/relationship-a11y.spec.ts` — Test: this file
- [ ] T086 [NFR-002, SC-010] Fix what T085 and T073 find in the F-025 web parts — `apps/web/src/features/relationships/` — Test: T085, T073
- [ ] T087 [P] [FR-024, NFR-UX-07, SC-010] Failing test (TS-30): F-050's no-literal lint over `apps/web/src/features/relationships/**` gives 0 findings; screens render the shared parts named in UI-01 and no F-025 rule targets a shared part's class; status colours come from `RELATIONSHIP_STATUS_TONES` only; the screenshot spec writes the G5 set (each F-025 screen light; map and heat map also dark and contrast; each UI-05 state) at 1440 × 900 and 390 × 844 — `tests/unit/relationship-no-literals.test.ts`, `tests/e2e/relationship-screenshots.spec.ts` — Test: these files
- [ ] T088 [FR-024, SC-010] Browser review: open each screenshot and the running system (`npm run start:local`), compare with `design/design-system.md` and `contracts/relationship-screens-ui.md`, fix what does not match, recapture, list each difference and its fix — `specs/025-priority-relationship-status-and/evidence/defects.md`, `apps/web/src/features/relationships/` — Test: T064, T073, T085 stay green
- [ ] T089 [P] [FR-023, NFR-INT-11, OI-F025-02, OI-F025-03] Sandbox hand-off for a person: run `record-store-f025.contract.test.ts` and `record-store-f025-history.test.ts` in sandbox mode; check that the store role gives create and read only on `srih_assessment`, create only for owners, and column security on the eight opinion columns; each with the command and the expected result. The agent runs none of it — `specs/025-priority-relationship-status-and/sandbox-handoff.md` — Test: lists command and expected result for each
- [ ] T090 [P] [NFR-001, NFR-PERF-02, SC-007] Failing test (TS-33): store calls per door within the budgets of `nfr-verification-plan.md` (counted in the system suite); the quick load of each of the priority list, map, heat map, needs-attention list and one person page is within 3 seconds; a planted 10-second store delay fails the check — `tests/system/relationship-budgets.test.ts`, `tests/performance/relationship-pages.perf.ts` — Test: `npm test -- tests/system/relationship-budgets.test.ts`, `npm run test:perf:relationships`
- [ ] T091 [P] [NFR-003, FR-023, NFR-INT-09, NFR-INT-10] Offline run of the F-025 suites (TS-37), as `risk-offline.test.ts` does; first shown to fail on a planted outside call — `tests/integration/relationship-offline.test.ts` — Test: this file
- [ ] T092 [P] [FR-021, FR-023] Run book (request id in backend logs, access log of opinion reads and refusals, store change history, no new metric or alert and why) and rollback exactly as `plan.md` states, including that a person decides first whether F-006's earlier rights on assessments may return, and that F-027, F-030 and F-034 are reverted first if merged — `docs/runbook-f025.md` — Test: rollback steps match `plan.md` "Cost, run and support impact"
- [ ] T093 [P] [FS-RPT-01, FS-R2-09, FS-R2-11, NFR-PERF-01, NFR-PRV-01, NFR-PRV-05] Release notes draft, naming what is not built and who carries it (dashboard area: F-027; admin screens: F-034; briefing: F-030; digest: F-031; load data and privacy review: F-036; AI health score: Release 2; NFR-PRV-05: P-02 open) — `docs/release-notes/F-025.md` — Test: each listed ID has a carrier
- [ ] T094 [P] [FR-023, FR-024] Bring documents to as-built: `docs/architecture/architecture.md` §19 (components, trust boundaries, flows, the six text sequences with failure paths), `connector-impact.md`, `quickstart.md`, `contracts/relationship-screens-ui.md`; ADR and decision statuses are left for people; `spec.md` is not edited — `docs/architecture/architecture.md`, `specs/025-priority-relationship-status-and/connector-impact.md`, `specs/025-priority-relationship-status-and/quickstart.md`, `specs/025-priority-relationship-status-and/contracts/relationship-screens-ui.md` — Test: each sequence in §19 matches a passing system test
- [ ] T095 [NFR-001, NFR-002, NFR-003, NFR-UX-09, NFR-DAT-01] NFR verification per D05: run each method of `nfr-verification-plan.md`, record **Observed** results; the 95% speed measure is recorded as deferred, not passed (WVR-PERF-01) — `specs/025-priority-relationship-status-and/implementation-notes.md` — Test: `npm run test:perf:relationships`, `npm run test:e2e -- relationship-` (the full browser suites run once, in the G5 round)
- [ ] T096 [FR-007, FR-008, FR-019, NFR-RF-01, NFR-PRV-04] Security scan and threat-model check: each of T-01 to T-18 and the five privacy flows has its test passing or its residual named (store roles and column security proved on the mock only; a direct store write outside the door; column-profile holders a placeholder); scans for secrets, direct calls and Graph scopes (none used); residency: no new component or region; infrastructure code: none — `specs/025-priority-relationship-status-and/implementation-notes.md` — Test: `npx vitest run tests/security`, `npx vitest run tests/security/foundation-scan.test.ts`, `gitleaks detect --source . --config .gitleaks.toml --no-banner`
- [ ] T097 [FR-025, SIM-CON-08] "How to read this change" note for each pull request; plan documents updated (T001, T094); items for the G5 pack: the screens, the E09 writing-audit check (OI-F025-05), DEC-F025-10's outcome, P8 and OI-F025-01 still open, OI-F025-04, the proposed glossary terms (OI-F025-07); then final checks: build, test, lint, type check, scan, door inventory, access probe and traceability. Report any ID with no test as a gap — `specs/025-priority-relationship-status-and/implementation-notes.md` — Test: `npm run build && npm run lint && npm run type-check && npm test`; `npm test -- tests/system/door-inventory.test.ts tests/system/relationship-door-inventory.test.ts tests/system/access-probe-relationships.test.ts`; `python3 governance/scripts/check_traceability.py --feature 025 --stage implement`

## Dependencies and order

Phases run in the order written: 1 → 2 → 3 (US7) → 4 → 5 (US1) → 6 (US2) → 7 (US6) → 8 (US3) → 9 (US4) → 10 (US5) → 11.

- The pack (Phase 3) needs the access rule and mock rule (T008, T009) only for the ownership and refusal outcomes; the generator itself does not call the hub.
- **T020 comes before every other generator task** and may stop the feature (DEC-F025-10).
- **T004 comes before T069, T070 and T076** and depends on the owner's acceptance of CR-F025-06 (OI-F025-04).
- US1 comes first among the screens: it builds the form that the person page of US2 opens.
- US2 builds the shared pill and the page parts that US3 to US5 reuse.
- US3's settings doors (T068) are read by US5; build them before T080.
- The cross-door tests of Phase 4 (T027 to T034) are written once and become fully green at T084. Until then, report a failure as expected where its door is not yet built. T057 runs them for the doors built by the end of Phase 6.
- T082 (F-051 reason words) comes before T083.

## Parallel examples

Task numbers below match the list above.

| Phase | Can run together |
|---|---|
| 2 Foundational | T005, T006, T007; T010, T012, T014, T016, T018 (five tests, each before its own build task) |
| 3 US7 | T021 with T022 |
| 4 Cross-door tests | T027 to T034 |
| 5 US1 | T039, T040, T041, T042, T043 |
| 6 US2 | T047, T048, T049, T050 |
| 8 US3 | T059 to T064 |
| 9 US4 | T071, T072, T073 |
| 10 US5 | T077, T078, T079 |
| 11 Closing | T085 with T087; T089, T090, T091, T092, T093, T094 |

## Implementation strategy

**MVP**: Phases 1 to 8 — the pack, recording an assessment, status on the pages and list, opinion access, and the priority list and map (Stories 7, 1, 2, 6, 3, all P1). Then Story 4 (heat map) and Story 5 (needs attention), then closing. One pull request per feature; one commit per task.

## Required task types

| Type | Tasks |
|---|---|
| Contract files and contract tests | T001, T006, T007 |
| Unit tests, then code | T005 → T008; T012 → T013; T014 → T015; T016 → T017; T018 → T019; T033 → T035, T036; T049 → T053; T059 → T065; T060 → T066; T071 → T074; T077 → T080 |
| Access tests: grant and refusal; ring-fencing pack | T005, T008, T028, T029, T030, T039, T040, T056, T057, T072 |
| Mock service and seed before connector | T006 → T009 (RS-22); seed T020 to T026. No new backend, so no new connector or mock service |
| Connector work in simulated mode (specification, contract tests, five fault modes, data class filter) | T006, T032, T094 (`connector-impact.md`) |
| Sandbox note for a person | T089 |
| Accessibility | T043, T064, T073, T085, T086 |
| Observability | T031, T092 (no new metric or alert: no new component; F-006, F-008 and F-011 own them) |
| Security and scans | T029, T034, T096 |
| Residency | T096 (no new component or region) |
| Performance | T090, T095 |
| Infrastructure code | Not applicable: no new resource (`cost-model.md`) |
| Documents and diagrams | T004, T094; ADRs are already written and their status is left for people |
| Closing tasks | NFR verification T095; security T096; run book and rollback T092; release notes T093; how to read T097 |

## Coverage

Test tasks are those starting "Failing test" (or, for T091, shown failing on a planted call). A build task is any other task that names the ID. Source IDs (`SIM-…`, `SYN-…`, `IT-…`, `FS-…`) are carried on the tasks that name them.

| Requirement | Test tasks | Build tasks |
|---|---|---|
| FR-001 | T005, T018, T039 | T008, T019, T044, T046 |
| FR-002 | T018, T041 | T019, T044 |
| FR-003 | T005, T006, T018, T039 | T008, T019, T044 |
| FR-004 | T005, T006, T040 | T008, T009, T045 |
| FR-005 | T043, T050 | T046 |
| FR-006 | T016, T018, T042, T047 | T017, T019, T036, T044, T051 |
| FR-007 | T030, T033, T056 | T035, T036, T051, T057, T058 |
| FR-008 | T031, T034 | T037, T051, T057, T096 |
| FR-009 | T059, T061 | T065, T067 |
| FR-010 | T010, T014, T063 | T011, T015, T068 |
| FR-011 | T059, T061, T064 | T065, T067, T069 |
| FR-012 | T060, T062, T064 | T038, T066, T067, T070 |
| FR-013 | T049, T071, T072, T073 | T074, T075, T076 |
| FR-014 | T010, T014, T077, T078 | T011, T015, T080, T081 |
| FR-015 | T030, T078 | T081, T083 |
| FR-016 | T079 | T082, T083 |
| FR-017 | T033, T047, T050 | T036, T051, T054, T055 |
| FR-018 | T030, T033, T048, T050 | T036, T052, T055 |
| FR-019 | T028, T029, T033, T056, T072 | T008, T035, T037, T057, T067, T075, T081, T096 |
| FR-020 | T034, T049, T061, T064 | T053, T054, T058, T069, T070, T076 |
| FR-021 | T007, T010, T063 | T011, T068, T092 |
| FR-022 | T012, T032, T043 | T013, T046, T058 |
| FR-023 | T001, T006, T027, T032 | T003, T009, T037, T084, T089, T091, T092, T094 |
| FR-024 | T049, T087 | T004, T038, T053, T054, T069, T070, T076, T083, T088, T094 |
| FR-025 | T020, T021 | T023, T025, T026, T097 |
| FR-026 | T022 | T024 |
| FR-027 | T021, T022 | T002, T024, T026 |
| FR-028 | T021 | T023, T025, T026 |
| NFR-001 | T090 | T003, T035, T095 |
| NFR-002 | T064, T073, T085 | T054, T069, T070, T076, T086, T095 |
| NFR-003 | T021, T091 | T001, T002, T026, T095 |

Success criteria: SC-001 T005, T012, T018, T039 to T042 · SC-002 T014, T059 to T064 · SC-003 T071, T072 · SC-004 T077 to T079 · SC-005 T016, T047, T050 · SC-006 T028 to T031, T056 · SC-007 T090 · SC-008 T020 to T022 · SC-009 T001, T027, T084 · SC-010 T049, T085, T087, T088.

Not covered by a task, with the reason: **NFR-PERF-01** (200 users) is F-036's (T093 names it); **NFR-PRV-01** and **NFR-PRV-05** are not built here (T093; P-02 open); **FS-R2-09** is Release 2.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/025-priority-relationship-status-and/plan.md` | G3-approved | `e983596a04c1` |
| `specs/025-priority-relationship-status-and/spec.md` | G2-approved | `917e7f28ce77` |
| `specs/025-priority-relationship-status-and/data-model.md` | G3-approved | `80ba2beb35b1` |
| `specs/025-priority-relationship-status-and/research.md` | G3-approved | `35326336b120` |
| `specs/025-priority-relationship-status-and/quickstart.md` | G3-approved | `9f7a6b5a9e44` |
| `specs/025-priority-relationship-status-and/threat-model.md` | G3-approved | `b101ff75bd3c` |
| `specs/025-priority-relationship-status-and/contracts/relationship-bff.openapi.yaml` | G3-approved | `d431679f0e6a` |
| `specs/025-priority-relationship-status-and/contracts/relationship-screens-ui.md` | G3-approved | `fa03a43744bc` |
| `specs/025-priority-relationship-status-and/contracts/relationship-settings.schema.json` | G3-approved | `44069e61ea6e` |
| `specs/025-priority-relationship-status-and/contracts/relationship-answer-key.schema.json` | G3-approved | `ffed85e3fda9` |
| `specs/025-priority-relationship-status-and/test-strategy.md` | on this branch | `3d79d5e288ab` |
| `specs/025-priority-relationship-status-and/nfr-verification-plan.md` | on this branch | `529e84a37039` |
| `specs/025-priority-relationship-status-and/connector-impact.md` | on this branch | `a8bd97182c6a` |
| `specs/025-priority-relationship-status-and/architecture/CR-F025-01 … CR-F025-07` | proposed, accepted for build at G3 | not computed (seven files) |
| `governance/approvals/025-priority-relationship-status-and/G3.yaml` | 2026-12-09 | `cbb69ee7e7cc` |
| `prompts/author-self-check.md` | Tasks and analyze list | `1bc0523273b1` |
| `.specify/templates/tasks-template.md` | Core template | `fc29a233f6f5` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd | `c7ec60700667` |
| `specs/023-risk-and-escalation-register/tasks.md` | merged F-023, used as the style and size reference | `71aa67c76756` |
