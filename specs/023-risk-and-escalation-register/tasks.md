---
description: "Task list for F-023 Risk and escalation register"
---

# Tasks: Risk and escalation register (F-023)

**Ready for review.** Revised for tasks gate feedback 1 (7 Dec 2026): 88 tasks in 11 phases. The count above the cap of 40 is accepted.

**Input**: `specs/023-risk-and-escalation-register/` — `plan.md`, `spec.md`, `data-model.md`, `research.md`, `contracts/`, `architecture/`, `test-strategy.md` (TS-nn), `quickstart.md`. G3 approved 7 Dec 2026 (`governance/approvals/023-risk-and-escalation-register/G3.yaml`).

## Base, decisions and open items

**F-051** (OI-F023-09): F-051's branch is merged in by the coordinator before G4. Build against the shared parts in this checkout. If a part differs from what a task names, use the part as it is and note it in `implementation-notes.md`. The base is merged again after F-051 reaches it. `design/design-system.md` may still call itself a draft: the owner accepted that design foundation on 7 Dec 2026, so do not stop for the wording.

| ID | Decision or open item (**Source**: tasks feedback 1, coordinator under DLG-001) |
|---|---|
| DEC-F023-15 | FR-030, Story 6 scenario 5, UI-01 and TS-28 are met by the design system's type marker (icon tile plus the word Risk), per the owner's acceptance of F-051, 7 Dec 2026. |
| OI-F023-12 | Home "Open risks" card: decide how a configurable matrix shows on F-051's 3 × 3 Home grid (owner, after F-051 merges). F-023 registers no Home card, so FR-031, Story 2 scenario 6, SC-011 and TS-39 are **not met** by this feature. There is no CR-F023-06. |
| No trust strip, no sorting | The risk contract has no trust facts and no sort input; FR-020 fixes the order. Sensitivity shows as the shared `SensitivityBadge`. |
| Risk matrix | `design/design-system.md` is not changed. The matrix is built in this feature from shared parts. **Proposal** for the design-system owner: add a "Risk matrix" pattern. |
| WVR-PERF-01 | Owner decision 7 Dec 2026, record pending. The owner places the record before G5. |

**Reviewer notes** (for the approver):

1. The feedback calls the Home card item "OI-F023-10". `plan.md` already uses OI-F023-10 and OI-F023-11 for sandbox checks, so it is recorded as **OI-F023-12**, with the same words.
2. FR-031 says F-023 MUST register the card, and its "carried" clause covers only F-051 being absent from the base. Approving G4 accepts FR-031 as not met. The spec wording is a person's to correct.
3. The answer-key schema is a G3-approved contract. T014 changes it, not this gate, so G3 stays valid until the build and then shows STALE as the stale-approval rule allows.
4. "This feature changes no F-051 file" is applied to the Home card, its registry and the design system. T045 (CR-F023-04) and T079 (CR-F023-03) are unchanged; they may touch files that F-051 also edited.

## Format and rules for the implementer

`- [ ] T### [P?] [US?] [trace IDs] description — files — Test: …`

- **[P]**: touches different files from its neighbours and needs no unfinished task.
- **Test first (P10)**: a test task is written, run and seen to fail; record the command and the failure in `implementation-notes.md` before the build task starts. Where a test spans several phases, its task names the task at which it must be fully green.
- Each test file's header comment names the requirement IDs it proves.
- All data comes from the pack and the risk answer key. No hand-written fixture.
- A test that compares with the answer key counts the expectations it ran and fails when that count is 0.
- Between Phase 4 and T076, T023 to T029 fail as expected: a task in that span runs the suites it names, never all of `npm test`.
- Every door test goes through `startSystem()` (`tests/helpers/started-system.ts`).
- One task per commit: `T### [FR-###] short summary`.
- Tick boxes only in this file. Everything else goes in `implementation-notes.md`.
- Speed: quick checks only — WVR-PERF-01 (owner decision 7 Dec 2026, record pending).
- Abbreviations: `risks/` = `services/bff/src/risks/`; `api/` = `services/bff/src/api/`; `web/` = `apps/web/src/features/risks/`; `shared/` = `apps/web/src/shared/`.

## Phase 1: Setup

- [X] T001 [FR-025] **First task (P5, TS-01).** Contract test: the three F-023 contract files parse, every cross-file `$ref` resolves, F-013's convention rules give 0 findings, every object sets `additionalProperties: false`, every operation lists 401, 429 and 503, and each with an access decision lists 403. A defect found is fixed in `contracts/` and noted — `tests/contract/risk-bff-contract.test.ts`, `tests/contract/record-door-conventions.test.ts` — Test: `npm test -- tests/contract/risk-bff-contract.test.ts`
- [X] T002 [FR-030] F-051's branch is merged in by the coordinator before G4. Build against the shared parts in this checkout. If a part differs from what a task names, use the part as it is and note it in implementation-notes.md. If F-051 is not in the checkout at all, stop with a G01 note. Run `npm ci` and `npm test` for the baseline; record the result and the next free pack minor version (from `data/synthetic/config/pack.json`) — `specs/023-risk-and-escalation-register/implementation-notes.md` — Test: `npm test`
- [X] T003 [FR-025, FR-030] Apply the four plan text fixes of the G3 record: P3 row says CR-F023-01 to CR-F023-05; P17 row says architecture §15.4 has six text sequences; the risk-writes integration row says links and relations follow sequence S6; cite "WVR-PERF-01 (owner decision 7 Dec 2026, record pending)". Add the DEC-F023-15 and OI-F023-12 rows of this file to the plan's decision table, and mark the FR-031 map row and the "registers Home's card" line as not built (OI-F023-12). List `plan.md` as an updated plan document in the notes — `specs/023-risk-and-escalation-register/plan.md` — Test: read the changed rows
- [X] T004 [NFR-001] Add script `test:perf:risks`, the Playwright config (copy of `playwright.register.config.ts`, `testMatch: "risk-pages.perf.ts"`) and the risk contract to `generate:api-types`; generate the web types — `package.json`, `tests/performance/playwright.risks.config.ts`, `web/risk-types.ts` — Test: `npm run generate:api-types`, `npm run type-check`
- [X] T005 [FR-031] Note only, no card and no change request: record that FR-031, Story 2 scenario 6, SC-011 and TS-39 are not built and are carried as OI-F023-12. F-023 registers nothing for Home's `open-risks` row, so Home keeps F-051's own empty note and shows no count. `home-card-registry.ts`, `HomeRowCards.tsx` and `design/design-system.md` are not changed — `specs/023-risk-and-escalation-register/implementation-notes.md` — Test: `git diff` of those three files against the merged base is empty (run again at T091)

