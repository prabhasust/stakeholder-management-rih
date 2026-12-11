# Independent review: tasks gate

Blocking findings: 0

Pass: 2. Prompts followed: `E05-test-adequacy-review.prompt.md` and the "Tasks and analyze" list of `prompts/author-self-check.md`. Verdict: **Ready for human decision**.

**Observed** in this session: `check_gate.py --gate G3` passed; `check_gate.py --baseline` passed; `check_traceability.py --feature 037 --stage tasks` passed. The four hashes in the G4 pack section 1 match the working files, and `analysis-report.md` is identical to `analysis.md`. No product test was run (nothing is built, and the feedback asked for planning only). The revision is not committed yet.

## Earlier findings (pass 1)

| Finding | State |
|---|---|
| B1: `local-start-simulation.test.ts` missing from T027 | **Fixed.** T027, `test-strategy.md` and `analysis.md` name it, limited to two rows. The two rows are enough for that test (**Inferred** from reading it) |
| B2: OI-04 due before this gate | **Fixed**, on the product owner's decision (`review/tasks-feedback-1.md`): now due before any sandbox or live use of CON-16. The `G4.yaml` record must say so (G4 pack section 4) |
| T032 built before its tests | Fixed: new T076 comes first (see the first item below) |
| T069 written after its code | Fixed: Phase 4, before T022 |
| T024, T025 failing-first reason; H1 task list | Fixed |
| `no_progress` part passes from T052 | Fixed: T035, T037, T040, T052 |
| No 401 or 403 category test per port | Fixed: T028 |
| Re-published consultation untested | Fixed: T056 |
| T029 scope; named in T043, T046 | Fixed |
| Three position refusals untested | Fixed: T035 |
| T-CTR-01: same contract file, and `bad_data` fails the contract | `bad_data` part fixed (T018, T019). Same-file part mostly fixed (see the second item below) |
| T-SEED-02 for the portal mock | Fixed: T019 |
| `BASE_PACK_VERSION` instruction | Fixed: T015 (**Observed**: `pack.json` holds 2.11.0, the helper's base is 2.10.0) |
| `analysis.md` omissions and double critical count; G4 pack claim | Fixed |
| Joined story table rows | Fixed |

## Blocking

- None.

## Worth fixing

These come from the fixes. None changes what gets built, and none needs another round by itself.

- `tasks.md` T076 and T051: T076 asserts that a 429 is `throttled`, but not that the failure carries the `Retry-After` wait. T051 needs that wait for the 30,000 ms cap, and T076 says T051 does not change `sendOnce`. If T032 leaves the wait out, T047 will fail and `sendOnce` must change after all. Fix: add "with `retryAfterMilliseconds` from the header" to the 429 case. The implementer can do this inside the task as written.
- `tasks.md` T036 and T038: the same-file check compares two `contractPath` constants. CON-15 and CON-16 section "Contract" say the connector and the mock **read** the file, and a connector that never reads it would pass. Fix: check this at G5, or have T036 or T048 show that the connector's item checks come from that file.
- `tasks.md` Coverage table, FR-019 row, and the same row in `analysis.md`: both now list T018 and T019, but neither task carries the FR-019 tag, so `traceability.md` does not list them. Fix: drop them from the two tables, or leave as is.

## Checked and found sound

- Every FR-001 to FR-027 and NFR-001 to NFR-004 still has a task; no task lacks a trace id.
- With T076 and the moved T069, each behaviour has its test task before its build task. The tests of already-built behaviour are listed in `analysis.md` T2.
- The unknown-credential case in T028 can be observed: the mock specification keeps a separate list for requests that match no run.
- The other existing test mentions of `SYS-013` and `SYS-023` found by search need no further task: `government-side.test.ts` is in T063, and `event-catalogue.test.ts` and `proxy-list.test.ts` do not depend on the start parts (**Inferred**).
- The H1 wait is stated with what may continue meanwhile and when to stop.
- No task writes a human-owned file. The only `governance/` changes in the working tree are this stage's own pack and analysis copy.
- No assumed default `(assumed - pending review)` is left for the approver to confirm in this stage.
