# CON-01 Entra directory connector

Reads users, groups and the members of a group from Microsoft Entra ID (`SYS-001`), read-only, as the service.
It is built on the F-002 connector framework in `connectors/shared/`.

- **Specification:** [connector-specification-con-01.md](../../specs/004-sign-in-with-entra/connector-specification-con-01.md)
- **Port:** `index.ts` (`DirectoryConnector`: `listUsers`, `listGroups`, `listGroupMembers`)
- **Connector:** `directory-connector.ts` (limits, mode, data classes, paging, retry, circuit breaker)
- **Mapping:** `graph-mapping.ts` (the one place Graph fields become canonical fields)
- **Service token:** `service-token.ts` (client credentials; the credential is read by name through `SecretStore`)
- **Mock:** the identity mock in `mocks/identity/`, described in
  [mock-specification-identity.md](../../specs/004-sign-in-with-entra/mock-specification-identity.md) and
  [identity-mock.openapi.yaml](../../specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml). This
  folder and the mock never import each other.
- **Tests:** `tests/contract/con-01-contract.test.ts`, `tests/integration/con-01-faults.test.ts`,
  `tests/integration/con-01-request-id.test.ts`, `tests/unit/con-01-*.test.ts`

Nothing in F-004 calls this connector on a user's request. The scheduled directory read is F-009's. The backend
never imports it.

Modes: `simulated` (the identity mock, this build) and `sandbox` (a person runs it). `live` is refused by
`selectConnectorMode`. The certification checklist in the specification (section 12) is unticked.
