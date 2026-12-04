# Mock service specification — Identity mock (D15)

Approved copy for G3. The mock is test code under `mocks/identity/`; it never ships (NFR-INT-10).

## 1. Identity

| Field | Value |
|---|---|
| Mock name | Identity mock (`mocks/identity/`) |
| Stands in for | `SYS-001` Microsoft Entra ID (sign-in and directory) — SIM 5.16 "Identity" |
| Serves connector | `CON-01`; the web app's sign-in; every later connector that acts as a user |
| Wave | 1 |
| Version of this mock | 1.0.0 |
| Real interface it copies | Microsoft identity platform v2.0 endpoints (OpenID Connect, authorization code with PKCE, client credentials) and Microsoft Graph v1.0 `users`, `groups`, `groups/{id}/members`. Copy date recorded at implementation in `getIdentityMockStatus.copiesInterface.copiedOn` |

> **Added by F-009** (source: `specs/009-joiners-movers-and-leavers/mock-specification-identity-f009.md`, D15).
> Version of this mock: **1.1.0** (`MOCK_VERSION` in `mocks/identity/status-route.ts`). `copiedOn` is updated when a
> person checks the Graph `members` and `users/{id}` `$select` behaviour against Microsoft's documentation, before
> sandbox (DEC-F009-08).

## 2. Operations offered

| Operation | Real address and method it copies | Notes |
|---|---|---|
| `getOpenIdConfiguration` | `GET https://login.microsoftonline.com/{tenant}/v2.0/.well-known/openid-configuration` | One per simulated tenant |
| `getSigningKeys` | `GET …/{tenant}/discovery/v2.0/keys` | `MOCK-KEY-` key identifiers |
| `showSignInPage`, `submitSignIn` | `GET/POST …/{tenant}/oauth2/v2.0/authorize` | Account name only; Cancel; refusals as Entra (50057 disabled, 50020 other tenant, 50034 unknown) |
| `redeemToken` | `POST …/{tenant}/oauth2/v2.0/token` | `authorization_code` (PKCE S256) and `client_credentials`; `refresh_token` refused. A user token lives `session.timeoutMinutes` (CHK017) and carries `acct: 0`; an application token carries the role `Directory.Read.All` (the one permission CON-01 uses, ADR-003) |
| `signOut` | `GET …/{tenant}/oauth2/v2.0/logout` | Ends the mock's sign-in session for that browser, then redirects, as Entra does, so the next sign-in asks for an account again (FR-009) |
| `listUsers`, `listGroups`, `listGroupMembers` | `GET https://graph.microsoft.com/v1.0/users`, `/groups`, `/groups/{id}/members` | `$select`, `$top`, `@odata.nextLink`; `client-request-id` logged |
| `issueTestToken`, `getIdentityMockStatus` | none (test control) | Need the F-002 mock-control credential. `issueTestToken` overrides: `lifetimeSeconds`, `audience`, `tenantKey`, `omitScope` (no `scp`), `omitGroupsClaim` (no `groups`, as overage) and `guestAccount` (`acct: 1`), so every backend refusal has a test with no test-signed token |

**Request log as the sign-in record (FR-011, CHK020).** The mock's request log records every operation with
its outcome, and for a refused sign-in (cancelled, disabled account 50057, other tenant 50020, unknown
account 50034) the error code and the request identifier. It never records the account name or email
address typed into the sign-in page. In sandbox and live mode the record is Entra ID's own sign-in log.

