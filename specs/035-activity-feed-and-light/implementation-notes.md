# Implementation notes — F-035 Activity feed and light social features

**Status: partial (in progress).** Written by the implement stage; `tasks.md` is changed only by ticking boxes.

## How to read this change

Read in task order (T001 first). Each task is one commit `T### [FR-###] summary` (the workflow commits; the implementer does not).
For each task: read its test first (it states what a caller observes), then the code that makes it pass.
So far: T001 adds one contract test file and one line in the existing convention test, and fixes two small
defects in `contracts/activity-bff.openapi.yaml`.

## Progress

- T001 — 2026-12-10 — `npm test -- tests/contract/record-door-conventions.test.ts tests/contract/activity-bff-contract.test.ts` — 13 passed.

- T003 — 2026-12-10 — `npm run generate:api-types` (wrote `apps/web/src/features/activity/activity-types.ts`) and `npm run type-check` — passed.
- T004 — 2026-12-10 — `npm test -- packages/design-tokens` 130 passed; `npm run lint` 0 findings. CR-F035-06 accepted as written (option a) by the coordinator (claude-coordinator) as product owner delegate under DLG-001 (DEC-F035-04); patterns added to `design/design-system.md` §12.5, token `component.feed.system.background` added. Plan documents updated: `design/design-system.md` is not a plan document.

- T005 — 2026-12-10 — `npm test -- tests/unit/activity-access-rules.test.ts` — 68 passed (was 36 failed of 67 before T008; one case added for the generic doors).
- T006 — 2026-12-10 — `npm test -- tests/contract/record-store-f035.test.ts` — 86 passed. **GAP:** passed on its first run, see below.
- T007 — 2026-12-10 — `npm test -- tests/contract/record-store-f035-history.test.ts` — 5 passed. **GAP:** passed on its first run, see below.
- T008 — 2026-12-10 — `npm test -- tests/unit/access-` (26 files) and `tests/unit/activity-access-rules.test.ts` — all passed; `npm run type-check` and `npm run lint` clean.
- T009 — 2026-12-10 — `npm test -- tests/contract tests/integration/records-mock tests/unit/record-store tests/unit/records-seed tests/unit/access- …` — 148 of 149 files passed; the one failure is `tests/contract/served-contracts.test.ts` ("no OpenAPI file under specs/ is left unlisted"), which fails because the F-035 contract is not yet in `SERVED_CONTRACTS`; T025 and T033 add it, and it failed before this run's changes (the contract file is older). See "T009 notes" and the parity-test note below.
- T010 — 2026-12-10 — `npm test -- tests/unit/activity-feed-words.test.ts tests/unit/activity-problems.test.ts` — failed first (both files could not load their modules), 52 passed after T011.
- T011 — 2026-12-10 — same command — 52 passed (27 words, 25 problems, reading level at most grade 8 over the message table); `npm run type-check` and `npm run lint` clean.

- T012 — 2026-12-10 — `npm test -- tests/unit/activity-window-order-ids.test.ts` — failed first (modules missing, 0 tests ran), 20 passed after T013 and T014.
- T013 — 2026-12-10 — same command — passed; `npm run type-check` clean. The window start reuses F-021's `canberraDateOf` and `addDaysTo`.
- T014 — 2026-12-10 — same command — passed. The cursor text (`cursorKeyOf`, `keyOfCursor`) is what T041 signs with F-013's `issueCursor`; the signing itself is not built yet.

