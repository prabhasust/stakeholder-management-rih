# Implementation notes — F-026

## How to read this change

F-026 adds a read-only view of open issues, commitments and risks, grouped by owner, with a board. It stores nothing and
changes no record. Commits follow `tasks.md`, one task each (`T0NN [FR-0NN] ...`); in each, read the test first, then the
code it drives. Read the parts in this order:

1. **The contract** (Phase 1): `contracts/accountability-bff.openapi.yaml` (three GET doors), checked by
   `tests/contract/accountability-bff-contract.test.ts` and `tests/helpers/accountability-reply-validator.ts`; the web types
   `apps/web/src/features/accountability/accountability-types.ts` are generated from it (`package.json` `generate:api-types`).
2. **The synthetic pack** (Phase 2, CR-F026-05): `data/synthetic/accountability-layout.ts` (the 22 cases),
   `accountability-answer-key.ts` (written first, from the plan, never from the hub's code), `accountability-items.ts`, and
   their wiring in `generate-pack.ts`; plan file `config/accountability-plan.json`; pack 2.18.0 in `config/pack.json` (2.17.0 until the base merge; F-025 holds 2.17.0).
   The earlier features' key builders (`commitment-`, `interaction-`, `register-`, `risk-answer-key.ts`) now take
   F-026's rows into account, so their tests read the answer from their key. `access-settings-seed.ts` exports
   `RING_FENCED_SCOPES` for the key's `logged` list (decision 18).
3. **The rules** (Phase 3): `services/bff/src/accountability/accountability-rules.ts` (open, due state and column per
   type, reusing F-021's commitment rules) and `issue-state.ts` (the issue rule F-022 replaces), tested by
   `tests/unit/accountability-rules.test.ts`.
4. **The doors** (Phases 3 to 6): `services/bff/src/api/accountability-query.ts` (parameters and the bound cursor),
   `accountability-doors.ts`, `accountability-door-call.ts` (what a door is given and gives back) and
   `accountability-door-registry.ts` (one log line per call),
   registered in `server.ts`; behind them `accountability/accountability-reads.ts` (every read as the user through F-006),
   `accountability-filters.ts`, `accountability-order.ts`, `accountability-board.ts` and `owner-choices.ts`. The system
   tests `tests/system/accountability-*.test.ts` drive them against the answer key.
5. **The screens** (Phases 4 to 6): `apps/web/src/features/accountability/` — `AccountabilityPage.tsx` (list, board and
   board table by address), `AccountabilityFilterBar.tsx`, `AccountabilityOwnerList.tsx`, `AccountabilityRow.tsx`,
   `AccountabilityCard.tsx`, `AccountabilityBoardView.tsx`, `AccountabilityBoardTable.tsx`, the words in
   `accountability-messages.ts` and the addresses in `accountability-paths.ts`. Registered in `App.tsx`, `Shell.tsx` and
   `packages/navigation-catalogue/navigation-catalogue.ts` (CR-F026-02); `scripts/list-routes.ts` maps the page to F-051 row 27.
6. **Shared parts changed** (each keeps its earlier behaviour when the new option is left out): `shared/records/PinnedGroups.tsx`
   (`showCount`, CR-F026-01), `shared/records/Board.tsx` (`headingOf`, `emptyOf`), `shared/theme-components/Card.tsx`
   (exports `KindLabel`), `theme-components.css` (`.kind-chip` does not wrap) and `features/risks/risks.css` (a search
   field in a toolbar lines up with the pickers).
7. **Access evidence** (Phase 7): `tests/security/accountability-ring-fence.test.ts`, `tests/system/access-probe-accountability.test.ts`,
   `tests/integration/accountability-logging.test.ts`; the probe and surface registries (CR-F026-04)
   `mocks/ring-fence-probe/door-registry.ts`, `tests/security/ring-fencing-surfaces.ts`, `scripts/local-system/served-contracts.ts`.
8. **The mock fix** (coordinator decision, decision 1): `mocks/record-store/faults.ts`, used by `operations.ts` and
   `reminder-read.ts`.
9. **Closing** (Phase 8): browser checks `tests/e2e/accountability-*.spec.ts`, pictures `evidence/screens/` with
   `evidence/defects.md`, speed `tests/performance/accountability-pages.perf.ts`, offline `tests/system/accountability-offline.test.ts`
   with `vitest.accountability-offline.config.ts`, `sandbox-handoff.md`, and the documents `docs/architecture/architecture.md`
   section 21 (section 20 until the base merge; F-025 holds 20), `docs/runbook-f026.md`, `docs/release-notes/F-026.md`.

Also changed outside F-026's own files, each for the pack (2.17.0, raised to 2.18.0 at the base merge): one line each in earlier tests (PR-feedback round 4),
the pack-version constant in `specs/006-access-model/contracts/access-answer-key.schema.json` and two F-009 schemas
(round 1), and `data/synthetic/config/directory-changes.json` (review `GEN-009-R13`, `GEN-009-R14` after the base merge). A person should note the three
earlier contract files at the code gate.

## Plan documents updated

None. No task changed `plan.md`, `data-model.md`, `research.md` or the contracts after approval. The architecture
document's section 20 was brought to the built state (T062); after the base merge with F-025, which holds section 20,
F-026's is section 21.

## Progress

- T001 — 2026-12-10 — `npm test -- tests/contract/accountability-bff-contract.test.ts tests/contract/record-door-conventions.test.ts` — 15 passed. **Observed** failure first: the answer-key schema test reported `views.items.expected.pinnedGroupOf` as open. It is a map (row id to a word) whose `additionalProperties` is a value schema, so the contract is right and the test's rule was too strict; the rule now counts a map with a value schema as closed. No contract file was edited, so G3 is not made stale by T001.
- T002 — 2026-12-10 — baseline recorded (below). The full `npm test` is not run in this round: `prompts/implement-guardrails.md` (WVR-E2E-01) puts the full run in the round that writes the G5 pack. `npm ci` not run; `node_modules` was already installed.
- T003 — 2026-12-10 — `npm run generate:api-types` and `npm run type-check`, both pass; the nine earlier generated type files are unchanged.

## Baseline (T002)

- **Observed:** `data/synthetic/seeds/sys-006.json` holds 132 issues, 98 commitments and 59 risks (distinct ids), pack 2.16.0 (`data/synthetic/config/pack.json`).
- Next free pack minor: **2.17.0** (no other feature's plan or tasks names it). T010 sets it in `pack.json` only.

## Earlier verification failure (F-021's `commitment-pack.test.ts`)

An earlier round recorded two failing F-021 tests that read a base commit missing from history. Commit 667727dc changed that
test to compare with the merge parent, and it is merged into this branch. Not re-run in this round; it belongs to the full
`npm test` of the G5 round.

## Stopped here

Phase 2 onward is not started in this session (see the status block). `tasks.md` has T001 to T003 ticked and nothing else changed.

### PR-feedback round 1, 2026-12-10 (stopped at T010; Phase 2 not closed)

- **Built, in this session, no subagent:** T004 to T009 (tests, plan, layout, answer key, items) and the wiring of T010
  (`generate-pack.ts`, pack 2.17.0 in `config/pack.json`, `BASE_PACK_VERSION` 2.16.0). `npm run generate` and `npm run reconcile` pass.
  **Observed:** `accountability-pack`, `accountability-answer-key` and the isolation test passed after generation (28 of 29, then the one
  failure, `dateOffsetDays`, was fixed; not re-run).
- **Observed blocker:** the full `npm test` after the bump gave 266 failed files of 1098. The first cause in the log is
  "The seed GEN-023 has no review record yet. A person must review it and write
  `governance/approvals/004-sign-in-with-entra/directory-review-GEN-023.yaml`". F-021's bump needed the same kind of file
  (GEN-022 and `change-records-review-GEN-009-R12.yaml`). Those paths are human-owned, so I did not write them. One other failure,
  `mock fields ... PACK-CHI-8001`, may be a separate cause; not investigated.
- T010 and T064 are therefore **not ticked**. A person must write the review records (or decide the pack stays 2.16.0), then the full run is repeated.
- I also changed the pack-version constant in three earlier schemas (F-006 access key; F-009 change-records and access-change keys). Not changed, and may fail:
  `tests/scenarios/f009/every-change-kind.yaml`, `tests/unit/capture-pack.test.ts` line 177.
- ACV-CANARY reuses the phrase `plum lighthouse register 0141` (as F-021 and F-023 did) so the canary pool and earlier placements do not move.
- The seed already holds two `support_admin` users, so T007 adds no seeded user (this differs from analysis C1).
- **Not built:** T011 and T012 to T063. `git commit` was denied in this environment, so nothing is committed; one-task commits must be made by a person.
- The first baseline `npm test` was stopped: it ran while files were being edited, so it is not a valid baseline.

### Continuation run, 2026-12-10 (stopped, no task built)

- **Observed:** G4 check passed (`check_gate.py --feature 026 --gate G4`). No checklist item is open.
- **Observed:** the `implementer` subagent, given Phase 2 (T004 to T011), was refused Bash and made no change. It was not retried under another agent type, so as not to go round the refusal.
- **Observed:** no file was written, no test was run, and no task was ticked in this run. T004 to T062 remain open.
- Read for the next run: F-021's pack path is the model (`data/synthetic/commitment-layout.ts`, `commitment-items.ts`, `commitment-answer-key.ts`, `tests/integration/commitment-pack.test.ts`; wiring in `generate-pack.ts` lines 346 to 391 and 524 to 538, 836 to 838).
- **Inferred, to check at T004 and T007:**
  - The pack's cast people (`PACK-PER-3008`) get their person row from `registerPeople()` in `register-items.ts` (numbered from 3001 over the sorted government cast), not from `hubRowId("person", n)` rows 1 to 8, which are the hub's placeholders.
  - Issue and risk row numbers must be chosen clear of the ranges already in `data/synthetic/seeds/sys-006.json`; they were not measured yet.
  - `tests/helpers/pack-version.ts` has `BASE_PACK_VERSION = "2.15.0"`. Taking 2.17.0 means setting it to `2.16.0` there and `packVersion` in `config/pack.json`, which T010's "set the pack version in `config/pack.json` only" does not mention. Decide at T010 and record it.
  - Adding the `ACV-CANARY` phrase to `plants/canary-phrases.json` (41 phrases today, last `0141`) may change tests that count them.
- **Needs a person:** the build is about 59 tasks across the pack, rules, three BFF doors, the web page, the board, access evidence and closing documents. Run it in several sessions with Bash allowed for any subagent, or without a subagent.

### PR-feedback round 2, 2026-12-10 (stopped at T010; no new task built)

- **Observed:** the blocker from round 1 is unchanged. `governance/approvals/004-sign-in-with-entra/` holds review records up to
  `directory-review-GEN-022.yaml`; there is none for GEN-023, the generation that pack 2.17.0 produces. `mocks/shared/seed-review-check.ts:40`
  refuses the seed without it. The record carries a reviewer name and the seed's SHA-256, and the folder is human-owned, so I did not write it.
- **Why nothing later was built:** T011 onward start the mocks and the system from the new seed. Every one of them would fail on the same refusal,
  so a test could not be shown failing for the right reason and then passing.
- **Needs a person, one of:**
  1. Review the 2.17.0 seed and write `directory-review-GEN-023.yaml` (as GEN-022 was written for 2.16.0). I can then run the full `npm test`
     as the base line, tick T010 and T064, and continue from T011.
  2. Decide the pack stays at 2.16.0 (revert `config/pack.json` and `BASE_PACK_VERSION`; then the F-006 and F-009 schema constants I changed in round 1 go back too).
- `tasks.md` carries a T064 line appended by an earlier run; it is not a tick. A person should accept or remove it at the code gate.
- Round 1's files are still uncommitted in this worktree (commits were denied then; not retried here).

### PR-feedback round 3, 10 Dec 2026 (stopped at T010; base line not green; T010 and T064 not ticked)

- **Observed:** the seed review records GEN-023 and GEN-009-R13 are committed (34fe1a5b). The first full `npm test` failed 257 of 1098 files on one
  cause: the generation log was older than the review record. After `npm run generate` the second full run failed 43 files (68 tests of 10516).
- **Fixed this round (tests and config only; no check weakened):**
  - `data/synthetic/config/directory-changes.json` names review `GEN-009-R13` (it named R12), so the change records and `every-change-kind.yaml` match the record a person wrote.
  - `tests/unit/capture-pack.test.ts` expects pack 2.17.0.
  - `tests/unit/framework-pack-items.test.ts`: F-026's 22 items are last, so the test peels them off before it checks the commitment items are last.
  - `tests/support/interaction-pack.ts`: an issue id is another artefact, like a risk or commitment id, so issue links are not read as interaction links.
  - `tests/integration/commitment-pack.test.ts` (98 to 108 commitments) and `tests/integration/risk-pack.test.ts` (59 to 65 risks): the counts the new rows change.
  - `tests/security/access-mock-parity.test.ts`: the field the mock also hides is `commitmentHistory.closureNote`, in camel case as `canonicalFieldOf` writes it. This failed on the base too: `mocks/` is unchanged since F-021's merge.
- **Observed, not fixed (29 files in the last targeted run):** F-026's pack rows land on the people and risk cells that earlier features' answer keys describe.
  S1 is `PACK-PER-3008`, which F-016's timeline key (INT-3-3) also covers, so the doors now return F-026's rows as well:
  - timelines: `interaction-timeline`, `-every-user`, `-organisation-timeline`, `-filters`, `-request-id`, and `register-organisation-page` give extra entries with ids `5eed0005-…-61xx`;
  - risk cells and totals: `risk-register`, `-read`, `-home-card`, `-escalation-once` and `risk-ring-fence` (cell 2x2 gives 5 where the key says 2; a total is 60 where the key says 56);
  - `commitment-timeline-kind`, `commitment-reminder-read`, `commitment-faults`.
  Fixing them means editing each of these earlier tests to leave out F-026's rows, or changing which people F-026's items link to (T007 fixed S1, S2 and S3). The first is many edits; the second changes an approved layout. I chose neither. **A person decides.**
- The rest of the failed list looks like load timeouts (`*-offline`, `local-start*`, `start-*`, `proxy-log`, `start-token`, `supplied-list-*`, `root-quality-commands`). They need a re-run on their own, not a full re-run.
- **Not built:** T011 to T063.

### PR-feedback round 4 (feedback #3), 10 Dec 2026: the 29 files made key-driven; T011 to T063 not built

**Decision applied (coordinator, DLG-001):** the approved layout stays (T007, S1 to S3). The earlier features' answer keys now name F-026's rows, written by `generate-pack.ts`; the earlier tests read the answer from the key.

**Key changes (all in `data/synthetic/`; `npm run generate` rewrites the three key files and their logs):**
- `risk-answer-key.ts`, `generate-pack.ts`: F-026's six risks and their links are passed as `earlierRiskItems` / `earlierLinkItems`; the key reads an earlier risk's escalation and links from the items. This fixes the totals, cells, lists and ring-fence figures.
- `commitment-answer-key.ts`, `generate-pack.ts`: new input `otherFeatureCommitments`; F-026's commitments are timeline entries on the people they link to (cancelled and removed ones are not, as the page says in UI-02). The list, board and page parts of the key are unchanged.
- `register-answer-key.ts`, `generate-pack.ts`: the linked lists (`commitments`, `issues`, `risks`) were fixed empty; they now come from the seed rows a visible link joins to a visible person (every status counts, Q2; removed rows are left out).
- `interaction-answer-key.ts`: a timeline works out `commitmentIds` (the commitments on it); the keyword filter's `entryIds` add those whose title holds the word, because the commitment kind keeps that filter only (F-021 TB-01). `commitmentIds` is not written to the key file: its schema (F-016 contract) refuses extra properties and is not changed. Tests read it from `keySeedView`, as `interaction-timeline-every-user.test.ts` already does.

**Earlier tests changed, one line each. None loosens a check:**
- `tests/system/risk-escalation-once.test.ts`: the lead's escalated list is the key's `{escalated: true}` view (it now holds `ACV-RSK-ESC`); the three named risks must still all be in it.
- `tests/integration/risk-pack.test.ts`: escalated risks are the three named ones plus the plan's escalated F-026 risk, found by its plan title.
- `tests/system/interaction-organisation-timeline.test.ts`, `interaction-timeline-every-user.test.ts`: commitment entries are checked as their own kind against `commitmentIds`; interaction entries are checked as before.
- `tests/system/interaction-filters.test.ts`: the keyword case adds the commitments whose title holds the word.
- `tests/support/interaction-doors.ts`: the optional `commitmentIds` on `KeyTimeline`.
- `tests/system/interaction-request-id.test.ts`: the store-call count for each door is taken when its reply comes. The mock keeps its latest 100 calls only, and later doors push the first doors' calls out once tables above 100 rows are paged. The check (more than 0 store calls carry the id) is the same.
- `tests/system/commitment-reminder-read.test.ts` and `tests/system/risk-read.test.ts`: a 60-second timeout on one test each (it took longer than the default 5 seconds with 10 more commitments and 6 more risks). Checks unchanged.
- `tests/integration/accountability-answer-key.test.ts`: `any` replaced by `unknown` (lint).

**Observed (targeted runs, `npm test -- <files>`):** the 29 files now pass except `commitment-faults.test.ts` (below). The run of 21 files (the 12 listed, the pack and key tests, `interaction-answer-key`, `framework-pack-items`) gave 259 passed, 4 failed: two in `commitment-faults`, two in `interaction-timeline` that were a load timeout and a reset (ECONNRESET) and passed on their own. `npm run type-check` and `npm run lint` pass. The full suite was not run (as told).

**Not fixed, needs a decision (not a key matter):** `commitment-faults.test.ts` "duplicate: listCommitments / getCommitmentBoard give the same reply as a well store" fails. With 108 commitments the table is over one page of 100. In `duplicate` mode `mocks/record-store/faults.ts` `withDuplicateRow` makes room for the extra row by cutting the page's last row (`slice(0, MAX_PAGE_ROWS)`), but the next page starts at row 100, so row 100 is lost and the overdue total reads 12 where 13 is right. The 132 issues were already over 100, but no earlier test ran duplicate mode on issues. The cause is the mock, which `connector-impact.md` says F-026 does not change. Options: (1) a person lets F-026 fix the mock (in duplicate mode, cut the page to 99 rows so the next link and the page agree), with a G3 note; (2) keep the table at or below 100 rows (conflicts with FR-018's 108 commitments). I recommend (1). T011 and the fault tests of this feature (T019) will meet the same limit on the issues and risks reads.

**Not built:** T011 to T063. T010 and T064 stay unticked: T010 names the full `npm test`, which is the coordinator's at the code gate. No task is committed in this round: the apply-feedback rule says not to commit, so the key and test changes above are in the working tree for one commit by the driver.

### Build round 2 (feedback #4), 10 Dec 2026: the mock fix, then T011 onward

**Gate check (Observed):** `check_gate.py --gate G4` reports G4 STALE for `tasks.md`. The only change after approval, apart from
ticks, is the empty "Phase 9: Convergence" heading and the T064 line an earlier convergence step appended. AGENTS.md lets the
build carry on for that; a person re-approves `tasks.md` at the code gate. `check_gate.py --feature 026 --gate G3` and
`--baseline` pass.

**Mock fix (coordinator decision under DLG-001; tasks.md says "No mock change", so a person should note it at the code gate):**
`mocks/record-store/faults.ts` `withDuplicateRow` made room for the extra row by cutting the page last row, while the next
link still started after it, so in duplicate mode the row at each page boundary was lost. Now `pageSizeForFault` gives a
page at most 99 real rows in duplicate mode, the duplicate is added on top (still within the 100-row limit), and the next
link starts after the last real row shown. Used by both paging callers (`operations.ts`, `reminder-read.ts`).

## Decisions taken by default

Each is the most cautious reading where the spec, plan or key did not settle it. A person confirms them at the code gate.

1. **Mock change.** The record-store duplicate fault now keeps its repeated row on the same page (`mocks/record-store/faults.ts`). tasks.md said "no mock change"; the coordinator asked for this fix, test first, as its own commit.
2. **Router 404 under the accountability base.** A path under `/api/v1/accountability` that is no door answers the `not_found` Problem (data-model section 9) instead of an empty 404. T020 and T063 check it against the contract Problem schema.
3. **Hidden direct read.** The key has no refusal entry for reading a hidden item directly, and the view has no item door, so T020 checks that a random id answers like any unknown path (404).
4. **Read fields.** The mock logs parameter names, not `$select` values, so T023 checks the declared read field lists (`ACCOUNTABILITY_READ_FIELDS`).
5. **Store-call budgets.** T022 adds one role-row read to data-model section 8 (the role is read to tell a role from an unknown id). Organisation link reads use the reader batches of 30 values.
6. **Link reads use F-021 CR-F021-12.** The stakeholder and role link reads pass `artefactsAreCommitmentIds`: the artefact is used only as an item id, and the item is then read as the user with its own check. Without it, each link cost one interaction read, and the person and organisation views went over budget (24 and 32 calls against 16 and 14).
7. **An owner with no item linked to the stakeholder.** With a stakeholder filter only linked items are read, so an owner is judged against every visible item with one extra read per table, so the owner choices stay the same as the list.
8. **Owner names in web tests.** Rows built from the pack name the owner by the plan profile name.
9. **Refusal words.** UI contract UI-07 quotes "You do not have access to this page."; the shell (F-010) says "You can't open this page with your current access. ...". The shell's sentence is used, as UI-07 says the page is the shell's own.
10. **Shared Board.** F-021's `Board` gets two optional props, `headingOf` ("Open, 6 items", FR-014) and `emptyOf` (the Closed column note, UI-04). Left out, it draws as before, and its own tests pass.
11. **View switch.** The shared `ViewToggle` (table/cards) is the List/Board switch: its table choice is the list, its cards choice the board. Owner and role use the shared `FilterSelect`, whose empty choice is "Any".
12. **Access-change test.** T039 takes access away rather than widening it: widening it in the mock alone is still refused by the backend's own check.
13. **Canary for the Retail engager.** The canary is a Retail-facing item that the key lists for the Retail engager. T018 checks the canary only in views whose key leaves it out.
14. **What the log names.** F-006 logs reads of restricted rows and of rows in a ring-fenced scope (the seeded settings fence Retail-facing). Answered by the coordinator (Decision 18): the key's `logged` now lists both, and T051 reads it from the key.
15. **Store down, then the next test.** After the store has been down, the next page read in the same browser run failed; alone it passed. The store-down browser check runs last in its file.
16. **`npm run probe`.** Without a running local system the probe CLI finds no canary list and cannot reach the record doors (`result=incomplete`, `recordDoors=not-tested`). The same record-door probe passed against the started system (T017). A person runs `npm run probe` with the local system up.
17. **Interim red tests (Phase 3 to T048).** The door inventory and other features' probe tests were red while the accountability doors answered 501. After T048 they pass (door-inventory; 7 probe files, 21 tests).
18. **Access-log key (10 Dec, coordinator under DLG-001).** The answer key's `logged` lists the reads of restricted rows and of rows in a ring-fenced scope, because F-006 logs both and it is the more complete record. `accountability-answer-key.ts` takes the fenced scopes from `RING_FENCED_SCOPES` in `access-settings-seed.ts` (now exported); T051 compares the log with the key alone (fail first: 2 of 6 failed before the key changed; then 6 passed). This goes past T008's words ("every restricted row"), so a person should note it at the code gate. How broad the access log should be stays a question for the security lead at the code gate; it is not decided here.
19. **Commit subjects (10 Dec, coordinator under DLG-001).** The subjects of T016 to T023 and T063 end with a stray "]". They are left as they are; history is not rewritten. Noted for the code gate.
20. **UI-07 refusal words (10 Dec, coordinator under DLG-001).** The page uses the sentence the shell actually shows (Decision 9). The UI contract text should be aligned with it at the code gate.
21. **Duplicate-fault mock fix (10 Dec, coordinator under DLG-001).** The fix outside the tasks file (Decision 1) was a coordinator instruction; it is recorded above and in build round 2.

## Progress (round 2)

- MOCK — 10 Dec — `npx vitest run tests/system/commitment-faults.test.ts` (old code) — **Observed** fail first: 2 failed, 71 passed;
  "duplicate: listCommitments / getCommitmentBoard" overdue total 12 where the well store gives 13.
- MOCK — 10 Dec — `npx vitest run tests/system/commitment-faults.test.ts -t duplicate` — 28 passed. The duplicate cases of the 12
  other record-store fault files (contract, integration and system) — 119 passed, 0 failed.
- T011 — 10 Dec — `npx vitest run tests/contract/record-store-f026.contract.test.ts` — **Observed** fail first on the old duplicate
  behaviour (temporarily restored, then put back): the duplicate case lost a row at the page boundary, 1 failed, 9 passed. With the
  fix: 10 passed. A first draft expected more rows under the fault; the connector drops a repeat itself (CF-14), so the check is
  "each row once, the same rows as a well store".
- T012 — 10 Dec — `npx vitest run tests/unit/accountability-rules.test.ts` — **Observed** fail first: cannot find module
  `services/bff/src/accountability/accountability-rules` (T013 builds it).
- T014 — 10 Dec — `npx vitest run apps/web/src/shared/records/PinnedGroups.test.tsx` — **Observed** fail first: heading
  "Overdue (3)" where "Overdue" is wanted with `showCount={false}`; the default case passes.
- T016 — 10 Dec — (fail-first run of the nine Phase 3 system files, 10 Dec, `npx vitest run --maxWorkers=3 <files>`, Observed): fails to load, `accountability-door-registry` does not exist yet.
- T017 — 10 Dec — (fail-first run of the nine Phase 3 system files, 10 Dec, `npx vitest run --maxWorkers=3 <files>`, Observed): 1 failed, the three probe door ids are not in `RECORD_DOORS` (checked before the probe runs).
- T018 — 10 Dec — (fail-first run of the nine Phase 3 system files, 10 Dec, `npx vitest run --maxWorkers=3 <files>`, Observed): 5 failed, every door path answers 404 (no route yet).
- T019 — 10 Dec — (fail-first run of the nine Phase 3 system files, 10 Dec, `npx vitest run --maxWorkers=3 <files>`, Observed): 15 failed, 404 where the key's 503, 429 or 200 is wanted.
- T020 — 10 Dec — (fail-first run of the nine Phase 3 system files, 10 Dec, `npx vitest run --maxWorkers=3 <files>`, Observed): 2 failed (the GET routes are not in place; the key's 404s come from the router with no route), 5 passed (the four writes to `/{id}` and the hidden direct read already answer 404; they stay as regression checks).
- T021 — 10 Dec — (fail-first run of the nine Phase 3 system files, 10 Dec, `npx vitest run --maxWorkers=3 <files>`, Observed): 7 failed, 1 passed; the pass was a weak check (the router's 400 body holds the word status as its status number). Tightened to `body.field`; re-run: repeated `status` fails (no field named).
- T022 — 10 Dec — (fail-first run of the nine Phase 3 system files, 10 Dec, `npx vitest run --maxWorkers=3 <files>`, Observed): 9 failed, 404 with no store call.
- T023 — 10 Dec — (fail-first run of the nine Phase 3 system files, 10 Dec, `npx vitest run --maxWorkers=3 <files>`, Observed): fails to load, `accountability-reads` does not exist yet.
- T063 — 10 Dec — (fail-first run of the nine Phase 3 system files, 10 Dec, `npx vitest run --maxWorkers=3 <files>`, Observed): 8 failed (404 for every door call), the count check passes only once replies are checked.
- T013 — 10 Dec — `npx vitest run tests/unit/accountability-rules.test.ts` — 10 passed (fail first at T012). The commitment path reuses F-021's `dueFactsOf`, so a stored status F-021 does not know reads as open, as on the commitments list.
- T015 — 10 Dec — `npx vitest run apps/web/src/shared/records/PinnedGroups.test.tsx tests/unit/shared-records-board.test.tsx` — 15 passed (fail first at T014; F-021's board and pinned-group tests unchanged and green).
- T024 — 10 Dec — `npm run -s type-check`, `npm run -s lint` pass. Its test T021 goes green with the list door (T032); the cursor is bound to the user and the query as sent (page size as sent, or "default"), so it is checked before any store read.
- T025 — 10 Dec — type check and lint pass. Its tests (T018, T022, T023 parts) go green with the doors (T032 to T048).
- T026 — 10 Dec — `npx vitest run tests/system/accountability-read-only.test.ts` — 7 passed (fail first at T020: the GET routes were not in place). Contract checks `served-contracts`, `record-door-conventions` pass. Until T048, `door-inventory.test.ts` and the probe tests that run every record door see the 501 doors as findings, as T016 and T017 do.
- T027 — 10 Dec — (`npx vitest run --maxWorkers=3` of the four Phase 4 Vitest files, 10 Dec, Observed): 3 failed, every door answers 501.
- T028 — 10 Dec — (`npx vitest run --maxWorkers=3` of the four Phase 4 Vitest files, 10 Dec, Observed): 7 failed (the item is not built, so the route is not ready yet; the doors answer 501), 1 passed (the three refused roles are already refused by the navigation setting; it stays as a regression check). Browser spec: see the e2e line below.
- T029 — 10 Dec — (`npx vitest run --maxWorkers=3` of the four Phase 4 Vitest files, 10 Dec, Observed): fails to load, `AccountabilityRow` does not exist. The rows come from the pack's cases (`tests/support/accountability-rows.ts`); the owner's name in them is the plan's profile name.
- T030 — 10 Dec — (`npx vitest run --maxWorkers=3` of the four Phase 4 Vitest files, 10 Dec, Observed): fails to load, `AccountabilityPage` does not exist. The reading-level measure is F-021's Flesch-Kincaid grade, written again in the test (a test file cannot import another). `personWithNoItems` moved to the shared support for T018 and this spec.
- T031 — 10 Dec — order checked by T027 (below): rows, owner groups and pinned groups equal the key for every status view.
- T032 — 10 Dec — `npx vitest run --maxWorkers=2 tests/system/accountability-list.test.ts tests/system/accountability-observability.test.ts` — T027 3 passed (fail first at T027: 501); T023 the list door's parts pass, the board and owners parts still 501 (T042, T048). The status rule is in `accountability-filters.ts`, which T041 extends.
- T033 — 10 Dec — checked by T030's reading-level test (below). The item's name is not in the messages: it is the navigation item's title.
- T034 — 10 Dec — `npx vitest run apps/web/src/features/accountability/AccountabilityRow.test.tsx` — 6 passed (fail first at T029: no component). The row is a table row on the shared `list-table register-table` pattern, as the commitments and risks lists are; the test renders it in a table, and its date check looks for the date text on its own.
- T035 — 10 Dec — checked by T030's page tests (below): owner and pinned headings hold no digit.
- T036 — 10 Dec — `npx vitest run apps/web/src/features/accountability/` — 13 passed (fail first at T030: no page). The page loads lazily with its own sign-in provider (`accountability-session-provider.tsx`, the risk pattern), registered in Shell.tsx and wrapped in App.tsx. A busy hub also gets Try again (UI-07).
- T037 — 10 Dec — `npx vitest run --maxWorkers=3 tests/unit/design-screen-list.test.ts tests/unit/shell/navigation-catalogue.test.ts tests/unit/f009-pack.test.ts tests/unit/shell/feature-pages.test.tsx tests/integration/accountability-navigation.test.ts` — 62 passed, 1 failed: sc_006 (the board and owners doors answer 501 until T042 and T048; the list door refuses with 403). Fail first at T028. `scripts/list-routes.ts` maps the page to F-051 row 27, as F-021 and F-023 did.
- Phase 4 browser specs — 10 Dec — `npx playwright test --config tests/e2e/playwright.config.ts accountability-access accountability-open-record accountability-states` — fail first (before T031): 6 failed, 1 passed. After T037: access 2 passed (the refusal check now reads the shell refusal sentence of F-010, which the spec had guessed wrongly), open-record row half passed, states: store down and cut short passed. Still red until their tasks: the card half (T049) and the empty states (T041, stakeholder filter).
- Phase 4 end — 10 Dec — `npm run -s type-check` and `npm run -s lint`: both clean.
- T038 — 10 Dec — `npx vitest run --maxWorkers=3` of the three Phase 5 test files, 10 Dec, Observed: 4 failed (sc_002, fs_dm_05, fs_rol_01, NO-LINK), 1 passed (stakeholder without its kind is already 400 from T024; kept as a regression check). fs_dm_05 and fs_rol_01 first passed on the unfiltered list, so each now also needs an item outside the filter to be absent.
- T039 — 10 Dec — `npx vitest run --maxWorkers=3` of the three Phase 5 test files, 10 Dec, Observed: 7 failed (droppedFilters is always 0; owners door 501), 1 passed (no hidden name appears: the list never names a filter value it ignores). The access change uses the mock's `changeUserAccess` (as capture-r1 does).
- T040 — 10 Dec — `npx vitest run --maxWorkers=3` of the three Phase 5 test files, 10 Dec, Observed: fails to load, `AccountabilityFilterBar` does not exist. The applied-filter line and the dropped note live in the filter bar, so this file tests them.
- T041 — 10 Dec — `npx vitest run --maxWorkers=3` of T027, T038, T039 and T016 to T023 — T027 3 passed, T038 5 passed, T039 7 of 8 passed (the owner choices wait for T042); T016 to T023 fail only on the board and owners doors. Two corrections to T039: the body comparison also leaves out `nextCursor`, which is bound to the exact query (T024), and the access-change case takes access away (as other features do), because widening access in the mock alone is still refused by the backend check.
- T042 — 10 Dec — `npx vitest run --maxWorkers=3` of T039, T019, T022 and T023 — T039 8 passed; the owners parts of T019, T022 and T023 pass; only the board parts are red (T048).
- T043 — 10 Dec — `npx vitest run apps/web/src/features/accountability/` — 19 passed (fail first at T040: no component). Owner and role use the shared `FilterSelect`, whose empty choice is "Any", so T040 now expects that word; status has its own select because its first choice is the default "All open items". Roles are read with `includeRetired: true`.
- Phase 5 browser specs — 10 Dec — `npx playwright test --config tests/e2e/playwright.config.ts accountability-states accountability-access` — access 2 passed; states 3 passed once the store-down test runs last (after the store is down, the next page read in the same run failed; alone it passed).
- Phase 5 end — 10 Dec — `npm run -s type-check` and `npm run -s lint`: both clean.
- T044 — 10 Dec — `npx vitest run tests/system/accountability-board.test.ts` — 5 failed (the board door answers 501; `arrange=column` is not built).
- T045 — 10 Dec — `npx vitest run` of the two board web test files — both fail to load: `AccountabilityBoardView` and `AccountabilityBoardTable` do not exist.
- T046 — 10 Dec — `npx playwright test --config tests/e2e/playwright.config.ts accountability-keyboard` — 2 failed (no board: the card and board-table checks), 1 passed (Tab reaches the four filters and the row links with a visible focus; built in Phases 4 and 5).
- T047 — 10 Dec — checked by T044 (below): every board view of the key, column order, cards, totals and the 25-card limit.
- T048 — 10 Dec — `npx vitest run --maxWorkers=3` of T044, T016 to T023, T063, T027, T038, T028 and door-inventory — all pass (T044 5, the ten shared door files 71, then 24 in the second run). Two test corrections: T018 checked the canary for the Retail engager, whom the key allows to see it (a Retail-facing item), so it now checks only views whose key leaves the canary out; T044 compared the Closed column under the default, which data-model section 5 says has no table link.
- T049 — 10 Dec — `npx vitest run apps/web/src/features/accountability/AccountabilityBoardView.test.tsx apps/web/src/shared/records/` — 63 passed (fail first at T045). F-021 shared `Board` gets two optional props, `headingOf` and `emptyOf`; left out, it draws as before ("Open (6)", "None"), and its own tests pass.
- T050 — 10 Dec — `npx vitest run apps/web/src/features/accountability/` — 26 passed (fail first at T045). The view switch is the shared `ViewToggle`: its table choice is the list and its cards choice the board.
- Phase 6 browser specs — 10 Dec — `npx playwright test --config tests/e2e/playwright.config.ts accountability-keyboard accountability-open-record` — 5 passed (keyboard and focus, arrow keys never move a card, axe on the list, board and board table, rows and cards open their pages).
- Phase 6 end — 10 Dec — `npm run -s type-check` and `npm run -s lint`: both clean.
- T051 — 10 Dec — `npx vitest run tests/integration/accountability-logging.test.ts` — 6 passed at once, no fail-first run: since T025 every read goes through F-006, which logs each restricted row returned, also off the page. F-006 also logs reads in a ring-fenced scope (the seeded settings fence Retail-facing), which the key's `logged` does not list, so the test adds the visible Retail-facing cases (see Decisions).
- T052 — 10 Dec — `npx vitest run apps/web/src/features/accountability/` — a badge test added to the T029 row tests failed first (no badge), then 27 passed. The badge uses the shared word "Ministerial – restricted".
- T053 — 10 Dec — **Observed:** `npx vitest run --maxWorkers=2 tests/security/accountability-ring-fence.test.ts tests/system/access-probe-accountability.test.ts tests/integration/accountability-logging.test.ts tests/security/access-canary-sweep.test.ts` — 4 files, 14 passed (T017, T018, T051 and the canary sweep: no canary outside its scope). Other features probe tests: 7 files, 21 passed. No leak found, no case dropped. `npm run probe` — exit 1, result=incomplete, recordDoors=not-tested: no local system was running (Decision 16); **not run** as evidence.
- T054 — 10 Dec — `npx vitest run tests/security/accountability-ring-fence.test.ts -t T054` — 2 passed, and `tests/security/access-ring-fencing-pack.test.ts`, `probe-canary.test.ts` and `ring-fencing-surfaces.test.ts` 24 passed. No gap in the T026 registries; nothing checked the F-026 surfaces before, so the check is added to the F-026 ring-fence test.
- T051 (coordinator decision 18) — 10 Dec — `npx vitest run tests/integration/accountability-logging.test.ts` — **Observed** fail first once the test read `logged` from the key alone: 2 failed (Retail engager and one more tester: the key had no fenced cases). After the key change and `npm run generate`: 6 passed; the key, pack and isolation tests 35 passed; `framework-answer-key`, `generator-access-users`, `record-validation-reference` 79 passed. Only the key file and its generation log changed; the seed did not.
- T055 — 10 Dec — **Observed:** `npx tsx scripts/check-token-use.ts` (F-050 token lint) — 0 findings; ESLint over the `npm run lint` paths — 0 problems. No colour, size or spacing literal and no CSS file in `apps/web/src/features/accountability/`. Type, status, the due mark and sensitivity are each an icon and a word: `IconTile` and the kind word, `StatusPill` (tone icon and word, also for "Overdue" and "Due soon") and `SensitivityBadge` (lock icon and level word). No code change was needed. **Note for a person:** in this worktree `npm run lint` and `npm run type-check` exit 1 with no message, because `scripts/run-quality-checks.ts` calls `./node_modules/.bin/...` and the worktree has no `node_modules/.bin` (the tools resolve from the main checkout through `npx`). The same commands were run through `npx`.
- T056 — 10 Dec — **Observed:** `ACCOUNTABILITY_SHOTS=take npx playwright test --config tests/e2e/playwright.config.ts accountability-screenshots` — 30 passed, 29 pictures in `evidence/screens/` (UI-08; the six FR-013 pictures included). Review in `evidence/defects.md`: four defects fixed (a frame inside a frame on board cards, the type word breaking letter by letter, the stretched status pill, the stakeholder search sitting 30 px high), five recorded. `tests/e2e/accountability-layout.spec.ts` failed first for each fix (type word 8 lines, 44 inner frames, pill 134 px wide, label tops 2 rows), then 4 passed; with `accountability-open-record` and `accountability-keyboard`, 9 passed. Web tests `apps/web/src/features/accountability/`, `shared/theme-components/`, `shared/records/` 114 passed; `features/risks/` 35 passed. Shared files changed: `Card.tsx` (exports `KindLabel`), `theme-components.css` (`.kind-chip` does not wrap), `risks.css` (`.toolbar > .risk-field`).
- T057 — 10 Dec — `npm run test:perf:accountability`, run once as a smoke check (**Observed**): 2 passed. First, a list reply held back 4 s took 4,966 ms, over the 3 s budget, so the measure can fail. Then three loads each, slowest: list 809 ms, board 803 ms (budget 3 s); stakeholder S1 815 ms, organisation of S1 810 ms, role Regulator 808 ms (budget 5 s). The 95th percentile is **not run: deferred, WVR-PERF-01** (end-to-end pass before F-036). Store-call budgets stay with T022. Figures went to `test-results/accountability-performance.json`, which is not committed.
- T058 — 10 Dec — `npx vitest run tests/system/accountability-offline.test.ts` (**Observed**): 7 passed in 273 s. Four offline runs (`vitest.accountability-offline.config.ts`, outbound network blocked except loopback by F-005's blocker, every `*TENANT*` setting removed) passed: the board, dropped-filter, fault, filter and list suites (129 s); the other system suites and the access probe (93 s); the unit, contract, integration and security suites (47 s); the web suites (3 s). Every F-026 suite is in a run. `package.json` dependencies equal those at `git merge-base HEAD main`; a mock token on `/api/v1/accountability` outside simulated mode is 401 `mock_token_refused` (T-18). These checks passed at once: T058 adds checks, not behaviour. The offline config is a new root file, as F-021's and F-023's are; the task names only the test file. Against the branch base 667727dca no mock file was added (only `faults.ts`, `operations.ts`, `reminder-read.ts` and the probe's `door-registry.ts` changed) and `package.json` gained only the `test:perf:accountability` script and the F-026 types in `generate:api-types`.
- T059 — 10 Dec — security checks per `threat-model.md`. All **Observed** in this session:
  - `npm test -- tests/security/accountability-` — 2 files, 14 passed. `npx vitest run tests/security/foundation-scan.test.ts` — 6 passed.
  - Every F-026 Vitest suite passed in T058's four offline runs (run 1: list, filters, dropped filters, board, faults; run 2: read-only, observability, query limits, reply schema, served, store calls, access probe; run 3: unit, contract, integration, security; run 4: web).
  - Browser: `npx playwright test --config tests/e2e/playwright.config.ts accountability-access accountability-keyboard accountability-open-record accountability-states accountability-layout` — 14 passed.
  - `python3 governance/scripts/check_residency.py` — passed (0 region problems; 12 catalogue systems with no recorded location, all earlier than F-026). `python3 governance/scripts/check_graph_scopes.py` — passed, 0 problems.
  - `gitleaks detect --source . --config .gitleaks.toml --no-banner` — exit 1, 33 findings, all rule `generic-api-key`. Read with `--redact` (no value printed): **none is in a commit of this feature** (667727dca..HEAD); they are in earlier files such as `data/synthetic/answer-key/faults.json` (8), `speckit-governed-sdd-library/MANIFEST.json` (4), `data/synthetic/fault-fixtures.ts`, `infra/modules/deploying-identity-rights.bicep` and `tests/infra/template-helpers.ts` (2 each). **A person** should confirm they are synthetic or allow-list them; not an F-026 matter.

  | Threat | Named tests (TS) | Result |
  |---|---|---|
  | T-01 numbers and canaries | TS-04, TS-06, TS-09 | passed |
  | T-02 hidden and unknown ids alike | TS-08 | passed |
  | T-03 a hidden owner | TS-04, TS-08 | passed |
  | T-04 role matched by a hidden link | TS-07 | passed |
  | T-05 organisation roll-up | TS-07, TS-04 | passed (simulated; sandbox limit OI-F026-04) |
  | T-06 removed items | TS-04 | passed |
  | T-07 logged reads | TS-12 | passed (restricted and ring-fenced reads, decision 18) |
  | T-08 writes refused | TS-10 | passed |
  | T-09 no move offered | TS-18, TS-22 | passed |
  | T-10 role refused | TS-11 (integration and browser) | passed |
  | T-11 store calls and reply sizes | TS-24, TS-09 | passed |
  | T-12 no extra parameter | TS-01, TS-11 | passed |
  | T-13 access change followed | TS-08 | passed |
  | T-14 no digit in headings | TS-14, TS-23 | passed |
  | T-15 pack checks, key not in seeds | TS-16, TS-17 | passed |
  | T-16 cursor bound to user and query | TS-25 | passed |
  | T-17 bad parameters | TS-25, TS-01 | passed |
  | T-18 mock confusion | TS-21, TS-16 | passed (no new mock file; mock token 401 outside simulated mode) |
  | P-01 no item beyond the registers' | TS-04 | passed |
  | P-02 no per-owner number | TS-06, TS-14, TS-23 | passed |
  | P-03 identical replies | TS-08, TS-14 | passed |
  | P-04 no such field | TS-01, TS-06 | passed |
  | P-05 | TS-12 | passed |
  | P-06 | TS-16 | passed |

  No threat is left without a run test. A simulated run is early warning, not proof: the access-rule evidence is the sandbox run (`sandbox-handoff.md`).
- T060 — 10 Dec — `sandbox-handoff.md` written for a person; its steps follow `quickstart.md` section 4 (contract and fault tests with equal results, scenarios 1, 3, 4 and 8 to 11 as the matching users, OI-F026-04). The case and view ids it names were checked against the answer key. Nothing in it was run: no tenant.
- T061 — 10 Dec — "How to read this change" rewritten for the whole diff against the branch base 667727dca (254 files, most of them generated pack files and pictures), and "Plan documents updated" filled (none).
- T062 — 10 Dec — `docs/architecture/architecture.md` section 20 moved from "proposal" to the built state: its four text sequences (A1 to A4) and failure paths kept, with the as-built differences marked (decisions 1, 5, 6 and 18; the shared web parts). New `docs/runbook-f026.md` (request id, access log, no new metric or alert and why, rollback) and `docs/release-notes/F-026.md` (draft; not built and its carrier: F-022, F-027, F-031, F-036, and OI-F026-04 for the F-014 owner). **Observed:** the rollback steps in all three match `plan.md` (revert with CR-F026-01 to 05, then `npm run generate` for pack 2.16.0 and its seeds); F-014, F-022, F-027, F-031 and F-036 each exist in `features.yml`.
- Closing type check — 10 Dec — **Observed:** `npx tsc --noEmit` and `npx tsc --noEmit -p apps/web/tsconfig.json` (what `npm run type-check` runs) found 6 errors in F-026 files: `AccountabilityFilterBar.tsx` (`without` read a property of an empty rest object), its test (a role without `retired` and `side`), `tests/support/accountability-doors.ts` (an unknown link value), `accountability-faults.test.ts` (parameters type) and `accountability-offline.test.ts` (`import.meta` in a CommonJS build). Each fixed without changing behaviour; both projects now pass. Re-run after the fixes: the accountability web tests 27 passed, the duplicate fault cases 6 passed, the list tests 3 passed, the quick offline checks and the web offline run 4 passed, `accountability-states` 3 passed. **For a person:** the earlier "type check clean" lines in this file (Phases 4 to 6) came from `npm run -s type-check`, which in this worktree exits 1 with no message (T055 note), so they were not real evidence.
- Closing lint — 10 Dec — **Observed:** ESLint over the `npm run lint` paths, 0 problems; F-050 token lint, 0 findings.
- Base merge before the code gate — 10 Dec — chore/sdd-factory-setup (F-025, its replanning, sdd-cloud phases 3 and 4) merged in. F-025 is on the base first and keeps its ids: the architecture document's section 20 is F-025's, so F-026's is now section 21; F-025 holds pack 2.17.0, so F-026 takes 2.18.0 (`config/pack.json`, `BASE_PACK_VERSION` 2.17.0, the F-006 and two F-009 schema constants, `capture-pack.test.ts`, review `GEN-009-R14`). No record-store rule or link-row block collided: F-026 adds no store rule, and its rows start at 6101 while F-025's links start at 9601. F-026's items follow F-025's in the pack; F-025's layout is still laid out over the rows before its own, so its rows and answer key are unchanged but for the pack version. `accountability-pack.test.ts` now compares with the merged base (9b0cd8284); `relationship-pack.test.ts` drops F-026's rows (6101 and up) from both sides of its key comparison and compares the risk key with F-026's key before the merge (b4aca7fdc). The GEN-024 and GEN-009-R14 review records are the product owner's; until they exist, tests that start the system refuse to start.
