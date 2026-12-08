# F-023 sandbox hand-off

For a person. Mock results are early warning, not proof. Nothing here was run by the agent: it has no tenant.

The sandbox is the UST tenant, with synthetic data only. CON-08's settings are in `docs/runbook-f005.md`:
`CON08_MODE=sandbox`, `CON08_SANDBOX_URL` and `CON08_REQUEST_LIMIT_PER_SECOND`.

## The two contract suites

| # | Command, with the CON-08 sandbox settings | Expected result |
|---|---|---|
| 1 | `npm test -- tests/contract/record-store-f023.contract.test.ts` | Every case passes: the store works out the rating; history, event and relation rows take the risk's team and level; history and event rows refuse change and delete; escalate and clear are all or nothing. The fault-mode cases are mock-only controls and are expected not to run against the real store |
| 2 | `npm test -- tests/contract/record-store-f023-history.test.ts` | Every case passes: each risk write is in the store's change history with who and when, and an owner change keeps the earlier and the new owner |

Both files start the records mock through `tests/support/register-store-harness.ts`. Pointing that harness at the real
store is part of the sandbox run, as for the earlier CON-08 suites.

## Open items to check

| Item | What to do | Expected result | Owner |
|---|---|---|---|
| OI-F023-01 | Create and change a risk inside one `$batch` change set, then read `srih_rating` | The calculated column holds likelihood × consequence at once. If it does not, a further change request has the backend write the rating | architect |
| OI-F023-02 | Give the user role create and read only on `srih_riskescalation` and `srih_escalationevent`, then try to change and delete a row | Both are refused (the mock's RS-21) | architect; security lead |
| OI-F023-10 | Read a risk's escalation note as a user whose column profile hides the risk description | The note is hidden too | architect; security lead |
| OI-F023-11 | As a user who may edit a risk, add and end its links and relations; then try the same on a risk they may not edit | The first works, the second is refused | architect; security lead |

## Also worth measuring there

The store-call budgets in `plan.md` are simulated-mode numbers. Speed is not measured in this feature (WVR-PERF-01).
