# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Reviewed `tasks.md` (sha `73e7b3ac1c2e`, Observed) and `analysis.md` against E05 and the "Tasks and analyze" items in `prompts/author-self-check.md`. I relied on the G3 record (the pass-1 gate check passed; not re-run). The list still has 40 tasks (Observed by count), which is the G3 cap. No task writes a human-owned file.

## Earlier findings (pass 1)

| Finding | Status |
|---|---|
| Blocking 1: DEC-F016-09 / CR-F016-06 called approved; T007 changed F-017 | **Fixed.** Lines 35-40 and 76-78 say "Open, product owner, before G5" and that G3 covers DEC-F016-01 to -08 and -10 to -12. T007 builds only the `source_unavailable` default, makes no change to F-017, and tests that the calendar mock's call log stays empty. T028, T029 and T040 agree. |
| Blocking 2: no P7 kept-reply test | **Fixed.** T021 covers create, update and confirm, and T034 covers remove and restore. Each tests a repeat from (a) a different user and (b) the same user after losing the right. Each expects 403 or 404, no kept reply, an access-log entry and an unchanged store. Both say "seen to fail" first. TS-13 in `test-strategy.md` line 26 names the case. |
| T015 wiring reference | Fixed (T027). |
| T013 SC-008 proof | Fixed. The test registers the `commitment` kind itself, and `timeline-block-neutral.test.ts` is a static check. The git-diff check is gone. |
| Stop points, Q6 | Fixed in wording (option A is the broader reading). See the first item under Worth fixing. |
| FR-011 surface rows | Fixed (T008 adds the rows, T004 asserts them). |
| TS-02 "no extra route" | Fixed (T016 checks 12 operations and a 404 for an undeclared path). |
| Plan decisions DEC -01 to -08, -10 to -12 | Fixed in the `tasks.md` text. |
| Id spellings, T030 SC-008, per-row coverage | Fixed. No `BRU-0nn`, `BI-00n` or `NFR-023` remains. The Coverage table is per row. |
| `analysis.md` resolved table | Done, and its counts are consistent (0 critical, 13 findings, 11 resolved, 2 open LOW). |

## Blocking
None.

## Worth fixing
- T021 (Q6 option B test) and T008: T021 says the option B test sits "behind a single rule switch whose default is option A" and that "the switch is the grant-condition rule in CR-F016-02". No build task creates the switch. T008 and T004 do not mention it, and the test would be written in T021 before anything can turn it on. Fix: add the switch to T008's file list and to T004's test (default A gives the option A result, flipped gives the option B result). Say whether it is a code constant or a setting. A setting would be new scope and must not be one.
- `tasks.md` Sources used table: `test-strategy.md` is listed as `39f51d1c967f`, but the file is `a891dc698cd9` (Observed with shasum), the hash `analysis.md` uses. Fix: update the row.
- `analysis.md` "Next actions" (lines 132-141) still reads as if the HIGH findings are open ("the agent recommends that the three HIGH findings be settled at G4", "Would you like ... remediation text"). That contradicts the Resolved table above it. Fix: replace it with a line saying the HIGH findings were resolved in feedback 1.
- T007 test: the first line names a test file but does not say what the calendar-event case looks like in the answer key. The key from T011 should hold one calendar-event source case that expects `source_unavailable`. Fix: say so in T011 or T007.

## Assumed defaults for the approver

| Item | Default applied | Why it is not blocking |
|---|---|---|
| Q6 (option A, interim) | Built as option A, confirm before G5 | G3 record says interim. Option A is broader, but it is the G3 choice, not a weakened control. |
| DEC-F016-09 | A calendar-event source answers `source_unavailable` | Restrictive default, and it adds no scope. |

## Checked and found sound
- Tests come first throughout (T003-T005 before T006-T009, T010 before T011-T012, T013 before T014-T015, and so on). Each test task states an observable outcome.
- Every FR, NFR and SC has a task. The G3 notes' seven items are all present (T001, T002, T010, T012, T024, T028, T029).
- Refusals are tested beside grants (T004, T021, T024, T034), including the P7 repeat cases.
- Connector tasks (T003, T006) test the five fault modes and mock and connector shape agreement. The calendar connector work is carried to `review/carried-after-CR-F016-06.md`, not built.
- Synthetic data only, from the pack generator. The answer key is written before the items, and nothing under `services/` or `mocks/` may import it.
- The sandbox-only checks and the reading-level check RC-F016-RL are named for a person (T039). The CI step goes under `pipeline/proposed/`.
- The stale G3 documents the tasks update are listed (the `tasks.md` header and T040).
