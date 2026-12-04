# Independent review: tasks gate

Blocking findings: 2

Pass: 1. Review prompt: `governance/prompts/reviews/E05-test-adequacy-review.prompt.md` (2.7.0) plus the "Tasks and
analyze" items of `prompts/author-self-check.md`. Reviewed: `tasks.md` (working tree, 40 tasks), `analysis.md`,
against `spec.md`, `test-strategy.md`, `data-model.md`, `connector-impact.md`, the CRs, and the code the tasks extend.
Checks run by the reviewer (**Observed**): `check_gate.py --feature 014 --gate G3` → PASSED (relied on the G3 record);
`check_gate.py --baseline` → PASSED; `check_traceability.py --feature 014 --stage tasks` → PASSED (no requirement
without a task, no task without a trace id). G4 was not run, as the review rules require.

## Blocking

- `tasks.md` T013 (`tests/unit/register-pack-items.test.ts`) and T014, against `spec.md` FR-029, FR-023, FR-011,
  SC-007 (analysis U1, made sharper): **T013 asks for two assertions that cannot both pass, and the decision behind
  them belongs to a person.** T013 asserts that "the number of person records equals the cast size" and also that the
  "Local counts (10 organisations, 40 people, 150 interactions) reconcile within 5%". The cast in
  `data/synthetic/persons/cast-plan.json` has **52** entries: 40 `personKind: "government"` and 12 client staff
  (`personKind: "evoenergy"`, used as hub users). 52 person records against 40 is 30% over, so the test fails however
  the generator is written. T013 also seeds "one internal person per identity-seed account" as a pack item, while
  FR-023 and FR-011 say internal people are created only by the directory sync, exactly one per account. Seeding the
  12 client staff as external people gives them the wrong type and two records per real hub user; seeding them as
  internal people means internal people the sync did not make, and the pack's own internal-person items make a third
  copy unless they are the same rows. None of `spec.md`, `data-model.md` §2 or T014 says which. The analysis
  rated this HIGH and asked for a decision before T013; it is not a note the implementer can settle alone, because
  `tasks.md` can only be ticked during implement. Fix: a person decides (recommended: FR-029's "each person of the
  cast" means the government cast only (40, matching SYN 9.1); client staff become person records only as internal
  people made by the sync, and the seed's internal-person items are the sync's output on the identity seed, upserted
  by `hubUser`). Then reword T013 to assert: external person records = government cast size; internal person records
  = identity-seed accounts, exactly one each after a sync on the regenerated seed; Local people count reconciled on
  the agreed population. Record the decision where FR-029 can cite it.

- `tasks.md` T015 (TS-40 suite), T022, T026, T029, T033, against `spec.md` NFR-002 and `test-strategy.md` TS-40
  (analysis C1): **NFR-002 requires every screen this feature adds to meet WCAG 2.1 AA, keyboard use with visible
  focus, the FS 9.7 responsive rules and about Year 8 reading level; the tasks test only part of that.** TS-40 as
  written in T015 scans the list, both record pages, the forms and the duplicate warning. Screens and dialogs added
  later have no accessibility check in any task: the owner picker and "Change primary owner" / "Add secondary owner"
  flows (T022), the move dialog and tree (T026; only tree keyboard is covered), the archive confirm step (T029), and
  "Confirm record" (T033). No task checks the FS 9.7 responsive rules at all, and none records the reading-level
  check. Because `tasks.md` may only be ticked during implement, an implementer following T015 to the letter will
  not test these. Fix: extend T015's TS-40 scope (and the TS-40 row) to the owner picker, move dialog, archive and
  confirm dialogs in their open state, plus a responsive pass at the FS 9.7 breakpoints; name in T038 (or a G5
  reviewer check) how the Year 8 reading level is judged.

## Worth fixing

- `tasks.md` T015/T016 (analysis O1): T015 writes TS-03 (probe) and TS-05 (canary sweep) over "every register read
  door", and T016 claims "T015's backend parts pass", but T016 builds 6 of the 8 read doors; `checkDuplicates` arrives
  in T019 and `getOrganisationTree` in T026. T016 also says only "unwired **write** doors answer 501". Fix: say in T016
  that those two read doors answer 501 until T019/T026, and that TS-03/TS-05 cover them from those tasks (and add
  them to T019's and T026's "passes" line).
