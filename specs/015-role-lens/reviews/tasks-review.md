# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Relied on: G3 record (`check_gate.py --feature 015 --gate G3` → GATE CHECK PASSED, Observed this pass). G4 not checked (gate under review). `check_traceability.py --feature 015 --stage tasks` → TRACEABILITY PASSED (Observed).

## Earlier findings (pass 1)
| Finding | State |
|---|---|
| Blocking 1: P10 answer-key rule missing (rules L48-66, T014, T022, T029, T031, T032, T036) | **Fixed.** The shared rules now carry the 1.6.0 P10 rule with the `expectEntriesRun` count that fails on 0. Each seeded-record test names its key case keys. T010 adds the missing cases (`RL-DRAFT-*`, `RL-ROLE-ADMIN`, `RL-ROLE-CHANGE`, `RL-SETTINGS-TOGGLE`, `RL-SUGGEST-CAP`, `RL-VOLUME-*`) and the helper before the tests that use them. T036 now compares each draft's outcome and message with its key entry. T014 and T031 read roles offered and S1 to S4 from the key. |
| Blocking 2: T009 count sets undefined (FR-020) | **Fixed.** T009 quotes FR-020 and names the pack's reconcile items (150; 150 + 7 = 157) as the set the limit covers. The whole seed is a separate set, with no 157 limit. This matches research R-14 (G3-approved). The other reading is left to the owner as a reviewer note. See the assumed-default table. |
| Worth fixing: prefixes, BRU-09 form, T008 dependency, `[P]` definition, Phase 5 checkpoint, rename case, Off-then-On case, date and reading level | **Fixed** (T014, T015, T031, T020, Dependencies, checkpoint, line 45). |
| §16 vs §23 in the plan | Still open. It is a plan-document fault, and T045 uses §23. Note at G5. |

## Blocking
None. The fixes introduced no new blocking defect.

## Worth fixing
- `analysis.md` F1 says the seed holds "about 198" interactions. T009 and research R-14 say 213 in pack 2.12.0's seed. Align the number (or say what 198 counts). The test asserts the seed from the plan rows, not a typed number, so what gets built is unaffected.
- `tasks.md` T003 (TS-27, TS-15): the test creates suggestion rows through the store and expects "the stricter values of both ends". These are test-made records, not seeded ones, so P10 does not strictly apply. If any row is read from the seed, take its expected result from the key.
- The G3 plan's Constitution Check is against 1.5.0 (analysis C1). Re-approve it at G5, as the analysis says.
- T005/T006 are described as "mock first" and also as "same files as T007". This is readable but fragile if the work is split (carried over from pass 1).

## Checked and found sound
- Every FR-001 to FR-022 and NFR-001 to NFR-003 has a build task and a test task, and test tasks come before their build tasks in each story. No task writes a human-owned file, and no new package, service or live connector is added.
- Access rules have grant and refusal tests (T003, T029, T032 TS-16, T036). Connector work has the five fault modes, the data class filter and the request identifier tests (T003, T038). Sandbox-only parts go to a person (T044), and mock results are labelled early warning only (T041).
- The G3 notes W1 to W4 are each applied, with a table at the top of `tasks.md`.
- Task count is 48 against the feedback's "40 or fewer if you can". The reason must be in the G4 pack. I did not re-check the pack for it.

## Assumed defaults for the approver
| Item | Default taken | Effect |
|---|---|---|
| FR-020's "at most 157" | Applies to the pack's reconcile items (R-14), not to the whole seed, which already holds 213 interactions from F-014 and F-016 rows. | If the owner meant the whole seed, T009 cannot pass. Raise G02 with the product owner. |
| FR-020's "seeds ... match the pack's items and counts" | T009 reads this as: seed = pack items plus the named plan rows. | Approving confirms this reading. |
