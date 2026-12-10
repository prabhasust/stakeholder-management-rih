# Tasks: Role lens (F-015)

**Ready for review.**

**Input**: Approved feature documents under `specs/015-role-lens/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`,
`contracts/`, `architecture/` (ADR-F015-01 to -06, CR-F015-01 to -05), `test-strategy.md`, `threat-model.md`,
`nfr-verification-plan.md`, `ring-fencing-residency.md`, `connector-impact.md`, `privacy-assessment.md`, `cost-model.md`,
`quickstart.md`).

**Prerequisites**: G3 valid (`python3 governance/scripts/check_gate.py --feature 015 --gate G3` → GATE CHECK PASSED,
**Observed** in this session). The G3 record (`governance/approvals/015-role-lens/G3.yaml`, `conditions: []`) carries four
notes (W1 to W4) for this list. Each is applied:

| G3 note | Where it is applied |
|---|---|
| W1: no route calls the scope-change action until F-049; test the action at connector level; add F-049 to `impact.md` | T002 (impact.md), T003 (connector-level test), T006 |
| W2: match on ids and decision facts, then read the asked fields for the shown page; log the request as one read; set `lensComplete` false when search stops without a cursor; correct the budget | T002 (budget text), T014, T018, T024 |
| W3: read the pending suggestions first, and read the AI settings only when there are some | T002 (budget text), T031, T033 |
| W4: set `more` to false when the cap is 0 | T031, T033 |