## Phase 2: Foundational — record store and access model (blocks every story)

- [X] T006 [FR-003, FR-025, SIM-CON-08, SIM-MCK-05, SIM-MCK-15] Failing CON-08 contract tests (TS-05, TS-16, TS-17, TS-32): the store returns `rating` = likelihood × consequence and refuses a written `srih_rating` (RS-08); rows of the three new tables are created, read and listed with `whereIn`, take the risk's scope and sensitivity and are hidden from a user who cannot see the risk; update, archive and delete of history and event rows get 403 for every persona (RS-21); a change set with a refused second or third write applies nothing; each shape under the five fault modes; fields outside each table's data classes are not accepted — `tests/contract/record-store-f023.contract.test.ts` — Test: this file
- [X] T007 [P] [FR-021, FS-ACC-08, NFR-DAT-01] Failing history contract test (TS-23): as the audit call context, create, change, archive, escalate, clear, link and relation writes each appear with who and when — `tests/contract/record-store-f023-history.test.ts` — Test: this file
- [X] T008 [FR-010, FR-011, FR-013, FR-016] CR-F023-01 parts A, C, D, model: `escalatedTo` enum `elt|board`, add `escalatedBy`; new schemas `risk-escalation`, `escalation-event`, `risk-relation`; table names and `child-of` rules; F-005 web API contract schemas and `x-schema-by-entity-set` — `packages/canonical-model/schemas/*.schema.json`, `packages/canonical-model/types.ts`, `packages/canonical-model/table-rules.ts`, `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` — Test: T006
- [X] T009 [FR-003, FR-025, SIM-MCK-16] CR-F023-01, mock first: columns, RS-20, `PARENT_COLUMN` and `KIND_CLASS_OF_ENTITY_SET` entries, RS-21, rule descriptions and SPEC rows; extend the description unit test for the two new rules — `mocks/record-store/{columns,record-rules,table-privileges,role-rights-copy,description}.ts`, `mocks/record-store/SPEC.md`, `tests/integration/records-mock-description.test.ts` — Test: T006, T007
- [X] T010 [FR-010, FR-025] CR-F023-01, connector: entity sets, `LOOKUP_TARGETS` `risk`, user lookups `actedBy`, `flaggedBy`, `escalatedBy`; `escalatedTo` no longer a user lookup — `connectors/record-store/mapping.ts`, `connectors/record-store/SPEC.md` — Test: T006 and T007 green; F-005 suites stay green
- [X] T011 [FR-010, FR-011, FS-ACC-01, FS-ACC-02] Failing grant-and-refusal test: `decideAction(…, "approve", risk)` allows SRIH S&E Lead and refuses every other role; refuses S&E Lead on a non-risk record; the three new tables are class `business` — `tests/unit/risk-access-grant.test.ts` — Test: this file
- [X] T012 [FR-010, FR-011, FR-019] CR-F023-02: the `risk-escalation` grant, three table classes, `builtBy: "F-023"` and `RISK_SURFACES` — `packages/access-model/{role-rights,decide-action,kind-classes}.ts`, `specs/006-access-model/data-model.md`, `tests/security/ring-fencing-surfaces.ts` — Test: T011; F-006 suites stay green

## Phase 3: User Story 7 — every case is in the synthetic pack (P1; first, because every other story tests with it)

**Goal**: FR-026's cases and their answer key, by script. **Independent test**: two builds are identical, the counts match and each case has an answer-key entry.

- [X] T013 [US7] [FR-026, FR-028, FR-029, NFR-SEC-D07, SIM-DAT-01, SIM-DAT-03, SIM-DAT-06, SIM-DAT-08, SYN-CHK-02, SYN-CHK-04, SYN-CHK-08, SYN-CHK-11, SYN-CHK-15, SYN-CHK-16, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-SEED-01, SYN-SEED-04, SYN-TIM-01, SYN-PRN-07] Failing pack test (TS-33): exactly 25 matrix risks (one per cell, both scopes, every level, none escalated, closed, archived or in a retired category); the 16 named risks of FR-026 item 3; 59 risks in the records seed with 3 escalated; `RSK-ESC-RECENT` within 7 days before T and every other escalation earlier; contact lists, links and refusal inputs of items 5 to 8, including a Relationship-Owner-only user refused as owner; the 18 existing risks unchanged; two builds identical; each seed records the pack version; cast only, simulation domains only, no barred identifier, every item marked simulated; agent-written text is in the writing audit and screened, each generation logged — `tests/integration/risk-pack.test.ts` — Test: this file
- [X] T014 [P] [US7] [FR-027, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06] Failing answer-key tests (TS-34): every FR-026 case has an entry written before its item (generation-log order); the key validates against `contracts/risk-answer-key.schema.json`; **every case has the parts its type needs ("Answer-key minimum" below) and none of those is empty**; across the key, `register` covers every filter kind (owner, status, escalated, level, category, band, role, `q`, cell) and `matrix` every accepted configuration; nothing under `services/`, `mocks/` or `apps/` imports or loads it. In the schema, add `register`, `matrix`, `page`, `outcomes` and `events` to every entry's `required` (a part a case does not use is present and empty). **Show it failing first on a key with one needed part emptied** (the test empties it in memory) and record that failure — `tests/integration/risk-answer-key.test.ts`, `tests/security/risk-answer-key-isolation.test.ts`, `specs/023-risk-and-escalation-register/contracts/risk-answer-key.schema.json` — Test: these files; `npm test -- tests/contract/risk-bff-contract.test.ts` stays green
- [X] T015 [US7] [FR-026, FR-029, SYN-GEN-03, SYN-GEN-06, SIM-DAT-10] Write the generator configuration under WVR-002: risk titles, descriptions, actions, clearing notes, categories under "Risk category" (one retired), band names, the synthetic matrix and its four test configurations, contact lists, and the `RSK-CANARY` phrase — `data/synthetic/config/risk-plan.json`, `data/synthetic/plants/canary-phrases.json` — Test: T013
- [X] T016 [US7] [FR-027, SYN-PRN-04] Answer-key builder (expected results per case and seeded user, `data-model.md` §6), worked out from the plan file, not from the hub's code; every entry holds the parts of "Answer-key minimum"; `RSK-SOFTDEL` and `RSK-ARCHIVED` differ by who archived — `data/synthetic/risk-answer-key.ts` — Test: T014
- [X] T017 [US7] [FR-026, FR-028] Item generator for risks, links, relations, history rows, events, categories and the three settings, as `register-items.ts` does — `data/synthetic/risk-items.ts` — Test: T013
- [ ] T018 [US7] [FR-028, FR-029, NFR-003] Wire into the generator (answer key first, then items), seed derivation, writing audit and screening; bump the pack version; `npm run generate`, `validate`, `reconcile`; count the seeded rows and note them. Update earlier count expectations only where the new rows change them, never weakening a check — `data/synthetic/generate-pack.ts`, `data/synthetic/config/pack.json`, `data/synthetic/seeds/`, `data/synthetic/answer-key/risk-answer-key.json` — Test: T013, T014 green; `npm test`