Contract file: `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml` (read by CON-01's contract
tests and the mock's own tests).

> **Added by F-009** (source: `specs/009-joiners-movers-and-leavers/mock-specification-identity-f009.md`, §2;
> contract `specs/009-joiners-movers-and-leavers/contracts/identity-mock-directory-changes.openapi.yaml`).
> - `listGroupMemberAccounts`: `GET /v1.0/groups/{id}/members?$select=id,accountEnabled` (Graph copy).
> - `getUserAccount`: `GET /v1.0/users/{id}?$select=id,accountEnabled` (Graph copy).
> - `applyDirectoryChange`: a control operation that applies one change (`enable_account`, `disable_account`, `add_membership`,
>   `remove_membership`) to the run state
>   (`mocks/identity/directory-change-route.ts`).
> - The scenario engine intake for `identity.change`, which plays planned change records
>   (`mocks/identity/identity-engine-intake.ts`).

## 3. State and seed

| What it holds | Seeded from | Reset returns it to |
|---|---|---|
| 2 simulated tenants (Evo-Sim, Gov-Sim), 70 users, 12 groups, memberships | `data/synthetic/seeds/sys-001.json` (content type 24 at T, cast files, invented names) | The seed, re-based to the current simulation time (FR-027) |
| Signing keys | Generated in memory | New keys (old tokens stop working) |
| Authorization codes, mock sessions | Created during the run | Empty |
| Request log | Created during the run | Empty |

The mock refuses a seed whose `packVersion` differs from the current pack (FR-028), or that fails
`identity-seed.schema.json`, and does not report ready.

> **Added by F-009** (source: `specs/009-joiners-movers-and-leavers/mock-specification-identity-f009.md`, §3 and §4).
> - Seed: adds `data/synthetic/seeds/sys-001-changes.json` (pack 2.5.0, planned change records) and one support group
>   with no members at T. Account kinds and counts are unchanged (43, 25, 1, 1).
> - Behaviour: a change is applied to the run state and logged (`applyDirectoryChange`); the next token issued reflects
>   it. A disabled account is refused sign-in (existing 50057). Reset restores the seed. In simulated mode only, the
>   PAM mock's `onSupportGroupChange` hook applies support-group changes (`scripts/pam-identity-bridge.ts`).

## 4. Access copy (early warning, not evidence — NFR-INT-11)

| Rule copied | How |
|---|---|
| Only the signed-in account's own token | Codes and tokens are issued for the account that signed in, with its own `oid` and `groups` |
| Disabled account cannot sign in | `accountEnabled: false` → `access_denied` (50057), no code |
| Account of another tenant cannot sign in at this tenant | → `access_denied` (50020), no code |
| Directory reads need the application read role `Directory.Read.All` | Token without the role → 403 (a user's token carries no application role) |
| Mock tokens work only at this run's mock | `mock-token-verifier.ts` checks signature with this run's keys and issuer |
| Seed `permittedViewers` | A listing returns every user's record, and a user may see only their own (P-02), so directory listings are returned only to the CON-01 service identity: a user token gets 403 and no token gets 401. The mock offers no single-user read in F-004; a user sees their own identity through the backend's `GET /api/me`, built from their token |

## 5. Fault modes (F-002 `fault-modes.ts`, set per run)

| Mode | Behaviour |
|---|---|
| Down | 503 with the copied error body on every operation except status |
| Slow | 10-second delay, then the normal reply |
| Throttled | 429 with `Retry-After: 30` and the copied error body |
| Bad data | 502 with a malformed body that fails the 200 schema |
| Duplicate | List operations return the same item twice; single-object replies are doubled into an array that fails their schema |

The fault fixtures in `data/synthetic/faults/sys-001/faults.yaml` (one duplicate, one malformed item) are the
items used by `duplicate` and `bad_data`; they are outside the seed's volume counts (FR-029).

> **Added by F-009** (source: `specs/009-joiners-movers-and-leavers/mock-specification-identity-f009.md`, §5).
> The five SIM-MCK-05 modes apply to the two new Graph reads (`listGroupMemberAccounts`, `getUserAccount`), proved by
> `tests/integration/con-01-member-accounts-faults.test.ts` (T016). The delta also names the change route; as built,
> `applyDirectoryChange` is test control like the status page, so a fault set for CON-01's reads does not block it
> (`mocks/identity/identity-mock-server.ts`). Recorded in F-009 `implementation-notes.md` (T056).

## 6. What this mock leaves out

| Left out | Why it matters | Confirmed in sandbox by |
|---|---|---|
| ~~Joiner, mover or leaver change on request (SIM 5.16)~~ — **removed by F-009** (source: `specs/009-joiners-movers-and-leavers/mock-specification-identity-f009.md`, §6): the mock now applies changes | Access change timing | F-009 |
| Multi-factor authentication, Conditional Access, device rules | NFR-SEC-A02, NFR-SEC-A09 | IT-01, a person, F-036 |
| Refresh tokens and silent renewal | Session continuity | A person in sandbox |
| Group-claim overage | Large group counts | A person in sandbox (DG-15) |
| Real throttling thresholds | Rate-limit headroom | A person in sandbox (DG-05) |
| Delta queries, `$filter`, `$search`, `$expand` | CON-01 does not use them | n/a |
| Consent prompts and admin consent | Permission approval | Security lead, sandbox |
| Guest (B2B) accounts in the seed | A Gov-Sim user invited into Evo-Sim would carry the trusted tenant's issuer | The backend refuses a guest as `not_allowed` (FR-037, decided CHK013). The seed holds no guest; a guest token is issued with `issueTestToken` `guestAccount`; the optional claim `acct` on the real app registration is confirmed by a person in sandbox (DG-15) |

> **Added by F-009** (source: `specs/009-joiners-movers-and-leavers/mock-specification-identity-f009.md`, §6 Cannot
> prove and the PAM mock D15 row).
> - Cannot prove: how fast a real directory change reaches the platform; how platform teams tied to directory groups
>   follow a change (FR-016). Both are for a person in sandbox.
> - PAM mock (F-008, `mocks/sys-012-privileged-access/`): an optional `onSupportGroupChange` hook and a `pam.request`
>   engine intake. The PAM mock's left-out item "the change to the directory group" is now applied to this mock in
>   simulated mode (F-009, `scripts/pam-identity-bridge.ts`).

## 7. Safety checks

- [ ] Holds synthetic data only
- [ ] Accepts mock tokens only; refuses a real token
- [ ] Lives under `mocks/`; no product code imports it; not in any deployable package
- [ ] Starts with the other mocks from one command, with no tenant and no internet
- [ ] Carries the "SIMULATED DATA" marker on anything it returns for display (sign-in page; `simulated` claim)

## 8. Tests

| Test | Result |
|---|---|
| Connector contract tests pass against the mock | To run at implementation |
| Each fault mode behaves as specified | To run at implementation |
| A real-looking token is refused | To run at implementation |
| The mock-only patterns hold: UPN and mail on the two simulation domains, `SIM ` group names, `MOCK-KEY-` key identifiers, users-only group members (kept here, not in the parity contract) | To run at implementation |
| A refused sign-in is in the request log with outcome, error code and request identifier and no account name | To run at implementation |
| Same contract tests give the same result in sandbox (run by a person) | Person-run; F-036 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/D15-mock-service-specification.md` | 2.7.0 | Template |
| `governance/baseline/integration-simulation-spec.md` | v1.5 (SIM 5.16, SIM-MCK-*, SIM-M365-*) | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `specs/002-connector-framework-and-mock/plan.md` | G3-approved | `03b84aa6cf4f` |
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1; pending re-approval at G3 | `e47ecd0ebdc5` |
