# Independent review: tasks gate

Blocking findings: 0

Pass: 2. **Ready for review.** The three blocking findings of pass 1 are fixed. Two small points came in with the fixes (below, neither blocking). Prompts followed: E05 and the "Tasks and analyze" list of `prompts/author-self-check.md`. Observed in this pass: `check_gate.py --gate G3` passed, `check_traceability.py --stage tasks` passed, and the hashes of `tasks.md`, `test-strategy.md`, `traceability.md` and `analysis.md` match the G4 pack. Nothing was built or tested; code claims come from reading the files.

## Earlier findings

| Pass 1 finding | State |
|---|---|
| B1 "nothing is sent on its own" could not fail | Fixed (T022, T025, T031, T-SEND-03: test-only list, seed-backed reader, run history, mutation). One ordering gap, below |
| B2 mock scope and sensitivity rule had no refusal test | Fixed (T008, T010, T-MCK-03). Each of the four added items breaks one rule only. `mocks/shared/seed-loader.ts` does no schema check, so the temporary seed loads |
| B3 kept replies on the send route | Fixed (T022, T024, T-AUTH-01) |
| Answer-key scan | Fixed (T014). No `.ts` file under the scanned folders names an answer key today, so the wider pattern does not break the base |
| Log line and event on T-WH-03, T-WH-04 | Fixed |
| Unreadable setting, unknown sensitivity | Fixed (T016, T017, T-DCF-04) |
| Missing webhook secret | Fixed (T028, T029, T-WH-12). Scope of "refuses to start" needs a line, below |
| Client TLS mutation | Fixed (T043) |
| T-CTR-01 on `/changes` and `/health` | Fixed (T023, T041) |
| Send route body compare and wait | Fixed (T024) |
| Four DEC-F041 records | **Not on this branch yet** (`git grep`: only the G3 record and the G4 pack name them). T001 and T049 now handle it; `analysis.md` M9 asks you to bring them over before implement |

## Blocking
- None.

## Worth fixing

- `tasks.md` T029, T028; `test-strategy.md` T-WH-12: "the backend refuses to start without a non-empty `saas-webhook-secret`" does not say which start. Many existing tests, and `scripts/start-local.ts`, start the backend with no SaaS services at all. Read literally, they would all stop starting. The pattern in `services/bff/src/start-backend.ts` is that an absent service answers `503`. Fix: say that a start **given the SaaS services** with a missing or empty secret fails, and that a start without them serves no webhook delivery. Add `start-backend.ts` and `system-definition.ts` to T029's files, because the secret reaches the backend through them.
- `tasks.md` T031; `test-strategy.md` T-SEND-03: the run order is not stated. T022 runs `saas-send` twice, and T031 then runs the read-back job "too". In that order, a send request created by the webhook route or the read-back job stays pending, never reaches the mock, and the test passes. The named mutation (in `saas-send`) is still caught. Fix: run `saas-send` again **after** the delivery and the read-back job.

## Assumed defaults

The tasks stage adds none. Approved earlier and carried into tests:

| Item | Default | Test |
|---|---|---|
| A-04 | A webhook for a record that cannot be found records `not found` | T-WH-08 |
| A-05 | A delivery signed with an old secret is refused | T-WH-05 |
| A-06 | The test-only approved list is used by the tests that send (now also T-SEND-03 and the kept `202` of T-AUTH-01) | T-HLD, T-FLT, T-SEND |

One choice was made while applying feedback, for you to confirm by approving: a missing webhook secret **fails start-up** (T-WH-12), the stricter of the two options offered.

## Checked and found sound

- The changed rows of `test-strategy.md` are tighter than before; none is skipped or removed. T-SEND-03 now runs the two SaaS jobs rather than "every job"; `spec.md` places the whole-landscape IT-127 run in F-036.
- B3's demotion method changes the stored `identity.hubGroupRoles` setting. A route that returned the kept reply before the current role decision would fail it.
- The size (49 tasks) is covered by your decision in tasks feedback 1; no task was added.
- `analysis.md` has one critical count (0); its medium and low counts match its table. M1, M2, M6, M7 and M8 are yours to record at G4.
- No task writes a human-owned file. T045 stops for the two review records and does not write them.
- `tasks.md`, `analysis.md`, `traceability.md` and the G4 pack are still untracked; commit them before the G4 record hashes them.