**Answer-key minimum** (T014, T016). A `page` that is needed holds at least `riskId` and `found`.

| Case (`caseId`) | Parts that must not be empty |
|---|---|
| `RSK-1-n` matrix configurations | `register`, `matrix` |
| `RSK-2-n` matrix risks | `register`, `matrix`, `page`, `outcomes`, `ratings` |
| `RSK-ESC-ELT`, `RSK-ESC-BOARD`, `RSK-ESC-RECENT` | `register`, `matrix`, `page`, `outcomes`, `events`, `ratings` |
| `RSK-READY`, `RSK-CLEARED`, `RSK-TWICE` | `register`, `page`, `outcomes`, `events`, `ratings` |
| `RSK-CLOSED`, `RSK-SOFTDEL`, `RSK-ARCHIVED`, `RSK-RETIRED-CAT`, `RSK-OWNER-CHANGED` | `register`, `page`, `outcomes`, `ratings` |
| `RSK-OWN-ENGAGER`, `-RELOWNER`, `-SELEAD`, `-STEWARD` | `page`, `outcomes`, `ratings` |
| `RSK-CANARY` | `register`, `matrix`, `page`, `ratings` |
| `RSK-5-n` contact lists | `outcomes`, `events` |
| `RSK-6-n` links | `register` (role filter), `page`, `outcomes` |
| `RSK-7-n`, `RSK-8-n` owner and validation inputs | `outcomes` |

**Checkpoint**: the pack and key exist.

## Phase 4: Foundational — shared risk reads and cross-door tests (blocks the stories below)

- [X] T019 [P] [FR-004] Failing unit test: band and colour level come only from the cell (no rating threshold, no name match); a cell with no band, or no matrix, gives `null`; the largest valid matrix serialises under 4,000 characters; a band without a level, an unknown band or not 25 distinct cells is `matrix_invalid` — `tests/unit/risk-rating-bands.test.ts` — Test: this file
- [X] T020 [FR-004, FS-RSK-01] The one band module and matrix checks — `risks/rating-bands.ts` — Test: T019
- [X] T021 [P] [FR-024] Failing unit test: every refusal reason of `data-model.md` §5 maps to the problem type and field stated there — `tests/unit/risk-problems.test.ts` — Test: this file
- [X] T022 [FR-024] Refusal reason to problem map — `api/risk-problems.ts` — Test: T021
- [X] T023 [P] [FR-025, NFR-INT-09, SIM-MCK-16] Failing served-when-started test (TS-02), fully green at T076: all 19 operations answer through `startSystem()`; no token gets 401; the inventory under `/api/v1/risks` lists exactly them; `/risks`, `/risks/new` and `/risks/{id}` are served; no other route writes the three new tables — `tests/system/risk-door-inventory.test.ts` — Test: this file
- [X] T024 [P] [FR-019, FR-025, NFR-RF-01] Failing access probe (TS-03), fully green at T076: `runProbeCli --record-doors` over the six risk read door ids for each seeded user finds no hidden risk id or title — `tests/system/access-probe-risks.test.ts` — Test: this file
- [X] T025 [P] [FR-019, FS-ACC-03, FS-ACC-04, NFR-RF-01] Failing ring-fence sweep and event test (TS-04, TS-38), fully green at T076: canaries never reach a user outside their scope; a Network user's link to a Retail-facing risk returns a 404 body byte-identical to a random id's; totals, cell counts and filter values count visible risks only; no reply holds an escalation event or its recipients; F-013's generic doors refuse the three new tables — `tests/security/risk-ring-fence.test.ts`, `tests/security/risk-event-not-exposed.test.ts` — Test: these files
- [X] T026 [P] [FR-010, FS-ACC-01] Role-name scan (TS-37), proved first on a planted string so it can fail: no risk door, domain or web file names a role key — `tests/security/risk-no-role-names.test.ts` — Test: this file
- [X] T027 [P] [FR-024, FR-025, NFR-UX-10, SIM-MCK-05] Failing fault test (TS-31), fully green at T076, with the project's rule of `register-read-faults.test.ts` and `register-write-faults.test.ts`. Reads: down, slow 10 s and bad data → 503 `unavailable`; throttled → 429 with `Retry-After`; never a partial reply; **duplicate → 200, each record once**, with `total`, every matrix cell count and the escalated list unchanged. Writes: throttled → 429; down and bad data → 503; slow → 503 `outcome_unknown`; nothing half written; **duplicate → the write succeeds once** (one risk, one history row, one event). A fresh system for each throttled, down and slow case (the circuit breaker) — `tests/system/risk-faults.test.ts` — Test: this file
- [X] T028 [P] [NFR-001, NFR-PERF-02] Failing store-call budget test (TS-29 counting part), fully green at T076: calls per door stay within the budgets of `nfr-verification-plan.md` — `tests/system/risk-store-calls.test.ts` — Test: this file
- [X] T029 [P] [FR-021, FR-024] Failing observability test, fully green at T076: every risk reply carries `X-Request-Id` and its store calls and log lines carry the same id; a refusal is logged; no log line holds a title, description, actions or note — `tests/system/risk-observability.test.ts` — Test: this file
- [X] T030 [FR-008, FR-019, FR-021, FR-023, FS-ACC-08] Failing read test (TS-22, TS-36): `getRisk` per seeded user equals the key (four header facts, lists, `counts` = list lengths, masked fields null and named, `riskActions`); with `risk.description` hidden, every history note is null too; a restricted read writes one access-log entry and a failed log write gives 503 `log_unavailable` with no content; `getRiskSettings` lists active and retired categories and roles, and F-014's `category` list holds no risk category — `tests/system/risk-read.test.ts` — Test: this file
- [X] T031 [FR-008, FR-019, FR-022] Risk view: header facts, people, related records, history, masking, counts over visible records, `complete`, `riskActions` (with the owner-or-grant predicate in `escalation.ts`) — `risks/risk-page.ts`, `risks/escalation.ts` — Test: T030
- [X] T032 [FR-008, FR-023, FR-025, FS-ADM-02] `getRisk` and `getRiskSettings`, the risk read route, the served contract, the probe door ids, and CR-F023-05 (`RISK_CATEGORY_PARENT` defined once) — `api/risk-doors.ts`, `services/bff/src/server.ts`, `scripts/local-system/served-contracts.ts`, `mocks/ring-fence-probe/door-registry.ts`, `services/bff/src/register/reference-values.ts` — Test: T030 green

