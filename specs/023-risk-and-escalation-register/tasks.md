---
description: "Task list for F-023 Risk and escalation register"
---

# Tasks: Risk and escalation register (F-023)

**Needs input.** Two points found at this stage need the G4 approver's decision ("For the G4 approver", below).

**Input**: `specs/023-risk-and-escalation-register/` — `plan.md`, `spec.md`, `data-model.md`, `research.md`, `contracts/`, `architecture/`, `test-strategy.md` (TS-nn), `quickstart.md`. G3 approved 7 Dec 2026 (`governance/approvals/023-risk-and-escalation-register/G3.yaml`).

## For the G4 approver

| # | Finding (**Observed** on branch `sdd/F-051`, not yet merged here) | **Proposal** the tasks are written to (assumed - pending review) |
|---|---|---|
| G4-1 | F-051's Home risk card (`home-card-registry.ts`, `HomeRowCards.tsx`) accepts only a 3 × 3 grid (`low`/`medium`/`high`, 9 cells), shows no band word and has no register link. FR-031 needs the full 5 × 5 with band words, band colours and a link. The plan assumed the card could be registered as it stands. | **CR-F023-06** (new, not seen at G3): replace the unused 3 × 3 grid shape with the 5 × 5 one. F-023 is its only registrant. Tasks T005, T056 to T058. Approving G4 approves the change request; rejecting it means FR-031 cannot be met. |
| G4-2 | `design/design-system.md` version 2 replaced version 1's "kind strips"; FR-030, UI-01 and TS-28 ask for a "risk type strip with an icon and the word Risk". | Meet it with the version 2 parts: the risk `IconTile` plus a kind chip reading "Risk" on every risk card and list row. No strip is drawn locally. |
| G4-3 | §13 of the design system says a new pattern is added to that file first; it has no 5 × 5 matrix. | T049 adds a "Risk matrix" entry to `design/design-system.md` §8 with one shared grid used by the register and Home. |
| G4-4 | §9 shows a trust strip in the detail panel and sortable columns. The approved risk contract carries no trust facts and no sort input; FR-020 fixes the order. | No trust strip and no column sorting on risk screens. |

**Before approval** (OI-F023-09): the coordinator merges the base, with F-051, into this branch. It is not merged yet. T002 stops the build if it is missing.

## Format and rules for the implementer

`- [ ] T### [P?] [US?] [trace IDs] description — files — Test: …`

- **[P]**: touches different files from its neighbours and needs no unfinished task.
- **Test first (P10)**: a test task is written, run and seen to fail; record the command and the failure in `implementation-notes.md` before the build task starts. Where a test spans several phases, its task names the task at which it must be fully green.
- Each test file's header comment names the requirement IDs it proves.
- All data comes from the pack and the risk answer key. No hand-written fixture.
- Every door test goes through `startSystem()` (`tests/helpers/started-system.ts`).
- One task per commit: `T### [FR-###] short summary`.
- Tick boxes only in this file. Everything else goes in `implementation-notes.md`.
- Speed: quick checks only — WVR-PERF-01 (owner decision 7 Dec 2026, record pending).
- Abbreviations: `risks/` = `services/bff/src/risks/`; `api/` = `services/bff/src/api/`; `web/` = `apps/web/src/features/risks/`; `shared/` = `apps/web/src/shared/`.

## Phase 1: Setup

- [ ] T001 [FR-025] **First task (P5, TS-01).** Contract test: the three F-023 contract files parse, every cross-file `$ref` resolves, F-013's convention rules give 0 findings, every object sets `additionalProperties: false`, every operation lists 401, 429 and 503, and each with an access decision lists 403. A defect found is fixed in `contracts/` and noted — `tests/contract/risk-bff-contract.test.ts`, `tests/contract/record-door-conventions.test.ts` — Test: `npm test -- tests/contract/risk-bff-contract.test.ts`
- [ ] T002 [FR-030] Confirm F-051 is on this branch (`design/design-system.md`, `shared/theme-components/`, `shared/records/home-card-registry.ts` exist) and run `npm ci`, `npm test` for the baseline. If F-051 is missing, stop with a G01 note. Record the baseline result and the next free pack minor version (from `data/synthetic/config/pack.json`) — `specs/023-risk-and-escalation-register/implementation-notes.md` — Test: `npm test`
- [ ] T003 [FR-025] Apply the four plan text fixes of the G3 record: P3 row says CR-F023-01 to CR-F023-05; P17 row says architecture §15.4 has six text sequences; the risk-writes integration row says links and relations follow sequence S6; cite "WVR-PERF-01 (owner decision 7 Dec 2026, record pending)". List `plan.md` as an updated plan document in the notes — `specs/023-risk-and-escalation-register/plan.md` — Test: read the four rows
- [ ] T004 [NFR-001] Add script `test:perf:risks`, the Playwright config (copy of `playwright.register.config.ts`, `testMatch: "risk-pages.perf.ts"`) and the risk contract to `generate:api-types`; generate the web types — `package.json`, `tests/performance/playwright.risks.config.ts`, `web/risk-types.ts` — Test: `npm run generate:api-types`, `npm run type-check`
- [ ] T005 [FR-031] Write CR-F023-06 (F-051 Home card): `HomeRiskGrid` becomes 25 cells `{likelihood 1-5, consequence 1-5, count, bandWord, tone: good|cooling|risk|none}` plus `total`, `href` and an optional `notice`; `trust` leaves the grid; `total` 0 draws the empty state with no number. Include why, tests (T056) and rollback — `specs/023-risk-and-escalation-register/architecture/CR-F023-06-home-risk-card-five-by-five.md` — Test: reviewed at G5; behaviour proved by T056