- T015 — 2026-12-10 — `npm test -- tests/unit/activity-record-set.test.ts` — failed first (module missing, 0 tests ran), 18 passed after T016.
- T016 — 2026-12-10 — same command — 18 passed; `npm run type-check` and `npm run lint` clean. Reads archived rows too (so "archived" entries show) and drops soft-deleted ones.
- T017 — 2026-12-10 — `npm test -- tests/unit/activity-writes.test.ts` — failed first (module missing, 0 tests ran), 26 passed after T018.
- T018 — 2026-12-10 — same command — 26 passed; `npm run type-check` and `npm run lint` clean. `activityWriteOf` also returns nothing for a change with no caller. ASSUMPTION: a commitment's non-"archived" changes come from `commitment-history` (T037/T038 wire that), so they are not written here.
- T019 — 2026-12-10 — `npm test -- tests/integration/activity-pack.test.ts` — failed first (12 of 18 failed: no activity key, no rows, version 2.17.0), 18 passed after T021 to T024 (**Observed**).
- T020 — 2026-12-10 — `npm test -- tests/integration/activity-answer-key.test.ts tests/security/activity-answer-key-isolation.test.ts` — failed first (11 of 11 and the isolation "key exists" test), 19 passed after T022 and T023 (**Observed**).
- T021 — 2026-12-10 — `data/synthetic/config/activity-plan.json` and `data/synthetic/activity-layout.ts` (users, records, changes, follows, mentions, marks, 41 cases); covered by the T019 file.
- T022 — 2026-12-10 — `data/synthetic/activity-answer-key.ts` (feeds for four filters, recordActivity, following, attempts, noted views, neverSeen); covered by the T020 files.
- T023 — 2026-12-10 — `data/synthetic/activity-items.ts` and the wiring in `generate-pack.ts`; 2851 items. Also added the four feed kinds to `access-answer-key.ts` (visibility rows, no action rows) and widened the F-048 `local-pack.schema.json` kind list.
- T024 — 2026-12-10 — pack 2.18.0; `npm run generate` (2851 items), `npm run validate`, `npm run reconcile` pass; the six files above plus `tests/contract/access-answer-key.test.ts`, `tests/contract/local-pack.test.ts`, `tests/unit/access-plants.test.ts` and `tests/integration/supplied-list-build.test.ts` pass; `npm run type-check` and `npm run lint` clean. **OPEN: started-system tests fail until a person writes the review record for seed GEN-024** (see "Not done").

## Failing runs recorded before a build task (P10)

- **T001, convention check.** After adding the activity contract to `contractsToCheck()` in `tests/contract/record-door-conventions.test.ts`,
  `sc_010 the served contracts and the records contract give 0 findings` failed with two findings (**Observed**):
  - `GET /api/v1/activity/feed (listFeed): RDC-06 parameter filter does not point to the table's field list (RDC-06)`
  - `GET /api/v1/activity/following (listFollowing): RDC-11 x-srih-access-probe activity-following is not an F-043 door id`
- **T001, `tests/contract/activity-bff-contract.test.ts`: GAP.** All 8 tests passed on their first run, because the contract already met
  every rule they check (10 operations, 5 read and 5 write; closed objects; 401, 403, 429, 503, 409, 413; no opinion or free-text property
  names; refs resolve; schemas compile). No failing run of this file exists, so none is recorded. The one failing run is the convention check above.

- **T005, `tests/unit/activity-access-rules.test.ts`.** Command `npm test -- tests/unit/activity-access-rules.test.ts`, run before any T008 code: 36 failed, 31 passed of 67
  (**Observed**). Failures: create by `engager`, `approver`, `executive` on the four tables refused or allowed wrongly, a create naming another actor allowed, every
  edit/delete case, and a non-party's view answered as allowed instead of not found. The 31 that passed are the cases the existing role table already
  answers (`hub_administrator`, `compliance_reviewer`, `support_admin` refused; `relationship_owner`, `se_lead`, `data_steward` allowed).

- **T006 and T007: GAP (P10).** Both files passed on their first run, so no failing run of either exists and none is recorded. Cause: T005's
  decisions read `x-party-columns` from the canonical schemas, which T009 creates, so the schemas, the store contract and the records mock (T009's
  scope) had to be built before T005 could pass, and T006 and T007 were written after them. The only failing run in this span is T005's, above.
