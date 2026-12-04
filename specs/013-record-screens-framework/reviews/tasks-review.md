# Independent review: tasks gate

Pass: 1

Blocking findings: 3

Reviewed: `specs/013-record-screens-framework/tasks.md` (37 tasks) against `spec.md`, `test-strategy.md`,
`threat-model.md`, the G3 record and `governance/prompts/reviews/E05-test-adequacy-review.prompt.md`, plus the
"Tasks and analyze" items of `prompts/author-self-check.md`. `analysis.md` does not exist (see Worth fixing W1).

**First item, expected and not a finding.** `check_gate.py --feature 013 --gate G3` fails (**Observed**). G2 is STALE
for `spec.md`. G3 is STALE for `plan.md`, `data-model.md`, `research.md` and three contracts
(`framework-answer-key.schema.json`, `record-door-conventions.md`, `records-bff.openapi.yaml`). The G3 record told
the tasks stage to apply decisions 1 to 11 to these files, so a person re-approves them with this gate. The spec
change is the Q2 Clarifications bullet ("scenarios 2 to 11", G3 item 4, SCH-19). I relied on the G3 record and did
not ask for earlier packs.

## Blocking

- **`tasks.md` T029 / T028 and T027 / T026 (order).** Two build tasks say tests pass that cannot pass at that point.
  - T029 says "T028 passes". But T028's TS-17 part checks that "the same user's direct call to the proving door's
    edit is refused", and the proving write door (`tests/stand-ins/framework-write-door.ts`) is built in T031, which
    comes after T029 (Dependencies: "US4 needs T029").
  - T027 says "T026 passes". But T026 measures "200 list and record page loads", and no record page exists until
    T029.

  The implementer would be stuck, or tempted to weaken the test or build the write door early. **Fix:** split them
  the way T025 is split. Say "T028 passes except the TS-17 door call, which passes at T031" and add that to T031's
  done line. Say "the list part of T026 passes" at T027 and "the record-page part" at T029.

