# F-004 run book: sign in with Entra ID (simulated mode)

Applies to a developer machine or a CI runner. No tenant, no internet and no hosted resource is needed.

## Start and stop

| Step | Command | Expect |
|---|---|---|
| Start the mocks, identity mock and backend | `npm run start:local` | Four lines on standard error: `mock-control ... result=ready`, `identity-mock ... result=ready`, `backend ... result=ready`, `ready-in-seconds=...` with the machine's details. Addresses: mock-control `https://127.0.0.1:3000`, identity mock `https://127.0.0.1:3101`, backend `https://127.0.0.1:4443` |
| Start the web app | `npm run dev:web` | `https://127.0.0.1:5173/`. The browser warns about the local certificate: it is self-signed (made once under `.local/tls/`, never committed) |
| Stop | Ctrl+C in each terminal | Nothing is stored; the next start rebuilds every run from the seed |

Options for `npm run start:local`: `--profile <path>` (default: `environments/ust-profile.json` if a person has placed
it, otherwise the fixture profile `tests/fixtures/environment-profiles/simulated.json`) and `--identity-seed <path>`
(tests only: refused unless a test harness sets `SRIH_TEST_HARNESS`).

Until the generated seed exists (task T120 and after, waiting for F-048), `start:local` without `--identity-seed`
stops with a plain message about the old seed. That is intended.

## The fault modes

The identity mock has five fault modes per run: `down`, `slow`, `throttled`, `bad_data`, `duplicate` (and `none`). They
are switched on through mock-control: `PUT /v1/mock-runs/default/fault` with `{"mode": "<mode>"}` and the run's
credential as a bearer token. The credential is made fresh at each start and kept in memory; the end-to-end tests get it from
`startLocalSuite`. What each mode does and what the user then sees:

| Mode | Identity mock | User sees |
|---|---|---|
| `down` | 503 on every operation except status | "The sign-in service is not available right now. Please try again later." |
| `slow` | answers after 10 seconds | notice at 3 s, "We could not sign you in in time. Please try again." at 8 s |
| `throttled` | 429, `Retry-After: 30` | "The sign-in service is busy. Please try again in 30 seconds." |
| `bad_data` | 502, a body that is not the normal one | "Something went wrong while signing in. Please try again." |
| `duplicate` | lists twice, doubles single replies | same as bad data |

## What the backend logs

One line per request that reaches `/api/*`, as JSON on standard output. Fields: `eventType`, `outcome`, `reason`
(refusals), `requestId`, `objectId` (only when a checked token supplied it), `mode`. No token, name or address.

| `eventType` / `reason` | Meaning |
|---|---|
| `sign_in.succeeded` | `GET /api/me` accepted |
| `request.refused`: `token_missing`, `token_malformed` | No usable bearer token |
| `token_signature_invalid`, `token_expired`, `token_wrong_issuer`, `token_wrong_audience` | The token failed its check |
| `mock_token_refused` | A mock token reached a backend whose mode is not simulated |
| `guest_account` | Guest account (`acct` 1): 403 |
| `no_hub_group`, `group_claim_missing` | Account holds no hub group, or the token has no `groups` claim: 403 |
| `identity_unavailable` | The issuer's keys could not be read and none are held: 503 |

The identity mock's own request log (operation, outcome, error code, request identifier; never the account name) is
the record of sign-ins the identity service refused. CON-01 writes a diagnostic per listing (outcome, retries,
pages, skipped members, duplicates, omitted fields, request identifier) with no payload and no credential.

## Checks before a change is merged

`npm run build`, `npm test`, `npm run lint`, `npm run type-check`, `npm run test:e2e`,
`python3 governance/scripts/check_graph_scopes.py`, `python3 governance/scripts/check_residency.py`.

## Rollback

Revert the merge commit. The web app and backend return to placeholders; CON-01, the identity mock and the shared-module
extensions are removed; `npm run generate` rebuilds the pack at 2.0.0, the version F-048 left (this feature moves it to 2.1.0).
Nothing stored and no cloud resource needs undoing.
App registrations or register entries a person made in the UST sandbox tenant stay or go by that person's decision.
