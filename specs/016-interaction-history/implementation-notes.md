# F-016 implementation notes

## Progress

- T001, 21:34, `npm test -- tests/contract/interaction-bff-contract.test.ts tests/contract/record-door-conventions.test.ts` — wrote the test; first run failed (below). Passes after T002. Observed.
- T002, 21:36, `npm test -- tests/contract/interaction-bff-contract.test.ts tests/contract/record-door-conventions.test.ts tests/contract/register-bff-contract.test.ts` — 3 files, 30 tests passed. Observed.
- T003, 21:47, `npm test -- tests/contract/record-store-interactions.test.ts tests/contract/record-store-change-history.test.ts` — tests written, first run fails for missing behaviour (below). Observed. Passes only after T006.
- T004, 21:47, `npm test -- tests/unit/access-interaction-drafts.test.ts tests/unit/access-removal-rights.test.ts tests/unit/access-owned-stakeholder.test.ts tests/unit/access-interaction-types-setting.test.ts tests/security/ring-fencing-surfaces.test.ts` — tests written, first run fails for missing behaviour (below). Observed. Passes only after T008.
- T005, 21:47, `npm test -- tests/unit/shell/feature-pages.test.tsx tests/system/record-door-interaction-fields.test.ts tests/system/body-limit.test.ts` and `npm run test:e2e -- interaction-routes.spec.ts` — tests written, first run fails for missing behaviour (below). Observed. Passes after T009 (page content from T023).
- T003 to T005: `npm run type-check` and `npm run lint` pass with the new test files. Observed.
- T010, 00:50, `npm test -- tests/unit/interaction-pack-items.test.ts tests/unit/interaction-answer-key.test.ts tests/system/earlier-features-on-pack-2-8.test.ts` — tests written, first run: 34 tests, 24 failed, 10 passed (no plan, key, log, items or pack 2.8.0 yet). Passes after T011 and T012. Observed. The 10 that pass at first are guards or checks over nothing yet: "the earlier items are unchanged", "every link names a person in the seed", "the 150 pack interactions are in the seed", "10 organisations and 40 people", "no services/ or mocks/ module names the key", three checks over the added rows (empty now; "there are added items" fails), and the nested run of earlier suites (green before the change; it guards T012).
- T011, 01:10, `npm test -- tests/unit/interaction-answer-key.test.ts tests/unit/interaction-pack-items.test.ts` — wrote `data/synthetic/config/interaction-plan.json` (37 case interactions, 7 types, 7 topics, 2 commitments, 14 write forms, 53 cases), `data/synthetic/interaction-answer-key.ts` and the contract additions (`now`, `sources`, `commitmentOrder`, `simulatedMarking`; a draft's role-less person has an empty `roles` list). TS-30: 11 passed; TS-29 (the plan names every case, every case is on the seed): 19 passed. Observed. The key (89 entries) is written to `data/synthetic/answer-key/interaction-answer-key.json` before `pack.json` and the seeds; `data/synthetic/generated/interaction-generation-log.json` records order 1 key, order 2 items.
- T012, 01:12 to 01:50 — pack 2.8.0: `data/synthetic/interaction-items.ts`, the generator wiring, kind `topic`, seed-routing R10, the mock store (seeds an interaction's `@srih.topics` as associations), `npm run generate`, `npm run validate` and `npm run reconcile` all clean. Observed. T010's TS-29 and TS-30 (30 tests) pass. The identity seed and F-009's change records are held at their reviewed generation (see "Decisions taken by default"), so no review record is needed to run on pack 2.8.0.
- T013, 03:27, `npm test -- tests/unit/timeline-merge.test.ts tests/unit/timeline-block.test.tsx tests/unit/timeline-block-neutral.test.ts` — tests written; first run (before any build): 3 files failed (merge and block suites could not load their modules; neutral: 4 tests failed, the two folders do not exist). Observed. `tests/e2e/timeline-block.spec.ts` written, not run (ports 3000/5173 held by another process).
- T014, 03:28, same command on `tests/unit/timeline-merge.test.ts` — 1 file, 18 tests passed. Observed.
- T015, 03:30, `npm test -- tests/unit/timeline-merge.test.ts tests/unit/timeline-block.test.tsx tests/unit/timeline-block-neutral.test.ts` — 3 files, 50 tests passed. `npm test -- tests/unit` — 295 files, 3380 tests passed. `npm test -- tests/security tests/system/body-limit.test.ts` — 70 files, 434 passed, 2 todo. `npm run type-check` and `npm run lint` passed. Observed. The e2e spec `tests/e2e/timeline-block.spec.ts` was NOT run (ports held), so the browser checks (axe, keyboard walk with visible focus, the three widths) are unproven.
- T016, 03:40, fail-first before any build of T017 or T018: `tests/unit/interaction-messages.test.tsx` could not load its module; `tests/system/interaction-timeline.test.ts` 14 tests, 11 failed, 3 passed (the key-hold tests); `tests/system/interaction-faults.test.ts` plus `tests/security/interaction-canary-sweep.test.ts` 10 tests, 9 failed, 1 passed; `tests/system/interaction-doors-reached.test.ts` 4 tests, 2 failed, 2 passed. Observed. `tests/e2e/timeline-person.spec.ts` written, NOT run (ports held).
- T017, 03:48 to 03:55, `npm test -- tests/system/interaction-timeline.test.ts tests/system/interaction-doors-reached.test.ts tests/system/interaction-faults.test.ts tests/security/interaction-canary-sweep.test.ts` — 4 files, 28 tests passed (after two test-helper fixes, see ASSUMPTIONs). `npm test -- tests/contract/served-contracts.test.ts tests/contract/record-door-conventions.test.ts tests/contract/interaction-bff-contract.test.ts tests/system/access-probe-register.test.ts` passed. `tests/system/door-inventory.test.ts` FAILS, by design of the test: 10 of the 12 F-016 operations are unwired (501 or bare 404) until their tasks. Observed. See "Needs a person" and ASSUMPTIONs.
- T018, 04:00, `npm run generate:api-types` (wrote `apps/web/src/features/interactions/interaction-types.ts`; it also refreshed description-only text in `apps/web/src/shared/records/records-types.ts`, which had drifted from its contract). `npm run type-check` and `npm run lint` passed. `npm test -- tests/unit tests/contract` — 368 files, 4136 tests passed (includes `interaction-messages.test.tsx`, F-013 and F-014 suites unchanged). `npm test -- tests/security tests/system` — 117 files: 114 passed; failed: `door-inventory` (above), `start-command` (2 tests, ports held), and `internal-people-sync` once under load (passes alone: 6 tests). Observed.
- T019, 04:04, fail-first (before the organisation branch was built): `npm test -- tests/system/interaction-organisation-timeline.test.ts` — 9 tests, 7 failed (501), 2 passed (key-hold, hidden 404). Observed. `tests/e2e/timeline-organisation.spec.ts` written, NOT run (ports held).
- T020, 04:08, same command — 9 of 9 passed. `npm test -- tests/unit` plus the organisation, person-timeline and register-organisation-page system tests — 299 files, 3418 tests passed. `npm test -- tests/security tests/system tests/contract` — 190 files: 188 passed; `door-inventory` failed as agreed (10 unwired, below); `proxy-log` failed once under load and passed alone (5 of 5). `npm run type-check` passed. Observed.
- Unwired operations after T020 (door-inventory): getTimelineFilterChoices, createInteraction, listSourceDocuments, getInteraction, updateInteraction, refuseHardDelete, confirmInteraction, removeInteraction, restoreInteraction, getInteractionSource (10 of 12).
- G4 gate check before the first edit of T013 to T015: STALE for `data-model.md`, `research.md`, `contracts/interaction-answer-key.schema.json`, `contracts/interaction-bff.openapi.yaml`, each edited by T002, T011 or T012 as the approved tasks told it to. Carried on, as AGENTS.md allows; a person re-approves them at the code gate.
- T021, 04:50, fail-first, before any build: 7 backend and web test files, 38 tests failed; the two web unit files (`tests/unit/interaction-form.test.tsx`, `tests/unit/interaction-record-page.test.tsx`) could not load their modules. Observed. `tests/e2e/interaction-form.spec.ts` written, NOT run (ports held).
- T022, 05:20, `npm test -- tests/system/interaction-create.test.ts tests/system/interaction-roles.test.ts tests/system/interaction-links.test.ts tests/system/interaction-idempotency.test.ts tests/system/interaction-record-page.test.ts tests/security/interaction-opinion-masking.test.ts tests/contract/interaction-change-history.test.ts` and the two earlier system files — 8 files, 50 tests passed. `npm test -- tests/unit tests/contract` passed. `npm test -- tests/security tests/system` — 124 files; only the three expected failures (`door-inventory`, `start-command` 2 tests). Observed.
- T023, 05:55, `npm test -- tests/unit/interaction-form.test.tsx tests/unit/interaction-record-page.test.tsx` — first run after the build: record page 5 passed; form 12 failed (jsdom has no `matchMedia`; then a duplicate "Find a person" name); after fixing the test stub and the group's aria-label: 2 files, 17 tests passed. `npm test -- tests/unit tests/contract` — 371 files, 4155 tests passed. `npm run type-check` and `npm run lint` passed. Observed. `npm test -- tests/security tests/system` — 124 files: 120 passed; 6 tests failed in 4 files: `door-inventory` and `start-command` (2 tests), as agreed, and `internal-people-sync` (2) and `register-owners` (1) under load, which pass alone (2 files, 15 tests). Observed.
- Unwired operations after T023 (door-inventory, 6 of 12): getTimelineFilterChoices, listSourceDocuments, confirmInteraction, removeInteraction, restoreInteraction, getInteractionSource.
- Measured interaction rows (TS-29, on the seeds): seed 2.7.0 holds 160 non-fault interaction rows (150 pack `INT-nnn` plus 10 hub-only `PACK-INT`), not 171; seed 2.8.0 holds 197 (the 150, the 10 and 37 case interactions). Links: 22 in 2.7.0, 729 in 2.8.0. Written as one sentence in `research.md` R-14.

## Needs a person

- NEEDS A PERSON: record GEN-014 and GEN-009-R4 reviews, then remove the hold. A pack at 2.8.0 would regenerate the identity seed and F-009's change records, and both need a reviewer's record under `governance/approvals/` that I may not write (`004-sign-in-with-entra/directory-review-GEN-014.yaml`, `009-joiners-movers-and-leavers/change-records-review-GEN-009-R4.yaml`). Until then the two seeds are held at their reviewed generation (GEN-013 and GEN-009-R3, pack 2.7.0) by `data/synthetic/held-seeds.ts`. To remove the hold: empty `HELD_AT_REVIEWED_VERSION`, run `npm run generate`, write the two records, set `specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json` back to 2.8.0.
- Evidence for the reviewer (Observed, `jq` on the seeds against `HEAD`, before the hold): a version-only regeneration, as GEN-013 and GEN-009-R3 were for 2.7.0.

- NEEDS A PERSON (T017): `tests/system/door-inventory.test.ts` cannot pass while any operation of a served contract answers 501 or a bare 404. With the interaction contract served, 10 of its 12 operations are not built yet, so the test fails until the last of those tasks is built. Making it pass sooner would mean weakening it or faking handlers. Decide whether to accept it as red until then.

- FOR THE CODE GATE (coordinator decision): `EntryPerson.roles` in `interaction-bff.openapi.yaml` was relaxed from `minItems: 1` to 0 (T017).
- FOR THE SYNTHETIC-DATA OWNER (coordinator decision): the interaction answer key lists interaction `5eed0003-0000-4000-8000-000000000101` twice in person `5eed0002-0000-4000-8000-000000003038`'s timeline (and its case's twin); left as is, the tests take each id once.
- FOR THE CODE GATE (T020 to T023): `rememberDraftOwners` (`access-reads.ts`); the `roles` `minItems` 0 change; the access-model Q6 switch and the `owned-stakeholder-link` change in `decide-action.ts`; the gateway's `listRelated`; `FieldFrame` exported and the `datetime-local` type in `register-form-parts.tsx`; `InteractionSessionProvider` in `App.tsx`; the widened `once` in `register-write-doors.ts`; `run(subject)` in `timeline-place.ts` and `Timeline.tsx`.
- NOT RUN, for a person: `tests/e2e/interaction-form.spec.ts` (T021, T023), `tests/e2e/timeline-block.spec.ts`, `tests/e2e/timeline-person.spec.ts`, `tests/e2e/timeline-organisation.spec.ts` (ports 3000 and 5173 held).

## Observed fail-first runs

- T001, command `npm test -- tests/contract/interaction-bff-contract.test.ts tests/contract/record-door-conventions.test.ts`
  (before any contract edit): 6 failed, 13 passed, 19 total.
  - `refuseHardDelete declares no 400` (operation-statuses test) and the DELETE status list was `401, 403, 429`
    (no `400`).
  - `SourceInput.reference` had no `pattern` (G3 item 1).
  - `SourceView.openUrl.pattern` was undefined (G3 item 2).
  - `record-door-conventions` with the interaction contract included: 3 findings on `refuseHardDelete`:
    `RDC-04` (no Idempotency-Key), `RDC-08` (no 404), `RDC-09` (no 503). See the decision below.
  - Already passing on the first run (contract was sound there): every `$ref` resolves, exactly 12 operations,
    `additionalProperties: false` everywhere, Problem bodies, Idempotency-Key and If-Match, every schema compiles
    under ajv 2020, the answer-key schema compiles.
- T003 (G4 gate check before the first edit): `check_gate.py --gate G4` reported G3 STALE for `data-model.md` and
  `contracts/interaction-bff.openapi.yaml` only, both edited by T002 as the approved tasks told it to. Carried on, as
  AGENTS.md allows; a person re-approves them at the code gate.
- T003, `npm test -- tests/contract/record-store-interactions.test.ts`: 54 tests, 38 failed, 16 passed.
  - Part A: a retired `fax` code gives `RS-06` (the enum), not `RS-07` `retired_value`; confirming a `workshop` with an
    internal link only gives `bad_data RS-05 status` because RS-05 still reads `interaction.internalOnlyTypes`.
  - Part B: `{ state: "archived", removal: "soft-deleted" }` gives `bad_data removal` (no such field);
    `store.restoreRecord is not a function`.
  - Part C to F: `linkedPersonIn`, `occurredBetween`, `textContains`, `relatedTo`, `after`, `draftOwner`, `removal`
    and `orderBy` over two fields are not known options; `store.listRelated` and `store.disassociate` are not functions;
    a change set of 60 writes is refused `bad_data` (limit 10); RS-20 does not exist so a colleague's draft is read.
  - Fault modes: the 5 modes for `listRelated`, `disassociate`, `restoreRecord` and the 60-write `applyChangeSet`
    fail (the operations do not exist). The 5 modes for `linkedPersonIn` and `textContains` pass already: an unknown
    option does not change how a fault shows. They guard T006 against losing that.
  - Passing on the first run, so not fail-first: "a code outside the pattern is refused" (the enum already refuses),
    "an orderBy of three fields is bad_data", "none is applied when one write fails".
- T003, `npm test -- tests/contract/record-store-change-history.test.ts`: 3 tests, 2 failed (`bad_data removal`: no
  `removal` field yet), 1 passed (a business user's history carries no values: already true; guards RS-19).
- T004, `npm test -- tests/unit/access-interaction-drafts.test.ts`: 88 tests, 49 failed, 39 passed. Fails: another
  user's draft is `allowed: true` for `view`, `edit`, `delete` (se_lead, data_steward) and `approve`; a link to a
  colleague's draft gives `action_not_allowed`, not `not_found`; `access-reads` sends no `draftOwner` on list or
  search, and a caller-given `draftOwner` is passed through. Passing: the owner's own draft decided as a confirmed one.
- T004, `tests/unit/access-removal-rights.test.ts`: first run (`--bail=1`) `se_lead archive is allowed only for the
  Data Steward` got `true`: today se_lead's `delete` is unconditioned, so the archive is allowed.
- T004, `tests/unit/access-owned-stakeholder.test.ts`: first failure `relationship_owner edit, linked to a person the
  user owns` got `false`: no `owned-stakeholder-link` grant yet.
- T004, `tests/unit/access-interaction-types-setting.test.ts`: 14 tests, 13 failed: `packages/access-model exports no
  checkInteractionTypes`; `AccessControlledRecords.associate` and `.disassociate` are not functions. The one pass
  ("every other role is refused") is already true.
- T004, `tests/security/ring-fencing-surfaces.test.ts`: 6 tests, 4 failed: `INTERACTION_SURFACES` is `[]` (expected the six
  ids) and `RECORD_DOORS` holds none of the six F-016 door ids.
- T005, `tests/unit/shell/feature-pages.test.tsx`: 16 tests, 3 failed: `interactions` is not built, so `/interactions`
  decides `not_ready_yet`, not `item_page`. The 13 earlier tests pass unchanged.
- T005, `npm run test:e2e -- interaction-routes.spec.ts`: 4 tests, 2 failed (an Engager at `/interactions` and at each
  sub-path does not get the interactions page), 2 passed (Issues still not built; the Compliance Reviewer gets one
  refusal for every address; both already true, guards).
- T005, `tests/system/body-limit.test.ts`: 7 tests, 4 failed: `POST /api/v1/interactions` and
  `PATCH /api/v1/interactions/{id}` answer 404 (no route, so no raised limit), for 31,999 and for 32,001 characters.
  3 passed: the existing 4,001 refusals on record search, register write and settings change (guards).
- T005, `tests/system/record-door-interaction-fields.test.ts`: 9 tests, 3 failed: `Cannot find module
  .../apps/web/src/features/interactions/interaction-registrations.tsx` (the quick-create entry does not exist). 6
  passed: the generic doors already filter `interactionType` by code, already refuse `filter[removal]`, `sort=removal`
  and `fields=removal`, and already leave archived rows out (guards for T009, which must keep them true).

## What goes green after which task

- T003's `record-store-interactions` and `record-store-change-history`: T006. The 5-fault-mode cases for
  `linkedPersonIn` and `textContains` already pass; the rest go green in T006 as each operation is built.
- T003's `record-store-interactions` part E (RS-20) is the mock's copy only (TS-07 mock part); the system part is T024.
- T004's five files: T008. The `ring-fencing-surfaces` "checkedBy file exists" check accepts `(T0nn, not yet built)`
  as F-014's rows did, because the security tests the rows name are written by T016, T021, T024, T028 and T034 and
  do not exist when T008 runs. T040 should confirm no row still says "not yet built".
- T004: "the F-006 access answer key passes with only the changed values" has no new test; T008 regenerates the key
  and `tests/contract/access-answer-key.test.ts` is the check. Not run here.
- T005's `feature-pages.test.tsx`, `interaction-routes.spec.ts`, `record-door-interaction-fields.test.ts`
  (quick-create part) and `body-limit.test.ts` (the 31,999 and 32,001 cases): T009. The e2e spec checks only the
  shell's decision; the page content is T023. The body-limit "31,999 accepted" case needs the route to exist, so T009
  must mount the two routes (even before T022's handlers answer for them) for it to pass.
- T005's confirm, removal and restore "take no body" checks were left out of `body-limit.test.ts`: those routes do not
  exist until T025 and T034; T024 and T034 test them.

## Decisions taken by default

- ASSUMPTION: the task text "no DELETE path declares any status but 400 and 403" is read as "no success, 404, 412 or 503";
  401 and 429, which every door declares, stay. So `refuseHardDelete` declares exactly 400, 401, 403, 429. Why: it
  decides nothing and reads no store (BRU-10), and a literal reading would drop 401, which every door needs.
- ASSUMPTION: the generic rule "every operation declares 404 where the path has an id, and 503" does not apply to
  `refuseHardDelete` (it answers 403 to every signed-in user whatever the id, and never calls a store).
- ASSUMPTION: the record-door convention check (`RDC-04`, `RDC-08`, `RDC-09` "no 503") is set aside for the one
  operation `refuseHardDelete` only, in `tests/contract/record-door-conventions.test.ts` (`HARD_DELETE_SET_ASIDE`).
  Why: the plan names the operation and the task says it declares no 404 or 503; adding them would invent answers it
  can never give. Every other rule still applies to it. A person may prefer to drop `x-srih-door-kind` from it
  instead; that is a contract change the plan does not name, so it was not made.
- ASSUMPTION (G3 item 1): the `SourceInput.reference` pattern accepts (a) an id of letters, digits, `_`, `=`, `-`;
  (b) `driveId/itemId` for a document (one slash, `!` allowed in the ids); (c) an Outlook web link on
  `outlook.office.com` or `outlook.office365.com` under `/mail` or `/calendar`. No dot appears in (a) or (b), so `..`
  and hostnames cannot pass. The exact link shape of the Graph mock is not yet known; T028/T029 may tighten it. The
  gateway must still build its request from the parsed id, under `/me` (T029).
- ASSUMPTION (G3 item 4): applied the Proposal. Non-owner confirming a confirmed interaction: 403 `not_allowed`
  (`not_owner`), owner check first; 400 "already confirmed" is for the owner only. Added reason `already_confirmed` to
  data-model §6.
- ASSUMPTION: `refuseHardDelete`'s 400 is for a malformed id (shared id check first), described in the operation text.
- ASSUMPTION (T003): the plan names the CR-F016-01 operations but not their TypeScript shapes. The tests name them
  like the port's existing `associate`, `archiveRecord` and `ListQuery`: `listRelated(context, "interaction", id,
  "topics")` giving `{ records }`; `disassociate(context, "interaction", id, "topics", targetId)`;
  `restoreRecord(context, table, id, version)`; `ListQuery` options `linkedPersonIn: string[]`,
  `occurredBetween: {from, to}`, `textContains: string`, `relatedTo: {topics: id}`, `after: {values, id}`,
  `orderBy` as one or an array of two `{field, direction}`, `draftOwner: hubUserId`, `removal: "archived" |
  "soft-deleted"` (with `includeArchived`); change-set writes `{action: "associate" | "disassociate", table:
  "interaction", id, relationship: "topics", targetId}`; the mock column for `removal` is `srih_removal`. The tests
  reach them through a local `InteractionStore` type; T006 replaces it with the port's own types and fixes any name.
- ASSUMPTION (T003): the `interaction.types` setting is written in the test through `createRecord("setting", {key:
  "interaction.types", value: <JSON list>})` as the S&E lead user, and the mock reads it on the next call; pack 2.8.0
  (T012) will seed it.
- ASSUMPTION (T003): the audited columns of an interaction (TS-37) include `subject`, `state` and `removal`, each
  entry has `by` = the acting hub user, a parseable `at`, and `changes[]` of `{field, earlier, new}` as F-014's
  person and organisation entries do. If T006 audits fewer columns, TS-37 is the place to say which.
- ASSUMPTION (T004): new `RecordFacts` fields (F-006): `removalKind` (`"soft-delete"` or `"archive"`, the removal
  being asked for), `removal` (`"archived"` or `"soft-deleted"`, the record's own, which a restore reads),
  `linkedStakeholderOwners: string[]` (the responsible persons of the linked people and of those people's own
  organisation records, read as the user), `linkedDraftOwner` (on a link: the responsible person of the draft it
  points at). A colleague's draft is refused with reason `not_found` and receipt `scope`, whatever the role. A `delete`
  that names no kind is refused for every role (fail closed). T008 may rename these; the tests then change with it.
- ASSUMPTION (T004): the `interaction.types` validator is `checkInteractionTypes(value, codesInUse)` in
  `packages/access-model`, answering `{kind: "complete"}` or `{kind: "invalid", problem}` with `problem` one of
  `duplicate_code`, `used_code_removed`, `name_too_long`, `too_many_types`; `decideSettingsChange` allows key
  `interaction.types` for a hub administrator. `AccessControlledRecords` gains `associate(table, id, relationship,
  targetId)` and `disassociate(...)`, decided as `edit` and logged before the store call. The records mock's copy
  exports `mayRemoveInteraction(roles, kind)` (`kind` `soft-delete` or `archive`).
- ASSUMPTION (T004): F-016's ring-fencing rows are an exported list `INTERACTION_SURFACES` beside
  `REGISTER_SURFACES`, with ids `interaction-timeline`, `interaction-filter-choices`, `interaction-page`,
  `interaction-people-search`, `interaction-view-source`, `interaction-restore-list`; the probe's six ids are the
  operation ids (`getTimeline` and so on).
- ASSUMPTION (T005): the shell page and the "Log an interaction" quick-create entry are registered by
  `registerInteractionPages()` in `apps/web/src/features/interactions/interaction-registrations.tsx` (T009 creates the
  file with the entry; T018 extends it), called from the shell as `registerRegisterPages` is. The quick-create test
  loads that file by its file address so the type check passes before it exists.
- ASSUMPTION (T005): the two form-write routes are `POST /api/v1/interactions` and `PATCH /api/v1/interactions/{id}`
  (contract paths); "accepted" in the 31,999 case means not 404 and not the body-limit 400.
- ASSUMPTION (T011): the seeded `interaction.types` setting holds the six defaults with `workshop` internal only (so the pack's six workshop interactions keep internal people only; their 20 planned external links are left out of the 500, so 480 remain) and `fax` retired (`active: false`), plus the retired-type case.
- ASSUMPTION (T011): a link row is held at its interaction's scope and level, not at the higher of its two ends, so FR-031 item 6 "visible interaction, hidden person" exists (a user reads the link and the interaction, and the person is hidden by the person's own row). F-014's links keep their own rule.
- ASSUMPTION (T011): "moved branch" (FR-031 item 3) is read as the moved person GOV-010 (status `moved`), because the register plan has no organisation move.
- ASSUMPTION (T011): the interactions' `sourceType` is `synthetic` where there is no source (as the pack's 150 are), and `email`, `calendar-event` or `document` with a `sourceLink` where there is one. A document source is `driveId/graphItemId`, a mail or calendar source is the per-owner record id of the mailbox owner the plan names (the first `SRC-` record of that owner in the interaction's scope at the general level). The gone source is a planned id no seed holds.
- ASSUMPTION (T011): View source outcomes in the key: the mailbox owner opens an email, another user gets `source_not_yours`; every calendar event is `source_unavailable` (DEC-F016-09 default); a document opens for a user who may see the document and is `source_not_yours` otherwise; a gone source is `source_gone`; a user who may not see the interaction gets `not_found`.
- ASSUMPTION (T011): ordering in the key: upcoming (soonest first) then history (newest first), the same instant ordered by subject then id; filters are by Canberra calendar day; masked fields for a user without the column profile are `notes` and `stakeholderViews` (F-006's `access.hiddenFields`).
- ASSUMPTION (T011): removal rights in the key follow F-006's `delete` rows: a soft delete is the S&E Lead's, an archive the Data Steward's, a restore belongs to the role that removed it, and the removed lists are those two roles'. A removed row has `statecode` 1 and `srih_removal` set; it is in no timeline and not in the register's Roles seen and last contact.
- ASSUMPTION (T012): an item dated after T has `dateOffsetDays` 0 because `local-pack.schema.json` holds it at 0 or below; the row's date column holds the real date.
- ASSUMPTION (T012): F-016's items are the last items of the pack, after F-017's mail and calendar items, so no earlier writing-run number or answer-key position changes; `framework-pack-items.test.ts` now takes F-016's items off the end before it looks for F-017's.
- ASSUMPTION (T012): the interaction topics are a new hub kind `topic` (table `srih_topics`, routed to SYS-006 by rule R10); an interaction's topics are the seed marker column `@srih.topics`, which the mock store turns into `srih_interaction_topic` associations when it loads the seed (it is metadata, like `@srih.entitySet`, and never a served column).
- ASSUMPTION (T012): rows are numbered from 5001 (links, case interactions `PACK-INT-5001` and up, topics, setting `PACK-SET-5001`, commitments `PACK-COM-5001` and up), clear of F-014's 3001 and up.
- DECISION taken to keep earlier features' suites meaningful on pack 2.8.0 (mechanical, no assertion weakened): the version literals `2.7.0` became `2.8.0` in `framework-pack-items`, `framework-answer-key`, `f009-pack`, `generator-access-pack`, `all-seeds-pack-version`, `register-pack-items` and `register-answer-key`; the three contracts that pin the pack version (`specs/006-access-model/contracts/access-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json` and `access-change-answer-key.schema.json`) now say 2.8.0 as they did for 2.6.0 and 2.7.0; `specs/005-record-store-connector-and/contracts/records-seed.schema.json` and `specs/048-local-data-pack-at/contracts/local-pack.schema.json` list the new `srih_topics` and `topic`; the test changes caused by new rows are `record-validation-reference` (the `interaction.types` setting is another feature's key), `records-seed-forms` (`@srih.topics` is seed metadata), `access-counts` and `record-store-identity` (a removed interaction is not listed), `access-plants` and `records-mock-access-decision` (a 60 second timeout for a loop over 900 more rows), and `record-store-interactions` (two people with more than a page of interactions, and a second soft-deleted row). These contract and test edits are listed here for the code gate, as a person must re-approve them.
- ASSUMPTION (T012, coordinator instruction): `data/synthetic/seeds/sys-001.json` and `sys-001-changes.json` (and their generation-log entries) stay byte-identical to the reviewed generations GEN-013 and GEN-009-R3 at pack 2.7.0; no GEN-014 or GEN-009-R4 is created. The generator holds them through one constant, `HELD_AT_REVIEWED_VERSION` in `data/synthetic/held-seeds.ts` ("held at the reviewed generation until the GEN-014 / GEN-009-R4 review records exist"). The version-consistency checks name those two seeds at their held version and every other seed at 2.8.0: the generator, `reconcile`, `validate`, `mocks/shared/seed-loader.ts`, the flows mock (`mocks/flows/server.ts`), the local smoke start (`scripts/start-local.ts`), the identity test fixture (`tests/helpers/mini-identity-seed.ts`), a new helper `expectedSeedVersion` in `tests/helpers/pack-config.ts`, and the tests `all-seeds-pack-version`, `generator-access-pack`, `f009-pack`, `register-pack-items`, `interaction-pack-items`, `flows-seed-reconcile`, `records-seed-version` and TS-31. The F-009 change-records contract stays at 2.7.0. No other assertion was changed.
- NEEDS A PERSON: record GEN-014 and GEN-009-R4 reviews, then remove the hold.
- ASSUMPTION (T014): the kind's `page(call, after, limit)` takes one `TimelineKindCall` (user's `AccessRequest`, subject, `subjectPeople`, filters, `now`) and returns `{ entries, hasMore }`, a shape the plan leaves open (data-model §5 lists `page(request, subjectPeople, afterKey, limit)`). `choices(...)` from contract TB-01 is not on the interface yet: T027 adds it with the filter choices door.
- ASSUMPTION (T014): `mergeTimeline` asks every kind for a full page after the cursor key, merges, de-duplicates by `(kind, id)`, keeps `pageSize` entries, and gives a cursor when anything is left. The cursor holds the last sort key as JSON inside F-013's signed cursor, bound to subject, filters and page size. A bad or foreign cursor is `{ kind: "bad_cursor" }` (the door, T017, answers 400 naming `cursor`); a page size outside 1 to 100 throws `RangeError` (the door checks first). A kind that fails fails the page. A post-filtering kind (`role`, `person`) reads on itself until it has entries or runs out; the 3-reads budget of data-model §4 is T017's.
- ASSUMPTION (T014): `subjectKey` is the subject lower-cased, compared by character code, not by locale, so the order is the same on every machine.
- ASSUMPTION (T015): the block's own words for M-01 to M-04 and "Log one" are constants in `Timeline.tsx` (TB-W1 fixes them); other problem kinds use F-013's `problemMessage(kind, "read")`. M-02 covers `throttled`, `unavailable` and `no_answer`.
- ASSUMPTION (T015): `registerEntryKindDisplay` also takes `kindWord` (the type in words for an entry with no `type`, such as another feature's kind); the contract lists only `icon`, `overdueWord`, `systemEntryLook`. A kind with no display gets a generic icon and its id as words. A system entry always shows the word "System".
- ASSUMPTION (T015): the summary shows after a "Show summary" button (collapsed by default, `aria-expanded`), cut with `TruncatedText` at 200 characters (about two lines); an entry whose summary is null has no button.
- ASSUMPTION (T015): the empty-state action "Log one" runs the first registered timeline quick action the user's `GET /api/v1/me/access` actions allow `create` on (F-013's `allowedQuickCreates`); with none, only the sentence is shown. The access call is made only for an empty timeline.
- ASSUMPTION (T015): the filter strip (`TimelineFilters.tsx`) is the shell only: it shows a words summary and "Clear all filters" when `Timeline` is given `filterSummary`; T027 wires the controls.
- ASSUMPTION (T015): a new `timeline-session.tsx` (a `TimelineSessionProvider` and `useSessionTimelineClient`) was added to the block, and `App.tsx` provides a timeline client over the sign-in client, so T018's `timeline` slot can render `<Timeline subject=...>` without being handed a client. A `Timeline` given its own `client` ignores it.
- ASSUMPTION (T013/T015): the e2e spec needs a page that shows the block with a test-only kind, so a simulated-only proving page `/framework/timeline` was added to F-013's proving pages (`proving-routes.ts`, `ProvingPage.tsx`, new `ProvingTimelinePage.tsx`, covered by `tests/unit/records/proving-timeline-route.test.ts`). The block's files are not touched for it. Not exercised in a browser here.
- ASSUMPTION (T013): group headings are `h3` (the block sits under a page's `h1` and a column's `h2`); `tests/e2e/timeline-block.spec.ts` reads them as level 3. The e2e spec takes the backend's reply from the spec itself (`page.route` on `/api/v1/timeline/query`), the door being T017.
- ASSUMPTION (T016): the messages test is `tests/unit/interaction-messages.test.tsx`, not `.ts` as tasks.md names it, because it renders JSX.
- ASSUMPTION (T016): the key lists an interaction twice in a timeline when a person holds two links to it (person `5eed0002-0000-4000-8000-000000003038`, interaction `5eed0003-0000-4000-8000-000000000101`, identical entries). The contract and FR-002/FR-008 say once, so `expectedOrder` in `tests/support/interaction-doors.ts` takes each id once. The key itself is a human-owned input and was not edited; a person should confirm.
- ASSUMPTION (T017): a timeline kind reads through F-014's `RegisterReader` (`TimelineKindCall.reader`), not a bare F-006 request, so it can use `listIn` batches and `visibleReferencesOf`. T013's `callWith` test helper was changed to supply a reader; no assertion changed.
- ASSUMPTION (T017): the `interaction.types` setting is read once per door call through `reader.request.store.listRecords("setting", ...)`, as the access settings are; a failed read fails the call, an unusable value falls back to the six default types.
- ASSUMPTION (T017): the contract's `EntryPerson.roles` was `minItems: 1`, but the key has a person on a draft link with no role (`roles: []`). Relaxed to `minItems: 0` in `interaction-bff.openapi.yaml`; a person on a link with no role is shown with no chips.
- ASSUMPTION (T017): only `POST /api/v1/timeline/query` is routed in `server.ts` for now (organisation timelines answer 501 until T020). The other read doors stay unrouted (bare 404) because T008's probe treats any status except 200, 403 or 404 as "not tested" for them; the two form writes keep T009's 501. `door-inventory` therefore fails until the later tasks build the rest.
- ASSUMPTION (T017): the `interaction` kind has `supportedFilters: []`, so any chosen filter gives no interaction entry until T027 adds them (FR-003).
- ASSUMPTION (T017): ties inside one instant are put in the block's order inside the kind (it reads on until the last wanted instant is complete, up to 5 store pages of 100), so a page break inside a tie neither repeats nor loses an entry.
- ASSUMPTION (T018): `interaction-client.ts` is the timeline block's client for now (the form calls come with T023); `interaction-messages.ts` holds only the timeline words M-01 to M-04 and `timelineProblemMessage`, the form messages keyed by `field` come with the form task. The block keeps its own copy of the four words (shared code may not import a feature) and the unit test fails if they drift.
- ASSUMPTION (T018): the register pages wrap their key details in a new `SummaryColumns`; with no `timeline` or `assistant` slot filled it renders the children as before, so F-014's pages are unchanged. Only the person page fills the timeline slot; the organisation's comes with T020.
- ASSUMPTION (T015 follow-up): `tests/unit/timeline-block.test.tsx` "shows one sentence and one action" read the button before the access answer arrived and failed when run in file order. It now waits for the button with `findByRole`; no expectation was loosened.
- ASSUMPTION (T019): "at most 14 store calls per page" counts reads. F-006's own access-log writes (5 on a page of 25) are not counted; with them the page makes 19 requests. Reads are 14, exactly at the limit.
- ASSUMPTION (T019): the test for more than 300 people creates 301 people through F-014's `createPerson` door in one organisation, because the pack has no organisation that large.
- ASSUMPTION (T020): to keep a page within 14 reads, `rememberDraftOwners` (new, `access-reads.ts`) tells the request who owns each draft among the interactions it has just read as the user, so F-006's draft check of each link does not read the interaction again (it was 25 extra reads). Only rows F-006 itself returned are passed.
- ASSUMPTION (T020): `rollUpOf` moved unchanged to `services/bff/src/register/roll-up.ts`; an organisation's people are read in chunks of 100 for `linkedPersonIn` (at most 3), each chunk read to its own first page and then combined, each interaction once.
- F-017's `tests/integration/outlook-*` files assert the literal `2.7.0` and were not touched, as the brief says; they fail on 2.8.0 until F-017 is rebased on this pack. TS-31's run leaves them out for that reason.

- ASSUMPTION (T021): the create and update field is `type`, as the contract says; the plan and the key generator had `interactionType`. `data/synthetic/config/interaction-plan.json` (two refusal fields) and `data/synthetic/interaction-answer-key.ts` were corrected and the key and generation log regenerated (`npm run generate`; the sys-001 seeds stay held at 2.7.0).
- ASSUMPTION (T021): the key generator now models Q6 option A: a Relationship Owner may edit an interaction linked to an external person they own, or to that person's organisation (internal people are skipped). INT-13-5 is now 52ba ok, 9cbc not_allowed, 8795 ok.
- ASSUMPTION (T022): the Q6 switch is `setRelationshipOwnerInteractionRule("own-only")` in `packages/access-model/role-rights.ts`, in-process module state with a reset function it returns. The "lost the right" idempotency test uses it, because `changeUserAccess` cannot change the BFF's decision.
- ASSUMPTION (T022): `once` in `register-write-doors.ts` (and `keyOf`, `versionOf`, `readyReader`) takes wider types so the interaction doors can use it; F-014's calls are unchanged.
- ASSUMPTION (T022): test helpers `versionSeenBy` (the version is read through the GET door; the mock's rows carry none) and fallbacks for `externalPersonOf` and `internalPersonOf` for users who may open none. F-006 logs the outcome "allowed", so the contract test expects that, not "success".
- ASSUMPTION (T022): create decides the right on the proposed facts before it checks the body, because the key expects 403 before 400 for a user who may not create.
- ASSUMPTION (T022): `source` is refused on create and accepted only as `null` on a change; the source connector is a later task. `followUpPlaces` is `[]` and `mayRestore` is false until T031 and T033. `refuseHardDelete` answers 403 `action_not_allowed` (there is no `never_deleted` reason in F-006's list). The kept-reply part of the confirm door is deferred to the confirm task. The change-set composition lives in `api/interaction-write-doors.ts`, so `interactions/interaction-writes.ts` and `interactions/interaction-types.ts` were not created.
- ASSUMPTION (T023): the register's role list does not say which side a role is on, so the form offers every active role and the door refuses a wrong-side role (`people`). No door gives type or topic choices yet (the filter-choices door is T027), so the form offers the six default types and no topics or source.
- ASSUMPTION (T023): `registerTimelineQuickAction`'s `run` now receives the timeline's subject so "Log one" on a person's timeline opens `/interactions/new?person=<id>`; the shared block passes it. Existing zero-argument callers still compile. The record page prints the shared `SensitivityBadge` words ("Ministerial – restricted"), so T021's page test expects those words, not "Restricted".
- ASSUMPTION (T023): the form's person pre-link reads `getPersonRecord`, whose result is the flat record; the test stub was corrected to match. The reference types are nullable in F-014's contract, so the page skips a null role or topic.

## Plan documents updated

- `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` (T002: reference pattern, openUrl pattern, 400
  on refuseHardDelete, confirm and NotAllowed text)
- `specs/016-interaction-history/data-model.md` (T002: section 4 post-filter paragraph moved below its table; section 6
  not_owner wins, new already_confirmed row)
- `specs/016-interaction-history/checklists/open-items.md` (T002: OI-F016-08 read-only Files scope note)
- `contracts/interaction-answer-key.schema.json`: no change needed (compiled clean).
- T013 to T015: no plan document updated.
- T020: none (code only: `register/roll-up.ts`).
- T021 to T023: none under `specs/`, `governance/` or the contracts. Code and test data only: `data/synthetic/config/interaction-plan.json`, `interaction-answer-key.ts`, the regenerated key and generation log.
- T017: `contracts/interaction-bff.openapi.yaml` (`EntryPerson.roles` `minItems` 1 to 0, see ASSUMPTION).
- T018: `package.json` script `generate:api-types` (adds the interaction contract); `apps/web/src/shared/records/records-types.ts` regenerated (description text only).

## T006 (CR-F016-01: the record store for interactions)

- Progress: T006, `npm test -- tests/contract/record-store-interactions.test.ts tests/contract/record-store-change-history.test.ts` — 2 files, 57 tests passed (first run after the build: 52 passed, 5 failed; the five were a mix of test defects and one alias, see the test corrections below). `npm run lint` and `npm run type-check` passed. Observed.
- Built, mock first: `mocks/record-store/` (`record-rules.ts` RS-05, RS-06 and RS-07 for the type, RS-12 amended; `draft-rule.ts` RS-20, new; `operations.ts` `listRelated`, `disassociateRecords`, the `any()` over topics; `odata-query.ts` two-column `$orderby`, unquoted UTC date-times, `any()` on `srih_interaction_topic`; `change-set.ts` 2 to 60 writes with a POST and a DELETE of an association; `store.ts` associations read and removed, the snapshot copies them, interaction audited columns; `server.ts` two routes; `SPEC.md`). Then the connector (`port.ts`, `record-store-connector.ts`, `interaction-terms.ts` new, `mapping.ts`, `web-api-client.ts`, `SPEC.md` for the CON-08 delta), `packages/canonical-model/schemas/interaction.schema.json` and `types.ts`, and F-005's `record-store-webapi.openapi.yaml`.
- ASSUMPTION: the new operations are on a new `InteractionStorePort` (`listRelated`, `disassociate`, `restoreRecord`) beside `RecordStorePort`, as F-014's `RegisterStorePort` is, because stand-ins of `RecordStorePort` in earlier features' tests would no longer type-check if it grew. `ListQuery` and `ChangeSetWrite` are widened in place (optional options, one more write kind). T003's local `InteractionStore` type is left in the test; its names match the port's.
- ASSUMPTION: the contract version stays 1.3.0. F-005's and F-014's own tests (`record-store-contract-file.test.ts`, `records-mock-description.test.ts`) pin `1.3.0` and must pass unchanged, though the CR says "minor +1". A person decides at G5 whether to bump it and change those two tests.
- ASSUMPTION: while the setting `interaction.types` does not exist, the type list is the six defaults (the contract's `x-default-types`) and "internal only" falls back to the retired `interaction.internalOnlyTypes`. Why: F-005's `record-link-rules.test.ts` (setting `interaction.internalOnlyTypes`, no `interaction.types`) and `record-validation-reference.test.ts` ("carrier-pigeon" is RS-06) must pass unchanged. Once `interaction.types` exists it alone decides (T003 part A).
- ASSUMPTION: `textContains` searches subject, summary and notes, not only subject and summary as CR-F016-01 and the plan's NFR-PERF-03 row say. T003's "never matches a field hidden from the caller" case needs the seeded lead to find a word that is only in `notes`; a user without the column profile reads `notes` as null in the mock, so it never matches. Plan text a person should align: CR-F016-01 part C, plan.md NFR-PERF-03 row.
- ASSUMPTION: `occurredBetween` is `from` included, `to` not included, as UTC date-times (T003), not "inclusive Canberra days" as the CR text says. The mock compares a UTC date-time as the instant it names (`:00Z` equals `:00.000Z`) and compares text by character code (the `$orderby` order), so a keyset filter agrees with the sort. This changes `gt` and `lt` on text from `localeCompare` to character code; F-005 and F-013 suites are in the full run below.
- ASSUMPTION: a restore body for any table is `{statecode: 0}`, plus `srih_removal: null` for an interaction; the connector does not pre-refuse another table, so RS-12 (the store) says no, as T003 expects.
- ASSUMPTION: `disassociate` of a pair that is not attached is 404 in the mock and `not_found` in the connector. In a change set, an association is a `POST .../$ref` (body `@odata.id`) and a disassociation a `DELETE .../$ref?$id=`. The mock's 64 KB request limit is not changed; 60 writes of full interactions are about 20 KB.
- ASSUMPTION: RS-20 does not change the service identity's count-only read (RS-17), which has no persona. `description.ts` `RULES` is not changed (a unit test holds it to RS-01 to RS-14); RS-20 is in `SPEC.md` only.
- Test corrections in T003's own file `tests/contract/record-store-interactions.test.ts`, made by T006 because the test, not the build, was wrong. Each is marked `T006 correction` in the file; a person should review them. (1) `linkedPersonIn`: the expected ids named a Document (a seeded link can point at any table); now only interaction ids. (2) `textContains`: the expected list held one interaction twice (the pack seeds id `5eed0003-0000-4000-8000-000000000101` twice); now a set. (3) The keyset test compared a full walk of 159 rows with the first 100; `everything` now follows every page. (4) `occurredBetween` passed only on the pack's day T, because the mock moves seeded dates to the run day; the run now starts on day T. (5) `draftOwner` was given a persona alias; it now gets the hub user id, and the list also asks `where status = draft` because a new draft is past the first 100 rows. No assertion was removed or loosened. Open for the synthetic-data owner (T012): the duplicate seeded interaction id.
- Other-feature files changed, as CR-F016-01 permits: F-005 `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`, `connectors/record-store/*`, `mocks/record-store/*` (and the `SPEC.md` of both), `packages/canonical-model/schemas/interaction.schema.json` and `types.ts`. F-014's `tests/contract/record-store-change-sets.test.ts`: the "eleven writes are refused" case became "sixty-one", because CR-F016-01 part F raises the limit from 10 to 60 (the "one write" edge and the no-call-sent check are unchanged).
- Plan documents updated by T006: none (the CR text is not edited; the differences are listed above for a person).
- **STOPPED, needs a person (G01): RS-20 and F-005's own suites cannot both hold.** CR-F016-01 part E and T003's TS-07 mock part say another user's draft interaction is hidden in the mock; "F-005's suites pass unchanged" says the opposite. F-005's tests make interactions with `sample.interaction()`, whose default status is `draft`, and read them back as a different seeded user. The two calls are the same shape, so no rule can tell them apart. Two bridges (marked in `mocks/record-store/draft-rule.ts`) already keep most of F-005 green: a draft that came from the pack's seed is not judged (28 seeded drafts, which F-005's T-ID-02 compares with the pack's `viewers`), and the user who created a draft sees it as well as its responsible person (F-005's T-OPS-01 and T-OPS-02 read back a draft they made naming another user). These four F-005 tests still fail, only because the reader is a different user from the creator: `record-scope-rules.test.ts` T-SCP-04, `record-store-access.test.ts` T-ACC-03, `record-store-search-changes.test.ts` T-OPS-03 and T-OPS-04 (and `records-offline.test.ts`, which re-runs the F-005 suite). Proposal for a person: change those four tests to confirm the interaction first, or to read as its owner; or drop RS-20 from the mock and test the draft rule only in T008 and T024. T006 is therefore **not ticked**. T003's two files pass (57 of 57).
- Test changed under CR-F016-01 C (F-013's own file): `tests/unit/records-mock-orderby-search.test.ts` "refuses two sort columns" became "refuses three sort columns", because part C widens the sort to two columns.

- Coordinator close of T006. ASSUMPTION (decision taken by default): RS-20 is kept. The four F-005 suites that read a draft as another user (T-SCP-04, T-ACC-03, T-OPS-03, T-OPS-04) pass. Observed: 4 of 5 files passed, 80 of 81 tests. The one failure, `records-offline`, re-runs the record suites and fails only on T005's body-limit and quick-create tests, which T009 builds. T006 is ticked on that basis. Flagged for the F-005 owner.

## T007 (restrictive default for DEC-F016-09)

- Progress: T007, `npm test -- tests/system/interaction-source-calendar-default.test.ts` — test written, first run fails (below). Goes green only after T029 (door and `source-view.ts`) and T011/T012 (key and pack). No change to F-017's calendar mock or connector. Observed.
- Fail-first (Observed): 3 tests, 2 failed, 1 passed. Both failures: `data/synthetic/answer-key/interaction-answer-key.json is missing` (no calendar-event source in the pack or key yet, and no `getInteractionSource` door). The passing one, "calendar mock request log stays empty", is vacuous until the door exists; it guards T029 against calling the calendar mock.
- ASSUMPTION: the test reads `sources: [{ interactionId, sourceType }]` from the interaction answer key, with `sourceType` `calendar-event`. T011 should give the key that shape (or change the test's one reader function with it). The pack needs at least one calendar-event source (FR-031 item 11, T012).
- ASSUMPTION: a user who may not open the interaction gets the one 404 and is skipped; every user who can open it must get 200 `source_unavailable`.
- `review/carried-after-CR-F016-06.md` completed (build order, delegated, `/me` only, no new scope, how T007's test is replaced). F-017 files untouched.

## T008 (CR-F016-02: the access model)

- Progress: T008, 00:50, `npm test -- tests/unit/access tests/security` — 96 files, 1010 tests passed; T004's five files pass (309 tests). Type check and lint passed. Observed.
- The F-006 answer key now holds the draft rule for the pack's 28 seeded drafts (a draft and a link to it are the owner's alone), so the real decision, the key and the mock agree. This ended F-005's "bridge 1" in `mocks/record-store/draft-rule.ts` (a seeded draft was not judged). The creator bridge stays.
- Tests changed because the rule changed, each with a comment in the file: `tests/unit/records-mock-access-decision.test.ts` (adds the draft rule to the comparison), `tests/integration/access-log-entries.test.ts` (the lead archives a commitment, since archiving an interaction is the Data Steward's; the opinion-field read is of a draft the reader owns), `tests/integration/record-store-identity.test.ts` T-ID-02 (the pack's viewer lists ignore drafts, so the expected list leaves out another user's draft), `tests/integration/f009-elevation.test.ts` and `tests/support/f009-change-world.ts` (arranged interactions are confirmed, not drafts: those tests are about scope and level). No assertion was removed or loosened. Open for T012: the pack's `viewers` of the 28 seeded drafts.
- The access probe (`mocks/ring-fence-probe/door-registry.ts`) now asks again after a 429 (the backend allows 120 requests a minute in a fixed window and the six new doors take the run to 136); the probe test takes about 65 seconds. The `listRemovedInteractions` probe call has no query string, because a query on a route that does not exist is a 400, not a 404.
- Failing now, expected, and each goes green in the task named: `body-limit` and `record-door-interaction-fields` and `feature-pages` (T009), `interaction-source-calendar-default` (T029, T011, T012), `served-contracts` (T017 lists the contract). `records-offline` and `access-offline` re-run these suites. `tls-web-dev-server` and `start-command` fail only because ports 3000 and 5173 are in use by another process on this computer (not this change).

## T009 (CR-F016-04 and CR-F016-05: shell, record fields, quick create, body limit)

- Progress: T009, 01:25, `npm test -- tests/system/body-limit.test.ts tests/system/record-door-interaction-fields.test.ts tests/unit/shell` — 30 files, 252 tests passed; type check and lint passed; the wider run of `tests/security`, `tests/contract` and the bundle-size test passed except `served-contracts` (T017 lists the contract) and one `proxy-log` flake that passes alone. Observed.
- Built: `interactions` is built in the catalogue; `apps/web/src/features/interactions/interaction-registrations.tsx` (`registerInteractionPages`: the page with `ownsSubPaths`, and "Log an interaction", class business) is registered in `Shell.tsx` as F-014's is; `removal` is never returned by a generic door (`NEVER_RETURNED` in `record-doors.ts`) and is in neither the filter nor the sort list; `createInteraction` and `updateInteraction` are routes in `server.ts` with a 32,000-character limit that names `body`, and answer 501 until T022 builds them.
- The page is a holding page (title "Interactions"); T018 and T023 replace it. ASSUMPTION: an address that is not one of the five shows the shell's not-found page.
- Tests changed by T009 because the catalogue changed: `tests/unit/shell/navigation-catalogue.test.ts` (Interactions is now built). In T005's `record-door-interaction-fields.test.ts`, a seeded role the hub gives no access (403 from `/me/access`) lists nothing, instead of the test asserting 200 for every user.
- Not run: `npm run test:e2e -- interaction-routes` (port 3000 is in use by another process on this computer). The route decisions are covered by `tests/unit/shell/feature-pages.test.tsx` (passed).

## Not run

- `npm run lint` and `npm run type-check`: not run at T003 to T005 (no binaries then). They run in this worktree now
  and both passed at T006 (Observed).

## How to read this change

(Written in T040.)
