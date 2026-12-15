# Independent review: pr gate

Pass: 2

Blocking findings: 1

Gate state (Observed): `check_gate.py --gate G4` reports G3 STALE for `quickstart.md`, `threat-model.md`, `contracts/relationship-bff.openapi.yaml` and `contracts/relationship-screens-ui.md`, and G4 STALE for `tasks.md`. The first four were changed by approved tasks T001 and T094 (listed in `implementation-notes.md`, "Plan documents updated"); expected. `tasks.md` is stale because the earlier run added T098 to T104 after approval; the person re-approves it at this gate.

Tests in this review: **not run**. The shell refused `npx vitest` for approval, so every test result below is **Inferred** from `implementation-notes.md` ("PR feedback 1 applied") and from reading the diff. I read the diff of `register-facts.ts`, `register-doors.ts`, `theme-threats.test.ts`, `count-by-organisation-type.test.ts`, `register-contact-reads.test.ts` and the test helpers. Output counts (pack sizes) were not re-counted in this pass; pass 1 raised nothing on them.

## Earlier findings (pass 1)
| # | Finding | State |
|---|---|---|
| 1 | T090 store-call budget (62) | **Fixed in the code, by the notes' account (Inferred).** `contactOf` now reads linked interactions first and calls `rememberDraftOwners`. The notes record 232 to 39 calls for `listNeedsAttention`, with the budget kept at 62. The diff matches CR-F025-08 and the new unit test checks read order and batch size of 30. The 3 s load figure is still 5.9 to 9.5 s (see Worth fixing). |
| 2 | T099 access-log clash (FR-008 against T-51-07) | **Fixed.** The count door writes the list's one summary entry for a holder of the column profile. The two tests now compare the entry (action, outcome, table, field names), check its count, and check that no status value appears. The notes record that planting "writes nothing" and "writes a value" made them fail. Neither check is weakened. |
| 3 | T100 F-016 timelines | **Fixed (Inferred).** CR-F025-10 moved `ASM-STALE-74` and `ASM-DRAFT-ONLY` to other people. The notes report the four F-016 suites passing unchanged. `earlier-features-on-pack-2-8` is still red, for a different reason (finding below). |
| 4 | T101/T096 security tests and scan | **Partly fixed.** `tests/security` ran (774 passed; `supplied-list-leak` passed alone under load). `foundation-scan` ran as a test file; there is no npm script of that name. **gitleaks has not run**; the feedback assigns it to the coordinator. |
| 5 | Full `npm test` | **Not fixed.** 13 files failed. See the blocking finding. |
| 6 | T102 tests that never failed first | **Mostly fixed.** Seven guard tests were planted, shown failing and reverted. Not covered: `register-contact-reads.test.ts` (the notes admit it was written with the code) and the other tests listed under P10. |

## Blocking
- `tasks.md` T103 and `tests/` `f009-pack`: the committed F-009 scenario files cite review GEN-009-R11 while the generator builds R12 from the product owner's newer review record. This keeps `f009-pack` red, and with it `earlier-features-on-pack-2-8` and the earlier features' `*-offline` wrappers that include it. The G5 round needs a full `npm test` that is green apart from load failures (WVR-E2E-01, DEC-TEST-LOAD-01), and this is a real failure, not a load one. It does not come from F-025's code, but it comes in on the branch and a person cannot approve a merge on a red earlier-feature suite without deciding. Fix: a person runs `generate-change-scenarios.ts` (it needs approval in this environment), commits the regenerated scenario files, and re-runs `f009-pack` and `earlier-features-on-pack-2-8`. Or the person records a waiver for T103 at the gate.

## Worth fixing
- **3 s load budget (NFR-001, SC-007).** Quick loads are 3.4 to 9.5 s for Home, list, map, heat map, needs attention and person page, and "not better" than before the call count fell. The feedback says these are quick checks, recorded and not a gate (WVR-PERF-01), so I did not mark this blocking. T095 stays unticked. The person should read these figures when approving. The page spec now records over-budget pages instead of failing; its planted-delay check still passes.
- **Unrun checks.** gitleaks (coordinator), and, in the reviewer's session, all tests. `identity-seed-review`, `internal-people-sync` and `start-command` still fail alone (5 s timeouts, busy port 3000). The notes say they are not F-025's; a person should confirm they are red on `main` too.
- **Guard-test gap (P10).** `tests/unit/register-contact-reads.test.ts` was never seen failing. It asserts read order, batch size (30, 30, 5) and the answer, so it would fail if `contactOf` reverted. Still, no planted run is recorded. Accept it at the gate or plant one.
- **Count-door entry for non-holders.** `countByOrganisationTypeDoor` writes the summary entry only for a holder (`mayReadAssessments`), and keeps F-051's entry for others. This matches the list's behaviour in the diff, but the product owner has to check it at the gate as the feedback asks. Test coverage for the non-holder entry was not visible in the diff (Inferred).
- **`tasks.md` and the notes.** T002, T090, T091, T095, T096, T097 and T098 to T104 are unticked. The notes say "a person ticks at the code gate". `tasks.md` changed beyond ticking boxes after G4 approval (T098 to T104); the person re-approves it. The note "How to read this change (T097)" still lists T090, the F-016 key clash and the T-51-07 clash as open, but all three are now decided, so item 6 is out of date. Update it with the G5 pack.
- **Uncommitted work.** 25 files are modified and 5 untracked on `sdd/F-025`, including the regenerated pack hashes, answer keys, the G5 pack and the three new CR records. Commit one task per commit with `T### [FR-###]` messages, and do not commit `test-results/` files.
- **Test helper changes outside F-025.** `tests/support/interaction-doors.ts` and `register-doors.ts` now cache the pack file read. They are small and behaviour-neutral, and explained in comments, but they are other features' helpers; list them for the person.
- **T104** (one flaky browser spec) is open. Both browser failures passed on re-run (20 of 20).

## Checked and found sound
- Human-owned files: `git status` shows no change under `governance/` other than the G5 pack for this feature (the pack is the run's output), and none to `AGENTS.md`, `.github/` or `prompts/` (Observed).
- `register-facts.ts` change reads clearly: one new function with a why-comment, a constant for the batch size, a fallback by id for links the first read did not return, and a deduplicated person list. It reads through the same reader, so access rules apply before anything returns; no row the user may not open is added.
- The count-door code in `register-doors.ts` is small and commented with the CR and requirement IDs; it writes field names and a count only.
- The updated T-51-07 tests still check the failure case (`log_unavailable` when the log cannot be written) and add a no-value check. They would fail if the count door wrote nothing or wrote a value, as the planted runs in the notes show.
- The notes label **Observed** and **Inferred** honestly and say what did not run; no task is ticked that did not pass.
- No secret, real data, outside-Australia region or live connector appeared in the diff I read.

## Assumed defaults for the approver
| Item | Default taken | Effect |
|---|---|---|
| CR numbers | Feedback's CR-F025-04, -05, -06 were already used; new records are CR-F025-08, -09, -10 | Names only |
| DEC-F025-10 | (a) count 4 stakeholders over F-025's cases | Pilot pack unchanged for others |
| T013 | The problem reply carries no `reason`; the reason goes to the log | A person may fix the contract wording |
| T038 | Priority map is row 27 of F-051's table | Another feature's table is out of date |
| DEC-TEST-LOAD-01 | Failures that pass alone count as passed | Listed in the notes |

Verdict: Not ready, 1 blocking (T103 red on `f009-pack`, which needs a person to run the generator or waive). The five other blocking items from pass 1 are fixed or reduced to a worth-fixing note, and gitleaks is the coordinator's to run.