- **`tasks.md` T030 (TS-25): the records mock's down and bad-data modes are missing.** These sources require a save
  to be proved in each records-mock fault mode **(down, slow, throttled, bad data)** and with the backend-for-frontend
  down:
  - Story 4 "Independent Test" and scenario 12 ("with the mock in each fault mode").
  - SC-005 ("In each of the records mock's fault modes (down, slow, throttled, bad data) and with the
    backend-for-frontend down, 0 saves are reported as saved…").
  - FR-025 ("unavailable").

  T030 covers only throttled, slow (10 s) and backend down. If the store is down or returns bad data, nothing proves
  that the user is not told "Saved", that the input stays on screen, and that the record is unchanged. **Fix:** add
  the records mock `down` and `bad data` modes to T030. Assert the message for each mode (the read/save message in
  `record-door-conventions.md`), the input kept on screen, the record unchanged in the mock, and no "Saved".

- **`tasks.md` T016/T017 vs `threat-model.md` T-16 (input limits and rate limit on the read doors).** T-16's control
  is `pageSize` ≤ 100, search ≤ 10,000, fields ≤ 30, filters ≤ 5, body ≤ 4,000 characters and a per-client rate
  limit. It passes on "out-of-limit input → 400; over limit → 429" and points at TS-22 and TS-23. Neither covers it:
  - TS-22 (T001) only checks that each contract *states* limits.
  - TS-23 (T017) covers refusal, missing, throttled, slow, store down and identity down, but no out-of-limit input
    and no flood.
  - No task sends `pageSize` 101, 31 fields, 6 filters or a body over 4,000 characters to the three read doors, or
    floods them. TS-37 floods only F-008's elevation routes.

  A security control from the threat model therefore has no test that would fail if it were missing (E05 checks 1
  and 3). T033 would find this only after the build. **Fix:** in T017 (or T016), add one over-limit call per input
  limit to each read door (→ 400 `bad_request` naming the field, no store call in the mock log) and a flood (→ 429
  with `Retry-After`).

## Worth fixing

- **W1: no analysis report.** `/speckit.analyze` stopped on the stale G2 and G3 approvals
  (`governance/stops/2026-12-04-013-analyze-g2-g3-stale.md`), so `analysis.md` does not exist and the G4 pack §4
  says "not run". You would approve G4 without the cross-artifact analysis; this review covers test adequacy only.
  Choose option 1 or 2 in the stop note and run analyze, or accept this review in its place and say so.

- **W2: A-T2's evidence is wrong, and T002 changes behaviour without a failing test.**
  - `G4-pack.md` §5 A-T2 says "No existing test asserts the old type (Observed: no test names `outcome_unknown`)".
    But `tests/integration/access-scope-change.test.ts:282-292` asserts
    `type: "urn:srih:problem:unavailable", title: /outcome is unknown/` for exactly this reply. The test is in a
    `describe.skip` block (that skip predates this run), which is the only reason "F-006's suites pass unchanged"
    holds after T002.
  - T002 changes `services/bff/src/api/problem.ts`, which is behaviour. T001 tests only the contract enum and no
    test fails first on the type the backend sends.

  **Fix:** in T001, add an assertion that F-006's door replies with type `urn:srih:problem:outcome_unknown` for a
  slow or throttled scope change. Have T002 update the expected type in the skipped test (CR-F013-02 part B allows
  it) and note the existing skip in `implementation-notes.md`. Correct A-T2 in the pack.

- **W3: FR-008 and FR-032 "only the fields asked for" is not tested.**
  - T016 does not assert that a read door returns only the requested fields.
  - T024 does not assert that the list asks the backend only for the columns it shows (NFR-PERF-10).

  **Fix:** add both assertions: the reply's keys equal the requested fields, and the captured request's fields equal
  the shown columns.

- **W4: FR-012's 10,000-match cap ("past it no further page is offered") has no test.** **Fix:** add a unit or
  system assertion in T016: a cursor at the cap gives no `nextCursor`, and anything beyond it gives 400 `cursor`.

- **W5: FR-022 and FR-016 are only partly asserted.**
  - T030 does not check one column under 768 px, the hint, or that the pencil action makes the field editable with
    **Save** and **Cancel** and that **Cancel** restores the shown value (Story 4 scenario 11; only "makes no call"
    is checked).
  - T028 does not check the tabs, the collapsible detail sections, the two-column fields or the save indicator in
    the status bar.

  **Fix:** add these assertions to T030 and T028.

- **W6: read doors and the five fault modes (CF-14: down, slow, throttled, bad data, duplicate).** Bad data and
  duplicate are tested only for the list, in the browser (T024). The record and search doors have no bad-data or
  duplicate case in T017. **Fix:** add both modes to T017 for `getRecord` and `searchRecords`.

- **W7: `startSystem({ provingWriteDoor: true })` has no owning task.**
  - T011 builds the helper without this option.
  - T031 says the door is "mounted only through `testRoutes` by the helper" but does not list
    `tests/helpers/started-system.ts` in its paths.

  **Fix:** add the helper file and the option to T031.

- **W8: the security scan command is not named.** T033 says "the repository's secret and dependency scan as F-001
  set it", and T037 says "the security scan". `package.json` has no scan script, so the "scan ✔" evidence cannot be
  reproduced. **Fix:** name the exact command in T033 and T037.

- **W9: T019 extends `npm run generate:api-types` without listing `package.json`.** That script is in `package.json`
  (`openapi-typescript … bff-me.openapi.yaml`), but T019's paths do not include the file. **Fix:** add `package.json`
  to T019's paths.

- **W10: P-04 "never in logs" (opinion fields) has no assertion.** TS-19 checks masking on screen and in network
  replies only. **Fix:** add a check to T017 (TS-24) that no masked or opinion value appears in the backend, connector
  or mock log lines.

## Assumed defaults for the approver

| Id | Default the tasks stage applied | Review view |
|---|---|---|
| A-T1 | The door-kind change is held as CR-F013-02 part A (G3 item 1 called it CR-F013-01, which already names the F-005 change) | Sound: same F-006 file and owner; avoids a duplicate id |
| A-T2 | `problem.ts` sends `outcome_unknown` with its own type | Consistent with G3 item 5, but its evidence is wrong (W2) |
| DEC-F013-07 | Recommendation: reject moving five components; all are in T020 and T021 | Sound: 37 tasks, within the 40-task cap |

## Checked and found sound

- **Test-first order.** Every build task has a failing-test task before it, apart from the two ordering slips above.
  Each test task states what a caller observes (a status, a problem type, words on screen, log entries, a byte
  comparison), not that something exists.
- **Access rules.** Each has a grant and a refusal:
  - answer-key pages per user (T016, T024);
  - hidden-field sort or filter → 400 (T005, T016);
  - refused = missing (T017, T028);
  - masked value absent from replies (T028);
  - read logging and fail-closed `log_unavailable` (T016);
  - role-step 403 (T016);
  - refused idempotent repeat (T030);
  - test-only door unreachable in product starts (T012).
- **G3 decisions 1 to 11 each reach a task or a plan edit:**
  - 1 → T001, T002
  - 2 → T014, T015
  - 3 → T002, T017
  - 4 → spec and SCH-19
  - 5 → T022
  - 6 → G3 pack
  - 7, 11 → OI rows and T018
  - 8 → T010
  - 9 → T008, T024
  - 10 → T028

  Checking the scope-change door against RDC-01 as well is consistent, because part A adds the door kind that
  RDC-01 checks.
- **T014's "eight files".** Exactly eight files under `tests/` import the old start functions (**Observed**, grep).
  They match T015's list.
- **Paths and commands exist (Observed).**
  - Every existing path the tasks name: `problem.ts`, `server.ts`, `door-registry.ts`, `local-environment.ts`, the
    record-store mock and connector files, the F-005 and F-006 contracts, `routing.ts`, `access-reads.ts`,
    `name-screening.ts`, `block-outbound-network.ts`, `Header.tsx`, `CommandPalette.tsx`, and the three governance
    scripts.
  - The npm scripts `start:local`, `probe`, `generate`, `validate`, `test:e2e`, `build`, `lint` and `type-check`.
  - Commands use `--feature 013`.
- **Human-owned files.** No task writes one. The governance scripts are only run. A CI workflow is not needed. The
  only edits outside `specs/013-…` are the F-005 and F-006 files that CR-F013-01 and CR-F013-02 allow.
- **Coverage.**
  - FR-001 to FR-044 (FR-029 handed to F-016), SC-001 to SC-011 and the cited NFR ids each have a task and a test
    task.
  - The hand-offs in T036 match the spec's out-of-scope list.
  - The pack's traceability run passed (reported as Observed by the author; not re-run here).
- **Data and modes.**
  - Synthetic data only: pack items come from the generator and screened names, and nothing is made by hand.
  - The answer key is never loaded into the hub (TS-34).
  - Simulated mode only.
  - The sandbox hand-off for a person is in T034 (E05 check 7).
- **Pre-existing skip.** No test is skipped, weakened or deleted by these tasks. T015 keeps every assertion of the
  moved files and lists them before and after. The one existing `describe.skip` is pre-existing (see W2).
- **Size.** 37 tasks, within the 40-task cap.

Not a finding, but for the approver: the worktree holds uncommitted edits to
`governance/approvals/013-record-screens-framework/G2.yaml`. They are a hash update, a role spelling change, and the
long notes cut to one line. The stop note infers that the person who approved at 11:58 made them. Please confirm
that dropping the original G2 notes was intended; they remain in git at HEAD.