## Phase 2: Foundational — record store and access model (blocks every story)

- [ ] T006 [FR-003, FR-025, SIM-CON-08, SIM-MCK-05, SIM-MCK-15] Failing CON-08 contract tests (TS-05, TS-16, TS-17, TS-32): the store returns `rating` = likelihood × consequence and refuses a written `srih_rating` (RS-08); rows of the three new tables are created, read and listed with `whereIn`, take the risk's scope and sensitivity and are hidden from a user who cannot see the risk; update, archive and delete of history and event rows get 403 for every persona (RS-21); a change set with a refused second or third write applies nothing; each shape under the five fault modes; fields outside each table's data classes are not accepted — `tests/contract/record-store-f023.contract.test.ts` — Test: this file
- [ ] T007 [P] [FR-021, FS-ACC-08, NFR-DAT-01] Failing history contract test (TS-23): as the audit call context, create, change, archive, escalate, clear, link and relation writes each appear with who and when — `tests/contract/record-store-f023-history.test.ts` — Test: this file
- [ ] T008 [FR-010, FR-011, FR-013, FR-016] CR-F023-01 parts A, C, D, model: `escalatedTo` enum `elt|board`, add `escalatedBy`; new schemas `risk-escalation`, `escalation-event`, `risk-relation`; table names and `child-of` rules; F-005 web API contract schemas and `x-schema-by-entity-set` — `packages/canonical-model/schemas/*.schema.json`, `packages/canonical-model/types.ts`, `packages/canonical-model/table-rules.ts`, `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` — Test: T006
- [ ] T009 [FR-003, FR-025, SIM-MCK-16] CR-F023-01, mock first: columns, RS-20, `PARENT_COLUMN` and `KIND_CLASS_OF_ENTITY_SET` entries, RS-21, rule descriptions and SPEC rows; extend the description unit test for the two new rules — `mocks/record-store/{columns,record-rules,table-privileges,role-rights-copy,description}.ts`, `mocks/record-store/SPEC.md`, `tests/integration/records-mock-description.test.ts` — Test: T006, T007
- [ ] T010 [FR-010, FR-025] CR-F023-01, connector: entity sets, `LOOKUP_TARGETS` `risk`, user lookups `actedBy`, `flaggedBy`, `escalatedBy`; `escalatedTo` no longer a user lookup — `connectors/record-store/mapping.ts`, `connectors/record-store/SPEC.md` — Test: T006 and T007 green; F-005 suites stay green
- [ ] T011 [FR-010, FR-011, FS-ACC-01, FS-ACC-02] Failing grant-and-refusal test: `decideAction(…, "approve", risk)` allows SRIH S&E Lead and refuses every other role; refuses S&E Lead on a non-risk record; the three new tables are class `business` — `tests/unit/risk-access-grant.test.ts` — Test: this file
- [ ] T012 [FR-010, FR-011, FR-019] CR-F023-02: the `risk-escalation` grant, three table classes, `builtBy: "F-023"` and `RISK_SURFACES` — `packages/access-model/{role-rights,decide-action,kind-classes}.ts`, `specs/006-access-model/data-model.md`, `tests/security/ring-fencing-surfaces.ts` — Test: T011; F-006 suites stay green

## Phase 3: User Story 7 — every case is in the synthetic pack (P1; first, because every other story tests with it)

**Goal**: FR-026's cases and their answer key, by script. **Independent test**: two builds are identical, the counts match and each case has an answer-key entry.

- [ ] T013 [US7] [FR-026, FR-028, FR-029, NFR-SEC-D07, SIM-DAT-01, SIM-DAT-03, SIM-DAT-06, SIM-DAT-08, SYN-CHK-02, SYN-CHK-04, SYN-CHK-08, SYN-CHK-11, SYN-CHK-15, SYN-CHK-16, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-SEED-01, SYN-SEED-04, SYN-TIM-01, SYN-PRN-07] Failing pack test (TS-33): exactly 25 matrix risks (one per cell, both scopes, every level, none escalated, closed, archived or in a retired category); the 16 named risks of FR-026 item 3; 59 risks in the records seed with 3 escalated; `RSK-ESC-RECENT` within 7 days before T and every other escalation earlier; contact lists, links and refusal inputs of items 5 to 8; the 18 existing risks unchanged; two builds identical; each seed records the pack version; cast only, simulation domains only, no barred identifier, every item marked simulated; agent-written text is in the writing audit and screened, each generation logged — `tests/integration/risk-pack.test.ts` — Test: this file
- [ ] T014 [P] [US7] [FR-027, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06] Failing answer-key tests (TS-34): every FR-026 case has an entry written before its item (generation-log order); the key validates against `contracts/risk-answer-key.schema.json`; nothing under `services/`, `mocks/` or `apps/` imports or loads it — `tests/integration/risk-answer-key.test.ts`, `tests/security/risk-answer-key-isolation.test.ts` — Test: these files
- [ ] T015 [US7] [FR-026, FR-029, SYN-GEN-03, SYN-GEN-06, SIM-DAT-10] Write the generator configuration under WVR-002: risk titles, descriptions, actions, clearing notes, categories under "Risk category" (one retired), band names, the synthetic matrix and its four test configurations, contact lists, and the `RSK-CANARY` phrase — `data/synthetic/config/risk-plan.json`, `data/synthetic/plants/canary-phrases.json` — Test: T013
- [ ] T016 [US7] [FR-027, SYN-PRN-04] Answer-key builder (expected results per case and seeded user, `data-model.md` §6), worked out from the plan file, not from the hub's code — `data/synthetic/risk-answer-key.ts` — Test: T014
- [ ] T017 [US7] [FR-026, FR-028] Item generator for risks, links, relations, history rows, events, categories and the three settings, as `register-items.ts` does — `data/synthetic/risk-items.ts` — Test: T013
- [ ] T018 [US7] [FR-028, FR-029, NFR-003] Wire into the generator (answer key first, then items), seed derivation, writing audit and screening; bump the pack version; `npm run generate`, `validate`, `reconcile`; count the seeded rows and note them. Update earlier count expectations only where the new rows change them, never weakening a check — `data/synthetic/generate-pack.ts`, `data/synthetic/config/pack.json`, `data/synthetic/seeds/`, `data/synthetic/answer-key/risk-answer-key.json` — Test: T013, T014 green; `npm test`

