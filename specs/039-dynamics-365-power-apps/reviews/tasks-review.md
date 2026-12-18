# Independent review: tasks gate

Pass: 1

Blocking findings: 1

Scope: `tasks.md` and `analysis.md` against `spec.md`, `plan.md`, `test-strategy.md`, using E05 and the tasks items of `prompts/author-self-check.md`. Gates before G4: **Observed** `check_gate.py --feature 039 --gate G3` printed `GATE CHECK PASSED` (WVR-001 note). I did not run the G4 check. I did not run tests (read-only review; `node_modules` not needed for the checks below).

## Blocking
- `tasks.md` T001 and T003 (confirms `analysis.md` H1): T001 says `npm test` must pass on the base and to stop with a G01 note if it fails. **Observed** in `tests/contract/served-contracts.test.ts` ("no OpenAPI file under specs/ is left unlisted") and `scripts/local-system/served-contracts.ts`: the guard fails on any `*.openapi.yaml` under `specs/` that is not listed, and the three F-039 files already sit under `specs/039-…/contracts/` and are not listed. T003 itself says the guard "is expected to fail on this branch" until T003 and T036. So the first task stops the run as written. If the implementer carries on, `npm test` stays red from T001 to T036, which clashes with AGENTS.md ("run all five before saying a task is done"). This leaves undecided something a person must decide (is a known red guard accepted, or is the order changed?). Fix: reword T001 so the base check names this one guard failure as the expected base result, recorded under "Hand-offs", and any other failure is the stop. Or do the T003 listing of the two vendor slices first and list `f039-bff.openapi.yaml` in `SERVED_CONTRACTS` earlier than T036. Add to T003 what "done" means for T004–T035 while the guard is red. The analysis report left this choice to the tech lead; it must be made before approval.

## Worth fixing
- `tasks.md` T021/T023 (analysis M2): the spec edge case "no readable sensitivity is treated as most restrictive" has a seed-check test (T014) but no run-time test of the mock. Add one case: an item with no sensitivity is visible only to its responsible person.
- `tasks.md` T032 (analysis M3): no test for "token expires mid-read gives `not signed in`, no retry under another identity". Add a case under the view, expiry on page 2, with a check that the mock gets no further call.
- `tasks.md` T035 (analysis M4): T-IT69-VIEW has no seeded user with zero visible records. Add that case with its expected value from the answer key (empty result, not an error that shows records exist).
- `tasks.md` T044 and `test-strategy.md` T-FLT-11 (analysis M6): the spec and FR-010 name the category `bad data`; tasks expect `400 bad_request`, which is not among the nine categories. Say in T047 or T052 that `bad_request` is the HTTP form of `bad_data` and test that mapping, or expect `bad_data`.
- `tasks.md` T035 (analysis M5): T-RID-01 uses a test client for the "web app" in Story 5 sc. 5. Accept that at G4 or record it in `test-strategy.md` at implement.
- `tasks.md` T049 (analysis L1): state the token per door. Dynamics routes refuse a `power-app` token (DEC-F039-13), so the probe should use `web-app` there. Otherwise the four Dynamics doors only ever show refusals and the probe proves little.
- Tests-first is weak in a few tasks, where one task holds both the test and the code or has no code to fail against: T049 ("failing then passing"), T054 ("failing then passing"), T051 (offline suite; cannot fail first without a named mutation). Name a mutation for each, as T002, T011 and T029 do, so P10 evidence exists. The regression guards (analysis L5) should be listed for G5 in `implementation-notes.md`.
- `tasks.md` T060/T064 (analysis L2): add the hand-off of the left-out behaviour lists to the SIM owner (SIM §13).
- `analysis.md` is internally consistent: one critical count (0), shown in two places with the same value. It says "G4 may be approved" while H1 is rated HIGH and would stop the run. State in the report that H1 needs a decision first.

## Checked and found sound
- Coverage: every FR-001 to FR-035 and SC-001 to SC-008 maps to a build task and a test task (**Observed** in the tasks coverage table; analysis traceability run reported pass). NFR-INT-11 is a review item and NFR-INT-12 out of scope, as the spec says.
- All 70 test ids in `test-strategy.md` appear in `tasks.md` (**Observed** by reading both; the T-FLT, T-SEED, T-MCK and T-SBX ranges are named in tasks).
- E05 check 1: acceptance scenarios have named tests that assert caller-visible values (503, counts of 30 of 30, mock request-log entries, canary phrases absent). Answer-key tests fail on 0 cases run.
- E05 checks 2 and 4: no test is skipped or deleted. Grant and refusal are both tested (T035 U1/U2 plants, T043 CALLER-01 to 07, T045 role refusals identical to web app).
- E05 check 5: contract tests (T021, T023), faults (T032, T038), data-class filter (T030, T037, T044) and request id (T032, T038, T045) exist per connector. CON-20 has only bad-data and duplicate faults by design (A-03, listed in the mock description).
- E05 check 6: synthetic data only. Seeds are built from the pack, with no new name (T017), and no real-looking token (T012, T029).
- E05 check 7: sandbox runs are handed to a person (T053; T-SBX-01 to 03). No connector goes `live`; `live` is refused (T031, T037, T044, T050).
- No task writes a human-owned file, edits `spec.md`, adds a package, or writes a CI workflow. Task order puts each test before its code, and each mock before its connector.
- Where tasks cite hashes for `spec.md`, `plan.md`, `test-strategy.md` and `data-model.md`, the analysis report **Observed** that they match.
- Assumed defaults to confirm by approving: tasks accept OI-01 open under DEC-F039-F042-FAIL-CLOSED (decision recorded; not a finding); Spectral lint `not run` (DEC-F039-17).

| Assumed default | Where |
|---|---|
| OI-01 stays open; build is fail-closed with a test-only catalogue view | tasks.md header, T-IT69 and -VIEW |
| Contract lint recorded as `not run` | T003, DEC-F039-17 |
| Pack version raised last, by a person's review of seeds | T061, DEC-F039-08 |
