# Implementation notes: Role lens (F-015)

**Needs input** — the implement run is **partial**: T001 to T012 are built and tested (12 of 48); T013 to T048 are not
started. Two review records for pack 2.20.0 are a person's to write (see the stop note). See "Status".

## How to read this change

Read in task order (one task per commit, `T### [FR-###] short summary`; this run made no commit, the workflow commits after
approval). Each task names its test: read the test first (it says what a caller observes), then the code.

1. **T001, T002 — contracts.** `tests/contract/role-lens-bff-contract.test.ts` checks F-015's contract and the deltas other
   features' files must carry. T002 added those deltas: F-016 `interaction-bff.openapi.yaml` 1.1.0 (`lens`, `suggestion`,
   `rejectedSuggestions`, two refusal reasons, removed-list role parameters), F-013 `records-bff.openapi.yaml` (lens
   parameters, `lens`, `lensComplete`) and RDC-14, F-016 `record-store-hidden-links.openapi.yaml` (second answer), F-005
   `record-store-webapi.openapi.yaml` (`suggestedPerson`) and the F-006 scope-change description.
2. **T003 — store tests.** `tests/contract/record-store-contract.test.ts` (column, RS-21, change set, hidden links),
   `tests/security/rs21-scope-change.test.ts` (TS-27, connector level only, W1), `tests/system/role-lens-faults.test.ts`
   (TS-17 store part: five fault modes, data class, request identifier).
3. **T005 — records mock.** `mocks/record-store/record-rules.ts` (RS-21: access from both ends, person required for
   `roles`, no change of person or target, outcome recorded once), `draft-rule.ts`, `scope-change.ts` (a suggestion is
   re-set from both ends), `SPEC.md`. Canonical model: `ai-suggestion.schema.json`, `types.ts`, `table-rules.ts`
   (`suggestion-stricter`).
4. **T006, T007 — connector and access model.** `connectors/record-store/mapping.ts` (`suggestedPerson` lookup),
   `record-store-connector.ts` and `port.ts` (`hasHiddenLinks` returns `{hidden, hiddenWithoutRole}`),
   `mocks/record-store/hidden-links.ts`, `services/bff/src/api/scope-change-route.ts` and `access/record-facts.ts` (treat the
   new kind as a child). No route calls the scope-change action (W1).
5. **T004, T008 — shared pieces.** `readAiFieldMode` in `services/bff/src/assistant/ai-controls-routes.ts` (no route or
   setting changes) and the `srih.roleLens` session mark in `apps/web/src/shared/shell/browser-marks.ts`.

## Status

| Task | State |
|---|---|
| T001, T002 | done, tested |
| T003, T004 | done (written, seen failing, now passing) |
| T005, T006, T007, T008 | done, tested (see "Open points" for T006's wording) |
| T009 | **done (round 3)**: `tests/unit/role-lens-pack.test.ts`, 20 tests. Seen failing first this round (2 of 20: the key had no LS-08 entry for the hidden-only link, and the pack was not yet regenerated), now 20 passed |
| T010 | **done (round 3)**: `data/synthetic/role-lens-answer-key.ts`, `answer-key/role-lens-answer-key.json`, `tests/helpers/role-lens-key.ts` (`entriesFor`, `countEntryRun`, `expectEntriesRun`, which fails on 0). Schema gained optional `step`, `removal`, `more`, `rollUpComplete`, `name` |
| T011 | **done (round 3), pack 2.20.0**: wired into `generate-pack.ts` after the document items; `npm run generate`, `validate` and `reconcile` pass. **Two review records are a person's to write: stop note `governance/stops/2026-12-11-F-015-pack-2-20-0-review-records.md` (GEN-026, GEN-009-R16)** |
| T012 | **done (round 3)**: the volume part of T009 passes (101 records, 301 people, in memory) |
| T013 to T048 | **not started** (lens rule and doors, web lens, person and organisation pages, coverage check, ring-fencing proof, suggestion save and confirm rule, door fault/served/budget proof, closing documents). Not reached this round: the round went on T010 to T012 and the plan change below |

## Round 3 (apply feedback 1, 2026-12-11): what changed and what a reviewer should know

- **Free people ran out, so the plan changed (ASSUMPTION, for the product owner).** data-model §5 counted 9 eligible people at
  pack 2.12.0. Today, with F-025's layout also protected (the five people whose last contact its layout checks:
  `ASM-STALE-60/61/74`, `ASM-DRAFT-ONLY`, `ASM-NEVER`), only 3 Network people are free of earlier keys. The first run linked
  one of them, and F-025's layout stopped with `relationship-plan-case-not-never-contacted ASM-STALE-60`. `role-lens-plan.json`
  now has no person `NG1`: where it was used, `NS0` or `NR0` stands in, so two roles of one person on a record, and up to
  three roles of one person on a draft (`role-lens-items.ts`, three passes), carry the 20 stakeholder-role links. FR-018's
  items 2 and 7 still hold (checked by T009). Option not taken: add a person to the cast (data-model §5 says no new person).
