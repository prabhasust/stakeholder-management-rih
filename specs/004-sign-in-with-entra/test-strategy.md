# Test strategy — F-004 Sign-in with Entra ID (D07)

## Levels and suites

| Level | Tool | Suite | Counts as evidence for |
|---|---|---|---|
| Unit (domain rules, mapping, generator checks) | Vitest | Simulated, every change | Logic |
| Contract (BFF responses, mock responses, CON-01 against the identity-mock contract, seed and answer-key schemas) | Vitest + `ajv` (undeclared properties refused) | Simulated | Interface shape |
| Simulation (identity mock, five fault modes, CON-01) | Vitest integration | Simulated | Early warning only (NFR-INT-11) |
| Component (sign-in states and messages) | Vitest + React Testing Library + `jsdom` | Simulated | UI behaviour |
| End to end and accessibility | Playwright + axe | Simulated | Journey, WCAG 2.1 AA checks |
| Security | Vitest (log scan, bundle scan), `check_graph_scopes.py`, secret scan | Simulated | Controls in threat-model.md |
| Sandbox (IT-01, IT-115 sandbox half, SC-002 and SC-009 sandbox half, DG-05, DG-15) | Same tests, real Evo-Sim and Gov-Sim | Run by a person | Access rules and platform behaviour (only sandbox counts here) |

## Test-first rule and naming

Every task that changes behaviour starts with a test that fails for the stated reason, then the code that
makes it pass (P10). Test names start with the trace ID, for example
`it("FR-034 refuses a valid token with no hub group as not_allowed", …)`. A test asserts what a caller
observes: a status, a problem `type`, a body, a log line, a rendered message.

## Test data

Only the identity seed `sys-001`, the fault fixtures and synthetic fixture profiles in
`tests/fixtures/environment-profiles/`. Tokens come from the identity mock (`issueTestToken`) or a real
sign-in in the mock. No real tenant, account or token.

## Requirement → test (simulated unless stated)

