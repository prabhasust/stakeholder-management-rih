# CON-01 Entra directory connector

Reads users, groups and the members of a group from Microsoft Entra ID (`SYS-001`), read-only, as the service.
It is built on the F-002 connector framework in `connectors/shared/`.

- **Specification:** [connector-specification-con-01.md](../../specs/004-sign-in-with-entra/connector-specification-con-01.md)
- **Port:** `index.ts` (`DirectoryConnector`: `listUsers`, `listGroups`, `listGroupMembers`; F-009 adds
  `listGroupMemberAccounts` and `getUserAccount`, below)
- **Connector:** `directory-connector.ts` (limits, mode, data classes, paging, retry, circuit breaker)
- **Mapping:** `graph-mapping.ts` (the one place Graph fields become canonical fields)
- **Service token:** `service-token.ts` (client credentials; the credential is read by name through `SecretStore`)
- **Mock:** the identity mock in `mocks/identity/`, described in
  [mock-specification-identity.md](../../specs/004-sign-in-with-entra/mock-specification-identity.md) and
  [identity-mock.openapi.yaml](../../specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml). This
  folder and the mock never import each other.
- **Tests:** `tests/contract/con-01-contract.test.ts`, `tests/integration/con-01-faults.test.ts`,
  `tests/integration/con-01-request-id.test.ts`, `tests/unit/con-01-*.test.ts`

Nothing in F-004 calls this connector on a user's request. The backend never imports it.

## F-009: the two reads of the directory pick-up

The directory pick-up (`services/bff/src/directory-access/`) reads through two operations, as the service, on a
schedule and on demand. The start script builds the connector and hands the backend only these two reads
(`scripts/simulated-pickup-directory.ts`). Delta: [connector-specification-con-01-f009.md](../../specs/009-joiners-movers-and-leavers/connector-specification-con-01-f009.md).

- **`listGroupMemberAccounts(groupObjectId)`**: `GET /v1.0/groups/{id}/members?$select=id,accountEnabled&$top=999`,
  every page by `@odata.nextLink` (same origin only). Returns `{objectId, accountEnabled}` for user members; other
  member types are skipped and counted. All or nothing: a failed page fails the read. Nested groups are not expanded
  (DEC-F009-05): a pick-up group must hold its users directly.
- **`getUserAccount(userObjectId)`**: `GET /v1.0/users/{id}?$select=id,accountEnabled`; 404 is `not_found`. Called only
  for a user who has left every pick-up group, so a disabled leaver is kept and refused.
- **`refusedGroupIds`**: groups the connector refuses as `forbidden` before any request is sent. The start sets it to
  F-008's support group, which the pick-up must never read (F-009 Q7, IA-16).
- **Limits:** the pick-up's own `callTimeLimitSeconds` and `retryLimit` (`directoryPickup` settings) replace the
  connector's. Only `timeout`, `unavailable` and `throttled` are retried; `bad_data` is reported, not retried.
- **Permission:** `Directory.Read.All` (application), already approved; no new scope.
- **Tests:** `tests/contract/con-01-member-accounts.test.ts`, `tests/security/f009-support-group-not-read.test.ts`,
  `tests/security/f009-directory-permissions.test.ts`.

Modes: `simulated` (the identity mock, this build) and `sandbox` (a person runs it). `live` is refused by
`selectConnectorMode`. The certification checklist in the specification (section 12) is unticked.