- **T002: not completed.** `npm test` as a baseline was started in the background and stopped at the 10-minute cap before it finished, and
  my later edits overlapped it, so it is not a clean baseline. Observed instead: `data/synthetic/config/pack.json` is 2.17.0 (so 2.18.0 is next);
  `RS-25` and `RS-26` were free in `mocks/record-store/SPEC.md` (T009 now uses them); every shared part named in UI-01 exists
  (`Avatar`, `SensitivityBadge`, `TrustStrip`, `FilterPills`, `Card`, `date-time.ts`, `feature-pages.ts`, `record-page-slots.ts`, `problem-messages.ts`,
  `FOLLOW_WORD`, the `follow` icon, `ListPager`, `EmptyState`, `LoadingState`, `ErrorState`); `node_modules` was present, so `npm ci` was not run.
  The full `npm test` is run once in the G5 round (waiver WVR-E2E-01), so T002 stays unticked until a person or that run gives the baseline.
- **`tests/security/access-mock-parity.test.ts` fails** ("both equal the answer key's visible flag and empty fields", 49 differences, all
  `mock fields … PACK-CHI-8001` and `-8002`, the commitment history rows). **Inferred, not proved:** it is not caused by this feature, because none
  of its changes touch that table, and F-021's notes (`specs/021-…/implementation-notes.md` line 107) list `access-mock-parity` among suites
  "not run alone". I could not run the file on the unchanged code (a second checkout needs an approval this run did not have). A person should confirm.

- **T010, `tests/unit/activity-feed-words.test.ts` and `tests/unit/activity-problems.test.ts`.** Command `npm test -- tests/unit/activity-feed-words.test.ts tests/unit/activity-problems.test.ts`,
  run before T011: both files failed to load (`Failed to resolve import` for `feed-words`, `activity-messages`, `activity-problems`), so 0 tests ran (**Observed**).
- **T012, `tests/unit/activity-window-order-ids.test.ts`.** Command `npm test -- tests/unit/activity-window-order-ids.test.ts`, run before T013 and T014: the file could not load
  (`Failed to resolve import` for `activity-ids`, `feed-window`, `feed-merge`, `item-access`), 0 tests ran (**Observed**).
- **T012 and the entry id.** `data-model.md` §1.1 builds an entry's id from the record, the change, the revision, `related` and `person` — not `recordTable` — so `activityId` takes no table.
- **T010, the answer key's words.** The task says the sentences use "the key's words". The activity answer key does not exist until T022 to T024, so the
  test takes the words from `activity-screens-ui.md` UI-04 (the sentences, with invented names). The comparison with the key is T035's (TS-05).
- **UI-07 M-09 and the server's 400 `colleagues`.** `colleague_count` and `not_a_colleague` both answer 400 `field: colleagues`, so the screen cannot tell them
  apart; it shows M-12 for both. M-09 is the picker's own check before it sends. PROPOSAL: if a person wants two words, the contract needs two fields.
- **`not_followable` and `key_reused`** have no UI-07 message (no control reaches them); they use F-013's `bad_request` and `conflict` save words (tested).

## Contract fixes made in T001 (plan document updated: `contracts/activity-bff.openapi.yaml`)

G3 will show STALE for this file; AGENTS.md allows it because T001 told the implementer to fix `contracts/`.

1. `components.parameters.FeedFilter` description now says it is a fixed list of four words and marks no field filterable or sortable (RDC-06). No behaviour change.
2. `listFollowing` `x-srih-access-probe` changed from `activity-following` to `records-interface`.

## Decisions taken by default

- ASSUMPTION: **RDC-11 and `x-srih-access-probe` on `listFollowing`.** F-013's rule RDC-11 requires an F-043 door id on a read door
  that returns `records`; `records-interface` is the id the other 40 record-returning doors use. `activity-following` is a
  probe id for `RECORD_DOORS` (CR-F035-02 E), not an F-043 door id. Option applied: use `records-interface` in the contract (the
  restrictive reading: the approved F-013 convention wins over a plan detail). The other four doors return `items`, so RDC-11 does not apply to
  them and their `activity-*` ids stand. T033 and T026 still add all five ids, with their `askRecordDoor` cases, to
  `RECORD_DOORS`; adding the ids earlier would make the probe fail closed, because they have no case yet. For the person at the code gate:
  `listFollowing` keeps its own entry in `RECORD_DOORS`, which is T026's test.

