# Quickstart — validate F-004 in simulated mode

Runnable checks that prove the feature end to end once it is built. No tenant and no internet are needed.
Details live in [contracts/](./contracts/) and [data-model.md](./data-model.md); expected results are the
pass criteria in [test-strategy.md](./test-strategy.md).

## Prerequisites (before G4 / before the first run)

1. G3 approved, with the register entries approved by the security lead (O-01: `Directory.Read.All` and
   `access_as_user`; DG-02). Packages are pinned at install with `--save-exact` (DG-01).
2. The invented name list exists at `data/synthetic/config/invented-names.json`, supplied by a person and
   valid against `contracts/invented-names.schema.json` (DG-07), and a person has written the review record
   `governance/approvals/004-sign-in-with-entra/directory-review-<generationId>.yaml` for the generated seed
   (DG-17); without it the identity mock does not report ready (step 5).
3. A person has added the UST simulated profile to `environments/` (human-owned, DG-08). Its shape is
   `contracts/environment-profile.schema.json`; for simulated mode: `mode: "simulated"`,
   `environment: "developer"`, issuer and metadata on `https://127.0.0.1:4011/runs/default/evo-sim/v2.0`,
   `directoryConnector.graphBaseUrl` on `https://127.0.0.1:4011/runs/default/graph/v1.0`, the hub group
   identifiers from the generated seed, `session.timeoutValueStatus: "placeholder"`. Tests do not need it;
   they use `tests/fixtures/environment-profiles/simulated.json`.
4. Node.js 24.18.0, npm 11.16.0 and `openssl` on the machine.

## Steps

| # | Command | Expected outcome |
|---|---|---|
| 1 | `npm ci` | Installs the pinned packages from the lock file |
| 2 | `npm run generate` | Pack 1.1.0; `data/synthetic/seeds/sys-001.json` with 45 Evo-Sim and 25 Gov-Sim accounts; `identity-answer-key.json`; a new entry in `directory/generation-log.json` with `review.outcome: "pending"` and `recordSha256: null` (no name is written) |
| 3 | Run step 2 again, then `git diff --stat data/synthetic` | No change (two builds identical, SC-004) |
| 3a | A person writes the review record named in the log, then run `npm run generate` once more | The log entry holds the record's hash and `review.outcome: "approved"`; the seed is unchanged. The seed loader refuses the seed until this step is done |
| 4 | `npm run validate` | Pack valid |
| 5 | `npm run start:local` | Creates `.local/tls/` on first run; prints `ready` for mock-control, identity mock and backend within 5 minutes (SC-006). Optional `--profile <path>` picks an environment profile (default: the profile in `environments/` once a person places it; until then the fixture profile). `--identity-seed <path>` is for test harnesses only: any other caller is refused with a plain message, and it never skips the review-record check (G3 changes, plan.md "Changes to the G3-approved plan") |
| 6 | `npm run dev:web`, then open `https://localhost:5173` | Only the sign-in page shows, with the SIMULATED DATA marker |
| 7 | Sign in as any seeded hub user (an `hub_user_active` account from the answer key) | Signed-in page shows that user's name and groups (SC-001) |
| 8 | Sign out; sign in as a second hub user | Only the second user's identity shows |
| 9 | Sign in as the major projects lead | "You could not be signed in" message; no token issued (FR-036) |
| 10 | Sign in as the connections manager (no hub group) | "Your account does not have access to the hub" message (SC-008) |
| 11 | Set fault mode `down` on run `default` through mock-control, then sign in | "The sign-in service is not available right now." No hub content (SC-003). Repeat for `slow`, `throttled`, `bad_data`, `duplicate` |
| 12 | `npm test` | Unit, contract, integration and security suites pass |
| 13 | `npm run test:e2e` | Journeys and axe checks pass |
| 14 | `python3 governance/scripts/check_graph_scopes.py` and `python3 governance/scripts/check_residency.py` | Both pass |

## Sandbox (run by a person, not the agent)

Point a sandbox profile at Evo-Sim, run the same contract tests for CON-01 and the account-kind test (SC-009),
IT-01 for MFA, and record results for F-036.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1; pending re-approval at G3 | `e47ecd0ebdc5` |
| `package.json` | F-003 | Commands as listed |
