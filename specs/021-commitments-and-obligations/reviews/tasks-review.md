# Independent review: tasks gate

Pass: 3

Blocking findings: 0

Reviewed: `tasks.md` (103 tasks), `analysis.md`, the G4 pack and `review/tasks-feedback-2.md`, against `E05-test-adequacy-review.prompt.md` and the tasks and analyze items of `prompts/author-self-check.md`. I relied on the G3 record and did not run the G4 check. I read the files; I ran no tests (none exist yet at this stage).

## Earlier findings (pass 2)
| Earlier finding | Status |
|---|---|
| Blocking: T053 must come before T052 | Fixed. T053 (line 123) precedes T052 (line 124) and says it is written and seen to fail before T052. Its unreadable-schedule alert part stays failing until T052 lands. T052's "Test:" names T053 including its alert part. The dependencies section (line 202) says the same. |
| T085 cannot go green at T106 | Fixed. T085 (line 172) now sits after the last door task (T077) and before T106, so it fails first and goes green when T106 builds the wrapper and puts the four door files through it. Dependencies line 203 and line 199 agree. |
| analysis.md critical count stated twice | Fixed. Line 1 points to Metrics; the count is only at line 52 (0). |
| G4 pack opening line and count | Fixed. Pack line 5 and line 41 say "Ready for review" and 0, matching `analysis.md`. |
| Coverage table: T108 in FR-029 | Fixed (line 247). |
| Stale DEC-F021-01 and TS-18 wording | Fixed as asked. `plan.md` and `test-strategy.md` are not edited. Line 204 is a note for the implementer saying the catalogue governs. |
| WVR-PERF-01 date (9 Dec vs run date 8 Dec) | Not changed. This is a human-owned file and the person should check it. It does not change what is built. |
| T053/T049 to T052 sandbox-only parts | Unchanged and acceptable. They go to T090. |

## Blocking
- None.

## Worth fixing
- `tasks.md` T085 says the alert part depends on the job "built in T052". That is correct now, since T052 is Phase 10 and T085 is later. No change needed. I mention it only so the implementer keeps the order.
- WVR-PERF-01 approval date (see above): a person should confirm it.

## Checked and found sound
- Test-first order holds for every pair I re-checked: T053 before T052, T085 before T106, T108 after T005 and before T006 to T008, T033 before T032, T063 before T098, T099 before T065.
- Every FR and NFR still has a task. The count is 103, which matches the header and `analysis.md`. T100 to T105 are stated as unused.
- No task writes a human-owned file. The catalogue is read and never edited (T004).
- The changes in this round touched only `tasks.md`, `analysis.md`, the G4 pack and its copy. I found no new defects in them.
- Refusals are tested beside grants, and CON-08 data class filter and request id tests exist for the three new tables (T108). Test data is synthetic. Sandbox-only checks are handed to a person (T090).

## Assumed defaults for the approver
| Default | Source |
|---|---|
| `notRemindedCount` stays as an answer-level count holding no commitment data | Owner decision, tasks feedback 1 (M1) |
| 95th percentile speed measures of NFR-001 and SC-008 are left to the end-to-end pass | WVR-PERF-01 (approved record) |
| The catalogue SYS-006 text governs over the stale wording in `plan.md` and `test-strategy.md` | Tasks feedback 2, item 6 |
