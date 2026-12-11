# ADR-F040-04: CON-22 has its own service identity; the identity mock issues it messaging and workflow tokens only

**Status**: Proposed (G3). **Owner**: architect; security lead. **Date**: 2026-12-08. **Raised by**: plan review B1.

## Context

FR-002 needs CON-22 to act as the hub's service identity with the least permission that does the job. The identity mock's `client_credentials` grant knows one client, CON-01's directory connector, and gives it a Microsoft Graph token with the role `Directory.Read.All` (**Observed** `mocks/identity/oidc-routes.ts`, `token-claims.ts`). Borrowing it would send a directory-read token to SYS-020.

## Options

| Option | For | Against |
|---|---|---|
| **A. A second, separate client for CON-22 in the identity mock, with a fixed list of audiences and no role** | Least privilege; each mock can refuse the other's token | Changes F-004's mock and its contract (1.0.0 → 1.1.0) |
| B. Reuse CON-01's client and check only `idtyp: app` | No change | Directory role sent to SYS-020; breaks FR-002 |
| C. The messaging mock issues its own tokens | No F-004 change | The mock must accept only tokens of the mock identity service (FR-021) |

## Decision

Option A.

| Item | Value |
|---|---|
| Client id (simulated) | `srih-sim-messaging` (`CON22_CLIENT_ID`) |
| Credential name | `con-22-client-credential` (`CON22_CREDENTIAL_NAME`); the value is random for each start and held only in the local vault stand-in |
| Audiences | `https://servicebus.azure.net` (messaging), `https://logic.azure.com` (workflow) **[Confirm]** |
| Request | `grant_type=client_credentials`, `scope=<audience>/.default`, tenant `evo-sim` |
| Token claims | `aud` = the audience asked for, `idtyp: app`, `appid` = `oid` = `sub` = the client id, `simulated: true`; **no `roles` and no `scp`** |
| Refusals | wrong credential or unknown client → 401 `invalid_client`; a missing scope or an audience not in the list → 400 `invalid_scope` |

CON-01's client, token and behaviour do not change; it cannot obtain either new audience, and the Graph routes answer 403 to CON-22's token (it has no role).

**Contract change** (made by an implement task, before the code): `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml` 1.0.0 → 1.1.0: the `redeemToken` description names the second client, its two scopes and the `invalid_scope` refusal. No new path or form field (`scope` is already declared). `mocks/identity/identity-settings.ts` gains an optional `messagingClient { clientId, credentialName, audiences }`; absent, the mock behaves exactly as today.

**Sandbox**: a managed identity (CF-05). F-040 builds no managed-identity token source: the factory takes a `tokenSource(audience)` and refuses sandbox mode without one (DEC-F040-14).

## Consequences

- Tests T-ID-02 (the identity mock), T-MCK-02 (the messaging mock refuses CON-01's token and a wrong audience).
- The environment-profile schema is not changed; CON-22's values are `CON22_*` settings.
- The F-004 contract file is listed in F-004's G3 approval, so that approval will show it as changed. The implement task notes it in its status block and a person re-approves it at F-040's code gate.
- Rollback: removing the optional setting restores today's mock.

## Sources

`mocks/identity/` (observed); `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml` 1.0.0; SIM v1.5 §3.2, SIM-CON-06; NFR v1.5 NFR-SEC-A11; connector-framework-standard 2.7.0 CF-05, CF-20.
