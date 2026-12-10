# Independent review: tasks gate

Pass: 2. Earlier review (pass 1) read first. I re-read `tasks.md` as it now stands, `analysis.md`, `review/tasks-feedback-1.md`, and the contract, data-model and plan lines named below. G3 was relied on as a valid record (pass 1 **Observed** GATE CHECK PASSED); I did not run the G4 check.

Blocking findings: 0

## Blocking
None.

## Earlier findings (pass 1)
| # | Finding | Status | Where it is now |
|---|---|---|---|
| B1 | 401, claimed role (T-14), 413, backend 429 with `Retry-After` untested | Fixed | T027 sub-bullet, `relationship-request-limits.test.ts`, with fail wording; run by T084 |
| B2 | `AttentionReason` not `oneOf` per kind | Fixed | T001 (a): three invalid reasons must fail validation, test first |
| B3 | Same `Idempotency-Key`, different body | Fixed | T001 (b) 409 in contract; T042 case; T044 keeps a body hash. The task states that F-006 BE-13 does not cover it |
| B4 | No door → logged fields → count table | Fixed | T031 table for every derived door; asserted by the test |
| B5 | Home missing from TS-33 and no log statement | Fixed | T090 (Home with row, row counted once); T079 and `relationship-home-log.test.ts`; T084 runs it |
| W1–W12 | T075→T076, T019→T020, OI-F025-04 closed by G3, qualified ids, archived and heat-cell overflow tests, FR-026 backend part, CR-F025-03 named, T022 schema, T027/T084 alignment, Year 8 check, threat-model pointer | All fixed | decisions table, T004, T012, T022, T023, T027, T055, T061, T062, T072, T078, T094, answer-key minimum table. A search found no unqualified `FR-029`, `FR-041`, `FR-055`, `BI-017`, `BRU-010` or `BRU-014` left |

## Worth fixing
- `analysis.md` line 1 still says **Blocked**, the Findings table still lists C1 to C3 as CRITICAL, Metrics still says "3 critical", and line 128 says "Critical Issues Count: 0 … not run in this session". The Sources table still holds the old `tasks.md` hash `b80584d6fa36`. The feedback asked for analyze to be re-run; it was hand-edited. `author-self-check.md` requires one current critical count in one place. Fix: re-run `/speckit-analyze` so the header, count and hash are current. The approver should not read the hand-written resolution as a fresh analysis.
- T001 (b) adds a 409 for the same key with a different body. `data-model.md` §5, T012/T013 (the refusal-reason-to-problem map) and the web message table (T043, T046) have no reason, problem kind or UI-06 message for it, and T012's list of reasons is unchanged. A caller would get a 409 with no tested wording. Fix: name the reason (for example `idempotency_key_reused`) in T012, T013 and T043, and note it in `implementation-notes.md` as a data-model addition.
- T027's sub-bullet is "ticked with" T027, but its 413 and 429 checks cannot pass until T037 and T044 and are expected failures until T084. T084 lists `relationship-request-limits.test.ts`, so nothing is lost; just make sure the implementer records these as expected failures rather than ticking T027 early.

## Checked and found sound
- Every FR, NFR and SC key has a test task and a build task (Coverage table, 97 tasks, T001 to T097 contiguous). Test tasks come before their build tasks. T001 is first and T020 runs before every generator task.
- Tests assert what a caller observes, take expected values from the answer key, and fail at 0 expectations. Doors go through `startSystem()`.
- Grants and refusals are both tested (E05 check 4). All five fault modes are covered for the store (T006) and every door (T032). The sandbox run is listed for a person (T089).
- No task writes under `governance/`, `.github/`, `prompts/` or `AGENTS.md`. Synthetic data only. The WVR-E2E-01 and WVR-PERF-01 handling is stated.
- T055 edits two F-014 tests under CR-F025-03 and makes them stricter, so it is not a weakening (E05 check 2).

## Assumed defaults for the approver
| Item | Default |
|---|---|
| OI-F025-01 (Q2, Q3 / D12) | Restrictive interims: no score is shown, and opinion views are for column-profile holders only. |
| OI-F025-02, -03 | A person runs the sandbox hand-off (T089). Nothing is recorded as confirmed. |
| DEC-F025-11 | Pack version is the next free minor version. |
| Different body under the same key | 409 (T001 b, T042, T044); the person confirms it by approving G4. |