Tasks T002 and the later documentation tasks change plan documents, so G3 will report STALE for them (`plan.md` is not
changed; `nfr-verification-plan.md`, the contract files and `review/impact.md` are). That is expected (AGENTS.md "Stale
approvals"): a person re-approves them at the code gate. `tasks.md` is changed only by ticking boxes; anything else goes in
`specs/015-role-lens/implementation-notes.md`.

**Open, not decided here**: DEC-F015-02 and DEC-F015-03 (the security lead reviews the real Dataverse rules for
`HasHiddenLinksWithoutRole` and RS-21 and the scope-change action before any sandbox build), SC-007 (the owner's acceptance
of the screenshots), OI-F015-01 to OI-F015-03 and OI-F015-06 to OI-F015-08. No task decides any of them. Results on the
records mock are **early warning only** (NFR-INT-11); T044 hands the real-store parts to a person.

**Tests**: Included. Every requirement has a task that writes a failing test, placed before the task that makes it pass.
Each test task says what a caller observes. Test ids `TS-nn` are from `test-strategy.md`, which holds each pass and fail
criterion in full; a test task names the TS rows it writes and must meet every criterion in them.

**Organization**: By user story, in **dependency order**, not story number: the contract check; the record store,
access model, shell and connector changes (Foundational, mock before connector); the pack (US6, P1) before anything that
reads it; the lens rule and the shared lens on the lists (US1); the person and organisation pages and the coverage check
(US3); filter-not-a-wall proof (US2); suggested roles (US5, before the confirm rule, because the confirm rule reads
"shown pending suggestion"); the confirm rule (US4); and the doors' fault, served and budget proof (US6, part 2).

## Task line format

`- [ ] T### [P?] [US#?] Description — path(s) — trace IDs — test: TS-nn`

`[P]` means different files and no dependency on an incomplete task. Task numbers in "Dependencies" and "Parallel
examples" below match this list.

## Rules that apply to every task

- One task per commit, message `T### [FR-###] short summary` (AGENTS.md).
- Follow `governance/standards/code-readability-standard.md`: small functions, glossary names (stakeholder, interaction,
  link, role, record type, draft, confirmed, owner), comments that say why.
- A test must be seen to fail before the code that makes it pass is written. Record the first failing run (command and
  the failure seen) in `specs/015-role-lens/implementation-notes.md` as **Observed**.
- Every test that needs the running system uses `startSystem()` from `tests/helpers/started-system.ts` (FR-017, P10).
  Every test that shows records signs in as a seeded user and compares with the role lens answer key
  (`data/synthetic/answer-key/role-lens-answer-key.json`, FR-019). No hand-written fixture: test data comes from the pack
  generator. Where a test needs a case the pack lacks, extend the generator in T010 and T011, never the test. The
  100-record and 300-people cases are made in memory at test time by `data/synthetic/role-lens-volume.ts` (T012).
- No task writes a human-owned file: nothing under `.github/`, `governance/`, `prompts/`, `policy/`, `.claude/`, and not
  `AGENTS.md`, `CLAUDE.md` or `.specify/memory/constitution.md`. No CI workflow is needed, so nothing is written under
  `pipeline/proposed/`.
- No new package, no new service, no connector set to `live`, no real data, no deploy. Simulated mode only.
- The answer key is never loaded into the hub or a mock (FR-019).
- Web code calls the backend-for-frontend only; no secret or scope in browser code.

## Phase 1: Setup — contract check first (P5)

**Purpose**: the contract files are right before any code is written against them.

- [ ] T001 Write the failing contract test `tests/contract/role-lens-bff-contract.test.ts` (TS-01): parse `specs/015-role-lens/contracts/role-lens-bff.openapi.yaml` and `role-lens-answer-key.schema.json` with the existing contract-test helpers; the test fails (names the operation) for any `$ref` that does not resolve, any operation (`getRoleLensChoices`, `listLinkedRecords`, `listRoleSuggestions`) without security, 401, 403, 429, 503, a problem body, input limits and `additionalProperties: false`, and any CR delta of CR-F015-01 to -03 not yet in the files it names (F-016 `interaction-bff.openapi.yaml` 1.1.0: `lens`, `suggestion`, `rejectedSuggestions`, `suggestion_not_decided`, `suggestion_not_shown`; F-013 `records-bff.openapi.yaml`: `internalRole`, `externalRole`, `lens`, `lensComplete`; F-016 `record-store-hidden-links.openapi.yaml`: both answer fields; F-005 `record-store-webapi.openapi.yaml`: `suggestedPerson`). — `tests/contract/role-lens-bff-contract.test.ts` — FR-001, FR-002, FR-011, FR-014, FR-016, FR-017, FR-022 — test: TS-01
- [ ] T002 Fix every T001 finding in the contract files without changing any operation, field name, status code or limit the plan states, and apply the CR contract deltas: bump `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` to 1.1.0 (CR-F015-01 A, B, C, C2, D), add the lens parameters and `lensComplete` to `specs/013-record-screens-framework/contracts/records-bff.openapi.yaml` and RDC-14 to `record-door-conventions.md` (CR-F015-02 A), add the two answer fields to `specs/016-interaction-history/contracts/record-store-hidden-links.openapi.yaml` (CR-F015-03 B), add `suggestedPerson` and its `x-scope-rule` to `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` and describe the scope-change rule in `specs/006-access-model/contracts/record-store-access.openapi.yaml` (CR-F015-03 A). Then apply the G3 notes: add F-049 to `specs/015-role-lens/review/impact.md` (W1: no route calls the scope-change action until F-049) and correct the budget table in `specs/015-role-lens/nfr-verification-plan.md` (W2: ids and decision facts first, then the asked fields for the shown page, one logged read; W3: AI settings read only when a pending suggestion exists). — the files named — FR-001, FR-014, FR-017, FR-022, NFR-001 — test: TS-01

**Checkpoint**: T001 passes. Any other finding of the contract check is fixed before T003.

## Phase 2: Foundational — record store, access model, shell and AI-controls changes (mock before connector)

**Purpose**: the store, mock, connector and shared-module changes that every story needs (CR-F015-03, -04 E, -05).

- [ ] T003 [P] Write the failing store tests. `tests/contract/record-store-contract.test.ts` extended (TS-15): the `suggestedPerson` column reads and writes through CON-08; a role suggestion created with no person, a changed `suggestedPerson` or `targetRecord`, and a change of `action`, `user` or `time` once `action` is set are each refused 400 `SRIH:RS-21:<column>`; the hidden-links reply is `{HasHiddenLinks, HasHiddenLinksWithoutRole}` and the mock logs the caller as the signed-in user, never a service persona; a link change set that holds a failing link write leaves the suggestion pending (CR-F015-03 C). `tests/security/rs21-scope-change.test.ts` (TS-27, connector level only, because no route calls the action until F-049, W1): with suggestion rows created through the store, pending and decided, after the interaction moves scope or rises in sensitivity the row has the stricter values of both ends; after the person moves to Retail-facing or rises to restricted, a user who may open the interaction but not the person no longer gets the row; the reply counts each row once. `tests/system/role-lens-faults.test.ts` (TS-17, store part): for the new and changed store operations, the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate) give the plain busy result and lose no change; a data class filter test fails when the mock receives a field of a class it is not approved for; one request identifier runs from the web app to the mock's request log. `tests/integration/record-ai-suggestion-class.test.ts` runs unchanged. — `tests/contract/record-store-contract.test.ts`, `tests/security/rs21-scope-change.test.ts`, `tests/system/role-lens-faults.test.ts` — FR-010, FR-012, FR-014, FR-017, NFR-RF-01, NFR-INT-11, SIM-MCK-05, SIM-MCK-10, SIM-MCK-12, SIM-MCK-15, SIM-MCK-16, SIM-CON-08 — test: TS-15, TS-17, TS-27
- [ ] T004 [P] Write the failing tests for CR-F015-05 and CR-F015-04 E. `tests/unit/ai-field-mode-reader.test.ts`: `readAiFieldMode(store, "capture-item", "people")` answers `suggest` when no row is set, `off` for an `off` row and `unavailable` when the store fails; F-019's route tests are unchanged. `tests/unit/browser-marks.test.ts` extended: `writeRoleLensMark` then `readRoleLensMark` returns the same two ids; `clearSessionMarks` (sign-out) leaves no `srih.roleLens`; a stored value that is not two uuid-or-null fields reads as "All contexts". — `tests/unit/ai-field-mode-reader.test.ts`, `tests/unit/browser-marks.test.ts` — FR-007, FR-015 — test: TS-09 (settings part), TS-19
- [ ] T005 Build CR-F015-03 A in the records mock first. `packages/canonical-model/schemas/ai-suggestion.schema.json` (`suggestedPerson`, `x-required-when`, `x-scope-rule` `suggestion-stricter:`), `packages/canonical-model/table-rules.ts` (kind `suggestion-stricter`), `mocks/record-store/record-rules.ts` (RS-21 on create, change and recorded outcome), `mocks/record-store/draft-rule.ts` (a suggestion of another user's draft is hidden), `mocks/record-store/scope-change.ts` (`childrenOf`, `applyMove`: every suggestion whose target or person moves is re-set by RS-21 from both ends, in the same step as the links), `mocks/record-store/SPEC.md` (RS-21 row; `description.ts` `RULES` unchanged). Make the T003 mock-side tests pass. — files named — FR-010, FR-014, NFR-RF-01, SIM-MCK-05 — test: TS-15, TS-27
- [ ] T006 Build CR-F015-03 A in the connector and the access model: `connectors/record-store/` (column map `suggestedPerson` ↔ `_srih_suggestedperson_value` and `srih_suggestedperson@odata.bind`; updates of `ai-suggestion` send `action`, `user`, `time` only), `services/bff/src/access/record-facts.ts` (`scopeChangeFactsOf`) and `services/bff/src/api/scope-change-route.ts` (`SCOPED_RULES`) treat the new kind as `child-of`, so a request to change a suggestion's own scope is still refused naming `scope`. Add no route that calls the scope-change action (W1). Seed the new column from T011 later. Make the T003 connector-side tests pass. — files named — FR-010, FR-014, NFR-RF-01 — test: TS-15, TS-27
- [ ] T007 Build CR-F015-03 B and C: `mocks/record-store/hidden-links.ts` computes `HasHiddenLinksWithoutRole` (true only when an active link the caller may not read has no role; still as the signed-in user, no name, count or id, one access-log entry per call); the CON-08 port `hasHiddenLinks(id)` returns `{hidden, hiddenWithoutRole}`; F-016's existing callers are changed to read `hidden`. Make the T003 hidden-links and change-set tests pass. — `mocks/record-store/hidden-links.ts`, `connectors/record-store/`, `services/bff/src/api/interaction-write-doors.ts` (caller only) — FR-012, FR-014, NFR-RF-01 — test: TS-15
- [ ] T008 [P] Build CR-F015-05 and CR-F015-04 E: export `readAiFieldMode(store, table, column)` from `services/bff/src/assistant/ai-controls-routes.ts` (no route, list or setting changes); add `srih.roleLens` to `SESSION_MARK_KEYS` with `readRoleLensMark` and `writeRoleLensMark` in `apps/web/src/shared/shell/browser-marks.ts`. Make T004 pass. — `services/bff/src/assistant/ai-controls-routes.ts`, `apps/web/src/shared/shell/browser-marks.ts` — FR-007, FR-015 — test: TS-09, TS-19

**Checkpoint**: the store, mock and connector hold RS-21 and the second hidden-links answer; `npm test -- tests/contract/record-store-contract.test.ts` passes. Real-store parts stay open (DEC-F015-02, DEC-F015-03).

## Phase 3: User Story 6 — Every case can be tested from the synthetic data pack (Priority: P1)

**Goal**: every FR-018 case is in pack 2.13.0 with an answer-key entry written before the item, the seed matches, and two builds are identical.

**Independent Test**: build the pack twice from the same configuration, compare, run the pack checks, and confirm that every case in FR-018 has an answer-key entry (`npm run generate`, `npm run validate`, `npm run reconcile`).

- [ ] T009 [P] [US6] Write the failing pack tests `tests/unit/role-lens-pack.test.ts` (TS-22): two builds from the same configuration are byte-identical; every FR-018 item 1 to 10 is present, each with its answer-key entry, and the generation log shows the key written before the items; exactly 7 new interactions (six Draft, one Confirmed); the stakeholder-role links on every record the step creates number 20, split Policy setter 7, Customer / developer 6, Owner 3, Regulator 4 (each inside the relative 5% bands of FR-018 item 1); at least 6 meetings with one person in two roles, one meeting with three roles, and at least 4 people with two or more roles; at least two client roles, labelled placeholders; a link in the retired role; both scopes and each sensitivity for Regulator, a Retail-facing canary record with a Regulator link, and a record whose only Regulator link is to a person the test user may not open; every one of the six types has a record and one has no person link; every added link meets the eligibility rule of `data-model.md` §5 (no item of F-016, F-014 or F-051's answer keys is changed, and their suites run unchanged); the Local pack counts of 10 organisations, 40 people and 150 interactions still reconcile within 5% (at most 157 interactions); every person is in the cast; every item carries the simulated-data marker; no government, financial or health identifier; writing-audit entries exist under WVR-002; seed counts equal the pack's; `role-lens-volume.ts` makes 101 records of one type with one role for one person and 301 people for one organisation, in memory only. — `tests/unit/role-lens-pack.test.ts` — FR-018, FR-019, FR-020, FR-021, SYN-KEY-01, SYN-KEY-06, SYN-PRN-07, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16, SYN-SAF-01, SYN-SAF-10, SYN-SEED-01, SYN-SEED-04, SYN-TIM-01, SIM-DAT-10 — test: TS-22
- [ ] T010 [US6] Build the answer key and plan first: `data/synthetic/config/role-lens-plan.json` (cases, the placeholder client role name and draft texts, each invented value written under WVR-002 and recorded in the writing audit), `data/synthetic/role-lens-answer-key.ts` writing `data/synthetic/answer-key/role-lens-answer-key.json` (valid against `contracts/role-lens-answer-key.schema.json`): per case and seeded user, the expected list of each FR-004 surface for each stakeholder role, each client role, one pair and "All contexts"; the roles offered; the outcome and message of each save and confirm attempt, with the names and counts that must not appear for the hidden-person draft and the hidden suggestion; links, role source and log outcome after each suggestion is confirmed, changed, removed or left, which suggestions are not shown and what is shown with each setting of FR-015 off; both numbers for FR-018 item 8; the backends each item is seeded into (SYS-006). The key is not loaded into the hub or a mock. — `data/synthetic/config/role-lens-plan.json`, `data/synthetic/role-lens-answer-key.ts`, `data/synthetic/answer-key/role-lens-answer-key.json` — FR-019, FR-021, SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06, SYN-GEN-03, SYN-GEN-06, SYN-SAF-06, SYN-SAF-09 — test: TS-22
- [ ] T011 [US6] Build pack 2.13.0: `data/synthetic/role-lens-items.ts` (the 7 interactions of `data-model.md` §5, the added links on eligible existing items in item-id order, pending role suggestions carrying `suggestedPerson`, the answer key's role and no link; the step fails naming the case if too few items are eligible), wired into the generator; update `data/synthetic/seeds/sys-006.json` with each item's scope, sensitivity, responsible person, who may see it and the pack version, dates as offsets from T; run `npm run generate`, `npm run validate` and `npm run reconcile`. Make T009 pass except the volume part. — `data/synthetic/role-lens-items.ts`, `data/synthetic/seeds/sys-006.json`, `data/synthetic/generated/` — FR-018, FR-020, FR-021, SYN-SEED-01, SYN-SEED-04, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16, SYN-PRN-04, SYN-PRN-07, SIM-DAT-01, SIM-DAT-03, SIM-DAT-06, SIM-DAT-08 — test: TS-22
- [ ] T012 [US6] Build `data/synthetic/role-lens-volume.ts` (101 records of one type with the chosen role for one person; 301 people for one organisation; in memory, never written to a seed). Make the volume part of T009 pass. — `data/synthetic/role-lens-volume.ts` — FR-004, FR-018 — test: TS-22

**Checkpoint**: `npm run generate && npm run validate && npm run reconcile && npm test -- tests/unit/role-lens-pack.test.ts` pass; the earlier answer-key suites (F-014, F-016, F-051, F-048) pass unchanged.

## Phase 4: User Story 1 — Narrow any list to one role (Priority: P1) 🎯 MVP

**Goal**: one lens rule in the backend, one shared lens in the web app, shown on the removed list, the F-013 proving lists and the timelines.

**Independent Test**: in simulated mode, sign in as each seeded user; on each surface choose each stakeholder role, each client role, one pair and "All contexts", and compare with the answer key.

- [ ] T013 [P] [US1] Write the failing unit tests `tests/unit/role-lens-input.test.ts` (TS-02) and `tests/unit/role-lens-match.test.ts` (TS-03). Input: a role of the wrong side gives 400 `role_side_mismatch` naming the parameter; an id that is no role gives 400 `not_on_list`; an extra parameter is 400; on `listLinkedRecords` neither role chosen is 400 naming `internalRole`. Match: a record matches when any link the user may open holds the role; a pair matches across two links; a link with no role, a pending suggestion and a hidden link never make a record match; a person in two roles on one record lists that record once; "Any" in both groups matches every record. — `tests/unit/role-lens-input.test.ts`, `tests/unit/role-lens-match.test.ts` — FR-001, FR-002, FR-009, FS-DM-05, FS-ROL-01 — test: TS-02, TS-03
- [ ] T014 [P] [US1] Write the failing system tests through `startSystem()`: `tests/system/role-lens-choices.test.ts` (TS-07: active roles per side in order; a role added through F-014's role administration (FR-026 of F-014) is offered on the next call with no release; a retired role held by a link the user may open is offered last with `retired`; one held only by a hidden link and not chosen is not offered; a chosen role retired meanwhile is returned with `retired`; the reply never says how many links hold a role); `tests/system/role-lens-timeline.test.ts` (TS-04: `getTimeline` with `lens` on LS-02, LS-04 and LS-08; with the timeline's own role filter both apply, "Clear all filters" leaves the lens; a registered entry kind without `supportsLens` adds entries under All contexts and none with a role chosen; an empty page with a next page shows no W-08; a cursor made with one lens is refused with another); `tests/system/role-lens-lists.test.ts` (TS-06: the removed list, the proving lists and their keyword search apply the lens before paging, keep the list's own order across pages, repeat or lose no record, count more than 1,000 role links, set `complete` or `lensComplete` false at the 5,000 ceiling and when search stops without a cursor (W2); a table that is not one of the six types gives 400; a cursor used with another lens gives 400). — `tests/system/role-lens-choices.test.ts`, `tests/system/role-lens-timeline.test.ts`, `tests/system/role-lens-lists.test.ts` — FR-001, FR-003, FR-004, FR-006, FR-008, FR-022, FS-REG-08, FS-DM-06, BRU-009, FR-035, FR-026 — test: TS-04, TS-06, TS-07
- [ ] T015 [P] [US1] Write the failing web tests: `apps/web/src/shared/role-lens/role-lens-session.test.tsx` (TS-19: the choice is kept across pages and a reload, cleared at sign-out, a chosen role retired meanwhile stays chosen with "Retired", an id that is no role is removed, and the choice is never in the address); `apps/web/src/shared/role-lens/RoleLens.test.tsx` (TS-20 unit part: words W-01 to W-17 exactly; two labelled groups each with "Any" and one pill per role; "All contexts" sets both to "Any" in one action; arrow keys within a group, Tab between; `aria-checked`; the chosen pill has a tick and text, not colour alone; the summary is a polite live region); `apps/web/src/shared/role-lens/RoleLensBusy.test.tsx` (TS-26: on 503, 429 or no answer the page shows W-10 and "Try again" and the chosen role is still chosen). — `apps/web/src/shared/role-lens/role-lens-session.test.tsx`, `RoleLens.test.tsx`, `RoleLensBusy.test.tsx` — FR-002, FR-006, FR-007, FR-008, FR-016, NFR-002, NFR-UX-04, NFR-UX-05, NFR-UX-09, NFR-UX-10 — test: TS-19, TS-20, TS-26
- [ ] T016 [US1] Build the lens rule and the choices door: `services/bff/src/role-lens/lens-input.ts`, `lens-match.ts` (I-LENS-1 over links read as the user), `lens-choices.ts`; `services/bff/src/api/role-lens-doors.ts` with `getRoleLensChoices`; mount in `services/bff/src/server.ts`; serve `specs/015-role-lens/contracts/role-lens-bff.openapi.yaml` in `scripts/local-system/served-contracts.ts` (CR-F015-04 D); extend `generate:api-types` in `package.json` to write `apps/web/src/shared/role-lens/role-lens-types.ts`. Make T013 and the choices part of T014 pass. — files named — FR-001, FR-002, FR-003, FR-009, FR-017 — test: TS-02, TS-03, TS-07
- [ ] T017 [US1] Build CR-F015-01 A, the timeline: `services/bff/src/timeline/entry-kinds.ts` (`supportsLens`; `kindsFor` leaves out a kind without it when a lens is set), `timeline-merge.ts` (cursor bound to the lens), `services/bff/src/interactions/interaction-entry-kind.ts` (post-filter keeps an entry only when it passes `filters.role` and I-LENS-1; a lens counts as post-filtered for page limits), `services/bff/src/api/interaction-doors.ts` (`getTimeline` takes `lens`). Make the timeline part of T014 pass. — files named — FR-001, FR-004, FR-022 — test: TS-04
- [ ] T018 [US1] Build CR-F015-01 B and CR-F015-02 A, the list doors: `services/bff/src/api/interaction-removed-door.ts` (`listRemovedInteractions` takes `internalRole`, `externalRole`), `services/bff/src/api/record-doors.ts` (`listRecordsDoor`, `searchRecordsDoor`: six-type tables only; match on ids and decision facts, read the asked fields for the shown page, log the request as one read; cursor bound to query and lens; at most 50 store pages; `lensComplete` false at the ceiling and when search stops without a cursor, W2). Make the lists part of T014 pass. — files named — FR-004, FR-006, FR-009, NFR-001 — test: TS-06
- [ ] T019 [US1] Add the design rows first (design rule 2, CR-F015-04 F): `design/design-system.md` §8 and §12.5 gain `RoleLens` and `AiSuggestedMark` ("Built by F-015"); §10's line "role filter pills arrive with F-015" points to OI-F015-02. — `design/design-system.md` — FR-002, FR-004, FR-014, NFR-002 — test: none (document; read by T028)
- [ ] T020 [US1] Build the shared web lens: `apps/web/src/shared/role-lens/` (`RoleLens.tsx` from two `FilterPills` groups and a "All contexts" control, `role-lens-session.tsx` with `RoleLensProvider` and `useRoleLens`, `RoleLensSummary.tsx`, `RoleLensEmpty.tsx`, `role-lens-words.ts` with every sentence W-01 to W-17 in one place, `role-lens-client.ts`); mount the provider in the shell; skeleton of three pills while choices load; every pill at least 44 px at 390 px. No scope word, "role" not "persona". Make T015 pass. — files named — FR-002, FR-003, FR-006, FR-007, FR-008, FR-016, NFR-002 — test: TS-19, TS-20, TS-26
- [ ] T021 [US1] Show the lens on the lists: `apps/web/src/shared/records/ListFilterBar.tsx` (slot for `RoleLens`), `RecordList.tsx` and `records-client.ts` (send the lens on list and search for six-type tables; `RoleLensSummary`, `RoleLensEmpty`, W-15 on `lensComplete: false`), `apps/web/src/shared/timeline/timeline-client.ts` and `Timeline.tsx` (send `lens`; no empty words while a next page exists), `apps/web/src/features/interactions/RemovedInteractionsPage.tsx`, `apps/web/src/features/framework-proving/ProvingListPage.tsx` and `ProvingTimelinePage.tsx`. A list's own "Clear all filters" leaves the lens set. — files named — FR-004, FR-005, FR-006, FR-008, FR-022 — test: TS-04, TS-06, TS-20

**Checkpoint**: on `npm run start:local`, the removed list and the proving lists narrow by role and "All contexts" restores them. MVP: this phase with Phases 1 to 3.

## Phase 5: User Story 3 — See a person's or organisation's activity through one role (Priority: P1)

**Goal**: the person and organisation pages filter every linked-activity section by the chosen role, and every list of the six types is proved to carry the lens.

**Independent Test**: open the answer key's multi-role people as each seeded user; choose each pill and compare each section with the answer key; review screenshots at 1440×900 and 390×844.

- [ ] T022 [P] [US3] Write the failing system tests `tests/system/role-lens-linked-records.test.ts` (TS-05) through `startSystem()`: `listLinkedRecords` for a person and for an organisation per seeded user equals the key; the lens is applied before the 100 cut (101 rows from `role-lens-volume.ts`: all 100 shown match, `more` is true); an organisation of 301 people gives `rollUpComplete` false and the page says so with or without a role chosen; count tiles equal the filtered counts (W-12); Roles seen, header, details and owners are unchanged by the lens; where another person held the role the record is listed and W-07 is shown; the number listed may differ from Roles seen for the FR-018 item 8 person (both numbers equal the key); neither role chosen is 400. — `tests/system/role-lens-linked-records.test.ts` — FR-004, FR-006, FS-REG-04, FS-DM-05, FS-ROL-01, FR-055 — test: TS-05
- [ ] T023 [P] [US3] Write the failing browser test `tests/e2e/role-lens-a11y.spec.ts` (TS-20 e2e part) through the started system: on the person and organisation pages the lens shows under the tabs with "All contexts" and both groups; keyboard use of every pill and "Confirm" with a visible focus ring; the chosen pill and the "AI suggested" mark are announced; at 390×844 every pill is reachable and each chosen pill is visible; axe finds no violation in each state of `contracts/role-lens-ui.md` §6. — `tests/e2e/role-lens-a11y.spec.ts` — FR-004, FR-006, NFR-002, NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06 — test: TS-20
- [ ] T024 [US3] Build `listLinkedRecords`: `services/bff/src/register/linked-records.ts` (`linkedListsOf` takes an optional keep-predicate applied before the 100 cut; organisation roll-up unchanged at 300), `services/bff/src/api/role-lens-doors.ts` (`listLinkedRecords`, reusing F-014's person, organisation and roll-up reads; links read 30 artefact ids a call; match on ids first, then read the asked fields for the shown page, W2). Make T022 pass. — files named — FR-001, FR-004, FR-006, FR-010 — test: TS-05
- [ ] T025 [US3] Build the pages (CR-F015-02 B): `apps/web/src/features/register/PersonRecordPage.tsx` and `OrganisationRecordPage.tsx` show `RoleLens` under the tabs (design §12.1); with a role chosen `LinkedRecordsSection.tsx` and the count tiles read `listLinkedRecords`; the person page shows W-07; the Interactions tab sends `lens`; header, details, owners and Roles seen are not filtered. Make T023 pass for these pages. — `apps/web/src/features/register/PersonRecordPage.tsx`, `OrganisationRecordPage.tsx`, `LinkedRecordsSection.tsx` — FR-004, FR-006, FR-008 — test: TS-05, TS-20
- [ ] T026 [P] [US3] Write the failing coverage test `tests/system/role-lens-coverage.test.ts` (TS-14), as specified in `contracts/role-lens-ui.md` §8: contract part (every served read door carries a valid `x-srih-role-lens`; each `required` operation takes `internalRole` and `externalRole` or `lens`; each `served-by` target exists and is `required`), screen part (every route of `scripts/list-routes.ts` rendered in simulated mode with a recording client; a page that calls a `required` operation shows `data-testid="role-lens"`), exclusions by name (`LENS_EXCLUDED_SURFACES`, each with its reason, the Ask `SourcesList.tsx` and the form pick lists among them), and the self-test: a fixture door with no marker fails and is named, a fixture page without the lens fails, a fixture with the lens and its own role filter passes. — `tests/system/role-lens-coverage.test.ts` — FR-005, FS-POS-08, SC-005 — test: TS-14
- [ ] T027 [US3] Build the coverage check and the markers (CR-F015-02 C, ADR-F015-06): add the one or two `x-srih-role-lens` lines to every served read door of F-004, F-006, F-008, F-009, F-010, F-012, F-013, F-014, F-016, F-019 and F-028 as the table of CR-F015-02 part C lists (no request or reply changes), `LENS_EXCLUDED_SURFACES` and the check itself under `tests/system/` helpers. Make T026 pass. — the served contracts under `specs/*/contracts/`, `tests/system/role-lens-coverage.test.ts` helpers. Home and its cards stay on `LENS_EXCLUDED_SURFACES` (OI-F015-02; F-023's Home card, its FR-031, is the first that may fill one, so the exclusion is revisited then). — FR-005, FR-017, FR-031 — test: TS-14
- [ ] T028 [US3] Pictures for P21: add `npm run test:e2e:shots-role-lens` (`playwright test --config tests/e2e/playwright.config.ts role-lens-screenshots.spec.ts`) to `package.json`; write `tests/e2e/role-lens-screenshots.spec.ts` (TS-21) taking every screen, state, viewport and theme of `contracts/role-lens-ui.md` §6 from the system started by `npm run start:local`; run it and write the pictures and a side-by-side note against design §12.1 to `specs/015-role-lens/evidence/`; fix each difference or record its reason. The owner's acceptance (SC-007) is theirs, before G5; this task does not record it. — `tests/e2e/role-lens-screenshots.spec.ts`, `package.json`, `specs/015-role-lens/evidence/` — FR-004, NFR-002, SC-007 — test: TS-21

**Checkpoint**: Story 3 and the coverage check pass; a list of the six types with no lens fails the check by name.

## Phase 6: User Story 2 — The role lens is a filter, not a wall (Priority: P1)

**Goal**: no lens result, total, role offered or empty state shows or counts what the user may not open; "All contexts" equals the list without the lens.

**Independent Test**: for each seeded user and each surface, compare "All contexts" with the list before the lens was used; run the ring-fencing pack and the canary sweep with each role chosen.

- [ ] T029 [P] [US2] Write the failing tests. `tests/system/role-lens-answer-key.test.ts` (TS-08): for every answer-key entry, each seeded user × each surface (LS-01 to LS-08) × each stakeholder role, each client role, one pair and "All contexts" lists exactly the key; "All contexts" equals the list without the lens; the hidden-only-link record is absent for its role and still listed under "All contexts"; a Retail-facing canary record with a role link never reaches a Network user (record, canary or any count); a direct link opens whatever role is chosen; another user's draft is never listed and the owner's own draft only where that list already shows drafts; totals and the empty state count only what the user may open. `tests/security/ring-fencing-pack.test.ts` extended and the canary sweep spec repeated with each stakeholder role chosen on LS-01 to LS-08 (TS-18): 0 canaries outside their scope. — `tests/system/role-lens-answer-key.test.ts`, `tests/security/ring-fencing-pack.test.ts`, the canary sweep spec under `tests/e2e/` — FR-009, FR-010, FR-027, FR-029, FS-ROL-04, FS-ACC-03, FS-ACC-04, FS-INT-06, FS-DM-03, BRU-001, BRU-003, NFR-RF-01, SC-001, SC-002 — test: TS-08, TS-18
- [ ] T030 [US2] Build CR-F015-04 A to C and fix every leak T029 finds: `mocks/ring-fence-probe/door-registry.ts` (the three new read doors and the lens variants of `getTimeline`, `listRemovedInteractions`, `listRecords`, `searchRecords`), `tests/security/ring-fencing-surfaces.ts` (LS-01 to LS-08 with a lens role chosen, `builtBy: "F-015"`, and the suggestion rows), the canary sweep. Any fix is in the lens rule or the doors, never in a test. Run `npm run probe`. Make T029 pass. — files named — FR-009, FR-010, FR-017, NFR-RF-01 — test: TS-08, TS-18

**Checkpoint**: SC-001 and SC-002 hold on the mock (early warning only, NFR-INT-11).

## Phase 7: User Story 5 — A suggested role is marked until a person confirms it (Priority: P2)

**Goal**: F-016's form shows each shown pending suggestion as a pre-filled row marked "AI suggested"; the save creates the link, derives the role source and records each outcome in one change set; nothing is shown for a person or setting that forbids it.

**Independent Test**: open the pack's drafts with pending suggestions in F-016's form; accept some, change others, remove others, leave some; compare saved links, role source and each log outcome with the key; repeat with the "people" mode Off, the "roles" mode Off and all AI switched off.

- [ ] T031 [P] [US5] Write the failing system tests `tests/system/role-suggestions-read.test.ts` (TS-09) through `startSystem()`: `listRoleSuggestions` gives S1 to S4 as in `data-model.md` §2; `role: null` for a retired or wrong-side role; with the "people" mode Off, the "roles" mode Off or all AI off the reply is empty and a pending entry stops no save and no confirm; unreadable settings give 503; a non-owner gets 404; the pending suggestions are read first and the AI settings only when there are some (W3: a draft with none makes no settings read); at most the cap of research R-12 are shown, with `more` true when rows are held back and `more` false when the cap is 0, including a draft with 38 or more links (W4); a suggestion for a person the draft already links, or the owner may not open, is not shown, not counted and blocks nothing. — `tests/system/role-suggestions-read.test.ts` — FR-014, FR-015, FS-ROL-03, FS-AIG-01, FS-AIG-06, FS-AIC-01, FS-ACC-03, FS-ACC-04 — test: TS-09
- [ ] T032 [P] [US5] Write the failing save, web and security tests. `tests/system/role-suggestion-save.test.ts` (TS-10): accept gives a link with role source `ai-confirmed` and outcome `accepted`; change gives `user` and `edited`; remove gives no link and `rejected`; leave gives 400 with the W-19 sentence, nothing saved and the entry still pending; a foreign or not-shown id, a row for a different person, one id on two rows, an id both kept and rejected, and either input on create or on a confirmed interaction each give 400 `suggestion_not_shown` with one body and nothing saved; two rows with the same pair give one link `ai-confirmed` and both outcomes; a later save keeps `ai-confirmed`; a body that claims a role source is ignored; the store failing mid change set leaves no link and the entry pending; the store applying and the reply lost, same key again, gives `outcome_unknown`; 25 pending rows made at test time show 19, a full save of the 19 with a new date and 20 topic writes succeeds within 60 writes, then the other 6 show and a confirm waits for them; `user` and `time` are set by the backend. `apps/web/src/features/interactions/suggested-rows.test.tsx` (TS-13): a row with the mark and "Confirm"; a row with no role and no mark; on 503 W-18 with "Try again", no Save, typed input kept, and a successful retry brings the rows and Save; W-19 on an undecided row; W-21 when `more`; the body sends `suggestion` and `rejectedSuggestions`, never a role source. `tests/security/rs21-suggestion-access.test.ts` (TS-16): per seeded user, rows of a person that user may not open are hidden before and after the outcome (RL-CAPTURE-OUTCOME-HIDDEN: its owner reads the row; `network-general` opens the interaction and gets no row, person, link or count); another user's draft's rows are hidden. — `tests/system/role-suggestion-save.test.ts`, `apps/web/src/features/interactions/suggested-rows.test.tsx`, `tests/security/rs21-suggestion-access.test.ts` — FR-011, FR-014, FS-AIC-02, FS-AIC-03, FS-AIG-03, FS-AIG-04, BRU-002, NFR-AI-06, NFR-AI-11, NFR-AI-12, NFR-DAT-01, NFR-UX-10, SYN-KEY-02, SC-004 — test: TS-10, TS-13, TS-16
- [ ] T033 [US5] Build `services/bff/src/role-lens/role-suggestions.ts` (shown pending suggestions S1 to S5, the cap of research R-12, suggestions read before the settings, `readAiFieldMode` for `capture-item.people` and `capture-item.roles` and `readAiSwitch`, fail closed, `more` false when the cap is 0) and the door `listRoleSuggestions` in `services/bff/src/api/role-lens-doors.ts`. Make T031 pass. — files named — FR-014, FR-015, FR-010 — test: TS-09
- [ ] T034 [US5] Build CR-F015-01 C, C2 and F: `services/bff/src/role-lens/suggestion-outcomes.ts` (role source derived, never from the body; `action`, `user`, `time` for each shown suggestion in the same change set as the links), `services/bff/src/interactions/interaction-write-input.ts` (`LinkInput.suggestion`, `InteractionChange.rejectedSuggestions`, the refusals `suggestion_not_decided` and `suggestion_not_shown`), `services/bff/src/api/interaction-write-doors.ts` (`updateInteraction` reads the AI settings and the shown suggestions of a draft; a failed settings read is 503 and nothing changes; a save that leaves a person and role as they are keeps the role source). Make the save part of T032 pass. — files named — FR-011, FR-014, FR-016 — test: TS-10, TS-16
- [ ] T035 [US5] Build the form rows: `apps/web/src/shared/components/AiSuggestedMark.tsx` (icon and visible "AI suggested", screen-reader text W-17), `apps/web/src/features/interactions/InteractionForm.tsx`, `PeopleGrid.tsx` and `interaction-client.ts` (call `listRoleSuggestions` after the form loads; a row counts as decided only when the user confirms, picks a role or removes it; send `suggestion` per kept row and `rejectedSuggestions`; W-18 with "Try again" and no Save until the call answers; W-19 on an undecided row; W-21 when `more`; the mark goes once the link exists). Build no second role form and no new route that creates a link. Make the web part of T032 and the suggestion states of T023 pass. — files named — FR-011, FR-013, FR-014, FR-016, NFR-002 — test: TS-13, TS-20

**Checkpoint**: Story 5 passes on the mock. RS-21's real-store proof waits for DEC-F015-03 and a person (T044).

## Phase 8: User Story 4 — A role for every person before a record is confirmed (Priority: P1)

**Goal**: F-016's confirm refuses a draft with a link with no role, a shown pending suggestion, or a hidden role-less link, with one sentence that names and counts nobody.

**Independent Test**: as the owner of each of the pack's draft interactions, try to confirm through F-016's confirm route and compare with the answer key.

- [ ] T036 [P] [US4] Write the failing system tests `tests/system/role-lens-confirm.test.ts` (TS-11) and `tests/system/role-change-reflected.test.ts` (TS-12) through `startSystem()`. Confirm in order C1 to C4 of `data-model.md` §6: a visible role-less link gives "Each person needs a role before you can confirm. Add the missing roles."; a shown pending suggestion gives the same sentence; RL-DRAFT-HIDDEN-ROLELESS gives the same sentence word for word, with no name or count of the hidden person in the body, the log or the message; any other hidden link gives F-016's own sentence; a not-shown pending suggestion lets the confirm through; a draft with every role set, an internal person and an external person (or a type set as "internal only") becomes Confirmed; each refusal changes nothing; a store that cannot answer C1 or C2 gives 503 and the draft stays Draft; every pack draft meeting the rules confirms. A form save with any person row without a role saves nothing and creates no link (message "Every person needs a role. Choose a role or remove: (names)."). A role changed through F-016's form on a confirmed interaction shows in the lens and in Roles seen at the next read. — `tests/system/role-lens-confirm.test.ts`, `tests/system/role-change-reflected.test.ts` — FR-011, FR-012, FR-013, FS-ROL-02, FS-DM-01, FS-DM-02, FS-DM-04, FS-REG-04, FS-INT-06, SC-003 — test: TS-11, TS-12
- [ ] T037 [US4] Build CR-F015-01 D: `services/bff/src/interactions/confirm-rules.ts` and `confirmInteraction` in `services/bff/src/api/interaction-write-doors.ts` check in the order C1 to C4: C1 adds a shown pending suggestion (as `listRoleSuggestions` would show it to the owner) and `HasHiddenLinksWithoutRole`, both answered with `confirm_rule_role_missing` and its fixed sentence; the settings read for C1 happens only when a pending suggestion exists (W3); the description and the comment of `confirm-rules.ts` say so. No new reply field. Make T036 pass. — files named — FR-011, FR-012, FR-016 — test: TS-11, TS-12

**Checkpoint**: SC-003 holds on the mock; F-016's open item "a draft link with no role that the owner can no longer read would not stop a confirm" is closed in `implementation-notes.md`.

## Phase 9: User Story 6, part 2 — Every new door and store operation passes its fault, served and budget proof (Priority: P1)

**Goal**: every record-store operation and every door this feature adds or changes has its contract, five fault, data class filter and request identifier tests, is reached through the one start command, and stays within its call budget; the simulated suite passes offline.

**Independent Test**: `npm test -- tests/system/role-lens-faults.test.ts tests/system/role-lens-served.test.ts tests/system/role-lens-call-budget.test.ts`.

- [ ] T038 [P] [US6] Write the failing tests: `tests/system/role-lens-faults.test.ts` extended with the door part (TS-17): for `getRoleLensChoices`, `listLinkedRecords`, `listRoleSuggestions` and the changed doors `getTimeline`, `listRemovedInteractions`, `listRecords`, `searchRecords`, `updateInteraction` and `confirmInteraction`, each of down, slow (10-second delay), throttled (429), bad data and duplicate gives the plain busy reply, nothing partial and no lost change; the data class filter test; one request identifier from the web app to the mock's request log. `tests/system/role-lens-served.test.ts` (TS-23): each new and each changed door and each new screen is reached through `startSystem()` in simulated mode, and the route inventory shows no new route that creates a link. `tests/system/role-lens-call-budget.test.ts` (TS-24): store calls per door stay within the corrected budgets of `nfr-verification-plan.md` on the Local pack. — `tests/system/role-lens-faults.test.ts`, `tests/system/role-lens-served.test.ts`, `tests/system/role-lens-call-budget.test.ts` — FR-013, FR-016, FR-017, NFR-001, NFR-UX-10, SIM-MCK-05, SIM-MCK-10, SIM-MCK-12, SIM-MCK-15, SIM-MCK-16, SIM-CON-08, SC-009 — test: TS-17, TS-23, TS-24
- [ ] T039 [US6] Fix every T038 finding in the doors and the web busy handling (never in a test), register the three new doors and the changed ones in `mocks/ring-fence-probe/door-registry.ts` and `tests/system/door-inventory.test.ts` if T030 left any out, and add `vitest.role-lens-offline.config.ts` (modelled on `vitest.interaction-offline.config.ts`: every connection to a host other than this computer refused by `tests/support/offline-setup.ts`; includes `tests/**/role-lens-*.test.ts`, `tests/**/role-suggest*.test.ts`, `tests/**/rs21-*.test.ts`) so the whole simulated suite of this feature passes with no tenant and no internet. Run `npm test -- --config vitest.role-lens-offline.config.ts`. — `vitest.role-lens-offline.config.ts`, the doors named — FR-016, FR-017, NFR-003, NFR-INT-09, NFR-INT-10, NFR-SEC-D07, NFR-PERF-02 — test: TS-17, TS-23, TS-24, TS-25

**Checkpoint**: SC-009 holds; the simulated suite passes offline on synthetic data only.

## Phase 10: Polish and cross-cutting closing tasks

- [ ] T040 [P] Observability check: a test in `tests/system/role-lens-faults.test.ts` reads the backend log and the access log after each new door: one correlation identifier per request, each hidden-links question and each suggestion outcome is one access-log entry (who, when), and no log line holds a role-less hidden person's name or a suggestion's person. Fix gaps in the doors. Note in `implementation-notes.md` that no new alert is added (plan "Cost, run and support impact"). — `tests/system/role-lens-faults.test.ts`, `services/bff/src/api/role-lens-doors.ts` — FR-010, FR-014, FR-017, NFR-DAT-01 — test: TS-17, TS-10
- [ ] T041 [P] Security: confirm each threat T-01 to T-19 of `threat-model.md` has a passing test with its pass and fail criterion (list the test per threat in `implementation-notes.md`), run `npx vitest run tests/security/foundation-scan.test.ts` and `npm test -- tests/security`; label every result on the mock **early warning only** (T-14). `gitleaks detect --source . --config .gitleaks.toml --no-banner` is run by a person (`not run` here with the reason). — `specs/015-role-lens/implementation-notes.md` — FR-010, FR-014, NFR-RF-01, NFR-INT-11 — test: TS-16, TS-18, TS-27
- [ ] T042 [P] Residency and scope checks: run `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py` and record the results; the plan adds no region, no service, no Graph scope and no application permission (nothing is edited). — `specs/015-role-lens/implementation-notes.md` — FR-017, NFR-003 — test: scripts named
- [ ] T043 [P] Performance: no long speed run here (WVR-PERF-01, owner decision 7 Dec 2026). Run TS-24's store-call budgets and write in `implementation-notes.md` that the 3-second target for 95% of requests is measured in the single end-to-end pass before F-036 and that no new `test:perf:*` script is added. — `specs/015-role-lens/nfr-verification-plan.md`, `specs/015-role-lens/implementation-notes.md` — NFR-001, NFR-PERF-01, NFR-PERF-02, NFR-PERF-09 — test: TS-24
- [ ] T044 [P] Write the sandbox hand-off note `specs/015-role-lens/evidence/sandbox-handoff.md`: what a person must run in sandbox mode and what stays unproven on the mock — RS-21 in Dataverse (DEC-F015-03), `HasHiddenLinksWithoutRole` (DEC-F015-02), the scope-change action (no route until F-049), parity of the contract tests in simulated and sandbox mode, and access rules, AI behaviour and report security, whose evidence comes from real services only. — `specs/015-role-lens/evidence/sandbox-handoff.md` — FR-010, FR-017, NFR-INT-11, NFR-SEC-D07 — test: none (document)
- [ ] T045 [P] Documents and diagrams: bring `docs/architecture/architecture.md` §23 from "proposal, plan stage" to as built (context, containers, trust boundaries, the six text sequences S1 to S6 each with its failure path); set the status of ADR-F015-01 to -06 and CR-F015-01 to -05 to what was built; update `specs/015-role-lens/connector-impact.md` (D11) for CON-08 and the records mock. — `docs/architecture/architecture.md`, `specs/015-role-lens/architecture/`, `specs/015-role-lens/connector-impact.md` — FR-017, FR-013 — test: none (documents)
- [ ] T046 NFR verification per D05: fill `specs/015-role-lens/nfr-verification-plan.md` with the observed result of each row (NFR-001 budgets; NFR-002 axe, keyboard and pictures; NFR-003 offline run; NFR-RF-01; NFR-DAT-01; NFR-AI-06), each labelled **Observed** or **not run** with the reason. — `specs/015-role-lens/nfr-verification-plan.md` — NFR-001, NFR-002, NFR-003, NFR-UX-10, NFR-AI-06 — test: TS-20, TS-21, TS-24, TS-25
- [ ] T047 Run book, monitoring and rollback, then docs and release notes draft: `docs/runbook-f015.md` (start, health, the lens and suggestion doors, what each refusal means, how to roll back by reverting the F-015 merge, the `suggestedPerson` column staying in the store, rebuilding pack 2.12.0 with `npm run generate`), `docs/release-notes/f-015.md`. — `docs/runbook-f015.md`, `docs/release-notes/f-015.md` — FR-016, NFR-002 — test: none (documents)
- [ ] T048 Final checks and the pull request note: run `npm run build`, `npm test` (full suite; on this Mac `npx vitest run --maxWorkers=3`), `npm run lint`, `npm run type-check`, `npx vitest run tests/security/foundation-scan.test.ts`, `npm run probe` and `python3 governance/scripts/check_traceability.py --feature 015 --stage implement`; write `specs/015-role-lens/implementation-notes.md` with a "How to read this change" section per pull request (code readability standard, RD-29), the first failing run of each test, the plan documents updated (for G5's stale approvals), and results labelled **Observed** or **not run**. Tick no box for a check that did not pass. — `specs/015-role-lens/implementation-notes.md` — FR-001 to FR-022, NFR-001 to NFR-003 — test: all

## Required task types (preset addendum)

| Type | Where |
|---|---|
| Contract files and contract tests before code | T001, T002 |
| Unit tests, then the code | T013 → T016; T015 → T020; T004 → T008 |
| Access tests: grant and refusal; new surfaces in the ring-fencing pack | T003, T029, T030, T032 (TS-16), T036 |
| Mock service and its seed before the connector | T005 (mock, RS-21, scope change), T007 (mock hidden links), then T006 and T007 (connector); seed in T011. No new mock service: the records mock is changed |
| Connector work in simulated mode: specification (D11), mapping, contract tests, five fault tests, data class filter | T003, T006, T007, T038, T045 |
| Note of what a person must run in sandbox mode | T044 |
| Accessibility for each new screen | T015, T023, T028 |
| Observability: correlation id, logs, metrics, alerts | T038 (request id), T040; no new alert |
| Security: threat-model controls and tests; scans | T041 |
| Residency check | T042 |
| Performance test for each budget | T043 (budgets; timing deferred under WVR-PERF-01) |
| Infrastructure code | Not applicable: the plan adds no resource, region or service (`plan.md` "Processing location") |
| Documents and diagrams | T019, T045, T047 |
| Mandatory closing tasks (NFR verification, scan, run book, release notes, "How to read this change") | T046, T041, T047, T048 |

## Coverage

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T013, T016, T017, T024 | T013, T014, T029 |
| FR-002 | T013, T016, T020 | T013, T015 |
| FR-003 | T016, T020 | T014 |
| FR-004 | T018, T021, T024, T025, T028 | T014, T022, T023 |
| FR-005 | T021, T026, T027 | T026 |
| FR-006 | T018, T020, T021, T024 | T015, T022 |
| FR-007 | T008, T020 | T004, T015 |
| FR-008 | T020, T021, T025 | T014, T015 |
| FR-009 | T016, T018, T030 | T029 |
| FR-010 | T024, T030, T033 | T029, T032 (TS-16), T003 (TS-27) |
| FR-011 | T034, T035, T037 | T032, T036 |
| FR-012 | T007, T037 | T036 |
| FR-013 | T035 | T036, T038 |
| FR-014 | T005, T006, T033, T034, T035 | T003, T031, T032 |
| FR-015 | T008, T033 | T004, T031 |
| FR-016 | T020, T034, T039 | T015, T038 |
| FR-017 | T016, T027, T030, T039 | T003, T038 |
| FR-018 | T011 | T009 |
| FR-019 | T010 | T009 |
| FR-020 | T011 | T009 |
| FR-021 | T010, T011 | T009 |
| FR-022 | T017, T021 | T014 |
| NFR-001 | T018, T043 | T038 (TS-24) |
| NFR-002 | T020, T035, T028 | T015, T023 |
| NFR-003 | T039 | T039 (TS-25) |

The trace IDs of the baseline documents that the spec cites (FS-, SIM-, SYN-, BRU-, NFR-) are listed on the task that
carries them; `python3 governance/scripts/check_traceability.py --feature 015 --stage tasks` lists any left over.

## Dependencies and execution order

- **T001 → T002** first. Nothing else starts until T001 passes.
- **Phase 2**: T003 and T004 [P]; T005 (mock) → T006 → T007 (connector, same files); T008 [P] with T005 to T007.
- **Phase 3 (US6)**: T009 [P] → T010 (key) → T011 (items) → T012. T011 needs T005 and T006 (the `suggestedPerson` column).
  Everything that reads the pack waits for T011.
- **Phase 4 (US1)**: T013, T014, T015 [P] → T016 → T017, T018 (after T016; T017 and T018 touch different files) → T019 →
  T020 → T021. T014 needs T011. T017 and T018 need T008.
- **Phase 5 (US3)**: T022, T023, T026 [P] (T022 needs T012) → T024 → T025; T027 after T026 and T016; T028 after T025 and T019.
- **Phase 6 (US2)**: T029 [P] → T030. T029 needs T021 and T025 (every surface exists).
- **Phase 7 (US5)**: T031, T032 [P] (need T011 and T008) → T033 → T034 → T035. T035 needs T020 for shared words.
- **Phase 8 (US4)**: T036 [P] (needs T033) → T037 (needs T007, T033 and T034).
- **Phase 9 (US6 part 2)**: T038 [P] → T039 (needs every door built).
- **Phase 10**: T040 to T045 [P] after T039; T046 and T047 after them; T048 last.
- **User story independence**: US1 stands alone after Phases 1 to 3. US3 and US2 need US1's lens. US4 needs US5's read side
  (FR-012 reads "shown pending suggestion"). US6 is first (pack) and last (door proof).

## Parallel examples

```text
# After T002:           T003 (store tests)      T004 (AI reader and browser-mark tests)
# Beside T005 to T007:  T008 (CR-F015-05, -04 E; no shared file with them)
# Before US1 build:     T013 (lens unit)   T014 (choices, timeline, lists)   T015 (web lens)
# Before US3 build:     T022 (linked records)   T023 (a11y e2e)   T026 (coverage)
# Before US5 build:     T031 (suggestions read)   T032 (save, form, RS-21 security)
# Closing, after T039:  T040 (observability)   T041 (security)   T042 (residency)   T043 (performance)
#                       T044 (sandbox note)    T045 (documents)
```

## Implementation strategy

1. **MVP**: Phases 1 to 4 (contract check, store, pack, US1): the shared lens on the removed list, the proving lists and
   the timelines, with the pack and its answer key. Stop and validate with `npm run start:local`.
2. Add US3 (person and organisation pages, coverage check), then US2 (filter-not-a-wall proof on every surface). These
   three P1 stories are what the product owner judges (SC-007).
3. Add US5 (suggested roles, P2) and then US4 (confirm rule), which reads US5's "shown" rule.
4. Close with the doors' proof (US6 part 2) and the closing tasks. Each phase ends with a checkpoint that can be run on
   its own; commit one task at a time.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/015-role-lens/spec.md` | G2-approved | `f6ce17843085` |
| `specs/015-role-lens/plan.md` | G3-approved | `b84c204d8ea3` |
| `specs/015-role-lens/data-model.md` | G3-approved | `c848f3e4bcd6` |
| `specs/015-role-lens/research.md` | G3-approved | `95f45e76d325` |
| `specs/015-role-lens/threat-model.md` | G3-approved | `b3b53b1401d1` |
| `specs/015-role-lens/test-strategy.md` | plan stage | `643235a0d562` |
| `specs/015-role-lens/nfr-verification-plan.md` | plan stage | `8a28b8ae195b` |
| `specs/015-role-lens/contracts/role-lens-bff.openapi.yaml` | G3-approved | `6e4a905e9d69` |
| `specs/015-role-lens/contracts/role-lens-ui.md` | G3-approved | `a1bf1ba6d1cd` |
| `governance/approvals/015-role-lens/G3.yaml` | 2026-12-11 | not hashed |