## Phase 5: User Story 1 — register a risk and see its rating (P1)

**Goal**: create and update with a computed rating and band. **Independent test**: the key's inputs save with the expected rating and band; invalid ones are refused naming the field.

- [X] T033 [P] [US1] [FR-001, FR-002, FR-003, FR-005, FS-RSK-01, FS-ACC-01, FS-ACC-02, NFR-DAT-06, NFR-SEC-D03, SIM-CON-04, BI-01] Failing create and update test (TS-05, TS-07, TS-08): rights per persona as F-006 says and refused writes leave the store unchanged; new risk carries the chosen scope and level; **the reply's rating and band are right after create, after changing only likelihood and after changing only consequence**; `rating` in a request is 400; likelihood or consequence 0 or 6, an empty required field, an unknown or retired category are 400 naming the field; empty description and actions give 201; same `Idempotency-Key` gives one risk; stale `If-Match` gives 412; a repeat by a now-refused user is refused — `tests/system/risk-create-update.test.ts` — Test: this file
- [X] T034 [P] [US1] [FR-007, FS-DM-08] Failing owner-at-create test (TS-09): naming an Executive-only, Approver-only, Relationship-Owner-only or cannot-open user gives 400 `owner_cannot_own` and saves nothing — `tests/system/risk-create-owner.test.ts` — Test: this file
- [X] T035 [P] [US1] [FR-004, FR-023, FS-ADM-01] Failing settings test (TS-06, TS-13 settings part): matrix changes show on the next `getRisk` (rows and cells: T047) with no rating changed; a band without a level is refused and the old matrix kept; an unset cell and a missing row give `band: null`; the first write uses `If-Match: new`; only the hub administrator may change the matrix or contacts or read contacts; a non-hub-user contact is refused — `tests/system/risk-settings.test.ts` — Test: this file
- [X] T036 [US1] [FR-007] Owner rule over F-014's `accessOfNamedUser` and `mayOpen` — `risks/risk-owner.ts` — Test: T034
- [X] T037 [US1] [FR-001, FR-002, FR-003, FR-005, FR-021] `createRisk` and `updateRisk` with input limits, change logging, idempotency and `If-Match`; the risk write route — `api/risk-write-doors.ts`, `services/bff/src/server.ts` — Test: T033, T034 green
- [X] T038 [US1] [FR-004, FR-023] `changeRiskMatrix`, `getEscalationContacts`, `changeEscalationContacts` — `api/risk-settings-doors.ts`, `services/bff/src/server.ts` — Test: T035 green
- [X] T039 [P] [US1] [FR-004, FR-022, FR-024, NFR-UX-04, NFR-UX-09] Failing web unit tests (TS-30): each §5 reason shows its UI-06 message saying what happened and what to do; green, amber, red and none map to the good, cooling, risk and card tokens — `web/risk-messages.test.ts`, `web/band-colours.test.ts` — Test: these files
- [X] T040 [US1] [FR-004, FR-024] Messages, the one colour mapping and the door client — `web/risk-messages.ts`, `web/band-colours.ts`, `web/risk-client.ts` — Test: T039
- [X] T041 [P] [US1] [FR-030] Failing design-foundation test (TS-28 unit part): no colour, size or spacing literal under `web/`; no risk CSS rule targets a shared part's class; the folder must hold screens, so the test cannot pass empty — `tests/unit/risk-design-foundation.test.ts` — Test: this file, `npm run lint`
- [X] T042 [US1] [FR-001, FR-003, FR-008, FR-022, FR-024] Failing browser test: create then edit a risk; the rating shows but is not an input; Team and Sensitivity on create only; the saved page shows rating with band word and icon, status, owner, escalation, details and "None yet."; refusals name the field and keep the input; with no matrix row the form shows M-20; **the category choice offers active categories only**; **the form under each of the five fault modes (TS-25): down, slow, throttled and bad data show F-013's message and keep the typed input; duplicate saves once** — `tests/e2e/risk-form.spec.ts` — Test: this file
- [X] T043 [US1] [FR-001, FR-024, FR-030] Form composed from `Page`, `FormSection`, `form-fields`, `ActionBar`, `Callout` and F-014's `OwnerPicker` — `web/RiskForm.tsx` — Test: T042
- [X] T044 [US1] [FR-008, FR-022, FR-030] Risk page, §12.1 two-column pattern, from parts that fit a risk (`RecordHeader` takes an F-013 record and is not used): the shared `TitleRow` (type word "Risk", one primary action, the rest under "More actions"); `RiskHighlights` with the `IconTile` (`risks` icon), the four facts and the shared `SensitivityBadge` on a restricted risk; Details and Actions cards. Type marker per DEC-F023-15; no trust strip — `web/RiskRecordPage.tsx`, `web/RiskHighlights.tsx` — Test: T042
- [X] T045 [US1] [FR-008] Register the pages and set the navigation item built (CR-F023-04); update tests and screenshot lists that expect "risks not ready" — `web/risk-registrations.tsx`, `packages/navigation-catalogue/navigation-catalogue.ts`, `tests/e2e/design-screens.ts`, `tests/e2e/shell-navigation.spec.ts` — Test: T042 green

