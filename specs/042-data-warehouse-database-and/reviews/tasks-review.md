# Independent review: tasks gate

Pass: 3
Blocking findings: 0

Reviewed `tasks.md` (39 tasks) and `analysis.md` against `E05-test-adequacy-review.prompt.md`, the "Tasks and analyze" list of `prompts/author-self-check.md`, and `review/tasks-feedback-2.md`. **Observed** means I checked it in this checkout. The G4 approval does not exist yet; that is not a finding. I did not run the gate check for G4. G3 stays stale for the plan change request until a person re-approves it (stated in `tasks.md` Prerequisites and `analysis.md`).

## Pass-2 findings

| Pass-2 finding | Status |
|---|---|
| Blocking: T013 (DB-01) took expected rows from the mock's own rule, with no T039 use | **Fixed.** T013 now says every check that counts seeded rows takes its expected rows from the `CT-DB-PAGES-<requester>` answer-key entries and counts them through the T039 helper, failing on 0. DB-01 says "the test does not re-apply the seed's rules". The `duplicate`, paging and retired-row checks read the entry too. T013 is in the L7 list. |
| Worth fixing: T-SEED-06 to 08, T011, T015, T033 had no stated source or count | **Fixed.** T007, T011, T015 and T033 now carry the P10 text and are in the L7 list. T007 says expected values are computed from the pack, not typed in. |
| Worth fixing: T008 versus the T035 review records | **Fixed.** T008 compares the `generation-log.json` ids with the T035 records after generating and stops with a G01 note if they moved. |
| Worth fixing: pack 2.10.0 hashes in plan, research and data-model | **Not fixed.** **Observed** 2.10.0 still appears in `plan.md` (6 places), `research.md` (13) and `data-model.md` (4). It is not blocking: the files are labelled illustrations and T001 and T007 recount from the pack. Refresh them at the G3 re-approval. |
| Worth fixing: Spectral lint `not run` | **Not the author's to fix.** T038 hands it to a person before G4 and `analysis.md` marks it open. |

## Blocking
None.

## Worth fixing
- Plan documents (see the table): the pack 2.10.0 counts and hashes. A person or the plan author does this at the G3 re-approval.
- Spectral contract lint (plan P5, `analysis.md` G1): a person runs `quickstart.md` step 9a and records the result before approving G4.

## Assumed defaults for the approver
None. No question in `tasks.md` is answered by an assumed default.

## Checked and found sound
- The change since pass 2 is limited to `tasks.md` and one `analysis.md` row (D1). **Observed** by `git diff HEAD`: no plan, spec or human-owned file changed in this round.
- Every test task that checks seeded records now names the T039 helper (T007, T009, T011, T013, T015, T017, T019, T021, T023, T025, T027, T031, T033). T039 is built test first, before T007.
- Tests come before the build in every pair. The regression guards are named, each with one mutation (E05 check 2).
- Access rules have grant and refusal tests: T019, T023, T027 (E05 check 4). The five fault modes, the data class filter and the request identifier have tests (E05 check 5).
- Synthetic data only; no credential-like values. Sandbox hand-off recorded in T031, T037 and T038 (E05 check 7).
- No task writes a human-owned file; no CI workflow; no new package.
- **Observed** 39 tasks (`grep` of `- [ ] T`), within `MAX_TASKS = 40`. The Coverage table matches the task list, and `analysis.md` D1 matches the new task text.