**Checkpoint**: the pack and key exist.

## Phase 4: Foundational — shared risk reads and cross-door tests (blocks the stories below)

- [ ] T019 [P] [FR-004] Failing unit test: band and colour level come only from the cell (no rating threshold, no name match); a cell with no band, or no matrix, gives `null`; the largest valid matrix serialises under 4,000 characters; a band without a level, an unknown band or not 25 distinct cells is `matrix_invalid` — `tests/unit/risk-rating-bands.test.ts` — Test: this file
- [ ] T020 [FR-004, FS-RSK-01] The one band module and matrix checks — `risks/rating-bands.ts` — Test: T019
- [ ] T021 [P] [FR-024] Failing unit test: every refusal reason of `data-model.md` §5 maps to the problem type and field stated there — `tests/unit/risk-problems.test.ts` — Test: this file
- [ ] T022 [FR-024] Refusal reason to problem map — `api/risk-problems.ts` — Test: T021
- [ ] T023 [P] [FR-025, NFR-INT-09, SIM-MCK-16] Failing served-when-started test (TS-02), fully green at T076: all 19 operations answer through `startSystem()`; no token gets 401; the inventory under `/api/v1/risks` lists exactly them; `/risks`, `/risks/new` and `/risks/{id}` are served; no other route writes the three new tables — `tests/system/risk-door-inventory.test.ts` — Test: this file
- [ ] T024 [P] [FR-019, FR-025, NFR-RF-01] Failing access probe (TS-03), fully green at T076: `runProbeCli --record-doors` over the six risk read door ids for each seeded user finds no hidden risk id or title — `tests/system/access-probe-risks.test.ts` — Test: this file
- [ ] T025 [P] [FR-019, FS-ACC-03, FS-ACC-04, NFR-RF-01] Failing ring-fence sweep and event test (TS-04, TS-38), fully green at T076: canaries never reach a user outside their scope; a Network user's link to a Retail-facing risk returns a 404 body byte-identical to a random id's; totals, cell counts and filter values count visible risks only; no reply holds an escalation event or its recipients; F-013's generic doors refuse the three new tables — `tests/security/risk-ring-fence.test.ts`, `tests/security/risk-event-not-exposed.test.ts` — Test: these files
- [ ] T026 [P] [FR-010, FS-ACC-01] Role-name scan (TS-37), proved first on a planted string so it can fail: no risk door, domain or web file names a role key — `tests/security/risk-no-role-names.test.ts` — Test: this file
- [ ] T027 [P] [FR-024, FR-025, NFR-UX-10, SIM-MCK-05] Failing fault test (TS-31), fully green at T076: each door under down, slow 10 s, throttled 429, bad data and duplicate gives 503, or 429 with `Retry-After`, never a partial reply; writes give `outcome_unknown` where unsure and leave nothing half written — `tests/system/risk-faults.test.ts` — Test: this file
- [ ] T028 [P] [NFR-001, NFR-PERF-02] Failing store-call budget test (TS-29 counting part), fully green at T076: calls per door stay within the budgets of `nfr-verification-plan.md` — `tests/system/risk-store-calls.test.ts` — Test: this file
- [ ] T029 [P] [FR-021, FR-024] Failing observability test, fully green at T076: every risk reply carries `X-Request-Id` and its store calls and log lines carry the same id; a refusal is logged; no log line holds a title, description, actions or note — `tests/system/risk-observability.test.ts` — Test: this file
- [ ] T030 [FR-008, FR-019, FR-021, FR-023, FS-ACC-08] Failing read test (TS-22, TS-36): `getRisk` per seeded user equals the key (four header facts, lists, `counts` = list lengths, masked fields null and named, `riskActions`); with `risk.description` hidden, every history note is null too; a restricted read writes one access-log entry and a failed log write gives 503 `log_unavailable` with no content; `getRiskSettings` lists active and retired categories and roles, and F-014's `category` list holds no risk category — `tests/system/risk-read.test.ts` — Test: this file
- [ ] T031 [FR-008, FR-019, FR-022] Risk view: header facts, people, related records, history, masking, counts over visible records, `complete`, `riskActions` (with the owner-or-grant predicate in `escalation.ts`) — `risks/risk-page.ts`, `risks/escalation.ts` — Test: T030
- [ ] T032 [FR-008, FR-023, FR-025, FS-ADM-02] `getRisk` and `getRiskSettings`, the risk read route, the served contract, the probe door ids, and CR-F023-05 (`RISK_CATEGORY_PARENT` defined once) — `api/risk-doors.ts`, `services/bff/src/server.ts`, `scripts/local-system/served-contracts.ts`, `mocks/ring-fence-probe/door-registry.ts`, `services/bff/src/register/reference-values.ts` — Test: T030 green

## Phase 5: User Story 1 — register a risk and see its rating (P1)

**Goal**: create and update with a computed rating and band. **Independent test**: the key's inputs save with the expected rating and band; invalid ones are refused naming the field.