- ASSUMPTION: **The store's form of `record` and the people.** `data-model.md` §1 gives `recordTable` and `record` as two plain columns and the people as hub
  user uuids. Option applied: the store contract has plain columns (`srih_recordtable`, `srih_record`, `srih_actor`, …), not lookups, because the existing
  lookup mapping binds one table per column (`LOOKUP_TARGETS`) and `person` there already means a contact. The mock reads the pair to find the parent
  (`record-rules.ts` `parentTarget`). A person confirms the real store's form in sandbox (OI-F035-02).
- ASSUMPTION: **Rights as a table-level rule, not two new `GrantCondition` values.** CR-F035-02 B names conditions `party-is-caller` and `actor-is-caller`.
  Option applied: one rule in `decide-action.ts` (`decideActivityAction`, beside F-025's assessment rule) reads `RecordFacts.actor`; `ROLE_RIGHTS` is
  unchanged for every other table. Same decisions; recorded as AM-18 in F-006's data model. The security lead can ask for the conditions as written.
- ASSUMPTION: **`itemKind` values** are `change`, `commitment-change`, `overdue`, `mention` as `data-model.md` §3 spells `ItemKind`
  (the §1.4 table says "§3"), not the names of the tables.

- ASSUMPTION: **Activity key case ids.** The schema's CaseId pattern was `FEED-n-n`; the cases include suffixes (`FEED-1-30D`), so it is now `^FEED-[1-9]-[0-9]{1,3}[A-Z]?$`.
- ASSUMPTION: **Pack row ids** follow the doors' uuid v5 rule (namespace `5b0e7c3a-…`, parts joined by ":"); `activity-layout.ts` holds a copy and the pack test compares it with `services/bff/src/activity/activity-ids.ts`.
- ASSUMPTION: **Tie-break on saved order** is plan order; an author's sent item is listed only if a recipient can still open the record; issue links use `/issues/<id>`.
- ASSUMPTION: **Key judged per case**; the `neverSeen` watch-lists are filtered automatically from what the case user may see.
- ASSUMPTION: **`canary-phrases.json` unchanged.** CANARY-FEED-RET-7F3A is held in the plan and the key's isolation test covers it.
- ASSUMPTION: **Responsible person of pack items is the record owner** (`recordOwnerFor(scope)`), so the leaver and mover never become record owners and F-009's change key is unchanged; they are checked against it.
- ASSUMPTION: **The new interaction carries no link.**
- ASSUMPTION: **Feed tables in the access key.** Visibility rows by role view and clearance; no action rows (as the capture tables).
- ASSUMPTION: **`supplied-list-build` timeouts.** Two tests build the pack twice; each build is slower with F-035's rows, so both now carry 30 s (no assertion changed).

## T009 notes

Built in this order because T005 needed the schemas: canonical schemas (`activity`, `follow`, `mention`, `noted-mark`), `types.ts` (`TABLE_NAMES` now 33), `table-rules.ts`,
`schemas.ts` (`x-party-columns`); the store contract (`Record` oneOf, `x-schema-by-entity-set`, entity-set enum, four schemas) and `records-seed.schema.json`;
the records mock (`party-only-rule.ts` RS-26, RS-25 in `table-privileges.ts`, parent pair in `record-rules.ts`, scope-change children, count, rights copy,
`description.ts`, `SPEC.md`); pack routing (`hub-records.ts` kind codes 001a to 001d, entity sets, id columns; `data/synthetic/types.ts`; `seed-routing.json` rule R10).
Existing tests changed (none weakened): `tests/unit/access-vocabulary.test.ts` (the four tables are class `business`), `tests/unit/record-store-mapping.test.ts`
(33 tables). `connectors/record-store/mapping.ts` needed no change. `data/synthetic/access-answer-key.ts` is not changed yet: no pack row of these tables
exists until T019 to T024, which add the kinds there.

## Plan documents updated

- `specs/006-access-model/data-model.md` (T008, AM-18 added, as the task says; it is another feature's approved document).
- `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` and `records-seed.schema.json` (T009, as the task says; F-005's contract).
- `design/design-system.md` §12.5 and `packages/design-tokens/component-tokens.ts` (T004; CR-F035-06).

- `specs/035-activity-feed-and-light/contracts/activity-bff.openapi.yaml` (T001).
- `specs/035-activity-feed-and-light/contracts/activity-answer-key.schema.json` (T020/T022: CaseId pattern).
- Pack version pins moved to 2.18.0 (T024): `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`, `…/directory-change-records.schema.json`, `specs/006-access-model/contracts/access-answer-key.schema.json`.
- `specs/048-local-data-pack-at/contracts/local-pack.schema.json` (T023: four new item kinds).
- `tests/unit/capture-pack.test.ts` (pack-version literal) and `tests/helpers/pack-version.ts` (base 2.17.0).

## Not done

- T002 (left for the G5 round).
- **Human action after T024.** The pack bump produced a new identity seed (GEN-024). Every started-system test (about 250 files) fails with
  "The seed GEN-024 has no review record yet" until a person reviews it and writes
  `governance/approvals/004-sign-in-with-entra/directory-review-GEN-024.yaml` (human-owned; not written here). F-009's change-records
  review (GEN-009-R14) may need the same. After that, the started-system tests need a re-run; I could not, so they are **not run green**.
- Not checked and probably earlier-task causes: `tests/unit/records-mock-rules.test.ts` (RULE_IDS lacks RS-25/RS-26), a table-count test, `PACK-ASM-8157`/`PACK-SET-021` ordering.

## STOP NOTE (G01) — Blocked, 2026-12-10, after T024

**Blocked.** Seed review record for the 2.18.0 pack is missing, and it is a human-owned file.

- **What:** T024 bumped the pack to 2.18.0. `npm run generate` made a new identity seed, `GEN-024`. `mocks/shared/seed-review-check.ts` (FR-033, T-30) refuses a generated seed until a person writes
  `governance/approvals/004-sign-in-with-entra/directory-review-GEN-024.yaml` naming the seed's SHA-256. F-009's change-record seed (`GEN-009-R14`) probably needs the same.
- **Evidence:** the implementer subagent **reported** (not re-observed by me; running the system tests was not permitted in this session) that about 250 started-system test files fail with
  "The seed GEN-024 has no review record yet". The check's code and the record format of `directory-review-GEN-023.yaml` (**Observed**) match that.
- **Why I stop:** the record is under `governance/approvals/**` (human-owned) and names a human reviewer; an agent writing it would forge the control. Every option changes the identity-review control.
  Every remaining task's evidence (T025 on) runs through `startSystem()`, so none can be ticked honestly until it exists.
- **Precedent for the person:** GEN-023 was a version-only regeneration; the coordinator compared the seed with the previous one (identical but for pack version and generation id). The same comparison applies to GEN-024 if only the version changed.
- **Not done:** T002 (baseline, left for the G5 round) and T025 to T084.
- **Also unverified (from the subagent):** failures in `tests/unit/records-mock-rules.test.ts` (RS-25/RS-26 ids), a table-count test, and a `PACK-ASM-8157` vs `PACK-SET-021` ordering mismatch may come from earlier tasks.
- **Plan documents changed (G3 STALE expected):** `activity-bff.openapi.yaml`, `activity-answer-key.schema.json`, F-006/F-009 version pins, F-048 `local-pack.schema.json`.
- **Next action:** a person reviews GEN-024 (and GEN-009-R14), writes the records, then restarts the run; it resumes at T025.

## Re-check on restart (2026-12-10)

- **Observed:** `governance/approvals/004-sign-in-with-entra/` still has no `directory-review-GEN-024.yaml` (latest is GEN-023). The block in the G01 note above still holds.
- **Observed:** running `npx vitest` was refused by the permission layer in this session, so no task could be tested or ticked. No task was changed or ticked.
- Next human action unchanged: review GEN-024 and GEN-009-R14, write the records, restart; the run resumes at T002 / T025.
