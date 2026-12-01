# F-004 sandbox run sheet (H8)

**For:** a person with access to the UST sandbox tenant (Evo-Sim). Mode: sandbox. Nothing here is run by the build
agent, and nothing here runs against a client tenant. Record each result in the table at the end and give the sheet
to F-036 for the certification record.

Before you start: set `directoryConnector.rateLimit` in the sandbox profile to the real value (DG-05: the fixture
value is a placeholder and no approved source gives one). Use `environments/` for the sandbox profile (a person
places it, DG-08). Use synthetic accounts only.

| # | Check | Steps | Expected result | Requirement | Result (pass / fail, date, who) |
|---|---|---|---|---|---|
| 1 | IT-01 sign-in with multi-factor | Open the web app, sign in as a hub test user in the sandbox tenant | Multi-factor is asked for by Entra ID; the app shows the user's own name and groups after `GET /api/me` returns 200 | FR-010, NFR-SEC-A02 | |
| 2 | IT-115 parity against Evo-Sim | Run `tests/contract/con-01-contract.test.ts` with `mode: sandbox` against Evo-Sim | The same assertions pass as in simulated mode | FR-015, FR-018 | |
| 3 | SC-002 sandbox half | Sign in as an account of the other tenant | The backend refuses with 401 and no hub record is returned | FR-005, SC-002 | |
| 4 | SC-009 sandbox half | Sign in as each account kind the sandbox has | Outcome equals the answer key's expected outcome for the kind | FR-035, SC-009, SIM-DAT-10 | |
| 5 | Guest claim | Sign in as a guest account; read the `acct` claim | `acct` is `1` and the backend refuses with 403 `guest_account`. If the claim is missing, set it as an optional claim on the hub app registration (DG-15) | FR-037 | |
| 6 | Group claim | Sign in as a user in more than 200 groups, if the tenant has one | The token has no `groups` claim; the backend refuses with 403 and logs `group_claim_missing`; the hub app registration lists the hub groups | FR-034 | |
| 7 | Graph refuses a mock token | Send a token from the identity mock to Graph | 401 | FR-007, SIM-DIR-03 | |
| 8 | Backend refuses a mock token | Start the backend with the sandbox profile and send it a mock token | 401, logged reason `mock_token_refused`, before any key is fetched | FR-007 | |
| 9 | Throttling | Use the local proxy (SIM-DIR-02) to return 429 with `Retry-After` for CON-01 | CON-01 waits the stated time, never loops past its retry limit, then reports `throttled` | FR-008, SIM-CON-04 | |
| 10 | Token lifetime and renewal | Sign in, leave the page idle for `session.timeoutMinutes`, then act | The user is signed out with the session message; silent renewal with a refresh token is Entra ID behaviour and is observed here | FR-009, NFR-SEC-A09 | |
| 11 | Real rate limit | Confirm the sandbox profile holds the real `directoryConnector.rateLimit` | CON-01 starts; with the placeholder it must not be used in sandbox mode | DG-05 | |
| 12 | Request identifier | Read Entra ID's sign-in and audit logs after check 2 | The `client-request-id` of each listing appears | FR-017 | |

Stop at any failure. Do not turn on `live` mode: it exists only in a client environment (AGENTS.md).