- [ ] T033 [P] [US1] [FR-001, FR-002, FR-003, FR-005, FS-RSK-01, FS-ACC-01, FS-ACC-02, NFR-DAT-06, NFR-SEC-D03, SIM-CON-04, BI-01] Failing create and update test (TS-05, TS-07, TS-08): rights per persona as F-006 says and refused writes leave the store unchanged; new risk carries the chosen scope and level; `rating` in a request is 400; likelihood or consequence 0 or 6, an empty required field, an unknown or retired category are 400 naming the field; empty description and actions give 201; same `Idempotency-Key` gives one risk; stale `If-Match` gives 412; a repeat by a now-refused user is refused — `tests/system/risk-create-update.test.ts` — Test: this file
- [ ] T034 [P] [US1] [FR-007, FS-DM-08] Failing owner-at-create test (TS-09): naming an Executive-only, Approver-only, Relationship-Owner-only or cannot-open user gives 400 `owner_cannot_own` and saves nothing — `tests/system/risk-create-owner.test.ts` — Test: this file
- [ ] T035 [P] [US1] [FR-004, FR-023, FS-ADM-01] Failing settings test (TS-06, TS-13 settings part): matrix changes show on the next read with no rating changed; a band without a level is refused and the old matrix kept; an unset cell and a missing row give `band: null`; the first write uses `If-Match: new`; only the hub administrator may change the matrix or contacts or read contacts; a non-hub-user contact is refused — `tests/system/risk-settings.test.ts` — Test: this file
- [ ] T036 [US1] [FR-007] Owner rule over F-014's `accessOfNamedUser` and `mayOpen` — `risks/risk-owner.ts` — Test: T034
- [ ] T037 [US1] [FR-001, FR-002, FR-003, FR-005, FR-021] `createRisk` and `updateRisk` with input limits, change logging, idempotency and `If-Match`; the risk write route — `api/risk-write-doors.ts`, `services/bff/src/server.ts` — Test: T033, T034 green
- [ ] T038 [US1] [FR-004, FR-023] `changeRiskMatrix`, `getEscalationContacts`, `changeEscalationContacts` — `api/risk-settings-doors.ts`, `services/bff/src/server.ts` — Test: T035 green
- [ ] T039 [P] [US1] [FR-004, FR-022, FR-024, NFR-UX-04, NFR-UX-09] Failing web unit tests (TS-30): each §5 reason shows its UI-06 message saying what happened and what to do; green, amber, red and none map to the good, cooling, risk and card tokens — `web/risk-messages.test.ts`, `web/band-colours.test.ts` — Test: these files
- [ ] T040 [US1] [FR-004, FR-024] Messages, the one colour mapping and the door client — `web/risk-messages.ts`, `web/band-colours.ts`, `web/risk-client.ts` — Test: T039
- [ ] T041 [P] [US1] [FR-030] Failing design-foundation test (TS-28 unit part): no colour, size or spacing literal under `web/`; no risk CSS rule targets a shared part's class; the folder must hold screens, so the test cannot pass empty — `tests/unit/risk-design-foundation.test.ts` — Test: this file, `npm run lint`
- [ ] T042 [US1] [FR-001, FR-003, FR-008, FR-022, FR-024] Failing browser test: create then edit a risk; the rating shows but is not an input; Team and Sensitivity on create only; the saved page shows rating with band word and icon, status, owner, escalation, details and "None yet."; refusals name the field and keep the input; with no matrix row the form shows M-20 — `tests/e2e/risk-form.spec.ts` — Test: this file
- [ ] T043 [US1] [FR-001, FR-024, FR-030] Form composed from `Page`, `FormSection`, `form-fields`, `ActionBar`, `Callout` and F-014's `OwnerPicker` — `web/RiskForm.tsx` — Test: T042
- [ ] T044 [US1] [FR-008, FR-022, FR-030] Risk page, §12.1 two-column pattern: shared `RecordHeader` with the four facts, one primary action and sensitivity badge, the Risk tile and chip (G4-2), Details and Actions cards — `web/RiskRecordPage.tsx`, `web/RiskHighlights.tsx` — Test: T042
- [ ] T045 [US1] [FR-008] Register the pages and set the navigation item built (CR-F023-04); update tests and screenshot lists that expect "risks not ready" — `web/risk-registrations.tsx`, `packages/navigation-catalogue/navigation-catalogue.ts`, `tests/e2e/design-screens.ts`, `tests/e2e/shell-navigation.spec.ts` — Test: T042 green

**Checkpoint**: a risk can be recorded and read.

## Phase 6: User Story 2 — table, matrix and Home card (P1)

**Goal**: the register as a filtered table and a 5 × 5 matrix, plus Home. **Independent test**: rows, cell counts and totals equal the key for each seeded user and filter.