- **"The cast" of FR-021 is read as every person already in the records seed.** Only 2 government cast people are free of
  earlier keys. The sensitive and restricted people the cases need are the F-005 hub fixture contacts ("Synth Contact…"), invented
  and already seeded. **Reviewer note:** if FR-021 means the government cast only, the plan cannot be met; say so.
- **Earlier suites unchanged, except one shared helper.** `tests/support/interaction-pack.ts` `linkRows()` now also leaves out
  the links F-015 adds to records that already existed (as F-026's issue links are), because F-016's "every link names a
  person and an interaction" and "cast names" checks were written before links on positions and on fixture people. F-015's own
  links on interactions it creates stay in. F-016's test files are not edited.
- **Version churn (as at F-024's bump):** `pack.json` 2.20.0, `directory-changes.json` review id R16, `tests/helpers/pack-version.ts`
  (`BASE_PACK_VERSION` 2.19.0), the F-018 pack test's literal, the three F-006/F-009 schema constants.
- **The key holds no per-role totals.** T009 says "equal the key's per-role totals"; the key has none (T010 does not list them),
  so T009 counts the 20 links and checks each share against FR-018 item 1's bands, which it restates from the spec.
- **Order of a list in the key is an ASSUMPTION**: interactions newest first, other types by item id. T014's tests that find the
  hub's order differs compare as a set and say so; they do not edit the key.
- **Not committed.** `prompts/apply-feedback.md` rule 4 says do not commit; feedback 1 asks for one commit per task. I followed the rule;
  the coordinator can commit T009 to T012 (one commit each is not possible after the fact, they share files).

### Checks this round (Observed)

`npm run generate`, `validate`, `reconcile`: pass. `npm run build`, `npm run lint`, `npm run type-check`: pass. `npm test -- <file>`:
`tests/unit/role-lens-pack.test.ts` 20 of 20; and passing (after re-running timeouts alone): the interaction, register, relationship,
accountability, commitment, risk, document, records, framework, capture, design-system and families pack and key suites, the pack-version
suites, `tests/security/access-ring-fencing-pack.test.ts`, `answer-key-not-loaded` and `answer-key-isolation`. Security scan (gitleaks): **not run**
(needs approval in this session). The full `npm test`, browser specs and the smoke set: **not run** (G5 round).

Why nothing from T009 on is ticked: a task is ticked only when its test failed first and now passes. T010's key must give the
expected list of each surface LS-01 to LS-08 for each seeded user, worked out from the seed under F-006's rule; it was not
written, and a key without those lists would not meet T010. The note under "Open points" about the earlier run stands.

**Next run starts at T013** (unit tests for the lens input and match rule). T009 to T012 are done (see "Round 3").

## Progress

- T001 2026-12-10 `npx vitest run tests/contract/role-lens-bff-contract.test.ts` — 10 passed (first run failed 4 of 10, **Observed**).
- T002 2026-12-10 same command, 10 passed; `npx vitest run tests/contract` 107 of 109 files passed, the two failures are listed under "Open points".
- T003 2026-12-10 `npx vitest run tests/contract/record-store-contract.test.ts tests/security/rs21-scope-change.test.ts tests/system/role-lens-faults.test.ts` — all failed first (suggestedPerson unknown, hidden-links one field), then 32 passed after T005 to T007.
- T004 2026-12-10 `npx vitest run tests/unit/ai-field-mode-reader.test.ts tests/unit/browser-marks.test.ts` — 15 failed first (not a function), 22 passed with `tests/security/shell-source-scan.test.ts` after T008.
- T005 to T007 2026-12-10 the T003 files above, passing.
- T008 2026-12-10 the T004 files above, passing.

## First failing run of each test (Observed)

| Test | Command | Failure seen |
|---|---|---|
| TS-01 `tests/contract/role-lens-bff-contract.test.ts` | `npx vitest run tests/contract/role-lens-bff-contract.test.ts` | 4 failed, 6 passed: the CR deltas were not in the other features' contract files |
| TS-15 `tests/contract/record-store-contract.test.ts` | `npx vitest run tests/contract/record-store-contract.test.ts` | 7 of 8 failed: `bad_data suggestedPerson` (column unknown), hidden-links reply had one field |
| TS-27 `tests/security/rs21-scope-change.test.ts` | `npx vitest run tests/security/rs21-scope-change.test.ts` | 2 of 2 failed: `bad_data suggestedPerson` |
| TS-17 `tests/system/role-lens-faults.test.ts` | `npx vitest run tests/system/role-lens-faults.test.ts` | 21 of 22 failed: `bad_data suggestedPerson` |
| TS-09 (settings) `tests/unit/ai-field-mode-reader.test.ts` | `npx vitest run tests/unit/ai-field-mode-reader.test.ts tests/unit/browser-marks.test.ts` | 15 failed: `readAiFieldMode is not a function`, `readRoleLensMark` missing |

## Decisions taken by default (ASSUMPTION)

- **ASSUMPTION: the rule id RS-21 is used a third time in the records mock.** F-018's owner-only rule and F-023's
  append-only rule already carry it, and `mocks/record-store/SPEC.md` already says "two rules". F-015's approved plan, tasks
  and tests all name its rule RS-21, so it is kept and the clash is written in the SPEC row. Option not taken: renumber to
  RS-28. Why: a rename would change an approved id in five documents and the connector's parsed refusal text.
- **ASSUMPTION: only a role suggestion (a row that names a person) of another user's draft is hidden by the draft rule.**
  CR-F015-03 A says "a suggestion whose target is another user's draft is hidden". `tests/integration/record-ai-suggestion-class.test.ts`,
  which T003 says "runs unchanged", creates a suggestion for another field on a draft and reads it as two other users;
  hiding every suggestion of a draft fails that test, and a test may not be edited to pass. The narrower reading meets
  the CR's purpose (no one learns a person was suggested) and leaves other suggestions as they behave today. **For a
  person to settle** (see "Open points").
- **ASSUMPTION: T006's "updates of `ai-suggestion` send `action`, `user`, `time` only" is a rule for F-015's callers**
  (the outcome writer passes those three), not a filter inside the connector. The connector stays generic, so the mock's
  refusals of a changed person or target are reachable and tested.
- **ASSUMPTION: the F-016 interaction contract test (`tests/contract/interaction-bff-contract.test.ts`) pins the files the
  contract references.** CR-F015-01 adds F-015's contract to them, so the expected list gained
  `specs/015-role-lens/contracts/role-lens-bff.openapi.yaml`. No check was removed or loosened.
- T003 names `tests/contract/record-store-contract.test.ts` and `tests/unit/browser-marks.test.ts` as "extended"; neither
  existed, so both are new files.

## Regression evidence for T003 to T008 (Observed, 2026-12-10)

The first `tests/unit` plus `tests/integration` run was stopped at its time limit with 23 files failing, mostly load
timeouts. Rerun with `--maxWorkers=2 --testTimeout=120000`: 22 of 23 files passed. The one failure,
`tests/unit/design-words.test.ts` (HomeBoard.tsx wording), is in files this change does not touch (HomeBoard last changed by
the F-025 merge), so it is not caused by F-015. The full `npm test` is still for the G5 round.

## Verification failure (fix-failures round, 2026-12-10)

`.sdd-verify/verify.log` is cut off with no summary (no failed test is printed). Re-run on its own, `npx vitest run tests/contract/served-contracts.test.ts` fails 1 of 4: "no OpenAPI file under specs/ is left unlisted" (the F-015 contract). This is the first open point below and is fixed by T016 (door and serving entry together). Changed nothing: listing the contract as served before its door exists, or as excluded, would weaken the check. `npx vitest run --changed main` finds no test files. Next run: do T009 to T016.

## Open points

- `tests/contract/served-contracts.test.ts` ("no OpenAPI file under specs/ is left unlisted") **fails** because
  `specs/015-role-lens/contracts/role-lens-bff.openapi.yaml` is not yet in `scripts/local-system/served-contracts.ts`.
  That is T016 (CR-F015-04 D). It failed before this run too (the contract file came with the plan).
- `tests/contract/record-store-f014-faults.test.ts` failed once in a full contract run and passed alone: a timing flake
  under load, not caused by this change.
- The `hiddenWithoutRole: true` case of the hidden-links answer has no test yet at the mock level, because the store's own
  rule (RS-04) refuses a role-less link and the mock cannot take a row outside its seed. It is proved end to end with the
  seeded `RL-DRAFT-HIDDEN-ROLELESS` draft (T011, T036), which is not started.
- A single yes-or-no answer is not malformed by the mock's `bad_data` mode (it malforms pages), so the fault test accepts
  success for `hasHiddenLinks` in that mode; the connector still refuses a wrong-shaped answer.

## Plan documents updated (G3 will report STALE for these; a person re-approves at G5)

`specs/015-role-lens/nfr-verification-plan.md` (budget text, W2 and W3), `specs/015-role-lens/review/impact.md` (F-049, W1),
`specs/015-role-lens/contracts/role-lens-answer-key.schema.json` (`inMemory`), and the contract files of other features:
`specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`,
`specs/006-access-model/contracts/record-store-access.openapi.yaml`,
`specs/013-record-screens-framework/contracts/records-bff.openapi.yaml`, `.../record-door-conventions.md`,
`specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` (1.1.0) and `.../record-store-hidden-links.openapi.yaml`.
`tasks.md` was changed only by ticking boxes.

## Base merge 11 Dec (mid-build)

- **Merged** `chore/sdd-factory-setup` at `66ecad248e` (F-027 dashboards and role-based reporting, with its replanning)
  into `sdd/F-015` at 12 of 48 tasks, so the generated pack stops clashing with the base. Both sides kept in
  `data/synthetic/generate-pack.ts` (F-027's reports answer key first, then F-015's role lens key and log). Generated
  files (answer keys, `generated/`, seeds, inputs) and `data/synthetic/directory/generation-log.json` were taken from the
  base, then rebuilt. No `governance/approvals/` file clashed. `docs/architecture/architecture.md` is the base file whole
  with the F-015 section appended.
- **Number moves (Observed):**
  - Architecture: F-015 was section 23; the base now holds F-027 as 23, so F-015 is **section 24** (24.1 to 24.7). The
    approved `tasks.md` (T045) and `analysis.md` still say §23; `tasks.md` is hashed in G4, so it is left for a person.
  - Pack version: 2.20.0 to **2.21.0** (provisional; F-027 holds 2.20.0 on the base; other features hold 2.21.0 and
    2.22.0 on their own branches, so the final number is set again at the code-gate merge). `BASE_PACK_VERSION` is
    2.20.0. The `const` in the F-006 and F-009 schemas, the capture-pack expectation, the reports-seed comment and the
    `role-lens-items.ts` header follow.
  - Directory seed review id: `GEN-026` to **`GEN-027`**; F-009 change records: `GEN-009-R16` to **`GEN-009-R17`**
    (the config `reviewRecordId` matches). The base log ends at `GEN-026` and `GEN-009-R16` (F-027's, with owner review
    records). The stop note `governance/stops/2026-12-11-F-015-pack-2-20-0-review-records.md` names the old ids; the two
    records now needed are `directory-review-GEN-027.yaml` and `change-records-review-GEN-009-R17.yaml`, the product
    owner's to write.
  - Record store rules (RS-nn): none moved. The RS-21 id clash (F-015, F-018 and F-023) was already recorded before
    this merge and is unchanged.
  - Seed routing rules: none moved (the base ends at `R11`; F-015 adds none).
- **Regenerated**: `npm run generate` from the merged code, 3,575 items; a second run changed nothing. `sys-001.json` and
  `sys-001-changes.json` equal the base apart from the pack version, the generation id and the review id.

## Coordinator note (11 Dec, after the mid-build base merge)
- Seed review records GEN-027 and GEN-009-R17 are written (WVR-SEED-01, version-only; the stop note for 2.20.0 is resolved by the base merge).
- Fix first in the next round: tests/security/rs21-scope-change.test.ts ("the person moves", 3 visible not 2) and tests/system/role-lens-faults.test.ts (duplicate createRecord, srih_aisuggestions 15 not 2). Both T003 tests assumed no seeded suggestion rows; T011 now seeds PACK-AIS-10001 to 10013. Make each test count only the rows it arranged (filter by its own ids) or take the seeded count from the answer key; do not loosen what is asserted about its own rows.
- Then carry on from T013 in order, ticking and committing each task when its test passes.
