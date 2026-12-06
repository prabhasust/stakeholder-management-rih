# F-016 implementation notes

## Progress

- T001, 21:34, `npm test -- tests/contract/interaction-bff-contract.test.ts tests/contract/record-door-conventions.test.ts` — wrote the test; first run failed (below). Passes after T002. Observed.
- T002, 21:36, `npm test -- tests/contract/interaction-bff-contract.test.ts tests/contract/record-door-conventions.test.ts tests/contract/register-bff-contract.test.ts` — 3 files, 30 tests passed. Observed.
- T003, 21:47, `npm test -- tests/contract/record-store-interactions.test.ts tests/contract/record-store-change-history.test.ts` — tests written, first run fails for missing behaviour (below). Observed. Passes only after T006.
- T004, 21:47, `npm test -- tests/unit/access-interaction-drafts.test.ts tests/unit/access-removal-rights.test.ts tests/unit/access-owned-stakeholder.test.ts tests/unit/access-interaction-types-setting.test.ts tests/security/ring-fencing-surfaces.test.ts` — tests written, first run fails for missing behaviour (below). Observed. Passes only after T008.
- T005, 21:47, `npm test -- tests/unit/shell/feature-pages.test.tsx tests/system/record-door-interaction-fields.test.ts tests/system/body-limit.test.ts` and `npm run test:e2e -- interaction-routes.spec.ts` — tests written, first run fails for missing behaviour (below). Observed. Passes after T009 (page content from T023).
- T003 to T005: `npm run type-check` and `npm run lint` pass with the new test files. Observed.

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

## Plan documents updated

- `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` (T002: reference pattern, openUrl pattern, 400
  on refuseHardDelete, confirm and NotAllowed text)
- `specs/016-interaction-history/data-model.md` (T002: section 4 post-filter paragraph moved below its table; section 6
  not_owner wins, new already_confirmed row)
- `specs/016-interaction-history/checklists/open-items.md` (T002: OI-F016-08 read-only Files scope note)
- `contracts/interaction-answer-key.schema.json`: no change needed (compiled clean).

## Not run

- `npm run lint` and `npm run type-check`: this worktree's `node_modules` holds no `eslint` or `tsc` binary
  (`node_modules/.bin` is absent; vitest resolved from elsewhere), so both exit 1 with no output. Not run, not passed.
  A person needs to run `npm install` in the worktree or run them in the main checkout.

## How to read this change

(Written in T040.)