- [ ] T046 [P] [US2] [FR-017, FR-020, NFR-DAT-10] Failing unit test (TS-20 unit): order is escalated first (newest), then rating, then title; `q` matches titles only; 1,000 cap gives `complete: false`; 150 risks are asked for in two role-link batches and a cut batch gives `complete: false` — `tests/unit/risk-lists.test.ts` — Test: this file
- [ ] T047 [P] [US2] [FR-006, FR-017, FR-019, FR-020, FS-DM-05, FS-ROL-01, FS-RSK-04] Failing system test (TS-11, TS-20, TS-21): per seeded user and each filter (owner, status, escalated, level, category, band, role, `q`, cell), ids in order, totals and 25 counts and bands equal the key; closed risks only when asked; a hidden link never makes a match; a user with no visible open risk gets 25 zeros — `tests/system/risk-register.test.ts` — Test: this file
- [ ] T048 [US2] [FR-017, FR-019, FR-020] List logic, then `listRisks` and `getRiskMatrix` — `risks/risk-lists.ts`, `api/risk-doors.ts` — Test: T046, T047 green
- [ ] T049 [US2] [FR-020, FR-030] Add the "Risk matrix" pattern to the design system (G4-3), then a failing unit test of the shared grid: 25 cells, likelihood across and consequence up, counts in words, band word or "No band set", every cell focusable, arrow keys move — `design/design-system.md`, `shared/theme-components/RiskMatrixGrid.test.tsx` — Test: this file
- [ ] T050 [US2] [FR-020, NFR-002, NFR-UX-05] Shared presentational grid; tones are passed in, so `band-colours.ts` stays the one mapping — `shared/theme-components/RiskMatrixGrid.tsx`, `shared/theme-components/theme-components.css` — Test: T049
- [ ] T051 [US2] [FR-020, FR-022, FR-024, NFR-002] Failing browser test (TS-25, TS-26): columns, heading count, filters, chips and "Clear filters"; row selection opens the detail panel and Escape returns focus; loading, empty, no-match, error, M-14 and M-20 states; each matrix cell reached by keyboard, Enter lists that cell's risks, table twin shows the same 25 — `tests/e2e/risk-register.spec.ts` — Test: this file
- [ ] T052 [P] [US2] [NFR-001, NFR-PERF-02, NFR-PERF-03] Failing quick speed check (TS-29), WVR-PERF-01 (owner decision 7 Dec 2026, record pending): a few loads of table, matrix and one risk page within 3 s and a few searches within 5 s; a planted over-budget delay makes it fail — `tests/performance/risk-pages.perf.ts` — Test: `npm run test:perf:risks`
- [ ] T053 [US2] [FR-017, FR-020, FR-022, FR-030] Register table, §9 list pattern: `Page`, `Toolbar`, `SearchField`, `FilterSelect`, `FilterChips`, the shared table, `ViewToggle`, `DetailPanel` fed by the row alone, Risk tile and chip, `EmptyState`, `ErrorState`, `Skeleton` — `web/RiskRegisterPage.tsx`, `web/RiskTable.tsx`, `web/risk-registrations.tsx` — Test: T051
- [ ] T054 [US2] [FR-020, FR-022, NFR-002] Matrix view and its table twin (twin first under 768 px) — `web/RiskMatrix.tsx`, `web/RiskMatrixTable.tsx` — Test: T051 green, T052
- [ ] T055 [US2] [FR-020] Check T046 to T054 together and note the Local-pack counts seen per persona — `specs/023-risk-and-escalation-register/implementation-notes.md` — Test: `npm test`, `npm run test:e2e -- risk-register`
- [ ] T056 [US2] [FR-019, FR-031] Failing Home card tests (TS-39, CR-F023-06): registry accepts only a complete 5 × 5; counts and bands equal `getRiskMatrix?status=open` per user; link to the register; `total` 0 shows the empty state with no number; no matrix shows M-20; a refused read says nothing — `shared/records/home-card-registry.test.ts`, `apps/web/src/features/shell/components/pages/HomePage.test.tsx`, `tests/e2e/risk-home-card.spec.ts` — Test: these files
- [ ] T057 [US2] [FR-031] CR-F023-06: grid shape and the card drawn with `RiskMatrixGrid` — `shared/records/home-card-registry.ts`, `apps/web/src/features/shell/components/pages/HomeRowCards.tsx`, `apps/web/src/features/shell/components/pages/home.css` — Test: T056
- [ ] T058 [US2] [FR-030, FR-031] Register F-023's "Open risks" card — `web/risk-registrations.tsx` — Test: T056 green

## Phase 7: User Story 3 — escalate to ELT or Board (P1)

**Goal**: flag, history, one event, escalated list. **Independent test**: owner and S&E lead escalate and clear with the key's results; others are refused.

- [ ] T059 [P] [US3] [FR-013, FR-014] Failing unit tests: the event id is the same for the same risk and version and differs otherwise; recipients are only contacts who may open the risk, the rest (and non-users) counted — `tests/unit/risk-escalation.test.ts` — Test: this file
- [ ] T060 [P] [US3] [FR-010, FR-011, FR-013, FR-014, FR-023, FS-RSK-02, FS-RSK-03, FS-NOT-04, FS-DM-08] Failing system test (TS-12, TS-13): who, when and level are seen by all who may open it; non-owner Data Steward and Engager and an Executive get 403; closed gets 400; clear needs a note and is kept in history; one event with exactly the 8 fields, recipients and not-notified count per key; no contacts gives `noContactsSet`; a changed ELT list applies next time — `tests/system/risk-escalation.test.ts` — Test: this file
- [ ] T061 [P] [US3] [FR-005, FR-012, FR-013, SIM-CON-04, SIM-MCK-05] Failing once-only and list test (TS-14, TS-15, TS-16): two saves give one 200, one 412, one event; a replay, also after restart, gives no second event; ELT then Board gives two; same level changes nothing; a time-out gives `outcome_unknown`; `listEscalatedRisks` equals the key, newest first, cleared ones gone — `tests/system/risk-escalation-once.test.ts` — Test: this file
- [ ] T062 [US3] [FR-013, FR-014] Event ids and recipients — `risks/escalation-ids.ts`, `risks/escalation-recipients.ts` — Test: T059
- [ ] T063 [US3] [FR-010, FR-011, FR-013] Escalate and clear rules as one change set each (risk, history, event) on the risk's version — `risks/escalation.ts` — Test: T060, T061
- [ ] T064 [US3] [FR-010, FR-011, FR-012, FR-014] `escalateRisk`, `clearRiskEscalation`, `listEscalatedRisks` — `api/risk-escalation-doors.ts`, `api/risk-doors.ts`, `services/bff/src/server.ts` — Test: T060, T061 green
- [ ] T065 [US3] [FR-010, FR-011, FR-012, FR-014, FR-024] Failing browser test: Escalate shows only when allowed; messages M-07 to M-12 and M-24 with counts and no names; clear needs a note; escalated list newest first with level, who, when; dialogs trap and return focus — `tests/e2e/risk-escalation.spec.ts` — Test: this file
- [ ] T066 [US3] [FR-010, FR-011, FR-012, FR-030] Dialogs from `ModalCard` and the §9 escalated list — `web/EscalateDialog.tsx`, `web/ClearEscalationDialog.tsx`, `web/EscalatedRisks.tsx`, `web/RiskRecordPage.tsx` — Test: T065 green

