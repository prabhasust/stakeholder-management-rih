# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Relied on: G3 record (`check_gate.py --feature F-029 --gate G3 --no-chain` printed GATE CHECK PASSED, WVR-001 note, Observed). G4 not checked (gate under review). Review prompt: E05 plus `prompts/author-self-check.md` "Tasks and analyze". I read the revised `tasks.md` (37 tasks, counted Observed), `analysis.md` and `review/tasks-feedback-1.md` in full. No tests exist at this stage and none were run. The five carried reviews exist under `governance/packs/029-assistant-interface-for-other/reviews/` and each verdict line reads "Ready for human decision" with 0 critical (0 high where stated).

## Earlier findings (pass 1)
| Finding | Status | Where |
|---|---|---|
| B1 SC-001 20 x 4 sweep; `T-C18-REFUSE` and `T-C18-FLT` unread | Fixed | T021 `sc001-sweep.test.ts` expects 80 and fails at zero or short; T015 and T022 read `T-C18-REFUSE`; T029 reads `T-C18-FLT`; T009 names the reader of every key |
| B2 P10 count-and-fail-at-zero | Fixed | Prerequisite 7; stated in T015, T021 (T-ASK-01, T-ASK-04, sweep), T022 (T-AUTH-02, T-CLS-02, REFUSE), T024 (T-LEAK-01 to 04, T-INJ), T027 (T-WRITE-01), T029 |
| B3 test-first for tests that pass at first run | Fixed for the named tests | Exception paragraph, T024, T027, T029 list T-WRITE-01, T-OUT-01, T-FLT-01, T-FLT-02 and the satisfied parts of T-LOG-01/02, each with a named mutation. See worth-fixing item 1 for two tests still unlisted |
| B4 carried reviews E04, E07, E09, E12, E14 | Fixed | Prerequisite 6 records the decision; findings marked "tasks now" are applied (spot-checked: E09-29-01 to -04 and -06 in T024, T031, T032, T035; E12-29-01, -02, -03, -05, -08 in T012, T029, T036, T032; E04-29-01, -02, -04, -05 in T022, T033; E07-29-01 to -03 in T002, T014, T034; E14 in T022, T032, T035) |
| M1 to M3, M5 to M7 | Fixed | T015, T020, T033; T032; T026; T027; T029; T035 |
| M4 | Fixed | T029 takes one outcome per fault mode from `T-C18-FLT` |
| L1, L3, L6 | Fixed | line 26 (A-02); T005 names CR-F029-03; Sources table has the constitution and `G3.yaml` |
| L2, L4, L5 | Accepted as explained | `F019-FR-031/033` and `SYN-EXT-05` stay because the traceability script needs them; L4 is carried in T035 for the next plan edit |

No new blocking item found in what the fixes changed.

## Blocking
None.

## Worth fixing
1. tasks.md T029, T015, line 16 (B3 follow-through): two further sub-tests will also pass at their first run and are not named as regression guards. T-LOG-03 (no question or answer text kept) passes once T023 exists, since F-019's route stores none. T-LOG-04 (no `repeated_denials` for `ask_in_hub`) passes once T006 is in. In T015, T-AUTH-08 (health routes "answer as today") and probably T-FLT-03 (the per-address limit already exists) have the same property. T029's "what actually fails at the first run is what is recorded" keeps the evidence honest, so this is not blocking. Fix: name them in the line-16 list with a mutation each, or state that only the sub-tests that actually failed are logged.
2. analysis.md, Run 2 versus the body: the findings table, coverage summary (SC-001 and SC-004 "Partial", FR-020 "H1"), Metrics (HIGH 4, ambiguity 1), "Next actions" and the Sources-table hash of `tasks.md` (`a2ad6ae99ea7`; the file now hashes `3db27016c03e`) still describe Run 1. The single critical count of 0 is consistent. Fix: refresh those sections and the hash, or mark them "Run 1, historical".
3. tasks.md T035: `git diff --stat main -- governance …` assumes the base branch is `main`. Use the base the run was started from (`$SDD_BASE_REF`), as T014 and T034 do with `<base>`.
4. tasks.md T031/T032: owners for the three Copilot settings are marked PROPOSAL (tech lead, compliance owner). The approver confirms them at G4; they are not decided yet.

## Checked and found sound
- Every FR-001 to FR-030 and NFR-001 to NFR-004 maps to a task and a test; the coverage table matches the task bodies (FR-020 now lists the sweep, REFUSE and FLT readers; FR-022 lists T-HAND-01 to 06). Analysis reports `check_traceability.py --feature 029 --stage tasks` PASSED; I did not re-run it.
- Tests come before code in every phase. The one red-until-later step (T012's non-simulated T-MOCK-01 step, closed by T023) is stated in both T012 and T014.
- Access rules have grant and refusal tests (T015, T022, T024). The five fault types, breaker-open, assistant-401 and the request id are covered (T021, T029). Test data is generator-only and synthetic; test values follow the feedback's fake-value rule.
- No task writes a human-owned file; T034 and T035 hand-offs go to `implementation-notes.md`; Spectral and gitleaks are not installed by any task. No CI workflow is needed.
- 37 tasks, within DEC-F029-12's limit of 40. `spec.md` (`0e69d7cda069`), `plan.md` (`0e94880c5321`) and `review/tasks-feedback-1.md` (`b837f8d4ee87`) match the tasks Sources table. G3 passes.
- Sandbox hand-off is listed (T031, T032) with simulated results labelled early warning; real timing is stated as not run under WVR-PERF-01.
- The tasks make no claim that the E09 here stands for the MS-29 review.

## Assumed defaults for the approver
| Default | Where |
|---|---|
| Owners for no web search (tech lead), cross-region setting off and no training on client data (compliance owner) | T031 (PROPOSAL, confirmed at G4) |
| Interim audit sizing at 50 read entries per question until T-NAME-04 fixes the number (OI-F029-AUDIT-SIZING) | T032 |
| No sandbox run with real Copilot until the cost owner answers C-2 (OI-F029-COPILOT-LICENCE) | T032 |
