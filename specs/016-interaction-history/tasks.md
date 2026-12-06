# Tasks: Interaction history (F-016)

**Ready for review.**

**Input**: Approved feature documents under `specs/016-interaction-history/` (`spec.md`, `plan.md`, `research.md`,
`data-model.md`, `contracts/`, `architecture/`, `test-strategy.md`, `threat-model.md`, `nfr-verification-plan.md`,
`ring-fencing-residency.md`, `connector-impact.md`, `privacy-assessment.md`, `cost-model.md`, `quickstart.md`).

**Prerequisites**: G3 valid (`python3 governance/scripts/check_gate.py --feature 016 --gate G3` → GATE CHECK PASSED,
**Observed** in this session). The G3 record (`governance/approvals/016-interaction-history/G3.yaml`, 6 Dec 2026,
`conditions: []`; its `notes` carry seven items for the tasks) sets these rules for this list, all applied:
- **TS-01 first** (T001); any finding fixed before any other task (T002).
- **At most 40 tasks.** This list has 40.
- **The seven G3 items**, each with a failing test first and its own task, and the plan documents they change
  updated by those tasks:
  1. Source reference (security): accepted forms of `SourceInput.reference` named; everything else refused as
     `source_not_openable`; the gateway builds the Graph path from the parsed id only, under `/me`; a threat row and
     TS-21 cases for a crafted reference → test T001 (contract), T028 (behaviour); fix T002 (contract), T028 (threat
     model, test strategy), T029 (code).
  2. `SourceView.openUrl` is `https` only (`pattern: '^https://'`), with a TS-21 case → T001, T002, T028, T029.
  3. `threat-model.md` T-15 made to match DEC-F016-10 (non-owner plus connector `not_found` gives "not yours"), and
     which behaviour TS-21 tests → T028.
  4. `refuseHardDelete` declares 400; data-model §6 and the contract say once which wins for a non-owner confirming a
     confirmed interaction (**Proposal**: 403 `not_allowed`, because the owner check comes before the state check, so
     a non-owner learns nothing about status) → T001, T002, T024.
  5. How the 150 planned pack interactions and the 171 observed in seed 2.7.0 reconcile (FR-033, within 5%) → T010,
     T012 (one sentence in `research.md`, written from the measured counts).
  6. `data-model.md` §4 paragraph on post-filters moved below its table → T002.
  7. OI-F016-08 records that a read-only Files scope would fit F-016's use (no scope change here) → T002.
- These are edits to plan documents, so G3 will report STALE for them (`data-model.md`, `threat-model.md`,
  `test-strategy.md`, `research.md`, `contracts/interaction-bff.openapi.yaml`, `checklists/open-items.md`). That is
  expected: a person re-approves them at the code gate (AGENTS.md "Stale approvals"). `tasks.md` is changed only by
  ticking boxes.

**Open for the product owner, not decided here (G3 record)**: Q6 (option A, interim; confirm before G5) and
DEC-F016-09 / CR-F016-06 (calendar-event sources): **Open, product owner, before G5**. G3 approval covers DEC-F016-01 to
-08 and -10 to -12 only. DEC-F016-09 is built as its restrictive default only: a calendar-event source answers
`source_unavailable`. T007 and T029 build that default and test it; they do not decide it, and **T007 makes no change to
F-017's calendar mock or connector**. The calendar read, as the task text it would have been, is in
`review/carried-after-CR-F016-06.md`, to be built once the product owner approves the CR.

**Tests**: Included. Every requirement has a task that writes a failing test, placed before the task that makes it
pass. Each test task says what a caller observes. Test ids `TS-nn` are from `test-strategy.md`, which holds each pass
and fail criterion in full; a test task names the TS rows it writes and must meet every criterion in them.

**Organization**: By user story, in **dependency order**, not story number: the contract check; the record store,
access model, shell and connector changes (Foundational, mock before connector); the pack (US10, P1) before anything
that reads interactions; the shared timeline block (US8) next because every timeline uses it; then person timeline
(US1), organisation timeline (US2), recording (US3), drafts and confirmation (US4), filters (US5), view source (US6),
follow-up places (US7), types and topics (US9) and archive and soft delete (US11).

## Task line format

`- [ ] T### [P?] [US#?] Description — path(s) — trace IDs — test: TS-nn`

`[P]` means different files and no dependency on an incomplete task. Task numbers in "Dependencies" and "Parallel
examples" below match this list.

## Rules that apply to every task

- One task per commit, message `T### [FR-###] short summary` (AGENTS.md).
- Follow `governance/standards/code-readability-standard.md`: small functions, glossary names (interaction, link,
  timeline, entry kind, draft, confirmed, owner, soft delete, archive), comments that say why.
- A test must be seen to fail before the code that makes it pass is written. Record the first failing run (command and
  the failure seen) in `specs/016-interaction-history/implementation-notes.md` as **Observed**.
- Every test that needs the running system uses `startSystem()` from `tests/helpers/started-system.ts` (FR-029, P10).
  Every test that shows records signs in as a seeded user and compares with the interaction answer key
  (`data/synthetic/answer-key/interaction-answer-key.json`, FR-032). No hand-written fixture: test data comes from the
  pack generator. Where a test needs a case the pack lacks, extend the generator in T011 and T012, never the test.
- No task writes a human-owned file: nothing under `.github/`, `governance/`, `prompts/`, `policy/`, `.claude/`; not
  `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs`, `.spectral.yaml`, `.gitleaks.toml`, `.specify/memory/`. If a
  task finds it needs one changed (for example `graph-permission-register.yaml`, OI-F016-08), it lists the change in
  `implementation-notes.md` for a person and goes on. A CI workflow goes under `pipeline/proposed/` with a hand-off
  note.
- Changes to another feature's files only as a CR allows: CR-F016-01 (F-005), -02 (F-006), -03 (F-014), -04 (F-010,
  F-013), -05 (backend body limit), approved at G3 with DEC-F016-01 to -08 and -10 to -12. **DEC-F016-09 and CR-F016-06
  (F-017 calendar read) are Open, product owner, before G5**; G3 approval does not cover them, and no task changes
  F-017. Each approved CR keeps that feature's own suites passing unchanged; record the run. Any other edit to another feature's
  file is listed in `implementation-notes.md` with what changed, why, and the owner's tests that pass unchanged.
- No file under `services/bff/src/interactions/` or `services/bff/src/timeline/` names a role (rights come only from
  F-006 `decideAction`, `ROLE_RIGHTS`, `grantHeld`; TS-25 scans for it).
- Only existing pinned packages. No new package, service, region or model (plan Technical Context).
- Simulated mode only. No tenant, no internet, no deploy, no connector set to `live`. Synthetic data only.
- `tasks.md` is changed only by ticking boxes. Notes go in `implementation-notes.md`, which lists any plan document a
  task updated.

## Phase 1: Setup — contract check first (P5)

**Purpose**: The interaction contract has never been machine-parsed (plan P5). It is parsed, and its cross-file `$ref`s
resolved, before any code is written against it.

- [x] T001 Write the failing contract test `tests/contract/interaction-bff-contract.test.ts`: parse `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` with the existing `tests/helpers/openapi-refs.ts`, resolve every cross-file `$ref` into F-006's `access-bff.openapi.yaml`, F-013's `records-bff.openapi.yaml` and F-014's `register-bff.openapi.yaml` to an existing component, and fail naming each unresolved `$ref`; assert it declares exactly the 12 operations of `plan.md` (`getTimeline`, `getTimelineFilterChoices`, `getInteraction`, `listRemovedInteractions`, `listSourceDocuments`, `getInteractionSource`, `createInteraction`, `updateInteraction`, `refuseHardDelete`, `confirmInteraction`, `removeInteraction`, `restoreInteraction`), every object schema sets `additionalProperties: false`, every operation declares 400, 401, 403, 404 where the path has an id, 429 and 503 with F-006's `Problem` body, every write declares `Idempotency-Key` (and `If-Match` on changes), and no `DELETE` path declares any status but 400 and 403. **G3 items 1, 2, 4**: assert `SourceInput.reference` declares a `pattern` for its accepted forms (a message or event id, or an Outlook web link), `SourceView.openUrl` declares `pattern: '^https://'`, and `refuseHardDelete` declares `'400'`. Parse `contracts/interaction-answer-key.schema.json` with `ajv` 2020. Extend `tests/contract/record-door-conventions.test.ts` to include the interaction contract and report 0 findings — `tests/contract/interaction-bff-contract.test.ts`, `tests/contract/record-door-conventions.test.ts` — FR-029, SC-012 — test: TS-01
- [x] T002 Fix every T001 finding in the contract files (`contracts/interaction-bff.openapi.yaml`, `contracts/interaction-answer-key.schema.json`) without changing any operation, field name, status or problem type the plan names; if a fix would change one, stop with a G01 note. Then apply the G3 items that are plan-document edits: (item 1) `SourceInput.reference`: name the accepted forms as a message or event id pattern or an Outlook web link parsed to an id, everything else `source_not_openable`; (item 2) `SourceView.openUrl` gets `pattern: '^https://'`; (item 4) `refuseHardDelete` declares `'400'`, and `NotAllowed` text, `contracts/interaction-bff.openapi.yaml`, and `data-model.md` §6 say once which wins for a non-owner confirming an already confirmed interaction (**Proposal**: 403 `not_allowed`, owner check first; the 400 "already confirmed" answer is for the owner only); (item 6) move the `data-model.md` §4 post-filter paragraph below its table so the `owner` and `q` rows render in it; (item 7) record in `checklists/open-items.md` OI-F016-08 that a read-only Files scope would fit F-016's use, with no scope change. T001 passes. — `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml`, `contracts/interaction-answer-key.schema.json`, `data-model.md`, `checklists/open-items.md` — FR-023, FR-029, SC-007 — test: T001

