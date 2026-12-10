# Independent review: tasks gate

Pass: 1

Blocking findings: 2

Relied on: G3 record (`check_gate.py --feature 015 --gate G3` → GATE CHECK PASSED, Observed). G4 not checked (gate under review).

## Blocking
- `tasks.md` "Rules that apply to every task" (L55-59) and T014, T022, T029, T031, T032 (TS-16), T036; `analysis.md` C1: Constitution 1.6.0 P10 (`.specify/memory/constitution.md` L165-167) says a test that checks seeded records takes its expected results from the answer key and "counts the answer-key cases it ran and fails when that count is zero". Observed: `tasks.md` holds no count-and-fail-on-zero rule. T036 ("every pack draft meeting the rules confirms"), T031 (S1 to S4 from `data-model.md` §2) and T014 (roles offered from the rule) take expected results from rules, not the key. FR-019 already puts those results in the key. The analysis report marks this CRITICAL and "Blocked", and the tasks were not changed after it. Fix: add the P10 sentence to the shared rules. In each seeded-record test task, name the key cases it reads and add "counts the key cases it ran and fails when the count is 0". Rewrite T036 so each draft's outcome and message equal its key entry. Make T031 and T014 read S1 to S4 and the roles offered from the key. Then re-run analyze so the critical count is 0.
- `tasks.md` T009 (and FR-020, `analysis.md` F1): the test asserts "at most 157 interactions" and "seed counts equal the pack's" without saying which set each count covers. `research.md` R-14 counts only the pack's 150 reconcile items. The seed also holds the F-014 and F-016 rows (about 198 in total, per the analysis). Read one way the test cannot pass, read the other way the cap is always true. A person must decide what FR-020's 157 means if it was meant to cover the whole seed. Fix: T009 names the counted sets (pack items 150 + 7 = 157 under the 5% band; seed = pack items plus the named seed rows). If FR-020 meant the whole seed, raise G02 with the product owner; do not choose.

## Worth fixing
- `tasks.md` T014, T022, T027, T029 (analysis I2): trace IDs of other features (F-016 FR-035, F-014 FR-026, F-023 FR-031, F-006 FR-027/029, FS 12 FR-55) have no prefix, and BRU is written `BRU-009` against the spec's `BRU-09`. Prefix them.
- Dependencies, Phase 4 (I3): "T017 and T018 need T008" is wrong. T008 is used by T020, T033 and T034.
- Task line format (I4): `[P]` is defined as "no dependency on an incomplete task", but T031, T032 and T036 are `[P]` and wait for T008, T011 and T033.
- Phase 5 checkpoint (I5): T023 includes the "AI suggested" mark and "Confirm", which arrive in T035. Say the lens states pass at Phase 5 and the suggestion states at T035.
- Missing tests (G1, G2): a role renamed while chosen (T015 or T014), and AI settings switched Off and then On again so the suggestion shows again (T031).
- Reading level and date format (G3): T020 or T046 should say how NFR-002's Year 8 level is checked and whether any date is shown.
- Plan L105 and L223-226 say architecture §16. T045 correctly uses §23. Note the plan reference at G5.
- T010's key is written in Phase 3 after T009. That order is correct (the key first, then the items). T005 and T006 are described as both "mock first" and "connector, same files as T007". This is readable but fragile if the work is split.

## Checked and found sound
- Each FR-001 to FR-022 and NFR-001 to NFR-003 has a build task and a test task. The traceability script passes (Observed, analysis report).
- Test tasks come before build tasks in each story (T013-15 → T016, T022/T023/T026 → T024-T027, T029 → T030, T031/T032 → T033-35, T036 → T037, T038 → T039). Each says what a caller observes.
- Grant and refusal are both covered for access rules (T003, T029, T032 TS-16, T036). Connector work has the five fault modes, the data class filter and request identifier tests (T003, T038).
- No task writes a human-owned file. No new package, service or live connector is introduced. Synthetic data only.
- Sandbox-only parts are handed to a person (T044). Results on the mock are labelled early warning only (T041).
- The G3 notes W1 to W4 are each applied (table at the top of `tasks.md`).
- Per WVR-PERF-01, no long speed run is required; T043 states this.

## Assumed defaults for the approver
None are listed in the tasks. The 157 reading (second blocking finding) needs a decision, not an assumption.