**Checkpoint**: a risk can be recorded and read.

## Phase 6: User Story 2 — table and matrix (P1)

**Goal**: the register as a filtered table and a 5 × 5 matrix; no Home card (OI-F023-12). **Independent test**: rows, cell counts and totals equal the key for each seeded user and filter.

- [X] T046 [P] [US2] [FR-017, FR-020, NFR-DAT-10] Failing unit test (TS-20 unit): order is escalated first (newest), then rating, then title; `q` matches titles only; 1,000 cap gives `complete: false`; 150 risks are asked for in two role-link batches and a cut batch gives `complete: false` — `tests/unit/risk-lists.test.ts` — Test: this file
- [X] T047 [P] [US2] [FR-006, FR-017, FR-019, FR-020, FS-DM-05, FS-ROL-01, FS-RSK-04] Failing system test (TS-11, TS-20, TS-21): per seeded user and each filter (owner, status, escalated, level, category, band, role, `q`, cell), ids in order and totals equal the key; **per matrix configuration**, the 25 counts, bands and colour levels and each row's band equal the key, and **a colour-level change recolours every cell of that band**; closed risks only when asked; a hidden link never makes a match; a user with no visible open risk gets 25 zeros — `tests/system/risk-register.test.ts` — Test: this file
- [X] T048 [US2] [FR-017, FR-019, FR-020] List logic, then `listRisks` and `getRiskMatrix` — `risks/risk-lists.ts`, `api/risk-doors.ts` — Test: T046, T047 green
- [X] T049 [US2] [FR-020, FR-030] Failing unit test of this feature's matrix grid: 25 cells, likelihood across and consequence up, counts in words, band word or "No band set", every cell focusable, arrow keys move — `web/RiskMatrixGrid.test.tsx` — Test: this file
- [X] T050 [US2] [FR-020, NFR-002, NFR-UX-05] The grid, built in this feature from shared parts and tokens; tones are passed in, so `band-colours.ts` stays the one mapping. No change to `design/design-system.md` or `shared/theme-components/` — `web/RiskMatrixGrid.tsx`, `web/risks.css` — Test: T049, T041
- [X] T051 [US2] [FR-020, FR-022, FR-024, NFR-002] Failing browser test (TS-25, TS-26): columns, heading count, filters, chips and "Clear filters"; **every row and the detail panel carry the risk icon tile and the word "Risk" (DEC-F023-15)**; row selection opens the detail panel and Escape returns focus; loading, empty, no-match, error, M-14 and M-20 states; each matrix cell reached by keyboard, Enter opens the table filtered to that cell (a cell with more risks than one page shows the first page, the rest by the pager), table twin shows the same 25 — `tests/e2e/risk-register.spec.ts` — Test: this file
- [X] T052 [P] [US2] [NFR-001, NFR-PERF-02, NFR-PERF-03] Failing quick speed check (TS-29), WVR-PERF-01 (owner decision 7 Dec 2026, record pending): a few loads of table, matrix and one risk page within 3 s and a few searches within 5 s; a planted over-budget delay makes it fail — `tests/performance/risk-pages.perf.ts` — Test: `npm run test:perf:risks`
- [X] T053 [US2] [FR-017, FR-020, FR-022, FR-030] Register table, §9 list pattern: `Page`, `Toolbar`, `SearchField`, `FilterSelect`, `FilterChips`, the shared table, `FilterPills` for "Table" and "Matrix" (`ViewToggle` offers only table and cards), `DetailPanel` fed by the row alone, `EmptyState`, `ErrorState`, `Skeleton`. Each row and the panel carry the type marker of DEC-F023-15 (`IconTile` plus a "Risk" chip). No trust strip, no column sorting — `web/RiskRegisterPage.tsx`, `web/RiskTable.tsx`, `web/risk-registrations.tsx` — Test: T051
- [X] T054 [US2] [FR-020, FR-022, NFR-002] Matrix view and its table twin (twin first under 768 px) — `web/RiskMatrix.tsx`, `web/RiskMatrixTable.tsx` — Test: T051 green, T052
- [X] T055 [US2] [FR-020] Check T046 to T054 together and note the Local-pack counts seen per persona — `specs/023-risk-and-escalation-register/implementation-notes.md` — Test: `npm test -- tests/unit/risk-lists.test.ts tests/system/risk-register.test.ts apps/web/src/features/risks/RiskMatrixGrid.test.tsx`, `npm run test:e2e -- risk-register`, `npm run test:perf:risks`

T056 to T058 (Home card) are removed by tasks feedback 1; the numbers are not reused.

## Phase 7: User Story 3 — escalate to ELT or Board (P1)

**Goal**: flag, history, one event, escalated list. **Independent test**: owner and S&E lead escalate and clear with the key's results; others are refused.