**Checkpoint**: The contract parses with every `$ref` resolved and 0 convention findings (P5 closed).

## Phase 2: Foundational — record store, access model, shell and connectors

**Purpose**: The changes to merged features that F-016 needs, each with its tests first, mock before connector. The
test tasks T003 to T005 run in parallel; then each CR is built.

- [x] T003 [P] Write the failing tests for CR-F016-01 (F-005 record store: parts A to F), with data from the pack generator. (The F-017 calendar read of CR-F016-06 is not tested here: it is Open, see T007.) `tests/contract/record-store-interactions.test.ts` (TS-34): part A a type code outside the pattern → refused, a retired code on create or change → `retired_value`, RS-05 reads `internalOnly` from `interaction.types`; part B `removal` written with `state` in one update, `restoreRecord` on an interaction with `removal` set → active with `removal` null, RS-12 still refuses a restore on every other table and on an interaction with no `removal`; part C each `ListQuery` option (`linkedPersonIn` 1 to 100, `occurredBetween`, `textContains` 1 to 100 characters case-insensitive and never over a field hidden from the caller, `relatedTo`, `after` keyset with `orderBy` over up to two fields plus id, `draftOwner`, `removal` with `includeArchived`) gives the expected rows and a bad value → `bad_data`; part D `listRelated` topics and `disassociate`; part E RS-20 per persona: another persona's draft is not returned, counted, searched or changed, and a link whose artefact is such a draft likewise (TS-07 mock part); part F `applyChangeSet` accepts 2 to 60 writes with `associate` and `disassociate`, 1 or 61 → `bad_data`, none applied on a failing write. Each new operation and option under the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate), and mock and connector give the same result shape. `tests/contract/record-store-change-history.test.ts` (TS-37): after a create, a change, a removal and a restore, `readChangeHistory` read as F-014's `AuditCallContext` has who, when and the changed fields. F-005 suites pass unchanged. — `tests/contract/record-store-interactions.test.ts`, `tests/contract/record-store-change-history.test.ts` — FR-017, FR-020, FR-026, FR-027, FR-029, FR-035, SC-012, SIM-MCK-05, SIM-CON-08, NFR-DAT-01 — test: TS-34, TS-37, TS-07 (mock part)
- [x] T004 [P] Write the failing tests for CR-F016-02 (F-006 access model: parts A to F). `tests/unit/access-interaction-drafts.test.ts` (TS-07 unit part): over every role in `ROLE_RIGHTS`, another user's draft interaction is not openable for view, edit, delete or approve (answered as missing), the owner's own draft is decided normally, and a link whose artefact is another user's draft is dropped; `access-reads` sends `draftOwner` on every interaction list and search. `tests/unit/access-removal-rights.test.ts` (TS-24): `decideAction` for `delete` with condition `soft-delete` allowed only for the S&E Lead and `archive` only for the Data Steward, in scope; a restore is decided as `delete` with the condition equal to the record's `removal`; a draft only for its owner; every other role refused; the records mock's `role-rights-copy.ts` agrees. `tests/unit/access-owned-stakeholder.test.ts` (TS-14 unit part): for every role × {linked to a person the user owns, linked to that person's organisation record they own, neither}, `edit` is allowed for the Relationship Owner only for the first two (grant condition `owned-stakeholder-link`), and for no other role. `tests/unit/access-interaction-types-setting.test.ts` (TS-23 validator part): `interaction.types` value with a duplicate code, a used code removed, a name over 60 characters or 41 types → refused; only the hub administrator may change it; `associate` and `disassociate` are decided as `edit` and logged first. `tests/security/ring-fencing-surfaces.test.ts`: `builtBy` accepts `"F-016"`, the probe's `RECORD_DOORS` accepts the six F-016 read door ids, and the F-016 surface rows exist in `tests/security/ring-fencing-surfaces.ts` (FR-011): one row per surface listed in `ring-fencing-residency.md` (timeline, filter choices, interaction page, people search, View source, restore list), each with `id`, `builtBy: "F-016"` and a `checkedBy` naming an F-016 security test that exists. The F-006 access answer key passes with only the changed values. — `tests/unit/access-interaction-drafts.test.ts`, `tests/unit/access-removal-rights.test.ts`, `tests/unit/access-owned-stakeholder.test.ts`, `tests/unit/access-interaction-types-setting.test.ts`, `tests/security/ring-fencing-surfaces.test.ts` — FR-011, FR-014, FR-019, FR-020, FR-026, FR-027, FR-035, SC-002, SC-013 — test: TS-07 (unit part), TS-24, TS-14 (unit part), TS-23 (validator part)
- [x] T005 [P] Write the failing tests for CR-F016-04 (F-010 shell, F-013 record fields and quick create) and CR-F016-05 (backend body limit). `tests/unit/shell/feature-pages.test.tsx` and `tests/e2e/interaction-routes.spec.ts` (TS-05 route part): a registered `interactions` item shows its page; `/interactions`, `/interactions/<id>`, `/interactions/<id>/edit`, `/interactions/new` and `/interactions/removed` are decided for an item that declares `ownsSubPaths`; a sub-path for a hidden item is not found; the existing shell suites pass unchanged. `tests/system/record-door-interaction-fields.test.ts`: F-013's generic doors still filter `interactionType` by code, and do not filter or sort on `removal`; F-013's quick-create registry lists "Log an interaction" only for a role that may create. `tests/system/body-limit.test.ts` (TS-10 limit part): a body of 31,999 characters on the two interaction form writes is accepted, 32,001 → 400 naming `body`, and every other route still refuses 4,001 characters. F-010 and F-013 suites pass unchanged. — `tests/unit/shell/feature-pages.test.tsx`, `tests/e2e/interaction-routes.spec.ts`, `tests/system/record-door-interaction-fields.test.ts`, `tests/system/body-limit.test.ts` — FR-013, FR-016, FR-018, FR-025, FR-026, FR-035 — test: TS-05 (route part), TS-10 (limit part)
- [x] T006 Build CR-F016-01, mock first: `mocks/record-store/` (`record-rules.ts` RS-05, RS-07, RS-12 amended and RS-20 added, `operations.ts` the `ListQuery` options, `listRelated`, `disassociate`, `restoreRecord`, change sets of 2 to 60 writes, `SPEC.md`), then `connectors/record-store/port.ts`, `record-store-connector.ts`, `mapping.ts` (`removal`, `srih_removal`), `packages/canonical-model/schemas/interaction.schema.json` and `types.ts` (type pattern, optional `removal`) and `record-store-webapi.openapi.yaml`. The connector specification (D11) for CON-08 is updated for the new operations. T003's CR-F016-01 and TS-37 parts pass; F-005 suites pass unchanged. — paths as listed — FR-017, FR-020, FR-026, FR-027, FR-029, FR-035 — test: T003
- [x] T007 Build the restrictive default for DEC-F016-09 only; **no change to F-017's calendar mock or connector** (CR-F016-06 is Open, product owner, before G5). The source door answers `source_unavailable` for a calendar-event source, through one constant in `services/bff/src/interactions/source-view.ts` (written in T029). Write the test first: a calendar-event source gives `source_unavailable` for every seeded user, with no call to the calendar mock (its call log stays empty). Write the calendar read as the task text it would have been (mock first, then connector `readEventOpenedByUser`, delegated, `/me` only, no new Graph scope) to `specs/016-interaction-history/review/carried-after-CR-F016-06.md`, to be built once the product owner approves the CR. F-017 suites pass unchanged. — `tests/system/interaction-source-calendar-default.test.ts`, `specs/016-interaction-history/review/carried-after-CR-F016-06.md` — FR-023, FR-029 — test: the `source_unavailable` test in this task
- [x] T008 Build CR-F016-02: `packages/access-model/decide-action.ts` (draft rule: a draft interaction is decided for any action only for its `responsiblePerson`; removal conditions `soft-delete` and `archive`; restore decided from `removal`), `role-rights.ts` (`delete` on `interaction` gains the two conditions; `relationship_owner.edit` gains `owned-stakeholder-link`), `vocabulary.ts`, `services/bff/src/access/access-reads.ts` (`draftOwner` on interaction lists and searches; second check on links to drafts), `access-changes.ts` (`associate`, `disassociate` as `edit`, logged first), `record-facts.ts` (owned-stakeholder facts read as the user), the `interaction.types` validator in the setting-change door, `mocks/record-store/role-rights-copy.ts`, `tests/security/ring-fencing-surfaces.ts` (`builtBy` gains `"F-016"`, and F-016's surface rows are added, each with `builtBy` and `checkedBy`), `mocks/ring-fence-probe/door-registry.ts` (six read door ids: `getTimeline`, `getTimelineFilterChoices`, `getInteraction`, `listRemovedInteractions`, `listSourceDocuments`, `getInteractionSource`), and the F-006 access answer key generator for the changed values only. T004 passes; F-006 suites pass with only those values changed. — paths as listed — FR-011, FR-014, FR-019, FR-020, FR-026, FR-027, FR-035 — test: T004
- [x] T009 Build CR-F016-04 and CR-F016-05: `packages/navigation-catalogue/navigation-catalogue.ts` (`interactions` becomes `built: true`), `apps/web/src/features/shell/components/Shell.tsx` (`registerFeaturePage("interactions", { ownsSubPaths: true })` as F-014 does), `services/bff/src/records/record-door-fields.ts` (comment on `interactionType`; `removal` not filterable or sortable), F-013's quick-create registry entry "Log an interaction" (class business, `create`), and `services/bff/src/server.ts` (per-route body limit of 32,000 characters for `createInteraction` and `updateInteraction` only). T005 passes except the page content shown from T023; F-010 and F-013 suites pass unchanged. — paths as listed — FR-013, FR-016, FR-018, FR-025, FR-026, FR-035 — test: T005

**Checkpoint**: The store, access and shell changes pass their contract and fault tests, and the calendar-event default answers `source_unavailable`; interaction pages can be routed.

## Phase 3: User Story 10 — Every case can be tested from the synthetic data pack (Priority: P1)

**Goal**: Pack 2.8.0 with every FR-031 case, and the interaction answer key written before the items. Every later test
reads them, so this story is built before US8 and US1 although the spec numbers it last.

**Independent test**: Generate the pack twice and compare the bytes; count each FR-031 case against the item list;
validate the answer key against its schema; reconcile the Local counts.

- [x] T010 [P] [US10] Write the failing pack tests. `tests/unit/interaction-pack-items.test.ts` (TS-29): pack 2.8.0 holds every FR-031 case (items 1 to 14), counted against the item list in `data/synthetic/config/interaction-plan.json`; every confirmed interaction meets FR-021 (every active link has a role, one internal person, one external unless the type is internal only); the links are built from the plan's 500 (at least 450, each naming a cast person; no person outside the cast); two builds from the same configuration are byte-identical; the Local counts reconcile within 5% (10 organisations, 40 people, 150 interactions) and the test states the count it measures against the 171 interactions of seed 2.7.0 (**G3 item 5**: the measured figures are what T012 writes into `research.md`); every email uses the two simulation domains, no barred identifier, every item marked as simulated data; new text appears in the writing audit under WVR-002 and passes the screen. `tests/unit/interaction-answer-key.test.ts` (TS-30): the key validates against `interaction-answer-key.schema.json`, is written before the items (file order and time), covers FR-032's list, and no module under `services/` or `mocks/` imports it. `tests/system/earlier-features-on-pack-2-8.test.ts` (TS-31): every earlier feature's suite passes on pack 2.8.0 with F-014's answer key regenerated by its generator (runs fully after T012). — `tests/unit/interaction-pack-items.test.ts`, `tests/unit/interaction-answer-key.test.ts`, `tests/system/earlier-features-on-pack-2-8.test.ts` — FR-030, FR-031, FR-032, FR-033, FR-034, SC-011, SYN-PRN-04, SYN-PRN-07, SYN-CHK-02, SYN-CHK-04, SYN-CHK-08, SYN-CHK-11, SYN-CHK-15, SYN-CHK-16, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06, NFR-SEC-D07, FS-DM-02 — test: TS-29, TS-30, TS-31
- [x] T011 [US10] Build the answer key and plan first: `data/synthetic/config/interaction-plan.json` (cases, topics, the types including one internal only and one retired, sources; any text the coding agent writes is written under WVR-002, recorded in the writing audit and screened), `data/synthetic/interaction-answer-key.ts` (writes `data/synthetic/answer-key/interaction-answer-key.json` **before** the items, computing each expected result under F-006's rules as each seeded user sees it: timelines by group and order with people and role chips, filter combinations, drafts seen, confirmations, writes with a retry and a conflict, removals and restores, sources, masked fields, backends), and the schema `contracts/interaction-answer-key.schema.json` if T002 left a gap. T010's answer key tests pass. — paths as listed — FR-032, FR-034, SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06, SYN-PRN-04, SYN-GEN-03, SYN-GEN-06, SIM-DAT-01, SIM-DAT-03 — test: T010 (TS-30)
- [x] T012 [US10] Build pack 2.8.0: `data/synthetic/interaction-items.ts` (the 500 planned links built by script from the plan and cast; every FR-031 case; topics, sources, upcoming items including one later on day T, a draft dated after T, two interactions on the same date and time, a draft owned by a seeded S&E Lead and one by a seeded Data Steward, removal cases, the commitments the building block needs for upcoming entries), the seeds under `data/synthetic/seeds/` (`sys-006.json` records, and the mail, calendar and documents seeds for FR-031 item 11), the pack version and `npm run generate`, `npm run validate` and `npm run reconcile` clean; regenerate F-014's answer key (Roles seen, last contact) with F-014's own generator, with no hand edit (CR-F016-03 part C). Write **one sentence in `research.md`** saying how the 150 planned interactions and the 171 in seed 2.7.0 reconcile within 5% (G3 item 5), from the counts T010 measured; if they cannot be reconciled, add an open item for the synthetic-data owner instead. T010 passes; T010's TS-31 run passes. — `data/synthetic/interaction-items.ts`, `data/synthetic/seeds/`, `data/synthetic/generate-pack.ts`, `specs/016-interaction-history/research.md` — FR-030, FR-031, FR-033, FR-034, SC-011, SYN-SEED-01, SYN-SEED-04, SYN-CHK-04, SYN-TIM-01, SIM-DAT-06, SIM-DAT-08, SIM-DAT-10, FS-DM-02 — test: T010 (TS-29, TS-31)

**Checkpoint**: Pack 2.8.0 and its answer key are generated and checked; two builds are identical.

## Phase 4: User Story 8 — Later features reuse the timeline building block (Priority: P2, built first)

**Goal**: One backend registry and one web block with the two groups, the entry layout and the access behaviour, shown
with a second, test-only entry kind and no change to the block.

**Independent test**: In the block's own tests, register a `commitment` kind over the pack's commitments and check
grouping, order, layout and access behaviour.

- [x] T013 [P] [US8] Write the failing block tests. `tests/unit/timeline-merge.test.ts` (TS-19, TS-20 unit part): a test-only `commitment` kind over the pack's commitments (3 with status "overdue" plus the upcoming ones T012 added) gives overdue first oldest due first, then upcoming soonest first, then history newest first; two entries on the same date and time sort by subject then id, identically on every run; paging at page size 1, 25 and 100 repeats and misses nothing; a kind that does not support a chosen filter contributes nothing while it is set. `tests/unit/timeline-block.test.tsx` and `tests/e2e/timeline-block.spec.ts` (TS-19 web part, TS-33 block part): "Upcoming and overdue" before "History", an empty group not shown, both empty → one sentence and one action; each overdue entry has the overdue icon and the word "Overdue"; a system-entry kind looks different without relying on colour; every entry has a type icon with the type in words, the date as "27 Nov 2026", the subject, a status pill with icon and word, people with one chip per role, a two-line summary only when the user may see it, and a link to its record; keyboard reaches every entry and its expand button with a visible focus; axe 0 serious or critical; one width per FS 9.7 band (1280, 1024, 375). SC-008 is proved without git: the test file registers the test-only `commitment` kind itself through the public `registerTimelineEntryKind` and `registerEntryKindDisplay`, and `tests/unit/timeline-block-neutral.test.ts` is a static check that no file under `apps/web/src/shared/timeline/` or `services/bff/src/timeline/` names `commitment`. — `tests/unit/timeline-merge.test.ts`, `tests/unit/timeline-block.test.tsx`, `tests/e2e/timeline-block.spec.ts`, `tests/unit/timeline-block-neutral.test.ts` — FR-001, FR-002, FR-003, FR-004, FR-009, NFR-002, SC-008, NFR-UX-01, NFR-UX-02, NFR-UX-04, NFR-UX-05, NFR-UX-06, SYN-TIM-01 — test: TS-19, TS-20 (unit part), TS-33 (block part)
- [x] T014 [US8] Build the backend side: `services/bff/src/timeline/entry-kinds.ts` (`registerTimelineEntryKind`: `id`, `recordTypes`, `supportedFilters`, `page(request, subjectPeople, afterKey, limit)`; each kind says each entry's `group` and `systemEntry`; worked out only through F-006 reads as the user) and `services/bff/src/timeline/timeline-merge.ts` (sort key `(groupRank, dateKey, subjectKey, id)`, merge, de-duplicate, keyset cursor over F-013's `Cursor` and `PageSize`: 25 by default, at most 100). T013's unit part passes. — `services/bff/src/timeline/entry-kinds.ts`, `services/bff/src/timeline/timeline-merge.ts` — FR-001, FR-003, FR-004, FR-009, NFR-PERF-10 — test: T013 (TS-19, TS-20 unit part)
- [x] T015 [US8] Build the web block `apps/web/src/shared/timeline/`: `Timeline.tsx` (groups, empty and loading and error states with "Try again", no partial list shown as complete), `TimelineEntry.tsx` (on F-013's `StatusChip`, `RoleChip`, `SourceLink`, `EmptyState`, `ErrorState`, `formatDate`), `TimelineFilters.tsx` (shell only; filters wired in T027), `entry-kind-display.ts` (`registerEntryKindDisplay`), `timeline-place.ts` (`registerTimelineQuickAction`), `timeline-client.ts`; no new package. T013's web parts pass. — `apps/web/src/shared/timeline/` — FR-001, FR-002, FR-003, FR-006, FR-028, NFR-002, NFR-UX-09, NFR-UX-10 — test: T013 (TS-19, TS-33 block part)

**Checkpoint**: A second entry kind is shown by the block with no change to it (SC-008).

## Phase 5: User Story 1 — See everything that has happened with a person on one timeline (Priority: P1) 🎯 MVP

**Goal**: A person's timeline in the Summary tab, as the user, compared with the answer key.

**Independent test**: Sign in as each seeded test user of the answer key, open each person it lists and compare the
timeline (groups, order, entries, people and role chips).

- [x] T016 [P] [US1] Write the failing tests through `startSystem()`. `tests/system/interaction-timeline.test.ts` (TS-04): each person timeline per seeded user equals the key (groups, order, people and role chips); a person in two roles shown once with two chips; the organisation name on the day before and after the F-014 rename; page breaks at 25 with no entry repeated or missing, also at page size 1 and 100; a person with no interactions → `entries: []`; a visible interaction that links a hidden person shows only the others, with no name, count, "+n" or gap. `tests/system/interaction-doors-reached.test.ts` (TS-02 first part, TS-03): `getTimeline` answers through `startSystem()`, and `npm run probe` runs it for each seeded user with 0 out-of-scope rows; the served interaction contract has exactly 12 operations, and an undeclared path under `/api/v1/interactions` or `/api/v1/timeline` answers 404 (TS-02 "no extra route"). `tests/security/interaction-canary-sweep.test.ts` (TS-08): canary sweep over `getTimeline` for each seeded user finds 0 canaries outside their scope; with the access log down a restricted read → 503 `log_unavailable` and no entry. `tests/system/interaction-faults.test.ts` (TS-28 read part): `getTimeline` under the five fault modes gives a loading message then the right entries with none repeated, or 503 or 429 with the plain message, never a partial page as complete; the request id reaches the records mock's call log, and no log line holds a subject, summary or name (observability). `tests/e2e/timeline-person.spec.ts` (TS-05): the person page shows the timeline column in the Summary tab; under 768 CSS pixels it sits below key details and above the assistant; "No interactions yet. Log one." for an empty person. `tests/unit/interaction-messages.test.ts` (TS-27 timeline part): each message is UI-07's text, dates "27 Nov 2026", times in Canberra time, the word "scope" in no rendered page. — `tests/system/interaction-timeline.test.ts`, `tests/system/interaction-doors-reached.test.ts`, `tests/security/interaction-canary-sweep.test.ts`, `tests/system/interaction-faults.test.ts`, `tests/e2e/timeline-person.spec.ts`, `tests/unit/interaction-messages.test.ts` — FR-001, FR-002, FR-004, FR-005, FR-006, FR-007, FR-009, FR-010, FR-011, FR-028, FR-029, NFR-002, SC-001, SC-012, FS-INT-04, FS-REG-09, FS-ACC-03, FS-ACC-04, FS-ACC-08, NFR-RF-01, NFR-PERF-10, NFR-UX-09, NFR-UX-10, SIM-MCK-05, SYN-ORG-04, BI-01 — test: TS-02 (first part), TS-03, TS-04, TS-05, TS-08, TS-27 (timeline part), TS-28 (read part)
- [x] T017 [US1] Build the read side of the backend: `services/bff/src/interactions/interaction-entry-kind.ts` (the `interaction` kind: store queries with `linkedPersonIn` and `draftOwner`, group `upcoming` when later than the current time else `history`, never overdue, `systemEntry` false), `interactions/entry-people.ts` (visible people on visible links only, one chip per role, organisation by the name on the day through `nearestVisible`, retired role still shown), `interactions/interaction-types.ts` (read the `interaction.types` setting), `services/bff/src/api/interaction-doors.ts` (`getTimeline` for a person: input limits → F-006 `access-reads` with its logging and fail-closed path → views; refused or missing = one 404 body; no count fields), `server.ts` mount, `scripts/local-system/served-contracts.ts` (interaction contract served). T016's backend parts pass; T016's TS-03 probe and TS-08 sweep pass over `getTimeline`. — paths as listed — FR-001, FR-002, FR-004, FR-007, FR-009, FR-010, FR-011, FR-029, FS-INT-04, FS-REG-09, FS-ACC-03, FS-ACC-04, FS-ACC-08 — test: T016
- [x] T018 [US1] Build the web side: `npm run generate:api-types` extended in `package.json` to write `apps/web/src/features/interactions/interaction-types.ts`; `interaction-client.ts`, `interaction-messages.ts` (UI-07 wording keyed by problem type and `field`), `interaction-registrations.tsx` (interaction entry-kind display, the timeline slot through F-013's `registerRecordPageSlots`); CR-F016-03 part A in `apps/web/src/features/register/PersonRecordPage.tsx` and `OrganisationRecordPage.tsx` (read the `timeline` slot as the Summary's timeline column: key details, timeline, assistant, stacked in that order under 768 CSS pixels; update the header comment "No timeline (F-016)"). T016's web parts pass; F-013 and F-014 suites pass unchanged. — paths as listed — FR-002, FR-005, FR-006, FR-028, NFR-002, FS-INT-04, FS-REG-09, NFR-UX-09, NFR-UX-10 — test: T016

**Checkpoint (MVP)**: Setup, Foundational, the pack, the block and US1 give a started system with a person timeline,
ring-fenced, probed and compared with the answer key per seeded user.

## Phase 6: User Story 2 — See an organisation's history, including its branches (Priority: P1)

**Goal**: An organisation's timeline over its units, each interaction once, with hidden levels never shown.

**Independent test**: For each organisation of the answer key's hierarchy, open its record as each seeded test user
and compare the timeline.

- [x] T019 [P] [US2] Write the failing tests `tests/system/interaction-organisation-timeline.test.ts` (TS-06) through `startSystem()`: organisation timelines per seeded user equal the key: units two levels down included; an interaction with two people of the organisation once; a unit below a hidden organisation counted under the nearest visible one with no hidden id in any body; a moved branch under its current parent only; above 300 visible people the reply says it is incomplete (`rollUpComplete: false`); in a non-simulated profile → 503 with the standard body and no partial page; at most 14 store calls per page. `tests/e2e/timeline-organisation.spec.ts` (TS-05 organisation part): the organisation page shows the same column and order. — `tests/system/interaction-organisation-timeline.test.ts`, `tests/e2e/timeline-organisation.spec.ts` — FR-005, FR-008, FR-010, FR-011, SC-001, FS-INT-04, FS-REG-07, FS-ACC-03, FS-ACC-04, BI-01 — test: TS-06, TS-05 (organisation part)
- [x] T020 [US2] Build CR-F016-03 part D: export F-014's `rollUpOf` (300 cap, hierarchy fallback) from `services/bff/src/register/roll-up.ts` and use it from `register-doors.ts`, then `getTimeline` for an organisation in `services/bff/src/api/interaction-doors.ts` and `interactions/interaction-entry-kind.ts` (the roll-up people through chunked `linkedPersonIn`, at most 3 chunks); the organisation page shows the timeline (T018). T019 passes; F-014 suites pass unchanged. — `services/bff/src/register/roll-up.ts`, `services/bff/src/api/register-doors.ts`, `services/bff/src/api/interaction-doors.ts`, `services/bff/src/interactions/interaction-entry-kind.ts` — FR-008, FR-010, FR-011, FS-INT-04, FS-REG-07, FS-ACC-03, FS-ACC-04 — test: T019

## Phase 7: User Story 3 — Record an interaction by hand (Priority: P1)

**Goal**: Create, read and update doors and the form, with F-013's save conventions, ring-fenced.

**Independent test**: As each seeded test user, log the answer key's form inputs and compare the saved interaction, its
links and the refusals.

- [x] T021 [P] [US3] Write the failing tests through `startSystem()`. `tests/system/interaction-create.test.ts` (TS-10): each of the six default types saves as a Draft with owner = creator, scope and level the user's; notes, decisions, outcomes and stakeholder views saved and returned as four separate fields; empty type, date or subject → 400 naming it; an unknown type or topic → 400 `not_on_list`; a retired type or topic → 400 `retired_value`. `tests/system/interaction-roles.test.ts` (TS-11, TS-14): create and update per role as the key: Approver, Executive, Hub Administrator, Compliance Reviewer, Support Admin → 403 and the store reread unchanged; Engager updates own only (DEC-F016-07); S&E Lead and Data Steward in scope; out of scope → 404; a Relationship Owner updates a confirmed interaction linked to a person they own, or whose organisation they own → 200; linked only to stakeholders they do not own and not owner → 403, store unchanged. `tests/system/interaction-links.test.ts` (TS-12): external person → stakeholder-side roles only, internal → client-side only (else 400 `role_side_mismatch`); two roles → two links; a person the user may not open → 400 naming `people`, body identical to an unknown id, nothing written; each link's `linkDate`, scope and sensitivity equal the interaction's; a retired role refused on a new link and still shown where held; at most 40 links. `tests/system/interaction-idempotency.test.ts` (TS-13): the same `Idempotency-Key` twice, also concurrently → one interaction and one set of links; a stale `If-Match` → 412 and the other change intact; the F-006 change log holds who and when. **Kept replies under P7 (TS-13, case "kept reply")**: a repeat of create, update and confirm with the same `Idempotency-Key` (a) from a different user, and (b) from the same user after losing the right, each gives 403 or 404, returns no kept reply, writes an access-log entry and leaves the store unchanged; written first and seen to fail. **Q6 rule switch**: one test of the narrower option B behaviour (Q6 option B: a Relationship Owner changes only interactions they own, as responsible person, so a colleague's interaction about their own stakeholder gives 403 and the store is unchanged) behind a single rule switch whose default is option A; the switch is the grant-condition rule in CR-F016-02, so a change at G5 is a switch and a test, not a rework. `tests/security/interaction-opinion-masking.test.ts` (TS-15): a seeded user without the column profile gets `notes` and `stakeholderViews` null and in `maskedFields`, their text in no response body to that user (raw body scan), and in no timeline entry, filter choice, message or log line for any user. `tests/system/interaction-record-page.test.ts` (TS-18 page part): `getInteraction` fields equal the key per user; masked fields show "Hidden". `tests/system/interaction-faults.test.ts` (TS-28 write part): each write door under the five fault modes gives the busy, not-saved or could-not-confirm message and a write in progress is not lost and not reported as made (store reread). `tests/e2e/interaction-form.spec.ts` (TS-33 form and page part, TS-27 form part): form and page by keyboard, visible focus, no colour-only signal, axe 0 serious or critical, one width per FS 9.7 band, required fields in words, the professional-and-factual reminder next to notes and stakeholder views. `tests/contract/interaction-change-history.test.ts` (TS-37 create and change part). — paths as listed — FR-013, FR-014, FR-015, FR-016, FR-017, FR-018, FR-028, FR-029, NFR-002, SC-005, SC-006, FS-INT-01, FS-INT-02, FS-DM-01, FS-DM-03, FS-DM-04, FS-DM-08, FS-ACC-01, FS-ACC-02, FS-ACC-03, FS-ACC-04, FS-ACC-05, BRU-14, BRU-10, NFR-DAT-01, NFR-DAT-06, NFR-PRV-04, NFR-SEC-D03, NFR-UX-01, NFR-UX-09, NFR-UX-10, SIM-CON-04, SIM-MCK-05 — test: TS-10, TS-11, TS-12, TS-13, TS-14, TS-15, TS-18 (page part), TS-27 (form part), TS-28 (write part), TS-33 (form and page part), TS-37 (part)
- [x] T022 [US3] Build the backend write side: `services/bff/src/interactions/interaction-writes.ts` (change sets for create and update: the interaction, its links, its topics, in one `applyChangeSet`), `interactions/interaction-types.ts` (active types for new choices), and in `services/bff/src/api/interaction-write-doors.ts` the handlers `createInteraction`, `updateInteraction` and `refuseHardDelete` (always 403 `not_allowed` for every role, `never_deleted`) plus `getInteraction` in `interaction-doors.ts`: input limits → every person and topic id read as the user first → F-006 `decideAction` on facts read as the user (proposed facts on create) → change logged before the store call → one change set with `Idempotency-Key` through `once()` and `If-Match`; owner, status, scope and sensitivity never taken from a body; masked fields from `hiddenFields`. T021's backend parts pass; T021's TS-03 probe and TS-08 sweep pass over `getInteraction`. — paths as listed — FR-013, FR-014, FR-015, FR-016, FR-017, FR-018, FR-019, FR-029, FS-INT-01, FS-INT-02, FS-DM-01, FS-DM-03, FS-DM-04, FS-DM-08, FS-ACC-01, FS-ACC-02, FS-ACC-05, BRU-10, NFR-SEC-D03, NFR-PRV-04 — test: T021
- [x] T023 [US3] Build the screens: `apps/web/src/features/interactions/InteractionRecordPage.tsx` (type, date, subject, status pill, owner, sensitivity badge on a restricted record, people with roles, the four fields as allowed, topics, source), `InteractionForm.tsx` and `PeopleGrid.tsx` (people search through `searchStakeholders`, role side offered by person type, one chip per role) on F-013's `RecordForm` and `useSave`, registered in F-013's quick-create registry and through CR-F016-04 pages; "Log an interaction" on the timeline pre-linked to the person (`timeline-place.ts`). T021's web parts and the form and page parts of T021's TS-33 suite pass. — `apps/web/src/features/interactions/InteractionRecordPage.tsx`, `InteractionForm.tsx`, `PeopleGrid.tsx`, `interaction-registrations.tsx` — FR-013, FR-015, FR-016, FR-018, FR-025, NFR-002, FS-INT-01, FS-INT-02, FS-DM-01, FS-DM-03, FS-DM-04, BRU-14, NFR-UX-09 — test: T021

## Phase 8: User Story 4 — Drafts stay private until the owner confirms them (Priority: P1)

**Goal**: A draft is seen only by its owner on every surface, and only the owner confirms, under the FR-021 rules.

**Independent test**: For each draft in the answer key, look for it as its owner and as every other seeded test user on
every surface; confirm the answer key's cases and compare.

- [x] T024 [P] [US4] Write the failing tests. `tests/security/interaction-drafts.test.ts` (TS-07 system part): each draft is absent for every other seeded user (an S&E Lead in scope included) on every F-016 timeline and filter choice, every F-013 list, search and record door, every F-014 page (Roles seen, last contact, linked lists) and its direct link (404, body identical to a missing id); present with a "Draft" status for its owner; the links of a draft absent from F-013's `link` list; counts never include a draft. `tests/system/interaction-confirm.test.ts` (TS-16, TS-17): a valid draft → confirmed and visible to every user who may open it; no role / no internal person / no external person on a type that is not internal only → 400 naming `people` with the reason, still draft; internal-only type with internal people only → confirmed; a non-owner → 404 for a draft; **a non-owner confirming a confirmed interaction gets the one status data-model §6 names (G3 item 4)**; a covered user changes a confirmed interaction → stays confirmed and logged; a change that would break FR-021 → 400, unchanged; status never returns to draft; a user whose right does not cover it → 403. `tests/system/interaction-upcoming.test.ts` (TS-20 system part): with the clock at T, interactions after T (including one later on day T) in "Upcoming", others in History; moving the clock past it moves it on the next read; a future draft is in Upcoming for its owner only. `tests/e2e/interaction-journey.spec.ts` (TS-36 first part): as a seeded engager log a call with two people, confirm it and see it on the person's timeline with "Confirmed" and the role chips. — `tests/security/interaction-drafts.test.ts`, `tests/system/interaction-confirm.test.ts`, `tests/system/interaction-upcoming.test.ts`, `tests/e2e/interaction-journey.spec.ts` — FR-007, FR-009, FR-019, FR-020, FR-021, FR-022, SC-002, SC-003, FS-INT-06, FS-ROL-02, FS-DM-02, BRU-03, NFR-SEC-D06, NFR-DAT-01 — test: TS-07, TS-16, TS-17, TS-20 (system part), TS-36 (first part)
- [x] T025 [US4] Build `services/bff/src/interactions/confirm-rules.ts` (I-INV-1: every active link has a role, at least one internal-person link, at least one external-person link unless the type is internal only; used on confirm and on every change of a confirmed interaction), `confirmInteraction` in `services/bff/src/api/interaction-write-doors.ts` (owner only; the refusal reason names the rule; status carried so reports and AI can leave drafts out), the draft handling in the timeline and record paths (relying on CR-F016-02 A, with no role named), and the confirm button and its explanation in `InteractionRecordPage.tsx` shown from `interactionActions.mayConfirm` (UI-03). T024 passes. — paths as listed — FR-007, FR-009, FR-019, FR-020, FR-021, FR-022, NFR-002, FS-INT-06, FS-ROL-02, FS-DM-02, BRU-03, BRU-06, NFR-SEC-D06, NFR-DAT-01 — test: T024

## Phase 9: User Story 5 — Narrow the timeline to what matters (Priority: P2)

**Goal**: Filters for date, type, role, topic, person, owner and keyword, over visible entries only.

**Independent test**: Apply each of the answer key's filter combinations as each seeded test user and compare.

- [x] T026 [P] [US5] Write the failing tests `tests/system/interaction-filters.test.ts` (TS-09, SC-004) through `startSystem()`: each planned combination per seeded user equals the key; role "Regulator" → only interactions with a visible Regulator link (an interaction whose only Regulator link is hidden is absent); the keyword is case-insensitive over subject and summary and never over a masked summary; filter choices only from visible entries (no hidden person, role or owner) and `complete: false` past 1,000 scanned entries; a `person` filter with a hidden or unknown id → 400 naming `filters.person`, one body; a retired type or topic still filterable; at most 3 store pages per post-filtered call and the cursor stays exact. `tests/e2e/timeline-filters.spec.ts`: the active filters are stated in words above the entries, one action clears all, and every filter and "Clear all filters" works by keyboard. — `tests/system/interaction-filters.test.ts`, `tests/e2e/timeline-filters.spec.ts` — FR-012, NFR-002, SC-004, FS-INT-04, FS-DM-05, FS-ROL-01, FS-ROL-04, FS-ACC-03, FS-ACC-04 — test: TS-09, TS-33 (filter part)
- [x] T027 [US5] Build `services/bff/src/interactions/filter-choices.ts`, the filters and post-filters in `interaction-entry-kind.ts` (`from`, `to`, `type`, `role`, `topic`, `person`, `owner`, `q` over the store's `occurredBetween`, `textContains`, `relatedTo` and `linkedPersonIn`, then re-checked over visible links), the `getTimelineFilterChoices` handler in `interaction-doors.ts`, and `apps/web/src/shared/timeline/TimelineFilters.tsx` wired to them. T016's TS-03 probe and TS-08 sweep pass over `getTimelineFilterChoices` (its door id is registered in T008). T026 passes. — paths as listed — FR-012, FR-011, NFR-002, FS-INT-04, FS-DM-05, FS-ROL-01, FS-ROL-04, FS-ACC-03, FS-ACC-04 — test: T026

## Phase 10: User Story 6 — Check the original (Priority: P2)

**Goal**: "View source" opens the original as the signed-in user, header only, with nothing kept.

**Independent test**: For each source case in the answer key, open the source as each seeded test user named and
compare the outcome.

- [x] T028 [P] [US6] Write the failing tests and the plan-document edits that go with them (G3 items 1, 2, 3). `tests/system/interaction-source.test.ts` (TS-21): each source case per seeded user equals the key: own email, own event (`source_unavailable`, the restrictive default of DEC-F016-09; no `opened` case is built until the product owner approves CR-F016-06) and an openable document → `opened` with header fields only (no body or content property); another user's → `source_not_yours` with the owner's name, identical whether the item exists or not **when the connector answers `not_found`** (DEC-F016-10; a non-owner who holds the same message in their own mailbox gets `opened`: the test checks both); owner and gone → `source_gone`; mock down, slow, throttled, bad data → `source_unavailable`; **crafted references (G3 item 1)**: a reference pointing at another user's mailbox, a path with `/` or `..`, a URL for another host, and a document outside the user's folders each → `source_not_openable` with the Graph request log showing no call, and an accepted Outlook web link yields exactly one call under `/me` built from the parsed id; **`openUrl` (G3 item 2)** with a scheme other than `https` is never returned; no source content in any log; the entry carries the source icon. `tests/system/interaction-source-choice.test.ts` (TS-22): `listSourceDocuments` lists only documents in folders the user may open; saving with a source the user cannot open now → 400 naming `source`, nothing saved; a pasted own email link is accepted. `tests/e2e/interaction-source.spec.ts`: "View source" panel and chooser by keyboard, axe clean. In the same task update `threat-model.md` (new row for a crafted source reference with its control and TS-21 pass and fail criterion; **T-15 reworded to match DEC-F016-10**) and `test-strategy.md` TS-21 (the crafted-reference cases, the `https` case and which T-15 behaviour is tested). — `tests/system/interaction-source.test.ts`, `tests/system/interaction-source-choice.test.ts`, `tests/e2e/interaction-source.spec.ts`, `specs/016-interaction-history/threat-model.md`, `specs/016-interaction-history/test-strategy.md` — FR-023, FR-024, NFR-002, SC-007, FS-INT-05, FS-ACC-03, FS-ACC-04, NFR-PRV-03, NFR-UX-10, NFR-23 — test: TS-21, TS-22, TS-33 (source part)
- [x] T029 [US6] Build `services/bff/src/interactions/source-view.ts` (`SourceView` over the gateways as the user: CON-02 `readSavedMessage`, CON-05; no CON-03 call: a calendar-event source answers `source_unavailable` without one; a `parseSourceReference` that accepts only a message or event id pattern or an Outlook web link parsed to an id, refuses everything else as `source_not_openable`, and builds the Graph path from the parsed id only under `/me`; header fields only; `openUrl` only when it matches `^https://`; the calendar-event answer is the single constant T007 tests (`source_unavailable`, DEC-F016-09 Open); the non-owner rule of DEC-F016-10; nothing kept), the `getInteractionSource` and `listSourceDocuments` handlers, the source check on save (`source_not_openable`), and `apps/web/src/features/interactions/SourcePanel.tsx`, `SourceChooser.tsx`. T028 passes; T016's TS-03 probe and TS-08 sweep pass over both read doors. — paths as listed — FR-023, FR-024, FR-011, NFR-002, FS-INT-05, NFR-PRV-03, NFR-UX-10, NFR-23 — test: T028

## Phase 11: User Story 7 — Raise follow-up work from an interaction (Priority: P2)

**Goal**: Three action places that later features fill, hidden until filled and handed the interaction and its people.

**Independent test**: Fill each place with a test registration; check it is hidden when unfilled and the hand-over
carries the interaction and its people with roles.

- [x] T030 [P] [US7] Write the failing tests `tests/unit/interaction-follow-up.test.tsx` and `tests/system/interaction-follow-up.test.ts` (TS-18 follow-up part): with no registration, "Add commitment", "Add issue" and "Add risk" are not shown and `followUpPlaces` is empty; a test registration fills "Add commitment" and receives the interaction id and each person with their roles; a role that may not create that record does not see the place (the list comes from F-006, no role named); "Log an interaction" on a person's timeline opens the form pre-linked and places for "New commitment" and "Save an email" are shown only when filled. — `tests/unit/interaction-follow-up.test.tsx`, `tests/system/interaction-follow-up.test.ts` — FR-025, FS-INT-03, FS-ACC-01 — test: TS-18 (follow-up part)
- [x] T031 [US7] Build `followUpPlaces` in the `InteractionView` (from filled places and F-006 `create` rights), the place registry and hand-over in `apps/web/src/features/interactions/interaction-registrations.tsx` and `apps/web/src/shared/timeline/timeline-place.ts`, and the three places on `InteractionRecordPage.tsx`. T030 passes. — paths as listed — FR-025, NFR-002, FS-INT-03, FS-ACC-01 — test: T030

## Phase 12: User Story 9 — Interaction types and topics are settings (Priority: P3)

**Goal**: Types and topics added or retired by the hub administrator take effect at once; retired values stay shown.

**Independent test**: As the seeded hub administrator, add a type and retire another and a topic; as an engager, check
what can be picked and what still shows.

- [x] T032 [P] [US9] Write the failing tests `tests/system/interaction-types-topics.test.ts` (TS-23, TS-26, SC-009): the hub administrator adds a type through the setting door and the next create may use it with no restart; a retired type or topic is not offered, is refused on a new choice, and is still shown and filterable on interactions that hold it; every other role → 403 on the setting and on the `topic` list, settings reread unchanged; an invalid `interaction.types` value (duplicate code, a used code removed, 41 types) → 400; the `topic` list through F-014's reference-value doors: add, retire and list by the administrator. — `tests/system/interaction-types-topics.test.ts` — FR-026, FR-027, SC-009, FS-INT-01, FS-DM-06, FS-ADM-01, FS-ADM-02, BRU-09 — test: TS-23, TS-26
- [x] T033 [US9] Build CR-F016-03 part B: the `topic` list id (table `srih_topic`, retire flag `active`) in `services/bff/src/register/reference-values.ts` and the `List` enum and `ReferenceValue.list` in `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml`; the retire rule in the create and update doors for types and topics (`retired_value`); the type and topic pickers in `InteractionForm.tsx` show only active values and keep a retired value held on the interaction. T032 passes; F-014 suites pass unchanged. — paths as listed — FR-026, FR-027, NFR-CAP-03, FS-INT-01, FS-DM-06, FS-ADM-02, BRU-09 — test: T032

## Phase 13: User Story 11 — Take an interaction out of view without destroying it (Priority: P2)

**Goal**: Soft delete (S&E Lead) and archive (Data Steward) with restore by the same kind's right holder, a restore
list, and never a hard delete.

**Independent test**: As each seeded test user, archive and soft delete the answer key's interactions, look on every
surface, restore them, and compare outcomes and change history.

- [x] T034 [P] [US11] Write the failing tests. `tests/security/interaction-removal.test.ts` (TS-25, SC-013): each removal case per the key: a removed interaction is absent from every timeline, list, search, filter choice, total, last contact, Roles seen and its direct link for every user; restored by the same kind's holder → back with its links, fields and topics; the other kind's holder → 403 and not offered; a second S&E Lead in scope restores another's soft delete; a user who lost the role → 403; a draft only by its owner (an S&E Lead's or Data Steward's own draft leaves their timeline too; another user's draft → as missing); out of scope → 404 with nothing revealed; every other role → 403 with no change; `DELETE /api/v1/interactions/{id}` → 403 for every role and the store unchanged. **Kept replies under P7 (TS-13)**: a repeat of remove and restore with the same `Idempotency-Key` (a) from a different user, and (b) from the same user after losing the right, each gives 403 or 404, returns no kept reply, writes an access-log entry and leaves the store unchanged; written first and seen to fail. `tests/security/interaction-restore-list.test.ts` (G2 condition 1; TS-03, TS-08): `listRemovedInteractions` answers only right holders of that kind, in scope, is run by `npm run probe` and the canary sweep for each seeded user, and returns nothing to any other role. `tests/security/interaction-no-role-names.test.ts` (TS-25 scan): no file under `services/bff/src/interactions` or `services/bff/src/timeline` names a role id. `tests/contract/interaction-removal-history.test.ts` (TS-37 removal part): who and when for a removal and a restore. `tests/e2e/interaction-removal.spec.ts` (TS-36 second part, TS-33 restore list part): as an S&E lead soft delete and restore the call from T024's journey; confirm step UI-04; the restore list page (UI-05) by keyboard, axe clean. — paths as listed — FR-011, FR-014, FR-035, NFR-002, SC-013, BRU-10, FS-ACC-01, FS-ACC-02, FS-ACC-03, FS-ACC-04, NFR-DAT-01, NFR-RF-01 — test: TS-25, TS-03, TS-08, TS-36 (second part), TS-37 (removal part), TS-33 (restore list part)
- [x] T035 [US11] Build `services/bff/src/interactions/removal.ts` (remove, restore and the restore list: the removal kind records the acting role, ADR-F016-05; rights only from F-006), the handlers `removeInteraction`, `restoreInteraction` and `listRemovedInteractions` in `interaction-write-doors.ts` and `interaction-doors.ts` (change logged before the store call; `Idempotency-Key`, `If-Match`; the links and topics left intact), and `apps/web/src/features/interactions/RemovedInteractionsPage.tsx` plus the remove and restore actions and confirm step on `InteractionRecordPage.tsx` shown from `interactionActions` (`maySoftDelete`, `mayArchive`, `mayRestore`); `/interactions` shows only the restore-list links the user's rights allow (DEC-F016-12). T034 passes. — paths as listed — FR-014, FR-035, NFR-002, BRU-10, FS-ACC-01, FS-ACC-02, NFR-DAT-01 — test: T034

## Phase 14: Polish and closing tasks

- [X] T036 Write the failing performance test and script first: `tests/performance/playwright.interactions.config.ts` and `tests/performance/interaction-timeline-performance.spec.ts`, and the script `test:perf:interactions` in `package.json` (`playwright test --config tests/performance/playwright.interactions.config.ts`): on the Local pack in simulated mode, at least 95% of person and organisation page loads with the first timeline page within 3 s and at least 95% of keyword filters within 5 s; store calls per timeline page at most 8 (person) and 14 (organisation); the start time stays under 5 minutes. Run it against the built system; fix a miss in the code that causes it (never the budget) and record the measured values as Observed. — `tests/performance/playwright.interactions.config.ts`, `tests/performance/interaction-timeline-performance.spec.ts`, `package.json` — NFR-001, NFR-PERF-02, NFR-PERF-03, NFR-INT-09, SC-010, SIM-MCK-15, SIM-MCK-16 — test: TS-32
- [x] T037 Update `docs/architecture/architecture.md` §12 for what the tasks stage and the build changed, and check each sequence S1 to S7 against the built code, each with its failure path; update the CON-08 and CON-03 connector specifications and the ADR and CR statuses if the build differed from the plan, and say so in `implementation-notes.md`. — `docs/architecture/architecture.md`, `specs/016-interaction-history/architecture/` — FR-003, FR-023, FR-035, FR-029 — test: none (document). Check: every step of S1 to S7, and of each failure path, names a module and function that exist in the built code; the list of steps and the file each was found in is recorded in `implementation-notes.md` as Observed; reviewed at the code gate
- [X] T038 Security, residency, threat and offline checks, recorded as Observed in `implementation-notes.md`: `npm test -- tests/security`; the security scan `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (record `not run` with the reason if gitleaks is not installed); `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py` (run, never edited; no Graph scope added); run the F-016 suites under `vitest.offline.config.ts` with no tenant and no internet (TS-35); map each threat in `threat-model.md` (T-01 to T-21, the crafted-reference row from T028, and the privacy-threat table) to its test and result; confirm the request id reaches the records mock's call log and the access log on every door and that no log line holds interaction text. — `specs/016-interaction-history/implementation-notes.md` — FR-011, FR-016, FR-023, NFR-003, SC-006, SC-007, NFR-INT-10, NFR-INT-11, NFR-RF-01, NFR-SEC-D07, NFR-PRV-03, NFR-PRV-04 — test: TS-35 and every test named in `threat-model.md`
- [x] T039 NFR verification per D05: run every row of `nfr-verification-plan.md` (including `npm run test:perf:interactions`) and record target, measured value, machine and evidence label in `implementation-notes.md`; write the sandbox note for a person: the CR-F016-01 contract suites in sandbox mode (CR-F016-06's after the product owner approves it), the Dataverse forms of part C and whether row security can also hide drafts (OI-F016-01, OI-F016-02), the on-behalf-of exchange before any sandbox "View source" (OI-F017-03), and that mock results are not proof; list for a person the change OI-F016-08 needs in the permission register (human-owned, not edited). **Reading level (NFR-002)**: record the named G5 reviewer check **RC-F016-RL "Year 8 reading level"**: the text list it covers (every string in `interaction-messages.ts` and every sentence of `contracts/interaction-screens-ui.md` UI-01 to UI-07 as built), the rule, and a result line the reviewer fills at G5; the agent never marks it passed. **SC-010 pipeline step**: write `pipeline/proposed/ci-f016-additions.yml` (a job that starts the system in simulated mode on the Local pack and runs `npm run test:perf:interactions`, failing the build when SC-010's 95% within 3 s or 95% within 5 s is missed) and the hand-off note `pipeline/proposed/F-016-handoff.md` (what to install, where, and who installs it; nothing under `.github/` is written). — `specs/016-interaction-history/implementation-notes.md`, `pipeline/proposed/ci-f016-additions.yml`, `pipeline/proposed/F-016-handoff.md` — NFR-001, NFR-002, NFR-003, FR-028, SC-010, NFR-INT-11, SIM-MCK-15, SIM-MCK-16, NFR-UX-09, NFR-UX-10 — test: TS-32, TS-33; reading level: RC-F016-RL at G5
- [x] T040 Write the run book `docs/runbook-f016.md` (starting the system, reading the answer key run, the restore list, the calendar-event default (`source_unavailable`) while DEC-F016-09 is Open, monitoring by request id; rollback: revert the F-016 merge commits with the six CRs, then `npm run generate` to rebuild pack 2.7.0 and its seeds, no data migration, cloud resource or tenant change) and the release notes draft `docs/release-notes/F-016.md`, including what this feature does not build and who carries it: "Save an email" and capture-made interactions to F-018; the commitment entry kind and "Add commitment" to F-021; "Add issue" and "Add risk" to F-022 and F-023; status and removal in reports to F-027 and in AI to F-028; administrator screens for types and topics (FS-ADM-01) to F-034; the activity feed to F-035; load at 200 users and year-3 volumes (NFR-PERF-01, NFR-PERF-09) to F-036; the composer to F-051 and F-035; sentiment to F-020 and F-025. Then close: write the "How to read this change" section of `implementation-notes.md` (one paragraph per pull request: what changed, where to start reading, which test proves it) and list every plan document updated by T002, T012 and T028 for re-approval at the code gate; run `tests/system/door-inventory.test.ts` (TS-02) now that every build task is done and record that all 12 operations answer and no other interaction or timeline route exists; run `npm run build`, `npm test`, `npm run lint`, `npm run type-check`, the security scan as T038 names it, `npm run test:e2e` and `python3 governance/scripts/check_traceability.py --feature 016 --stage implement`, and record each result as Observed. — `docs/runbook-f016.md`, `docs/release-notes/F-016.md`, `specs/016-interaction-history/implementation-notes.md` — FR-029, NFR-003, FR-014, SC-012, NFR-PERF-01, NFR-PERF-09, FS-ADM-01 — test: TS-02 (all 12 operations) and every suite above. Check: every id the spec marks out of scope appears in the release notes with the feature or person that carries it, and every command in the run book is one that `package.json` defines

## Coverage

| FR / NFR / SC ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T013, T014, T015, T017 | T013, T016 |
| FR-002 | T013, T015, T017, T018 | T013, T016 |
| FR-003 | T013, T014, T015 | T013 |
| FR-004 | T014, T017 | T013, T016 |
| FR-005 | T009, T018, T020 | T005, T016, T019 |
| FR-006 | T015, T018 | T016 |
| FR-007 | T017, T025 | T016, T024 |
| FR-008 | T020 | T019 |
| FR-009 | T014, T017, T025 | T013, T024 |
| FR-010 | T017, T020 | T016, T019 |
| FR-011 | T008, T017, T020, T022, T027, T029, T035 | T004, T016, T019, T034 |
| FR-012 | T027 | T026 |
| FR-013 | T009, T022, T023 | T005, T021 |
| FR-014 | T008, T022, T035 | T004, T021, T034 |
| FR-015 | T022, T023 | T021 |
| FR-016 | T022, T023 | T021 |
| FR-017 | T006, T022 | T003, T021 |
| FR-018 | T009, T022, T023 | T005, T021 |
| FR-019 | T008, T022, T025 | T004, T024 |
| FR-020 | T006, T008, T025 | T003, T004, T024 |
| FR-021 | T025 | T024 |
| FR-022 | T025 | T024 |
| FR-023 | T007, T029 | T007, T028 |
| FR-024 | T029 | T028 |
| FR-025 | T009, T023, T031 | T005, T030 |
| FR-026 | T006, T008, T033 | T003, T004, T032 |
| FR-027 | T006, T008, T033 | T003, T004, T032 |
| FR-028 | T015, T018, T040 | T016, T021 |
| FR-029 | T001, T017, T040 | T001, T016 |
| FR-030 | T012 | T010 |
| FR-031 | T012 | T010 |
| FR-032 | T011 | T010 |
| FR-033 | T012 | T010 |
| FR-034 | T011, T012 | T010 |
| FR-035 | T006, T008, T035 | T003, T004, T034 |
| NFR-001 | T036 | T036 |
| NFR-002 | T015, T023, T027, T029, T031, T035 | T013, T021, T026, T028, T034 |
| NFR-003 | T038 | T038 |
| SC-001 | T016, T017, T019, T020 | T016, T019 |
| SC-002 | T008, T025 | T004, T024 |
| SC-003 | T025 | T024 |
| SC-004 | T027 | T026 |
| SC-005 | T022, T025 | T021, T024 |
| SC-006 | T022, T038 | T021, T038 |
| SC-007 | T002, T029 | T028 |
| SC-008 | T014, T015 | T013 |
| SC-009 | T033 | T032 |
| SC-010 | T036, T039 | T036 |
| SC-011 | T011, T012 | T010 |
| SC-012 | T001, T003, T017 | T001, T003, T016 |
| SC-013 | T008, T035 | T004, T034 |

## Dependencies

- **Setup**: T001 → T002. Nothing else starts before T002 (P5; G3 record).
- **Foundational**: T003, T004 and T005 in parallel after T002. T003 → T006; T007 needs only T002 (its test comes first inside the task); T004 → T008; T005 → T009.
- **US10 (pack)**: T010 in parallel with the Foundational test tasks after T002. T010 → T011 → T012; T012 also needs
  T006 (the store accepts the new fields), T008 (the access answer key's changed values).
- **US8 (block)** needs T012: T013 → T014 → T015.
- **US1** needs T006 to T009, T012, T014 and T015: T016 → T017 → T018.
- **US2** needs T017 and T018: T019 → T020.
- **US3** needs T017 and T018: T021 → T022 → T023.
- **US4** needs T022: T024 → T025 (T025 also completes T021's TS-15 and T016's draft parts).
- **US5** needs T017: T026 → T027 (one writer at a time on `interaction-entry-kind.ts` and `interaction-doors.ts`).
- **US6** needs T007 and T022: T028 → T029.
- **US7** needs T023: T030 → T031.
- **US9** needs T022: T032 → T033.
- **US11** needs T006, T008 and T022: T034 → T035.
- **Polish**: T036 after T027 (it measures filters); T037 to T039 after every build task (T006 to T035); T040 last (it
  runs TS-02 for all 12 operations).

Story completion order: US10 → US8 → US1 → US2 → US3 → US4 → US5 → US6 → US7 → US9 → US11. After US3, US5, US6, US7,
US9 and US11 depend only on Foundational, US1 and US3, so they can be built beside US4, except where they share
`interaction-doors.ts`, `interaction-write-doors.ts`, `interaction-entry-kind.ts` or `InteractionRecordPage.tsx` (one
writer at a time).

## Parallel examples

- After T002: T003, T004, T005 and T010 together (different files, no shared edit).
- After T009 and T012: T013 can start while T016's test file is being written; T016 waits for T014 and T015.
- After T023: T024, T026, T028, T030, T032 and T034 are all test-first tasks in different test files and may be written
  together; their build tasks T025, T027, T029, T031, T033 and T035 then go one at a time on the shared files above.

## Implementation strategy

- **MVP**: Setup, Foundational, the pack, the block and US1 (T001 to T018): a started system with a person timeline,
  ring-fenced, probed and compared with the answer key per seeded user.
- **Increments**: US2 (organisations), US3 and US4 (recording and drafts, together the P1 write path), then US5, US6,
  US7, US9 and US11, then the closing tasks. Each story ends with its own tests green and F-005, F-006, F-010, F-013,
  F-014 and F-017 suites unchanged.
- **Stop points**: any task that would change an operation, a field name, a status or a problem type the plan names, a
  human-owned file, or a scope, stops with a G01 note. Two decisions are still open and neither is marked decided.
  **Q6**: option A (a Relationship Owner may change an interaction linked to a stakeholder they own) is the **broader**
  reading, not the restrictive one; it is the G3 interim choice and is built as the default. T021 adds one test of the
  narrower option B behind a single rule switch (default A), so a change at G5 is a switch and a test, not a rework.
  **DEC-F016-09** is built as its restrictive default only (`source_unavailable`, T007 and T029); the calendar read is
  not built.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/016-interaction-history/spec.md` | G2-approved | `5e899892bce6` |
| `specs/016-interaction-history/plan.md` | G3-approved | `0981013fa7a1` |
| `specs/016-interaction-history/data-model.md` | G3-approved | `33d70d6ff7fd` |
| `specs/016-interaction-history/test-strategy.md` | as on this branch | `39f51d1c967f` |
| `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` | G3-approved | `427169c77e8d` |
| `specs/016-interaction-history/contracts/interaction-answer-key.schema.json` | G3-approved | `d17ddcd0cbd8` |
| `governance/approvals/016-interaction-history/G3.yaml` | 2026-12-06 | `b5a2c4d4b6ef` |
| `specs/014-stakeholder-register-and-organisation/tasks.md` | merged F-014 (format and rules) | `e8191e639803` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd 2.7.0 | `c7ec60700667` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
