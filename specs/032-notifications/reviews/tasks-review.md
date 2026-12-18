# Independent review: tasks gate

Pass: 2

Blocking findings: 1

Reviewed `tasks.md` and `analysis.md` as revised after `review/tasks-feedback-1.md`, against the Pass 1 review, E05 and `prompts/author-self-check.md`. **Observed**: `check_gate.py --feature 032 --gate G3` printed GATE CHECK PASSED; `check_traceability.py --feature 032 --stage tasks` printed TRACEABILITY PASSED. The G4 check was not run (it is the gate under review).

## Earlier findings (Pass 1)
| # | Finding | Status |
|---|---|---|
| B1 | P21 seven states, started system, light theme (T074, T085, T-PIC-01) | **Fixed.** T074 and T085 list all seven states, `npm run start:local`, light theme. T124 brings T-PIC-01 into line. |
| B2 | T055/T056 could not pass by T064 | **Fixed.** Each is split. Phase 5 parts are recorded in T064. Closing parts are separate files, run in T126 after T108. No hand wiring. |
| B3 | Job tests while OI-F032-SVC-OUTBOX is open | **Fixed as ruled.** All ten named tasks carry the expected-blocked line. The hand-offs list them. The catalogue line is still absent (`integration-catalogue.yaml` has no notification-delivery use for SYS-006). That is a person's step before G4, stated in the hand-offs. |
| B4 | `plan.md:476` "Five doors" | **Fixed as ruled.** T122 changes it. `plan.md:476` still reads "Five doors" now, as the ruling intends. |
| B5 | CR-F032-03: F-021 TS-15/TS-16 and `readReminderConsulted` | **Partly fixed.** T127, T099 and T100 now exist and name `connectors/record-store/` and RS-23. The answer key that supplies the expectations is not changed by any task (new finding below). |
| W1-W9 | Time zone, probe registration, BRU ids, `[P]` on T112, tags, T084/T114 paths, T097 coverage row, sandbox marking, analysis count | **Fixed.** Time zone is T096/T123. Probe registration is only in T106 (T044 holds none). IDs, tags and the T097 coverage row are correct. T125 marks sandbox tests. `analysis.md` count lines match its table (0 critical). T084 stays "to be found", disclosed. |

## Blocking
- `tasks.md:231` (T127), `:232` (T099); `data/synthetic/commitment-answer-key.ts:253`: T127 says F-021's TS-15 expectations "gain consulted recipients" and that "the answer key supplies the expected values". The key builds recipients as `[one.ownerId, ...(kind === "overdue" ? one.informedIds : [])]` and has no consulted users. No task edits `data/synthetic/commitment-answer-key.ts` or re-derives the pack. As written, the failing run T127 must record cannot be produced from the key, and the tester has two bad options: hand-write expected values into F-021's tests, or leave them unchanged and have T099 pass vacuously. Either breaks "expected results come from the answer key" (tasks.md line 14). Fix: add to T127 (or a new task before it) the edit that adds `consultedIds` for overdue steps, filtered by `sees`, to `commitment-answer-key.ts`, then `npm run generate` and `npm run validate`. Say that F-021's existing expectations are unchanged by it. Consulted users must also be seen by the key only after the key rule is decided by OI-F032-CONSULTED, so note that dependency.

## Worth fixing
- `tasks.md:285` and `analysis.md` lines 31, 35, 71: the list now has 127 tasks, over MAX_TASKS 40. This is disclosed and held for the owner; the approver decides at the gate.
- `tasks.md:250` (T126) sits in Phase 12 under US7 with an out-of-sequence number, after T108. The dependencies section says so; it is only hard to find when reading by phase.
- `tasks.md:231` (T127) is out of number order (after T098) and also uses `[P]` with files that F-021's own tasks own. This is fine if no other feature edits those files at the same time. Say so in `implementation-notes.md`.
- `tasks.md:232` (T099) changes F-021's merged contract and code. The G5 pack lists `commitment-reminders.md`, but not `packages/commitment-rules/due-reminders.ts` as an F-021 artefact amended by F-032. Add it to the stale-approval list in the hand-offs.
- T126 depends on the SYS-006 line for the per-kind test. This is already covered by the expected-blocked rule. The approver should know G5 evidence for FR-007, NFR-001 and NFR-PERF-08 cannot be Observed until the line is merged.
- T084 and T125 paths stay open ("to be found" and the sandbox marks). Accepted as disclosed.

## Checked and found sound
- Every test task comes before its build task, and each states an observable result. Failing runs are recorded first (E05 check 1).
- Refusals and grants are both tested: T017, T054, T072, T103 to T105 (check 4).
- Unhappy paths: fault modes (T050), hold-aside and outcome-unknown (T053), race (T054), store outage 503 (T072), refused live mode and non-Australian location (T065, T067) (check 3).
- Connector tests cover the five fault types (T050), the data-class filter (T065), and the request id (T065) (check 5).
- Seeded-data tests take expected results from the answer key and fail at a count of 0 (T030, T046). Synthetic data only, safety scan in T029 (checks 5, 6). T127 and T096 use no credential-like values.
- Sandbox-run tests are named in T070 and marked by T125 (check 7).
- No task writes a human-owned file. T115 correctly writes none. Catalogue and register changes are handed off.
- No test is skipped or deleted. Expected-blocked tests are named and never counted as passing.
- Coverage table covers 47 FRs and 5 NFRs, FS-COM-02 row says "Covered (blocked until OI-F032-CONSULTED closes)". Commands and the feature number `032` are correct.
- Plan documents changed by tasks (plan.md, data-model.md, test-strategy.md, F-023 and F-021 contracts, nfr-verification-plan.md) are listed for G5 re-approval; the approved G3 documents are unchanged at this gate (**Observed**: git status shows only `tasks.md`, `analysis.md` and the feedback file changed).

## Assumed defaults for the approver
No question is answered with an `(assumed - pending review)` default in `tasks.md`. The interim G3 choices (DEC-F032-09, DEC-F032-11, OI-F032-RACE, DEC-F032-13) are carried unchanged.