- [X] T059 [P] [US3] [FR-013, FR-014] Failing unit tests: the event id is the same for the same risk and version and differs otherwise; recipients are only contacts who may open the risk, the rest (and non-users) counted — `tests/unit/risk-escalation.test.ts` — Test: this file
- [X] T060 [P] [US3] [FR-010, FR-011, FR-013, FR-014, FR-023, FS-RSK-02, FS-RSK-03, FS-NOT-04, FS-DM-08] Failing system test (TS-12, TS-13): who, when and level are seen by all who may open it; non-owner Data Steward and Engager and an Executive get 403 **on escalate and on clear**, nothing changed; **an S&E Lead who is not the owner escalates and clears**; closed gets 400; **clearing a risk that is not escalated gives `not_escalated`**; clear needs a note and is kept in history; **with `risk.description` hidden, the escalate and clear replies carry no clearing note for a user without the column profile (TS-22, threat T-24)**; one event with exactly the 8 fields, recipients and not-notified count per key; no contacts gives `noContactsSet`; a changed ELT list applies next time — `tests/system/risk-escalation.test.ts` — Test: this file
- [X] T061 [P] [US3] [FR-005, FR-012, FR-013, SIM-CON-04, SIM-MCK-05] Failing once-only and list test (TS-14, TS-15, TS-16): two saves give one 200, one 412, one event; a replay, also after restart, gives no second event; ELT then Board gives two; same level changes nothing; a time-out gives `outcome_unknown`; `listEscalatedRisks` equals the key, newest first, cleared ones gone; sensitivity raised on an escalated risk through F-006's `changeRecordScopeAndSensitivity` (no F-023 door does) records no new event and hides the risk's page and list row from users no longer cleared (if that door does not take a risk, note it instead) — `tests/system/risk-escalation-once.test.ts` — Test: this file
- [X] T062 [US3] [FR-013, FR-014] Event ids and recipients — `risks/escalation-ids.ts`, `risks/escalation-recipients.ts` — Test: T059
- [X] T063 [US3] [FR-010, FR-011, FR-013] Escalate and clear rules as one change set each (risk, history, event) on the risk's version — `risks/escalation.ts` — Test: T060, T061
- [X] T064 [US3] [FR-010, FR-011, FR-012, FR-014] `escalateRisk`, `clearRiskEscalation`, `listEscalatedRisks` — `api/risk-escalation-doors.ts`, `api/risk-doors.ts`, `services/bff/src/server.ts` — Test: T060, T061 green
- [X] T065 [US3] [FR-010, FR-011, FR-012, FR-014, FR-024] Failing browser test: Escalate shows only when allowed; messages M-07 to M-12 and M-24 with counts and no names; clear needs a note; escalated list newest first with level, who, when; dialogs trap and return focus; **the clear dialog, with a note typed, under each of the five fault modes (TS-25): down, slow, throttled and bad data show F-013's message and keep the note; duplicate saves once** — `tests/e2e/risk-escalation.spec.ts` — Test: this file
- [X] T066 [US3] [FR-010, FR-011, FR-012, FR-030] Dialogs from `ModalCard` and the §9 escalated list — `web/EscalateDialog.tsx`, `web/ClearEscalationDialog.tsx`, `web/EscalatedRisks.tsx`, `web/RiskRecordPage.tsx` — Test: T065 green

**Checkpoint**: the P1 stories work (MVP).

## Phase 8: User Story 4 — owner, actions, status (P2)

**Goal**: hand over, close, archive. **Independent test**: each persona's attempts give the key's outcomes and history.

- [X] T067 [P] [US4] [FR-007, FR-021, NFR-DAT-01] Failing owner-change test (TS-09): allowed and refused users per key; the earlier owner's "own" edit is then refused and the new owner's allowed; history shows who, when, earlier and new owner — `tests/system/risk-owner-change.test.ts` — Test: this file
- [X] T068 [P] [US4] [FR-006, FR-009, BRU-10] Failing lifecycle test (TS-10): close hides from the default list; escalated risks cannot be closed or archived; S&E Lead and Data Steward archive and links and history remain; others get 403; no delete door exists; update, owner change, close and archive on an archived risk give `risk_archived` (links and relations: T074) — `tests/system/risk-lifecycle.test.ts` — Test: this file
- [X] T069 [US4] [FR-006, FR-007, FR-009] `changeRiskOwner`, `closeRisk`, `archiveRisk` — `api/risk-write-doors.ts`, `services/bff/src/server.ts` — Test: T067, T068 green
- [X] T070 [US4] [FR-006, FR-007, FR-009, FR-024] Failing browser test: owner, close and archive dialogs; M-04, M-12, M-16, M-22; reload after a conflict — `tests/e2e/risk-actions.spec.ts` — Test: this file
- [X] T071 [US4] [FR-006, FR-007, FR-009, FR-030] Action dialogs from `ModalCard` — `web/RiskActionDialogs.tsx`, `web/RiskRecordPage.tsx` — Test: T070 green

## Phase 9: User Story 6 — one page with everything (P2; before Story 5, whose dialogs sit on these sections)

**Goal**: all sections, words and accessibility. **Independent test**: each risk page per seeded user equals the key.

- [X] T072 [US6] [FR-008, FR-022, FR-024, NFR-002, NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-06, FR-030] Failing page, words and accessibility tests (TS-25, TS-27), accessibility fully green at T080: sections and per-list counts; the risk page carries the icon tile and the word "Risk" (DEC-F023-15, TS-28); icon and word for status, band, escalation, sensitivity; "27 Nov 2026" Canberra; no "scope"; no "rating" in People; masked values; M-21; axe 0 violations on every screen and dialog at 1280, 1024 and 375 px; coloured cells at 4.5:1 in light, dark and contrast; forms one column under 768 px — `tests/e2e/risk-page.spec.ts`, `tests/e2e/risk-accessibility.spec.ts` — Test: these files
- [X] T073 [US6] [FR-008, FR-022, FR-030] People, Issues, Interactions and Escalation history cards with their counts. — `web/RiskPeople.tsx`, `web/RiskRelated.tsx`, `web/EscalationHistory.tsx`, `web/RiskRecordPage.tsx` — Test: T072 page spec green

## Phase 10: User Story 5 — link to people, issues and interactions (P2)

**Goal**: add and end links; role filter and person pages reflect them. **Independent test**: the key's link attempts and pages match.