**Checkpoint**: the P1 stories work (MVP).

## Phase 8: User Story 4 — owner, actions, status (P2)

**Goal**: hand over, close, archive. **Independent test**: each persona's attempts give the key's outcomes and history.

- [ ] T067 [P] [US4] [FR-007, FR-021, NFR-DAT-01] Failing owner-change test (TS-09): allowed and refused users per key; the earlier owner's "own" edit is then refused and the new owner's allowed; history shows who, when, earlier and new owner — `tests/system/risk-owner-change.test.ts` — Test: this file
- [ ] T068 [P] [US4] [FR-006, FR-009, BRU-10] Failing lifecycle test (TS-10): close hides from the default list; escalated risks cannot be closed or archived; S&E Lead and Data Steward archive and links and history remain; others get 403; no delete door exists; an archived risk refuses every change with `risk_archived` — `tests/system/risk-lifecycle.test.ts` — Test: this file
- [ ] T069 [US4] [FR-006, FR-007, FR-009] `changeRiskOwner`, `closeRisk`, `archiveRisk` — `api/risk-write-doors.ts`, `services/bff/src/server.ts` — Test: T067, T068 green
- [ ] T070 [US4] [FR-006, FR-007, FR-009, FR-024] Failing browser test: owner, close and archive dialogs; M-04, M-12, M-16, M-22; reload after a conflict — `tests/e2e/risk-actions.spec.ts` — Test: this file
- [ ] T071 [US4] [FR-006, FR-007, FR-009, FR-030] Action dialogs from `ModalCard` — `web/RiskActionDialogs.tsx`, `web/RiskRecordPage.tsx` — Test: T070 green

## Phase 9: User Story 6 — one page with everything (P2; before Story 5, whose dialogs sit on these sections)

**Goal**: all sections, words and accessibility. **Independent test**: each risk page per seeded user equals the key.

- [ ] T072 [US6] [FR-008, FR-022, FR-024, NFR-002, NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-06, FR-030] Failing page, words and accessibility tests (TS-25, TS-27), accessibility fully green at T080: sections and per-list counts; icon and word for status, band, escalation, sensitivity; "27 Nov 2026" Canberra; no "scope"; no "rating" in People; masked values; M-21; axe 0 violations on every screen and dialog at 1280, 1024 and 375 px; coloured cells at 4.5:1 in light, dark and contrast; forms one column under 768 px — `tests/e2e/risk-page.spec.ts`, `tests/e2e/risk-accessibility.spec.ts` — Test: these files
- [ ] T073 [US6] [FR-008, FR-022, FR-030] People, Issues, Interactions and Escalation history cards with their counts. — `web/RiskPeople.tsx`, `web/RiskRelated.tsx`, `web/EscalationHistory.tsx`, `web/RiskRecordPage.tsx` — Test: T072 page spec green

## Phase 10: User Story 5 — link to people, issues and interactions (P2)

**Goal**: add and end links; role filter and person pages reflect them. **Independent test**: the key's link attempts and pages match.

- [ ] T074 [P] [US5] [FR-015, FR-016, FS-DM-01, FS-DM-04, BRU-09, FS-INT-03] Failing link and relation tests (TS-18, TS-19): matching-side role gives 201, wrong side and retired role refused, old retired links still show; hidden and missing targets give one body; duplicates give `already_related`; a non-owner Engager is refused add and end; ending another record's link through this risk gives 404 and leaves it — `tests/system/risk-links.test.ts`, `tests/system/risk-relations.test.ts` — Test: these files
- [ ] T075 [US5] [FR-015, FR-016] Link and relation rules (decided by `edit` on the risk alone, written in the logged change step) — `risks/risk-relations.ts` — Test: T074
- [ ] T076 [US5] [FR-015, FR-016] `addRiskPersonLink`, `endRiskPersonLink`, `addRiskRelation`, `endRiskRelation`; then run T023 to T029, all fully green — `api/risk-write-doors.ts`, `services/bff/src/server.ts` — Test: T074 and T023 to T029 green
- [ ] T077 [P] [US5] [FR-015, FR-016, FR-018, FR-022, FS-REG-09] Failing browser tests (TS-24): add and end a person, issue and interaction from the risk page with M-13, M-15, M-23, M-26; the risk shows on the person's and organisation's pages with title, status, date; "Open risks only" works; no rating, band or the word "rating" there — `tests/e2e/risk-links.spec.ts`, `tests/e2e/risk-person-pages.spec.ts` — Test: these files
- [ ] T078 [US5] [FR-015, FR-016] Link and relation dialogs with F-014's stakeholder search and F-013's record searches — `web/RiskActionDialogs.tsx`, `web/RiskPeople.tsx`, `web/RiskRelated.tsx` — Test: T077 links spec
- [ ] T079 [US5] [FR-018] CR-F023-03 "Open risks only" toggle — `apps/web/src/features/register/LinkedRecordsSection.tsx` — Test: T077 person spec
- [ ] T080 [US5] [FR-030, NFR-002] With every screen and dialog present, run the accessibility spec and the design-foundation test and fix findings — `web/` — Test: T072 and T041 green

