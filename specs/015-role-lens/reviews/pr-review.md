# Independent review: pr gate

Pass: 1

Blocking findings: 4

Scope of this review: E06 (code review) against `tasks.md`, `implementation-notes.md` and the files on the branch, plus the author self-check "Implement" list. I did not re-run build, lint or tests. The conclusions below come from reading the task list, the implementation notes and the file tree (**Observed**: `tasks.md` has 8 ticked and 40 unticked tasks; `services/bff/src/role-lens/` and `apps/web/src/shared/role-lens/` do not exist; `data/synthetic/answer-key/role-lens-answer-key.json` and `tests/helpers/role-lens-key.ts` do not exist).

Gate check, earlier gates: `check_gate.py --feature 015 --gate G4` reports G3 STALE for `contracts/role-lens-answer-key.schema.json`. This is expected (T002 told the implementer to add the `inMemory` marker). Other plan documents the tasks told the implementer to update are listed in `implementation-notes.md` ("Plan documents updated"); a person re-approves them at this gate. I relied on the G4 record for everything else.

## Blocking
- `specs/015-role-lens/tasks.md`, T009 to T048: 40 of 48 tasks are not done. The implementation notes say so ("**partial**", "T009 to T048 are not started"). Only Phases 1 and 2 (T001 to T008) are built. The lens rule, choices door, lens on lists and timelines, person and organisation pages, coverage check, suggested-role save and confirm rule, and the web lens do not exist. FR-001 to FR-009, FR-011 to FR-013, FR-015 to FR-022 and the screens in the specification have no code. Approving this as the PR gate would approve a feature that does none of what it is for. Fix: finish T009 to T048 (more implement rounds), then re-review. Do not approve as it stands.
- `data/synthetic/` (T010, T011, T012): the pack and the answer key are not built. `role-lens-answer-key.json` and the key helper `tests/helpers/role-lens-key.ts` are missing. `role-lens-items.ts` is not wired into the generator. The pack version is not bumped, `seeds/sys-006.json` is not updated, and `npm run generate`, `validate` and `reconcile` have not run. The specification asks for 7 added interactions and 20 added role links (FR-018, FR-020), and none of that output exists. Under the pr-gate rule on counts, a requirement whose output is absent is blocking. Fix: build the key first, then the items, run the generator, and count the output against FR-018 and FR-020.
- `tests/contract/served-contracts.test.ts`: it fails now ("no OpenAPI file under specs/ is left unlisted", F-015's contract not in `scripts/local-system/served-contracts.ts`). The implementation notes record it. A failing test on the branch means the checks do not pass (author self-check: "The checks pass in this run"). Fix: T016 (door and serving entry together). Do not list the contract as excluded.
- Tests for the built tasks do not cover the whole behaviour that was specified, and the answer-key rule is not met by any built test. The tasks require every test that checks seeded records to read the answer key through the helper that counts entries run and fails on 0 (constitution 1.6.0, P10). That helper does not exist, so the later tests cannot be written to the rule. The built tests (T003, T004) do not use seeded records, so they are unaffected, but the missing key blocks the rule for all other work. This is covered by the second finding. Fix: build `tests/helpers/role-lens-key.ts` and the key in T010 before any other seeded-record test.

## Worth fixing
- `specs/015-role-lens/implementation-notes.md` "Decisions taken by default": the draft rule hides only a suggestion that names a person (`record-rules` / `draft-rule.ts`), where CR-F015-03 A says a suggestion whose target is another user's draft is hidden. The author took the narrower reading because `tests/integration/record-ai-suggestion-class.test.ts` has to run unchanged. This is a deviation from the approved change request that a person decides (it is marked for them). Please state the decision in the pack. It is not blocking, because the narrower reading hides what the CR's purpose needs hidden. Whether the narrower reading leaks the existence of non-person suggestions on another user's draft is for the security lead.
- The rule id RS-21 is now used by three rules in the records mock (F-018, F-023, F-015). The author recorded the clash and kept the approved id. It is a naming risk for the connector's parsed refusal text; a person should confirm.
- T006 says updates of `ai-suggestion` send `action`, `user`, `time` only; the author implemented this as a rule for callers, not a connector filter. No caller exists yet (T034 not done), so it is untested end to end. Confirm when T034 lands.
- `implementation-notes.md` records that `tests/unit/design-words.test.ts` and `tests/contract/record-store-f014-faults.test.ts` failed during regression runs and were put down to other features and load. Neither was re-run in isolation in the notes for design-words. Re-run on its own to confirm it is not caused by this branch.
- The hidden-links `hiddenWithoutRole: true` case has no mock-level test (notes, "Open points"); it depends on T011/T036. Track it.
- No "How to read this change" pull request note exists beyond the one in `implementation-notes.md`; it must match the final diff (E06 check 7). The current text describes only T001 to T008.
- Evidence label: the notes' "Observed" lines for first failing runs are specific and credible for T001, T003 and T004. T005 to T008's "now passing" lines are in the notes only; I did not re-run them.

## Checked and found sound
- T001 to T008 each have a test that failed first, with the command and failure recorded in `implementation-notes.md`.
- `tasks.md` was changed only by ticking boxes (per the notes; the diff of `tasks.md` shows 8 ticked boxes and 40 unticked).
- No human-owned file changed in the working tree other than `implementation-notes.md` (a feature file); the working tree diff shows only that file.
- The records mock stays in simulated mode; no connector is set to live; no new package, service, scope or region appears in the notes.
- The contract deltas of T002 are listed, and the notes name the documents that go stale at this gate.