- [X] T074 [P] [US5] [FR-015, FR-016, FS-DM-01, FS-DM-04, BRU-09, FS-INT-03] Failing link and relation tests (TS-18, TS-19): matching-side role gives 201, wrong side and retired role refused, old retired links still show; hidden and missing targets give one body; duplicates give `already_related`; **an Engager who owns the risk adds and ends a link and a relation**; a non-owner Engager is refused add and end of both; **each of the four link and relation doors on an archived risk gives `risk_archived`, nothing changed**; ending another record's link through this risk gives 404 and leaves it — `tests/system/risk-links.test.ts`, `tests/system/risk-relations.test.ts` — Test: these files
- [X] T075 [US5] [FR-015, FR-016] Link and relation rules (decided by `edit` on the risk alone, written in the logged change step) — `risks/risk-relations.ts` — Test: T074
- [X] T076 [US5] [FR-015, FR-016] `addRiskPersonLink`, `endRiskPersonLink`, `addRiskRelation`, `endRiskRelation`; then run T023 to T029, all fully green — `api/risk-write-doors.ts`, `services/bff/src/server.ts` — Test: T074 and T023 to T029 green
- [X] T077 [P] [US5] [FR-015, FR-016, FR-018, FR-022, FS-REG-09] Failing browser tests (TS-24): add and end a person, issue and interaction from the risk page with M-13, M-15, M-23, M-26; the risk shows on the person's and organisation's pages with title, status, date; "Open risks only" works; no rating, band or the word "rating" there; **the role picker offers active roles only** — `tests/e2e/risk-links.spec.ts`, `tests/e2e/risk-person-pages.spec.ts` — Test: these files
- [X] T078 [US5] [FR-015, FR-016] Link and relation dialogs with F-014's stakeholder search and F-013's record searches — `web/RiskActionDialogs.tsx`, `web/RiskPeople.tsx`, `web/RiskRelated.tsx` — Test: T077 links spec
- [X] T079 [US5] [FR-018] CR-F023-03 "Open risks only" toggle — `apps/web/src/features/register/LinkedRecordsSection.tsx` — Test: T077 person spec
- [X] T080 [US5] [FR-030, NFR-002] With every screen and dialog present, run the accessibility spec and the design-foundation test and fix findings — `web/` — Test: T072 and T041 green

## Phase 11: Polish and closing

