# CON-04 Teams connector: what a person runs in sandbox mode

Status: **Ready for review.** Sandbox mode is run by a person in the UST tenant or a vendor test system, never by an agent
(FR-029, SIM-CON-08, SIM-M365-06). This build ran only in simulated mode, against the Teams mock.

## Switching mode (one setting, no package change)

| Setting | Simulated (default) | Sandbox |
|---|---|---|
| `CON04_MODE` | `simulated` (or not set) | `sandbox` |
| `CON04_BASE_URL` | `https://127.0.0.1:3455/v1.0` (the default) | the test system's Graph address, https only |
| `CON04_TARGET_LOCATION` | `Australia` | `Australia` (anything else, or not recorded, refuses) |
| `CON04_LIST_LINK` | the hub's notification list link | the same |

`live` is refused in every environment this repository runs in. The service token is read at each call from the secret store
and is never held in code or settings.

## What to run

1. **The contract tests, unchanged.** Run `tests/contract/teams-connector-send.test.ts` and `teams-connector-faults.test.ts`
   with the sandbox settings. They must pass with no edit to the tests.
2. **Parity.** Send one notification of each of the six kinds and compare the connector's results and the Graph error
   mapping with the mock's. A difference is a finding for the mock's owner, not a reason to change the contract test.
3. **Real access rules and Teams limits.** The mock applies a copy of the rules (early warning, never proof). In sandbox,
   check that only the recipient sees the message, that a guest or a non-hub user is refused, and what the real request
   limit and `Retry-After` are. Record them against the Proposal values (30 requests per 1,000 ms, retry after 1 s).
4. **Open items that only a person can close:** OI-01 and OI-03 (the Teams app and Graph permission approvals) and
   OI-F032-RETENTION (how long Teams keeps a message). Do not enable sandbox mode before they are closed.

## What to record

The date, the person, the tenant or test system, the settings used (never a secret), and the result of each step above.