| Requirement | Test (proposed file) | Pass criterion |
|---|---|---|
| FR-001, Story 1 sc. 2 | `tests/e2e/sign-in.spec.ts` | Sign-in page offers only "Sign in with your organisation account"; no password field or other route |
| FR-002, SC-007 | `tests/security/web-bundle-secrets.test.ts` | Built web app holds no secret pattern, `client_secret`, or app-only permission |
| FR-002 (only direct call) | `tests/e2e/sign-in.spec.ts` (network record); dependency-cruiser | Every browser request during the journey goes to the web app's own origin (`/api`) or the trusted issuer's authority; any other origin fails the test |
| FR-003, Story 1 sc. 3 | `tests/e2e/route-guard.spec.ts` | Every route before sign-in shows only the sign-in page; no hub content element |
| FR-004, IT-102, SC-001 | `tests/e2e/sign-in.spec.ts`; `tests/integration/all-hub-users-sign-in.test.ts` | Each of the hub-user accounts (`hub_user_active`, new starter included) **signs in through the sign-in path, not by `issueTestToken`**: authorize with a PKCE challenge, `submitSignIn` as that account, `redeemToken` with the code and verifier, then `/api/me` with the token received (as the FR-035 row does for Gov-Sim). Each gets 200 with exactly its seeded groups. The expected number is the count of `hub_user_active` entries in the answer key: 43 with the one `no_hub_group` account proposed in P-08 |
| FR-005, SC-002 | `tests/integration/bff-refusals.test.ts` | Missing, malformed, altered, expired, wrong-audience, missing-scope (`omitScope` override), wrong-issuer (Gov-Sim-issued token for an Evo-Sim account) tokens → 401 `not_signed_in`, no `SignedInUser`. Every reply, 400 and 429 included, carries `X-Request-Id` |
| FR-037, SC-012, T-29 | `tests/integration/bff-refusals.test.ts` | A hub-group account's token issued with `guestAccount` → 403 `not_allowed`, log reason `guest_account`, no hub data; the same account without it → 200 |
| FR-005 (no `groups` claim) | `tests/integration/bff-refusals.test.ts` | Token issued with `omitGroupsClaim` → 403 `not_allowed`, log reason `group_claim_missing` |
| Backend outcome order (T-05, review fix 1) | `tests/unit/auth-decision.test.ts` | A mock token at a sandbox profile is refused `mock_token_refused` before any key fetch: the key-fetch spy is never called, and the result is the same with the key endpoint down; a wrong-signature mock token is `mock_token_refused`, not `token_signature_invalid`; a table test fixes the order of the refusal reasons |
| T-28 | `tests/integration/key-refetch.test.ts` | 50 forged tokens with distinct unknown `kid` values inside the cool-down → at most 1 key refetch in the mock request log; all 401 |
| FR-005, SC-002 Gov-Sim | `tests/integration/gov-sim-refused.test.ts` | 25 of 25 Gov-Sim tokens → 401, 0 hub records; web sign-in with a Gov-Sim account at the evo-sim authority → no code issued |
| SC-002 sandbox half (G2 note) | Same tests, person-run | No Gov-Sim account obtains hub data, whether the identity service refuses at sign-in or the backend refuses the token |
| FR-006 | `tests/unit/con-01-identity.test.ts`; architecture review | CON-01 calls carry `identity.kind: "service"`; the backend has no import of CON-01 |
| FR-007, Story 2 sc. 4, 5 | `tests/integration/mock-token-modes.test.ts`; `tests/unit/environment-profile.test.ts` | Backend with sandbox fixture profile refuses a mock token (401 `mock_token_refused`, with the issuer's keys unreachable as in a no-internet run, and reachable); mock refuses a token signed by a foreign key (401). The profile loader refuses a sandbox or live profile with a loopback address (`localhost`, `127.x.x.x`, `[::1]`, `0.0.0.0`) in `trustedIssuer`, `metadataUrl`, `tokenUrl` or `graphBaseUrl`, refuses `mode: simulated` with `environment: client`, and refuses `timeLimitSeconds` not greater than `slowNoticeSeconds`. "MUST NOT work against a real system" is shown in simulated mode by construction, checked by test: mock tokens are signed only with keys generated in memory (none written to disk or the repository), carry a loopback issuer, a `MOCK-KEY-` key identifier and a synthetic `tid`, so no Microsoft service can verify them. A person confirms in sandbox that Graph refuses a mock token (401), F-036 |
| FR-008, SC-003, Story 3 | `tests/e2e/sign-in-faults.spec.ts`; `tests/integration/con-01-faults.test.ts` | Each fault mode: plain message shown, no hub content; CON-01 maps to the taxonomy, waits for Retry-After, opens the circuit, keeps one item per `id`, returns no partial list |
| FR-009, Story 1 sc. 5, 9, SC-010 | `tests/unit/use-session-timeout.test.ts`; `tests/e2e/sign-out.spec.ts` | The time-out is idle: user actions reset the timer, and a user who acts just before the time-out is not signed out; the mock's token lifetime equals `session.timeoutMinutes`. After the time-out with no action, the user sees the sign-in page and message; after sign-out the mock asks for an account again, a second user sees only their identity, and page, session storage and local storage hold nothing of the first |
| FR-010 | e2e (no other route); IT-01 person-run | No bypass control; MFA proved in sandbox |
| FR-011, Story 2 sc. 7, SC-011 | `tests/security/auth-log.test.ts` | One backend log line per request that reaches the backend, with outcome, reason, request ID; no name, email, UPN or token. A sign-in the identity service refuses (cancelled, disabled leaver, Gov-Sim account at the Evo-Sim authority) is one entry in the identity mock's request log with outcome, error code and request identifier, and the account name typed into the page is nowhere in it |
| FR-012 | `python3 governance/scripts/check_graph_scopes.py`; `tests/security/web-bundle-secrets.test.ts` | Passes with every used scope approved; the built web app requests no `User.Read` or other Graph scope, only `openid`, `profile` and `access_as_user` |
| FR-013, Story 4 sc. 8 | `tests/unit/secret-store.test.ts`; secret scan | Credential read by name from the stand-in; scan finds no secret |
| FR-014, Story 3 sc. 6 | `tests/integration/con-01-faults.test.ts` | Time limit, retries and Retry-After behave with the profile settings. A call that fails all its retries opens the circuit; during `failurePeriodSeconds` the next call returns `unavailable` and the mock's request log shows no new request; after the period CON-01 calls again |
| FR-018 (mixed members) | `tests/contract/con-01-contract.test.ts` | A member page holding a user, a group and a service principal gives the user only, with the other two counted in diagnostics and no `bad_data` |
| FR-015, Story 4 sc. 2 | `tests/unit/con-01-modes.test.ts`; contract tests person-run in sandbox | Same code, mode by setting; live refused in `simulation` |
| FR-016, Story 4 sc. 3, 5 | `tests/unit/con-01-data-class.test.ts` | Unapproved class dropped and logged; non-Australian location refused |
| FR-017, Story 4 sc. 4 | `tests/integration/request-id.test.ts` | Segment 1: the web app's `X-Request-Id` appears in the backend log. Segment 2: the request identifier in the request context given to CON-01 appears in CON-01's diagnostics and, as `client-request-id`, in the mock request log. The one request through all four is F-005's (DG-04, decided) |
| FR-018, FR-019 | Review of connector-specification-con-01.md; folder check | Specification, contract, mapping and test files exist; CON-01 and mock in separate folders |
| FR-020, FR-021, Story 6 sc. 2 | `tests/contract/identity-mock-contract.test.ts`; `tests/unit/identity-mock-patterns.test.ts` | Every operation's replies match `identity-mock.openapi.yaml`; key or token required; status lists version, copied interface, left-out items; a directory read with a user token (no `Directory.Read.All` role) → 403. The mock-only patterns (simulation domains, `SIM ` groups, `MOCK-KEY-` identifiers, users-only members) are asserted in the second file, not in the parity contract |
| FR-022, Story 5 sc. 8 | `tests/integration/identity-mock-reset.test.ts` | After changes and reset, state equals the seed and old tokens fail |
| FR-023, SC-006 | `tests/integration/local-start.test.ts` (extended) | All mocks ready within 5 minutes, no network |
| FR-024, SC-004 | `tests/unit/generate-directory.test.ts` | Two builds byte-identical; counts 45/25/≥1/1 |
| FR-025, Story 1 sc. 8 | Same | Every SIM 6.2 persona has a `hub_user_active` account |
| FR-026, SC-005 | Same + schema test | Every item has scope, sensitivity, responsible person, permitted viewers; an item missing one fails |
| FR-027 | `tests/unit/identity-seed-rebasing.test.ts` | Offsets re-based at start |
| FR-028 | `tests/integration/identity-seed-version.test.ts`; `tests/unit/all-seeds-pack-version.test.ts` | Seed with another pack version refused; mock not ready. Every seed under `data/synthetic/seeds/` (all mocks) carries pack version 1.1.0 |
| FR-029, FR-030 | `tests/unit/generate-directory.test.ts` | No item outside the pack except fixtures; `realInterfaceForm` equals `mockSeedForm` content |
| FR-031, SC-005 | `tests/unit/identity-answer-key.test.ts` | Every CON-01 test ID has an entry; file never imported by `apps/` or `services/` |
| FR-032 | `tests/unit/directory-safety.test.ts` | Simulation domains only; no identifier shapes; markers present; `nameScreening` recorded |
| FR-033 | `tests/unit/generation-log.test.ts`; `tests/integration/identity-seed-review.test.ts`; `tests/unit/directory-labels.test.ts` | Each generation and regeneration logged; the log holds the review record's path and hash and no name; `pending` until the record exists. Outside the generator's own tests, the seed loader refuses a seed whose review record is missing, pending or rejected, or whose hashes differ, and loads one with an approved record (T-30). Each group display name and job title equals a cell of the SIM 6.2 or SYN 5.3 table, with the baseline hashes logged |
| FR-034, SC-008 | `tests/integration/bff-refusals.test.ts` | `no_hub_group` account → 403 `not_allowed`, 0 hub records |
| FR-035, SC-009 | `tests/integration/account-kinds.test.ts` | All 70 accounts: observed outcome equals the answer key. An account counts as `not_signed_in` when the identity service issues no token for it, or when the backend returns 401 for its token; both are the one FR-035 outcome. Each Gov-Sim account signs in at the Gov-Sim tenant and its token is presented to the backend |
| FR-036, Story 2 sc. 8, 9 | Same | Major projects lead: sign-in refused, no code; new starter: signed in |
| NFR-001 | `tests/e2e/accessibility.spec.ts` | axe: no violations at WCAG 2.1 AA on every sign-in state, including the identity mock's sign-in page, which a user sees in simulated mode; message text passes a content review by a named reviewer for about Year 8 level, recorded at G5 (NFR-UX-09; no readability tool) |
| NFR-002 | `tests/integration/tls.test.ts` | TLS 1.1 handshake refused, TLS 1.2 accepted, plain HTTP refused on all three servers |
| NFR-003, NFR-004 | Seed safety tests; offline start test | Synthetic only; works with no network |

## Coverage and exclusions

Every FR, NFR and SC has at least one test above. Excluded from simulated evidence: MFA, Conditional Access,
real throttling, group overage, real consent — sandbox, run by a person, collected at F-036.

## Sign-off

| Level | Who | Gate |
|---|---|---|
| Unit, contract, simulation, component, e2e | Tech lead (code review) | G5 |
| Accessibility | Tech lead with axe evidence | G5/G6 |
| Security tests and threat-model controls | Security lead | G3 (design), G6 (evidence) |
| Sandbox results | Person running sandbox | G6/F-036 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1; pending re-approval at G3 | `e47ecd0ebdc5` |
| `governance/approvals/004-sign-in-with-entra/G2.yaml` | 2026-12-01 (SC-002 note) | `e8c95060b710` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
