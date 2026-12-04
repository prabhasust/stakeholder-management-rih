# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Reviewed: `tasks.md` revision 2 (37 tasks) and the new `analysis.md`, against `review/tasks-feedback-1.md`, pass 1 of
this review, `spec.md`, `test-strategy.md`, `threat-model.md`, `contracts/records-bff.openapi.yaml`,
`contracts/record-door-conventions.md` and `governance/prompts/reviews/E05-test-adequacy-review.prompt.md`.

**First item, expected and not a finding.** `check_gate.py --feature 013 --gate G3` fails (**Observed**, this
session). G2 is STALE for `spec.md`. G3 is STALE for `plan.md`, `data-model.md`, `research.md` and three contracts
(`framework-answer-key.schema.json`, `record-door-conventions.md`, `records-bff.openapi.yaml`). These are the changes
the G3 record and tasks feedback 1 ("option 2") told the run to make. A person re-approves them with this gate, along
with `test-strategy.md` (changed at revision 2). I relied on the G2 and G3 records.

## Earlier findings

| Pass 1 finding | Status | What I checked |
|---|---|---|
| B1 T029/T028 and T027/T026 order | **Fixed** | T027: "the list part of T025 and the list part of T026 pass". T029: "T028 passes except the TS-17 direct door call, which passes at T031", plus the record-page parts. T031's done line adds the TS-17 door call and the form part of T025. Dependencies and TS-17 in `test-strategy.md:45` say the same |
| B2 T030 records mock down and bad data | **Fixed** | T030 adds both modes. Each asserts the save-context `unavailable` message, which matches `record-door-conventions.md:46` word for word, the input kept, the record unchanged in the mock (version and values equal the seed) and no "Saved" |
| B3 T-16 input limits and rate limit | **Fixed** | T017 adds `record-door-limits.test.ts` with `pageSize` 101, 31 fields, 6 filters, a body over 4,000, and the cursor past 10,000. Each must give 400 `bad_request` naming the field, with no store call in the mock log. A flood must give 429 `throttled` with `Retry-After` 1 to 60. Each limit is sent only to the doors that take it, which matches the contract (`records-bff.openapi.yaml:46, 127, 171, 180, 271`) |
| W1 no analysis report | **Fixed** | `analysis.md` exists and holds the critical count in one place (0). It runs under feedback option 2 |
| W2 A-T2 evidence; T002 had no failing test | **Fixed** | T001 adds `tests/unit/outcome-unknown-problem.test.ts`, which fails first on `type: "unavailable"` (`problem.ts:22`, Observed). T002 changes only line 292 of the skipped test and keeps the `describe.skip`. G4 pack A-T2 is corrected |
| W3 only the fields asked for | **Fixed** | T016 checks the reply's keys against the fields asked for, for each door. T024 checks the captured `fields` against the columns shown |
| W4 10,000 cap | **Fixed** | T016: no `nextCursor` at the cap. T017: beyond the cap → 400 `cursor`. Both run at unit level with a fixed key, and the task says why |
| W5 FR-016 / FR-022 assertions | **Fixed** | T028 adds tabs, collapsible sections, two columns and the save indicator. T030 adds the hint, one column under 768 px, and the pencil edit with Cancel restoring the value |
| W6 bad data and duplicate on record and search | **Fixed** | T017 |
| W7 `provingWriteDoor` owner | **Fixed** | T031 lists `tests/helpers/started-system.ts` and the option |
| W8 scan command | **Fixed** | T033 and T037 name `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect …`, with "not run" handling |
| W9 `package.json` in T019 | **Fixed** | Listed |
| W10 P-04 logs | **Fixed** | T017 / TS-24 |

The fixes broke nothing I could find. Task count is still 37. The Coverage table, Dependencies and Parallel examples
agree with the new split passes.

## Blocking

None.

## Worth fixing

- **`tasks.md` T028 (TS-17 door call), the started system it runs against.** The direct call to the proving door's
  edit only needs to be "refused". The proving door is mounted only by `startSystem({ provingWriteDoor: true })`,
  which is off by default (T031). Neither T028 nor T031 says that the record-page suite's started system turns it
  on. As written, an unmounted door's 404 would satisfy "refused", so the test could pass without F-006's edit
  decision ever running. That defeats the refusal half of the access rule (E05 check 4). **Fix:** in T031's done line
  (or an implementation note), run the TS-17 door call against `startSystem({ provingWriteDoor: true })`. Assert 403
  `not_allowed` for the view-only user, and have a user allowed to edit get a success reply from the same door.
- **`threat-model.md` T-16 and P-04 "Test" column** still name TS-22/TS-23 and TS-19 only (`analysis.md` I3). The
  tests now exist (TS-23 limits, TS-24 logs) and T033 maps each threat to its test, so nothing is built wrongly.
  The security lead may update the column at G5.

## Assumed defaults for the approver

| Id | Default | Review view |
|---|---|---|
| A-T1 | Door-kind change held as CR-F013-02 part A | Sound |
| A-T2 | `problem.ts` sends `outcome_unknown` with its own type; one skipped F-006 test gets the new expected type | Sound. The evidence is now correct (Observed `access-scope-change.test.ts:282-292` and `problem.ts:22`) |
| DEC-F013-07 | Recommendation: reject the move of five components | Sound. All are in T020/T021 within the cap |

## Checked and found sound

- **`analysis.md`.**
  - There is one critical count (0) in one place, and the G4 pack does not restate a different one.
  - Its findings F1, E1 to E9, U1, U2, I1 and I2 match what revision 2 changed.
  - It lists I3 as open.
- **Pack hashes.** The G4 pack's hashes for `tasks.md` (`11a0e81de9e4`), `analysis.md` (`510862a6b3d6`), `plan.md`
  (`9b1632e95216`) and `test-strategy.md` (`d2ac9ac3e1d0`) match the files (**Observed**).
- **Messages.** The T024 read bad-data message, the T030 save `unavailable` and conflict messages, and the T022
  `outcome_unknown` words all match `record-door-conventions.md` exactly.
- **Rate limit exists to test.**
  - `services/bff/src/server.ts:99,119` applies `ClientRateLimit` with `Retry-After` before any route, so T017's
    flood case tests a real control.
  - A 4,000-character body limit already exists in the backend (`access-request-validation.ts:15`). T019's "input
    limits" step applies it to search.
- **Test-first order.** Every build task follows its failing-test task, and each split pass is stated at the build
  task, in Dependencies and in `test-strategy.md`.
- **Human-owned files.** No task writes one. T002's edit to an F-006 test is the one change CR-F013-02 part B allows,
  and it keeps the existing skip. The uncommitted `G2.yaml` edits noted in pass 1 no longer appear in the working tree.
- **Out of scope.** Unchanged from pass 1: hand-offs in T036 and the sandbox note in T034 (E05 check 7).
