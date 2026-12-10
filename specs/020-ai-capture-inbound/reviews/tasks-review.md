# Independent review: tasks gate

Pass: 1

Blocking findings: 0

Scope: `tasks.md` (82 tasks, 13 phases) and `analysis.md`, checked against E05 and the Tasks and analyze list in `prompts/author-self-check.md`. Earlier gates: `check_gate.py --feature 020 --gate G3` passed (**Observed**), so I relied on the G3 record. I did not run the G4 check. I did not read the full spec, plan or test strategy line by line. The checks below rest on `tasks.md` and `analysis.md`, plus the trace IDs `analysis.md` reports as checked.

## Blocking
- None.

## Worth fixing
1. `tasks.md` T019 and T018 (ordering): T019's test is `npm run score:ai-capture` "over the proposals the hub showed". The door that produces those proposals is built in T037, and the mock and connector in T021 and T025. Both come after T019. As written, T019 cannot go green in Phase 3. Fix: say which proposals T019 scores (the mock seed's `captureProposals`, available after T017), and move the "hub showed" run to a test after T037. Alternatively, move T018 and T019 after T037.
2. `tasks.md` T017 and T021 (ordering; analysis C4): T017 writes `captureProposals` into `sys-009.json` and runs `npm run validate`. The seed schema gains that property only in T021. If the seed schema refuses undeclared properties (T001 requires `additionalProperties: false`), T017 cannot pass. Fix: move the seed-schema edit into T017, or record in T017 that `validate` does not check that seed.
3. `tasks.md` T004 and the WVR-F020-01 row (analysis C1): T004 tells the implementer to record "not yet filed". Analysis shows the waiver was filed in `d64ed02a` on `chore/sdd-factory-setup` and is not on this branch. The note would be inaccurate, and the "simulated mode only" constraint depends on it. Fix: reword T004 to "filed on `chore/sdd-factory-setup`, not yet on this branch". Keep the simulated-only limit until it lands.
4. `tasks.md` T029, T034 and T047 (analysis C3): the spec edge case "a proposed person who becomes unavailable" (a mover, FS-ACC-09) has behaviour built in T034 (re-check at every view) and T047 (recorded `rejected`). No test task writes a failing test for it, which breaks test-first (P10). Fix: add a case to T029 or T046. U1's proposal is stored, U1 then loses access to the person, and the person is no longer shown or accepted and is logged `rejected` at close.
5. `tasks.md` line 194 (analysis C5): "Plan documents the tasks update" omits `contracts/ai-capture-seed.schema.json` (T021), `contracts/assistant-capture-proposal-port.md` (T025), `contracts/ai-capture-bff.openapi.yaml` (T057), the connector and mock specification updates (T075), `nfr-verification-plan.md` (T078) and `cost-model.md` (T081). AGENTS.md tolerates a stale G3 only for files the tasks name. Fix: list them all.
6. `tasks.md` T034 and T037 (analysis C2): `FR-040`, `FR-041` and `FR-044` are F-018 ids, cited bare, but F-020's spec defines only FR-001 to FR-039. Fix: write `F-018 FR-040` and so on, or drop them from the brackets.
7. `tasks.md` T028 (analysis C7): the `source_gone` reply has no integration test. Fix: add a case with no assistant call and the screen's words.
8. `tasks.md` T001 and line 16 (analysis C6): "five machine-readable contracts" against four files named. Fix: name the fifth or say four.
9. `tasks.md` T070 (analysis C12): `npm run test:perf` may not exist and T003 does not check. Fix: T003 checks the script and records the result.
10. `tasks.md` T077 (analysis C13): the leaver part of FS-ACC-09 is not in the carried list. Fix: add it, with F-009 as the carrier.
11. `tasks.md` T059 to T062 and T037 (readability): T062 is "build what T059 to T061 still lack", and T037 is one task covering eight files and about ten requirement ids. This is hard to review as one commit under "one task per commit". Fix: split T037 (request, door, locks and routes) if the implementer finds it too large. Not required for approval.
12. `analysis.md` C8, C9 and C10 are plan and spec wording drift. They change nothing that gets built. They are fine to defer as the report says.

## Checked and found sound
- **Test first.** Every behaviour build task has a failing-test task before it. The tasks name "expected to fail until T0xx". The rule that the implementer records the failure in `implementation-notes.md` is stated (line 28).
- **Tests assert behaviour.** The test tasks name responses, status codes (400, 403, 422, 503), stored rows, log entries and pictures. They do not test that a function exists.
- **Zero-case guard.** Tests over seeded cases take expectations from the answer key and fail at a count of 0 (lines 30, T011, T012, T018, T063, T064).
- **Refusal as well as grant (E05 check 4).** Covered by T005 (user token, second outcome update and foreign `targetRecord` refused, event raised on each refusal), T029 and T030 (hidden person, wrong side), T042, T046 (U4 masked), T048 (U5), T056 (sign-off refusals) and T064.
- **Connector tests (E05 check 5).** T022 covers contract tests and all five fault types, `down`, `slow`, `throttled`, `bad_data` and `duplicate`, with no partial value. T023 covers the data class filter and the request id. T060 repeats the faults at door level. T024 covers mode refusals.
- **Unhappy paths.** Switch off, field off, late reply, an item closed during the reply, log unwritable, a commitment write fault with an idempotent retry and a refused owner are all covered.
- **Synthetic data only.** The tasks state that all data comes from the pack and the key, with no hand-written fixture. The names are generator-built. No real data.
- **Sandbox hand-off (E05 check 7).** T076 lists what a person must run in sandbox mode, each with a command and an owner. The tasks say mock results are early warning, not proof. T072 and T073 list sandbox-only or blocked controls.
- **Human-owned files.** No task writes under `governance/`, `.github/`, `prompts/`, `AGENTS.md`, `CLAUDE.md` or `policy/`. The waiver is explicitly left to the product owner. No CI workflow is planned. The open decisions DEC-F020-16, DEC-F020-17 and DEC-F020-18 are carried to people and not marked satisfied.
- **Coverage.** The coverage table maps FR-001 to FR-039 and NFR-001 to NFR-004 to build and test tasks. Analysis reports traceability passed and no unmapped tasks (**Inferred** from `analysis.md`; I did not re-run the script). The analysis states one critical count (0), in one place. It lists no CRITICAL or HIGH finding.
- **Spec Kit number and format.** The feature number `020` is given for scripts, and the abbreviations are defined. The format is `T### [FR-###] summary` as the commit rule requires.

## Assumed defaults for the approver
None found in `tasks.md`. The decisions it relies on (DEC-F020-xx, WVR-F020-01, WVR-PERF-01) come from G3 and the baseline, not from this stage.
