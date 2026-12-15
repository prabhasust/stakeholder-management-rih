# Independent review: tasks gate

Pass: 1

Blocking findings: 0

Reviewed `tasks.md` (hash `43b6b5659ed7`, same as the analysis report cites) and `analysis.md` against `spec.md`, `test-strategy.md`, E05 and `prompts/author-self-check.md`. **Observed**: `check_gate.py --feature 030 --gate G3` printed `GATE CHECK PASSED` (WVR-001); I relied on that record and did not run G4. I ran no tests, since this is a tasks gate.

## Blocking
None.

## Worth fixing
- tasks.md T034 and the "Tests" paragraph (L15): T-SPEED-01 and T-OFF-01 are written after their code and recorded as "regression guard" with a mutation. Constitution P10 (as quoted in analysis P1) says to report this as a P10 gap for the code gate. Both could be failing tests in T012, because the generate route does not exist before T013. Fix: move them into T012 as failing tests, or have T034 and T040 record them as "P10 gap" for G5. This agrees with analysis P1.
- tasks.md T021 (T-REV-01) and T030 (T-UI-07): the direct-call refusal for Mark reviewed and Export is tested for Satoshi only. Spec Story 5 scenario 7 (spec L171) names "an Executive or an Approver", and no seeded Approver is in the five test users. E05 check 4 (grant and refusal for each access rule) is therefore only partly met for Approver. Fix: T001 names a seeded Approver, or records that Approver shares Satoshi's rule with evidence. Then add the user to T021 and T030. This agrees with analysis U2.
- tasks.md T009, T021 (T-EXP-03): the FR-030 Engager export minimum is met by Fiona, who also holds `relationship_owner`. Asha is only ever refused. The Engager own-record rule (Story 5 scenario 6(b)) is never exercised, and the preamble says it is not met. Fix: T009 and T035 should say the minimum is met through Fiona's owner right, so G5 does not read it as Engager coverage. This agrees with analysis U3.
- tasks.md preamble item 1 and T013 (T-GATE-01): while the block holds, every user with the create right is told `ai-unavailable` and "try again later". Retrying cannot help, which conflicts with the "what to do next" requirement of FR-032 and NFR-UX-10. Fix: the approver accepts the wording at G4, or names one (DEC-F030-16).
- tasks.md T012 and T021: each holds about 20 test IDs across 4 to 5 files in one commit, which is hard to review. Fix: split by file at implement and note it in `implementation-notes.md`. The 40-task cap is a count of task numbers, so the split should be recorded as sub-commits of the same task.
- tasks.md T031 (T-UI-06): no browser test follows **Open source** to the record page, though SC-002 says 100% of sources whose page exists open it. This agrees with analysis U4. Fix: add the navigation check.
- tasks.md T018 to T020 and T-GATE-01: the task list is consistent with the G3 notes. Nothing in the block can be tested until a person decides, so AI-path code and its tests reach G5 untested. G5 needs the status `partial`, which T040 already requires. No change is needed.
- analysis.md: the counts agree (CRITICAL 0 twice; HIGH 4, MEDIUM 3, LOW 5; 40 tasks). The ID-format drift (`BRU-003` against `BRU-03`, and `BRU-013` which the spec does not cite) is a documentation item only, as T2 says.

## Assumed or ruled defaults for the approver
| Item | Where | What approval at G4 confirms |
|---|---|---|
| AI lines blocked and an interim gate built (OI-F030-DEC03) | preamble 1, T013, T018 to T020 | FR-010, FR-012, AI parts of FR-016 and FR-024, Story 3 scenarios 2 to 6 and Story 4 scenarios 5, 7 and 12 are not met until the owner decides. The block comes from the G3 coordinator ruling, not from this run. |
| Pack caps are interim (DEC-F030-19, open) | preamble 2, T007, T008, `BRF-LONG-01` | The cut result is tested although the spec edge case says every line is shown and exported. The cut is said in words on the page and in the file. |
| Engager export rule is G02-B's interim | T021, T023 | Story 5 scenario 6(b) is not met. |
| The G3 notes override plan.md L26 to 29 | analysis I1 | The tasks follow the approved record. |

## Checked and found sound
- Every FR, NFR and SC id has a build task and a test task. The Coverage table, analysis and the traceability script (as reported) agree. Blocked parts are marked as blocked rather than shown as covered.
- Test-first order holds in every phase: T003 before T004, T005 before T006, T007 before T008, T009 before T010 and T011, T012 before T013 and T014, T015 before T016 and T017, T021 before T022 and T023, T024 before T025, T026 before T027, T028 before T029, and T030 and T031 before T032 and T033. Each test task says what the caller sees (status, refusal, log count, file text, element). Expected values come from the answer key and every seeded check counts its cases and fails on zero.
- Unhappy paths are covered: seal tamper, expiry, other user and over-size; 413 on all four limits; the five assistant fault modes; throttle, `bad_data` and breaker; log writer down; AI off; calendar off, opt-out and unverified match; hidden subject giving 404; and export refusal with the fixed message.
- Access rules have grant and refusal tests: T-FENCE-01 to 04, T-EXP-03, T-MEET-02 and 03, and T-FENCE-05 with the probe doors.
- Connector work (E05 check 5): T015 covers contract tests, the five fault types, the data-class filter, the service-identity refusal and the single call for 50 invitees. T-TRACE-01 in T012 and T026 covers the request identifier. E12-5 is T004 and E12-6 is T039, both before or beside the code they touch.
- Synthetic data only: all data comes from the generator (FR-029), with invented people and no real domains. T-PACK-04 screens names.
- Sandbox work is listed for a person (T035, T-HAND-01 to 05). The injection-trap test is marked early warning only.
- No task writes a human-owned file. `tasks.md` is ticked only. Hand-offs for the Spectral lint, `gitleaks` and E04, E07 and E14 go in `implementation-notes.md`. No new package or CI workflow, and `package-lock.json` is checked unchanged.
- Closing tasks (T036, T037, T040) record results as Observed or `not run` and keep blocked tasks unticked.
