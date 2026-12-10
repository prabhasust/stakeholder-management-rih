# Independent review: tasks gate

Pass: 1

Blocking findings: 2

Checked: `tasks.md` (84 tasks, 11 phases) and `analysis.md` against `spec.md`, `plan.md`, `test-strategy.md`, constitution P7 and P10, E05 and the tasks items of `prompts/author-self-check.md`.
Relied on: G3 record (`check_gate.py --gate G3` → PASSED, **Observed**). `check_traceability.py --feature 035 --stage tasks` → PASSED, with no requirement lacking a task, no task lacking an ID and no unknown ID (**Observed**). I did not run the G4 check.

## Blocking
- `tasks.md` T033 (build), with T025, T044, T057, T062 (analysis C1): T033 builds "`Idempotency-Key` decided again before any kept reply", which is the P7 kept-reply rule (`plan.md` line 90 relies on it). No "Failing test" task proves it. T044, T057 and T062 test only the same key repeated (one row) and the same key with another body (409). Nothing covers a repeat from a caller who has since lost access, where the answer must be one 404 body, an access-log entry and no kept reply. P10 would be broken for this behaviour, and a weakened access control would pass every test. Fix: add a failing-test clause to T044, T057 and T062 (or to T025). Send the write, then remove the caller's access (the mover case, or the sensitivity-rise case for mention and noted). Repeat the same key. Expect one 404 body, a refusal in the F-006 access log, no kept reply and no new row.
- `tasks.md` T030 and T057 against `spec.md` FR-023 (line 271), Story 6 sc. 8 (line 170) and SC-007 (line 374) (analysis I1): the spec says every mention, "with each colleague's outcome, sent or not sent", is in the **change history**, and SC-007 says 100%. T030 and T057 test a not-sent outcome only in the F-006 **access log** (following `data-model.md` §3 and R-15). T007 and T030 therefore cannot fail when a not-sent outcome is missing from the change history. Two approved sources conflict (A4 rule 4), and nothing in `checklists/` records a person accepting the departure. Approving as it stands builds the weaker reading without a decision. Fix: a person records one of two decisions before approving. Either the access log meets FR-023 for not-sent outcomes (note it for OI-F035-08 and the next spec edit, and add the decision to the DEC table at the head of `tasks.md`), or a G3 change request puts not-sent outcomes in the change history and T030, T057 and T060 follow it.

## Worth fixing
- DEC-F035-04 / T004 / analysis G1: the product owner's acceptance of CR-F035-06 must be in the G4 record, and G3 recorded no condition. The tasks handle it correctly (T004 stops with a G01 note; T042, T061 and T065 wait). It is a decision for the approver, not a defect in the tasks, but the approver must record it or the UI half of US1, US3 and US4 stops. Make it a G4 condition.
- T046 and T058 (analysis G2): T049 and T061 build Follow and Mention on **feed items**, but no test uses them there. Story 2 sc. 7 makes the feed item the only way to follow an issue until F-022 exists. Fix: add to T046 following from a feed item and seeing the record in the Following list. Add to T058 opening the picker from a feed item.
- T036 (analysis G4): FR-017 says the header's notifications control stays absent. No test checks that. Fix: add the check to T036.
- T021, T035 (analysis G3): `actorName` is stored, but no key case shows an item whose author has since left. Fix: add a leaver-author `FEED-1-*` case to T021 and its check to T035.
- Line 16, DEC-F035-05 row (analysis I2): "T036 to T038" should read "T017, T018, T034, T037, T038". T036 is the browser feed test.
- Analysis C2: DEC-F035-05 (writer identity of `activity`) is assumed as option (a). If the security lead picks (b) or (c), T009, T018, T034, T037 and T038 change. A person should confirm it before T009 starts. The tasks already say to stop.
- T025 and the "Dependencies" section: T025 to T030 are written as failing tests and stay red until T070. The rule that a task in that span runs only the suites it names is clear, but T055 and T070 are the only points where these tests are shown passing. Check that the implementer records each expected-red run in `implementation-notes.md`, as the test-first rule requires.
- E05 check 7 (sandbox): T006 and T007 say the files also run in sandbox mode "when a person sets it", and T075 lists the commands. That is sound. T075 could also name the UST sandbox as the target, so the hand-off is not left open.
- `analysis.md` has no single "current critical count" line outside the metrics. It does give "Critical Issues Count: 0" once, which is consistent. It does not list C1 and I1 as blocking. This review treats them as blocking (P10 gap and an unrecorded conflict). The approver should read this review, not the analysis severities alone.

## Assumed defaults for the approver
| Item | Default built | Status |
|---|---|---|
| DEC-F035-05 | `activity` entry written as the user (option a) | `(assumed - pending review)`, not contradicting a source |
| DEC-F035-01 to -03, -06 to -09 | The recommended option of each | `(assumed - pending review)` |
| DEC-F035-11 / OI-F035-11 | One mention notice per colleague per record per Canberra day; entry sets of 2 to 60 | Decided 10 Dec 2026 (DLG-001); tasks follow it |
| OI-F035-01 | Restrictive interim: the author sees names and dates of "Noted by" | Assumed; no count, score or rank is built |

## Checked and found sound
- Every task carries requirement or source IDs, files and a test. Traceability script passed. The 45 requirements each have a test task and a build task, except as the "Not covered" paragraph names (NFR-PERF-01, NFR-PRV-01, NFR-PRV-05, the 95% measure and mention delivery). Each has a named carrier (F-036, F-032, WVR-PERF-01), and T080 lists them.
- Test-first ordering holds for the pack, access rules, words, window and ids, record set, writers, noted views and every story. Each build task names its failing-test task. T020 includes a failing-first check on an emptied key part. T077 and T078 are first shown failing on a planted call or control.
- Refusals and grants are both covered: T005 (every role, hub administrator included), T025 (401, 403, 413, 429 with `Retry-After`, claimed-role headers), T026 to T028, T050 to T052. Faults: T006 and T029 cover all five fault modes. Change history: T007 and T030.
- Tests use the answer key and the pack. They state that no value is typed in, that a test with 0 cases fails, and that the key is not imported by `services/`, `mocks/` or `apps/` (T020). The synthetic data is cast people, simulation domains and canaries only, so no real data appears.
- No task writes a human-owned file. The notes say `governance/`, `.github/`, `prompts/` and `AGENTS.md` are untouched. `tasks.md` changes are ticks only, with notes in `implementation-notes.md`. `design/design-system.md` and `docs/` are not in the human-owned list. No CI workflow is needed. Commands are right (feature number `035` in the traceability script, task numbers in the parallel table match the list).
- Cross-feature changes go through the six CRs. The P21 design-system dependency is gated at T004. WVR-PERF-01 and WVR-E2E-01 are applied: quick loads only, full browser suites once in the G5 round, and the 95% measure recorded as deferred, never passed. T076 includes a planted 10-second delay that must fail.
- Non-assertion tests are avoided: tasks state observable results (reply, refusal, word on a screen, byte-identical 404 body, no count, no paging gap).
- G3 stale files: T001 may change `contracts/` and T081 updates plan documents. Both are named as told-to-update, so G3 STALE for them is expected at G5.