- [X] T081 [P] [NFR-003, NFR-INT-10, NFR-INT-11] Offline run of the risk suites (TS-35), as `register-offline.test.ts`; first shown to fail on a planted outside call — `tests/integration/risk-offline.test.ts` — Test: this file
- [X] T082 [FR-030] Screenshot script (TS-28): every F-023 screen and dialog in light, register and risk page also dark and contrast, at 1440 × 900 and 390 × 844 — `tests/e2e/risk-screenshots.spec.ts`, `specs/023-risk-and-escalation-register/evidence/screens/` — Test: the spec writes every file
- [X] T083 [FR-030] Browser review: open each screenshot and the running app, compare with the target and `design-system.md`, fix what does not match, recapture, and list each defect and fix — `specs/023-risk-and-escalation-register/evidence/defects.md`, `web/` — Test: T041, T051, T072 stay green
- [X] T084 [P] [FR-021, FR-025, NFR-INT-11] Sandbox hand-off for a person: run `record-store-f023.contract.test.ts` (CON-08) and `record-store-f023-history.test.ts` (TS-23) in sandbox; check OI-F023-01, -02, -10, -11 — `specs/023-risk-and-escalation-register/sandbox-handoff.md` — Test: lists command and expected result for each
- [X] T085 [P] [FR-021, FR-024] Run book (request id, access log, escalation history, no new metric or alert and why) and rollback (revert F-023 and the five change requests, regenerate; F-032's reader first if merged) — `docs/runbook-f023.md` — Test: rollback steps match `plan.md`
- [X] T086 [P] [FS-R2-02, FS-RPT-01, FS-SOC-03, FS-POS-02, NFR-DAT-09, NFR-PERF-01, FS-INT-03, FS-NOT-04] Release notes draft, naming what is not built and who carries it (the Home "Open risks" card: OI-F023-12, owner; Release 2, F-027, F-035, F-022, F-031, F-036, F-016, F-032) — `docs/release-notes/F-023.md` — Test: each listed ID has a carrier
- [X] T087 [P] [FR-025, FR-030] Bring documents to as-built: architecture §15 and its sequences, connector impact, quickstart (browser filter `npm run test:e2e -- risk-`); UI-01's type marker and the Home card row in the UI contract (DEC-F023-15, OI-F023-12); TS-28, TS-31 (duplicate: reads 200 once, writes once) and TS-39 (not built) in the test strategy. `spec.md` is not edited; ADR and decision statuses are left for people — `docs/architecture/architecture.md`, `specs/023-risk-and-escalation-register/{connector-impact,quickstart,test-strategy}.md`, `specs/023-risk-and-escalation-register/contracts/risk-screens-ui.md` — Test: run quickstart §1 to §3
- [X] T088 [NFR-001, NFR-002, NFR-003, NFR-UX-09] NFR verification per D05: run each method, record Observed results; the 95% speed measure is recorded as deferred, not passed (WVR-PERF-01, owner decision 7 Dec 2026, record pending) — `specs/023-risk-and-escalation-register/implementation-notes.md` — Test: `npm run test:perf:risks`, `npm run test:e2e`
- [X] T089 [FR-019, NFR-RF-01] Security scan and threat-model check: each of T-01 to T-24 and flows F1 to F5 has its test passing or its residual named; scans for secrets, direct calls and Graph scopes; residency: no new component or region; infrastructure: none — `specs/023-risk-and-escalation-register/implementation-notes.md` — Test: `npx vitest run tests/security`, `gitleaks detect --source . --config .gitleaks.toml --no-banner`
- [X] T090 [FR-025, FR-030, FR-031] "How to read this change" note, plan documents updated, and items for the G5 pack: screens; E09 writing-audit check; DEC-F023-15; OI-F023-12 (FR-031 not met); spec wording for a person to correct (FR-030 "type strip", FR-031, the "duplicate" edge case); the "Risk matrix" pattern proposed to the design-system owner; other open items — `specs/023-risk-and-escalation-register/implementation-notes.md` — Test: reviewed at G5
- [ ] T091 [FR-025, SIM-CON-08] Final checks: build, test, lint, type check, security scan, door inventory, probe, and traceability; report any ID with no test as a gap rather than adding an empty citation (FR-031 is a known gap, OI-F023-12); repeat T005's `git diff` check — `specs/023-risk-and-escalation-register/traceability.md` — Test: `npm run build && npm run lint && npm run type-check && npm test`; `python3 governance/scripts/check_traceability.py --feature 023 --stage implement --report specs/023-risk-and-escalation-register/traceability.md`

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
| FR-019 | T024, T025, T030, T047 | T012, T031, T048 |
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
| FR-031 | none: not built (OI-F023-12) | T005 (note only) |
| NFR-001 | T028, T052 | T048, T053, T054 |
| NFR-002 | T049, T051, T072 | T050, T054, T080 |
| NFR-003 | T013, T081 | T018 |

Success criteria: SC-001 T019, T033, T035 · SC-002 T025, T047 · SC-003 T060, T061, T068 · SC-004 T061 · SC-005 T033, T034, T067 · SC-006 T047, T074, T077 · SC-007 T052 · SC-008 T013, T014 · SC-009 T006, T023, T027 · SC-010 T041, T082 · SC-011 not met (OI-F023-12).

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
| `review/tasks-feedback-1.md` | 7 Dec 2026 | `06d2951a592b` |
| `design/design-system.md`, shared parts and the Home card code | branch `sdd/F-051`, read with `git show`; not in this checkout until the coordinator's merge | not computed |

## Phase 12: Convergence

- [X] T092 [FR-007, FR-008, FR-009, FR-015, FR-016] CRITICAL: report the test-first gap for the code gate to decide. `implementation-notes.md` records no failing run before the code for the tests of T030, T067, T068, T072 (page spec) and T077 (links spec); T067 and T068 first ran against doors already built. List them as a P10 gap in the notes and the G5 pack; do not record a failing run that was not seen — `specs/023-risk-and-escalation-register/implementation-notes.md`, `governance/packs/023-risk-and-escalation-register/G5-pack.md` per Constitution P10 (contradicts)
- [X] T093 [FR-027, FR-001, FR-006, FR-007, FR-009, FR-010, FR-011, FR-015, FR-016] Run every answer-key `outcomes` entry through its door and compare allowed or refused, the reason's status and field, and that a refusal writes nothing. Today only `update` outcomes of four case groups are run; `escalate`, `clear`, `close`, `archive`, `create`, `owner-change`, link, relation and settings outcomes are not. Count what ran for each attempt kind and fail on 0. A mismatch is a finding to fix in the hub or the key builder, never by dropping the case — `tests/system/` per SC-003, SC-005, SC-006 (partial)
- [X] T094 [FR-027, FR-003, FR-004, FR-013, FR-014, FR-018] Compare the rest of the answer key with the running system: every `events` entry (recipients, not-notified count, no-contacts flag; today one of them), every `ratings` entry (rating and band; today none is read), and the linked person's page for each link case. Count what ran and fail on 0 — `tests/system/` per SC-001, SC-003, SC-006 (partial)
- [X] T095 [FR-001, FR-024] Failing test first: a title over 200 characters is answered "Enter a title.", and a description or actions over 4,000 gets only the general save message. Limit the three form fields to the contract's lengths, or say the field is too long and what to do — `apps/web/src/features/risks/{RiskForm.tsx,risk-messages.ts}`, `apps/web/src/shared/theme-components/form-fields.tsx` per FR-024 (partial)
- [X] T096 [FR-030] Put each F-023 screenshot next to its target in the G5 pack, naming the target section or picture it is compared with; the pack now points at the screenshot folder only — `governance/packs/023-risk-and-escalation-register/G5-pack.md` per SC-010 (partial)
- [X] T097 [FR-019, FR-017] The `risk-role-filter` surface names `risk-ring-fence.test.ts` as its check, but that file makes no role-filtered request. Add one that shows a hidden link never makes a match, or name the test that does — `tests/security/{risk-ring-fence.test.ts,ring-fencing-surfaces.ts}` per FR-019 (partial)

## Phase 13: Convergence

- [ ] T098 [FR-030] After T018, when the system starts on pack 2.13.0, retake the F-023 screenshots (`RISK_SHOTS=take npm run test:e2e -- risk-screenshots`), look at each beside its target, record what differs in `evidence/defects.md` and update section 7 of the G5 pack. The current pictures predate the three screen fixes and the final F-051 merge — `specs/023-risk-and-escalation-register/evidence/`, `governance/packs/023-risk-and-escalation-register/G5-pack.md` per SC-010 (partial)
- [X] T099 [FR-011, FR-024] Failing test first: a clearing note longer than 2,000 characters is cut short by the input without telling the user. Keep what was typed or pasted and say the note is too long and what to do, as T095 does for the risk form — `apps/web/src/features/risks/ClearEscalationDialog.tsx`, `tests/e2e/risk-escalation.spec.ts` per FR-024 (partial)
- [X] T100 [FR-024] Add the "too long" message of T095 and T099 to the message table of the UI contract — `specs/023-risk-and-escalation-register/contracts/risk-screens-ui.md` per plan: UI contract (partial)
- [X] T101 [FR-031, FR-019] Tests first: register F-051's "My work" Home "Open risks" card through the framework (OI-F023-12 closed by pr feedback 1). The full 5 × 5 matrix of the open risks the user may open, each cell with its count, its band in words and its band's colour from tokens, and a link to the register; a user with no open risk sees the empty state and no count; counts are taken after access filtering; F-051's card and section-title parts, with no colour, size or spacing literal. Unit tests, the answer key's 25 cells for every seeded user, a hidden risk changes no count, and the card in the browser specs and screenshot list — `apps/web/src/features/risks/{risk-home-card.ts,use-open-risks-card.tsx}`, `apps/web/src/shared/records/home-card-registry.ts`, `apps/web/src/features/shell/components/pages/HomeRowCards.tsx`, `tests/system/risk-home-card.test.ts`, `tests/e2e/risk-home.spec.ts` per SC-011, Story 2 scenario 6