- `tasks.md` "Dependencies" and T034/T035 (analysis O2): US9 is said to need only T016 and may be built beside US2
  and US3, yet T034/T035 claim TS-02 passes for all 19 operations, which needs T019, T021, T026, T029 and T033.
  Fix: make US9 depend on T033, or move the "all 19" TS-02 claim to T040.
- `tasks.md` T025 (`tests/system/register-move.test.ts`), `spec.md` FR-019 (analysis C2): no assertion that a user
  who may not update the organisation is refused a move (TS-09 tests the update door generally, not a parent change),
  and the spec's edge case "a branch moved into another scope keeps its own scope and sensitivity" has no test. Fix:
  add both assertions to T025.
- `tasks.md` T020 (TS-17), `spec.md` FR-013 last sentence (analysis C3): "a stakeholder with no primary owner keeps
  its responsible person until a primary owner is assigned" is not asserted. Fix: one assertion on the planted
  no-owner stakeholder before and after an owner is assigned.
- `tasks.md` T004, CR-F014-02 (analysis C4): `getUserAccount`'s mapping changes, but the five fault modes run on
  `listUsers` only. FR-028 binds operations the feature *adds*, so this is not a breach, but E05 check 5 asks for it.
  Fix: run the five fault modes on `getUserAccount` too, or state that the sync never calls it.
- `tasks.md` T003 and T004 (E05 check 5, connector-framework-standard "correlation ID end to end"): no task tests that
  the new CON-08 operations (`applyChangeSet`, `readChangeHistory` values, `listAbove`, `listUnder`, `whereIn`,
  `writeInternalPerson`) and the changed CON-01 calls carry the request identifier to the mock. The only request-id
  test is the web client's (T015). Fix: add a request-id assertion per new operation to T003 and T004.
- `tasks.md` T015, "F-013's 'no writes' assertion in `tests/system/door-inventory.test.ts` is limited to F-013's
  operations": the existing assertion (`door-inventory.test.ts:127-136`) already reads only `records-bff.openapi.yaml`
  and probes `/api/v1/records/...`, so no change appears needed. As written the task invites an edit to another
  feature's test that E05 check 2 would treat as weakening. Fix: say "confirm unchanged; edit only if it fails, and
  record why in `implementation-notes.md`".
- `analysis.md` P1 / `traceability.md`: `tasks.md` is uncommitted (renumbered since `2e317c3`) and `traceability.md` is
  untracked. Commit both before approving so the approved hash is in history.
- `tasks.md` T038 / `spec.md` SC-010 (analysis C5): SC-010 says "in the pipeline test"; no task proposes the CI step.
  Fix: T038 writes the proposed step under `pipeline/proposed/` with a hand-off note.

## Checked and found sound

- Test first: every FR, NFR and SC has a test task placed before its build task (traceability passed; coverage table
  matches the task bodies). T001 (TS-01) is first and T002 fixes its findings before anything else, as the G3 record
  requires.
- Tests assert what a caller observes (status, body, reread store, answer-key comparison), not existence; test data
  comes from the pack generator only, synthetic, with phone and name screening (E05 check 6).
- Grant and refusal pairs for every access rule: create/update per role (T018), internal people (T005, T018, T028),
  confirm (T006, T032, including 404 out of scope), owners (T020, including DEC-F014-12), archive (T028), reference
  values (T034), directory-sync identity (T003, T030), audit call context (T003, T020).
- Hidden-level and duplicate side channels: byte-identical replies for hidden vs unknown ids, mock call-log equality,
  and the non-simulated 503 fallback (T018, T025); OI-F014-09 timing measured in T018.
- Connectors: contract tests and five fault modes for every new CON-08 operation (T003), class filter (`changes` only
  for the audit context), parity mock vs connector; CON-01 mapping and faults (T004); sync faults (T030).
- No task writes a human-owned file; `.dependency-cruiser.cjs` is avoided by the test-support entry point (T002). The
  only governance file touched by this run is the gate pack under `governance/packs/`.
- 40 tasks, one CR per build task, each task names requirement ids, files and its test; parallel and dependency
  task numbers match the list (apart from O2 above).
- Sandbox hand-off named (T038); "How to read this change" and the five checks in T040; residency and Graph-scope
  checks in T037.
- `analysis.md` has one critical count (0) in one place and agrees with the G4 pack (0 Critical, 1 High, 4 Medium,
  6 Low). No assumed defaults are pending in `spec.md` (`clarifications-pending.md` line 8), so there is no table of
  assumed defaults for the approver.
