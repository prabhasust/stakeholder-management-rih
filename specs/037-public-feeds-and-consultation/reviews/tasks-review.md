# Independent review: tasks gate

Blocking findings: 2

Pass: 1. Prompts followed: `E05-test-adequacy-review.prompt.md` and the "Tasks and analyze" list of `prompts/author-self-check.md`. **Observed** in this session: `check_gate.py --gate G3` passed, `check_gate.py --baseline` passed, `check_traceability.py --feature 037 --stage tasks` passed. No product test was run (nothing is built yet).

## Blocking

- **B1. `tasks.md` T027 (line 79) misses an existing test that T027 will break.** `tests/integration/local-start-simulation.test.ts` expects one ready part for every seed file. It maps a seed to `mock-SYS-…` unless the seed is in its `OUTLOOK_PART_FOR_SEED` table, which holds only `sys-002`, `sys-021` and `sys-009`. T027 removes the `mock-SYS-013` and `mock-SYS-023` parts, so this test fails for both seeds (**Inferred** from the test and `scripts/local-system/system-definition.ts:163-171, 366-378`). No task, CR-F037-04, the `test-strategy.md` table "Existing tests this feature changes" or `analysis.md` names the file. T027 names only the similarly named `local-start-simulation-failure.test.ts`, "only where ports are listed". The builder would have to edit an unapproved F-043 test or stop. Fix: add the file to T027, limited to two rows (`sys-013` → `public-feeds-mock`, `sys-023` → `consultation-portal-mock`) with every other assertion unchanged, and accept it under CR-F037-04 in the G4 record.
- **B2. A decision due before this gate is still open: OI-04.** `governance/approvals/037-public-feeds-and-consultation/G3.yaml` notes say "Answer it before G4: the catalogue owner and the compliance owner set its class." No F-037 entry for it is in `governance/decisions/DECISIONS.md`. `tasks.md` H2 and note 1 report it correctly. The build does not depend on the answer, because DEC-F037-16 keeps the restrictive handling. Fix: record the class of the receipt identifier, or have the G4 record move the condition to a named later gate with a reason.

## Worth fixing

Test-first order (constitution P10):

- `tasks.md` T032 (line 95) builds the 5,000 ms abort, the 1 MiB ceiling and the error-category mapping in Phase 5. Their tests (T047, T048) are written in Phase 9, so the oversize and timeout-abort behaviour exists before any test of it. T032's only named test, T029, checks none of these. The G4 pack says T069 is the one exception; it is not. Fix: write those cases before T032, or take the three behaviours out of T032 and build them in T051 and T052.
- `tasks.md` T069 (line 178): the offline test is written after the code it tests (also `analysis.md` T1). Fix: move it before T022.
- `tasks.md` T024 and T025: they come after the pack bump, when the started system refuses the identity seed until H1. Their "failing first" run may fail for that reason and prove nothing. H1's "When" column also leaves out T024 and T058, which start the system too. Fix: require the recorded failure to be the missing part or refusal, and list all start-path tasks in H1.
- `tasks.md` T035, T037 and T040: T-POS-03 includes "a page where every element is rejected → `no_progress`". Per-item rejection is built only in T052, so T035 cannot pass in full at the Phase 6 checkpoint. Fix: say that part passes from T052.

Missing or loose tests:

- No task tests that either connector turns a 401 into `unauthorised` or a 403 into `forbidden` (ports contract, refusal 6; FR-011). The mocks' refusals are tested by raw calls only, and T-SHR-01 asks only that a failure is some shared category. A connector that reported a 403 as `unavailable` and retried it would pass. Fix: add to T028 or T044 one case per port with a wrong-persona and an unknown credential, asserting the category and one request.
- The re-published consultation (`spec.md` Edge Cases; feeds mock specification, intake rules: same `itemId`, new `closesAt`) has no test in `tasks.md` or `test-strategy.md`. Fix: add it to T056.
- `tasks.md` T029, T040, T046: T029 does not say its data-class and request-identifier tests cover CON-16 and all three CON-15 reads. T040 requires them to pass only "for the directory read", and no later task names them again. SC-007 needs both tests for each connector. Fix: say "every operation of both ports" in T029, and name T029 in T043 and T046.
- Ports contract refusal 3: a position of another organisation, `seenAtSince` above 200 and a caller request identifier that is not a UUID v4 have no test. T035 covers only the future time, the missing organisation and the other feed. Fix: add the three cases to T035.
- T-CTR-01 (`test-strategy.md`) also requires that connector and mock load the same contract file (US4-2, SIM-CON-03) and that a `bad_data` reply fails the contract. T017 writes only a helper that validates replies, and no test task asserts either point. Fix: name both assertions in T018 or T021.
- T-SEED-02 (a seed of another pack version is refused) is in T018 for the feeds mock only. FR-025 says each mock. Fix: add it to T019.

Instructions and records:

- `tasks.md` T015 (line 56) says to "set the T002 version in `data/synthetic/config/pack.json` and `BASE_PACK_VERSION`". `BASE_PACK_VERSION` is the base version, and `PACK_VERSION` is its next minor (`tests/helpers/pack-version.ts`). Taken literally, the tests would expect one version above the pack. Fix: set `pack.json` to the new version and `BASE_PACK_VERSION` to the base version (2.11.0 today).
- `analysis.md` does not report B1 or the T032 ordering, gives the critical count twice (lines 5 and 103; the self-check asks for one place), and the G4 pack repeats "tests come first for every behaviour, with one planned exception". Fix: correct both when `tasks.md` is revised and refresh the pack hashes.
- `tasks.md` line 212: two table rows are joined, so the US5 row is lost when rendered (also `analysis.md` F1). Fix it now, because the implementer may only tick boxes.

## Checked and found sound

- Every FR-001 to FR-027 and NFR-001 to NFR-004 has a task, and each `T-` test id in `test-strategy.md` appears in `tasks.md`.
- Apart from the order points above, test tasks precede their build tasks and state what a caller observes.
- Refusal as well as grant is tested for the mock reads (T025, T065), lodging (T019, T059), test controls (T020), the engine intake (T055, T057), the source list, mode and location (T028).
- The five fault types are planned on both mocks and both connectors (T021, T047 to T049).
- Synthetic data only, with safety, marking and template checks (T010). No new package.
- No task writes a human-owned file. The review records are a human action (H1), and the dependency rule lives in a test fixture (T067).
- No sandbox exists; T070 lists what a person proves in the client Test environment before live.
- Other existing tests that assert the old behaviour are covered: `government-side.test.ts` (T063). The local-profile cases in `scenario-engine-play.test.ts` use samples this feature does not touch.
- The stale pack version, review ids and "five engine items" in the approved plan documents are disclosed and handled (`analysis.md` I1 to I3).
- No assumed default `(assumed - pending review)` is left for the approver to confirm in this stage.