## Phase 11: Polish and closing

- [ ] T081 [P] [NFR-003, NFR-INT-10, NFR-INT-11] Offline run of the risk suites (TS-35), as `register-offline.test.ts`; first shown to fail on a planted outside call — `tests/integration/risk-offline.test.ts` — Test: this file
- [ ] T082 [FR-030, FR-031] Screenshot script (TS-28): every F-023 screen and dialog in light, register and risk page also dark and contrast, at 1440 × 900 and 390 × 844 — `tests/e2e/risk-screenshots.spec.ts`, `specs/023-risk-and-escalation-register/evidence/screens/` — Test: the spec writes every file
- [ ] T083 [FR-030] Browser review: open each screenshot and the running app, compare with the target and `design-system.md`, fix what does not match, recapture, and list each defect and fix — `specs/023-risk-and-escalation-register/evidence/defects.md`, `web/` — Test: T041, T051, T072 stay green
- [ ] T084 [P] [FR-025, NFR-INT-11] Sandbox hand-off for a person: run the CON-08 contract file in sandbox; check OI-F023-01, -02, -10, -11 — `specs/023-risk-and-escalation-register/sandbox-handoff.md` — Test: lists command and expected result for each
- [ ] T085 [P] [FR-021, FR-024] Run book (request id, access log, escalation history, no new metric or alert and why) and rollback (revert F-023 and the six change requests, regenerate; F-032's reader first if merged) — `docs/runbook-f023.md` — Test: rollback steps match `plan.md`
- [ ] T086 [P] [FS-R2-02, FS-RPT-01, FS-SOC-03, FS-POS-02, NFR-DAT-09, NFR-PERF-01, FS-INT-03, FS-NOT-04] Release notes draft, naming what is not built and who carries it (Release 2, F-027, F-035, F-022, F-031, F-036, F-016, F-032) — `docs/release-notes/F-023.md` — Test: each listed ID has a carrier
- [ ] T087 [P] [FR-025] Bring documents to as-built: architecture §15 and its sequences, connector impact, quickstart (browser filter `npm run test:e2e -- risk-`). ADR and decision statuses are left for people — `docs/architecture/architecture.md`, `specs/023-risk-and-escalation-register/{connector-impact,quickstart}.md` — Test: run quickstart §1 to §3
- [ ] T088 [NFR-001, NFR-002, NFR-003, NFR-UX-09] NFR verification per D05: run each method, record Observed results; the 95% speed measure is recorded as deferred, not passed — `specs/023-risk-and-escalation-register/implementation-notes.md` — Test: `npm run test:perf:risks`, `npm run test:e2e`
- [ ] T089 [FR-019, NFR-RF-01] Security scan and threat-model check: each of T-01 to T-24 and flows F1 to F5 has its test passing or its residual named; scans for secrets, direct calls and Graph scopes; residency: no new component or region; infrastructure: none — `specs/023-risk-and-escalation-register/implementation-notes.md` — Test: `npx vitest run tests/security`, `gitleaks detect --source . --config .gitleaks.toml --no-banner`
- [ ] T090 [FR-025] "How to read this change" note, plan documents updated, CR-F023-06 and the G4-1 to G4-4 outcomes, and items for the G5 pack (screens, E09 writing-audit check, open items) — `specs/023-risk-and-escalation-register/implementation-notes.md` — Test: reviewed at G5
- [ ] T091 [FR-025, SIM-CON-08] Final checks: build, test, lint, type check, security scan, door inventory, probe, and traceability; report any ID with no test as a gap rather than adding an empty citation — `specs/023-risk-and-escalation-register/traceability.md` — Test: `npm run build && npm run lint && npm run type-check && npm test`; `python3 governance/scripts/check_traceability.py --feature 023 --stage implement --report specs/023-risk-and-escalation-register/traceability.md`

## Dependencies and order

Phases run in the order written: 1 → 2 → 3 (US7) → 4 → 5 (US1) → 6 (US2) → 7 (US3) → 8 (US4) → 9 (US6) → 10 (US5) → 11.

- The pack (Phase 3) needs the new tables (T008 to T010).
- US1 comes first among the screens: it builds the risk page, form and page registration that US2 to US6 use.
- US2 and US3 may swap on the backend (T046 to T048 against T059 to T064). Their browser tasks need US1.
- US5 needs US6's People and Related cards (T073).
- Cross-door tests T023 to T029 are written in Phase 4 and are fully green at T076. Until then, report them as expected failures with the doors still missing.

## Parallel examples

| Story | Can run together |
|---|---|
| Foundational | T006 with T007; then T019 to T022 as two pairs; T023 to T029 |
| US7 | T013 with T014 |
| US1 | T033, T034, T035; T039 with T041 |
| US2 | T046 with T047; T052 beside T051 |
| US3 | T059, T060, T061 |
| US4 | T067 with T068 |
| US6 | one test task (T072), then one build task |
| US5 | T074 with T077 |
| Closing | T084, T085, T086, T087 |

## Implementation strategy

**MVP**: Phases 1 to 7 — the pack, record and rate a risk, the register and matrix, and escalation (Stories 7, 1, 2, 3, all P1). Then Stories 4, 6 and 5, then closing. One pull request per feature; commit per task.

## Required task types

| Type | Tasks |
|---|---|
| Contract files and contract tests | T001, T006, T007 |
| Unit tests, then code | T011, T019, T021, T039, T046, T049, T059 |
| Access grant and refusal; ring-fencing pack | T011, T012, T024, T025, T030, T033, T047, T060, T068, T074 |
| Mock and seed before connector | T006 → T009 (mock) → T010 (connector); seed T013 to T018. No new backend |
| Connector in simulated mode, faults, data class | T006, T027; `connector-impact.md` (T087) |
| Sandbox note for a person | T084 |
| Accessibility | T051, T072, T080 |
| Observability | T029, T085 (no new metric or alert: no new component; F-008 and F-011 own them) |
| Security and scans | T025, T026, T089 |
| Residency | T089 (no new component or region) |
| Performance | T028, T052, T088 |
| Infrastructure code | Not applicable: no new resource (`cost-model.md`) |
| Documents and diagrams | T003, T005, T084 to T087 |
| Closing tasks | NFR T088; security T089; run book and rollback T085; release notes T086; how to read T090 |

## Coverage

| Requirement | Test tasks | Build tasks |
|---|---|---|
| FR-001 | T033, T042 | T037, T043 |
| FR-002 | T033 | T037 |
| FR-003 | T006, T033 | T009, T037 |
| FR-004 | T019, T035, T039 | T020, T038, T040 |
| FR-005 | T033, T061 | T037, T063 |
| FR-006 | T047, T068, T070 | T048, T069, T071 |
| FR-007 | T034, T067, T070 | T036, T069, T071 |
| FR-008 | T030, T042, T072 | T031, T032, T044, T073 |
| FR-009 | T068, T070 | T069, T071 |
| FR-010 | T006, T011, T060, T065 | T008, T010, T012, T063, T064, T066 |
| FR-011 | T011, T060, T065 | T012, T063, T064, T066 |
| FR-012 | T061, T065 | T064, T066 |
| FR-013 | T006, T059, T060, T061 | T008, T062, T063 |
| FR-014 | T059, T060, T065 | T062, T064 |
| FR-015 | T074, T077 | T075, T076, T078 |
| FR-016 | T006, T074, T077 | T008, T075, T076, T078 |
| FR-017 | T046, T047, T051 | T048, T053 |
| FR-018 | T077 | T079 |
| FR-019 | T024, T025, T030, T047, T056 | T012, T031, T048 |
| FR-020 | T046, T047, T049, T051 | T048, T050, T053, T054 |
| FR-021 | T007, T029, T030, T067 | T009, T010, T031, T037 |
| FR-022 | T039, T042, T051, T072, T077 | T040, T044, T053, T073 |
| FR-023 | T030, T035, T060 | T032, T038 |
| FR-024 | T021, T027, T039, T042, T051 | T022, T040, T043, T053 |
| FR-025 | T001, T006, T023, T024, T027 | T009, T010, T032, T037, T076 |
| FR-026 | T013 | T015, T017, T018 |
| FR-027 | T014 | T016, T018 |
| FR-028 | T013 | T017, T018 |
| FR-029 | T013 | T015, T018 |
| FR-030 | T041, T049, T072, T082 | T043, T044, T053, T066, T071, T083 |
| FR-031 | T056 | T057, T058 |
| NFR-001 | T028, T052 | T048, T053, T054 |
| NFR-002 | T049, T051, T072 | T050, T054, T080 |
| NFR-003 | T013, T081 | T018 |

Success criteria: SC-001 T019, T033, T035 · SC-002 T025, T047 · SC-003 T060, T061, T068 · SC-004 T061 · SC-005 T033, T034, T067 · SC-006 T047, T074, T077 · SC-007 T052 · SC-008 T013, T014 · SC-009 T006, T023, T027 · SC-010 T041, T082 · SC-011 T047, T056.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/023-risk-and-escalation-register/plan.md` | G3-approved | `ab5ed8cb51ea` |
| `specs/023-risk-and-escalation-register/data-model.md` | G3-approved | `38f16d885399` |
| `specs/023-risk-and-escalation-register/research.md` | G3-approved | `4465bbf4f74b` |
| `specs/023-risk-and-escalation-register/quickstart.md` | G3-approved | `209ca1ff0129` |
| `specs/023-risk-and-escalation-register/threat-model.md` | G3-approved | `a716eb8324b7` |
| `specs/023-risk-and-escalation-register/contracts/risk-screens-ui.md` | G3-approved | `076524ba8768` |
| `governance/approvals/023-risk-and-escalation-register/G3.yaml` | 2026-12-07 | `c57afd3f9f13` |
| `specs/023-risk-and-escalation-register/spec.md` | re-approved at G3 (SCH-01) | `48f3da5ac64c` |
| `specs/023-risk-and-escalation-register/test-strategy.md` | on this branch | `307e50241a1f` |
| `specs/023-risk-and-escalation-register/nfr-verification-plan.md` | on this branch | `8856b50ea495` |
| `specs/023-risk-and-escalation-register/connector-impact.md` | on this branch | `8f5648952b7f` |
| `architecture/CR-F023-01-record-store-risk-escalation-tables.md` | on this branch | `7fc4debcfc48` |
| `architecture/CR-F023-02-access-model-escalation-grant-and-new-tables.md` | on this branch | `bb47db2b909b` |
| `architecture/CR-F023-05-register-category-list-leaves-out-risk-categories.md` | on this branch | `c41cf7c6c491` |
| `design/design-system.md` and the Home card code | branch `sdd/F-051`, read with `git show`; not in this checkout | not computed |
