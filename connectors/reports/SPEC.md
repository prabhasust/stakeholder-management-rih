# CON-10 reports connector — specification pointer

The specification of this connector is `specs/027-dashboards-and-role-based/connector-specification.md`. This file is
finished in T024, when the connector's behaviour exists; until then it only says where the facts are.

| What | Where |
|---|---|
| The five operations, identity, results and data classes | `specs/027-dashboards-and-role-based/contracts/reports-port.md`, written as `port.ts` |
| The settings (`CON10_*`), modes and refusals | `specs/027-dashboards-and-role-based/data-model.md` §11, written as `settings.ts` |
| The vendor interface and the dataset columns | `specs/027-dashboards-and-role-based/contracts/reports-powerbi.openapi.yaml`, read by `mapping.ts` |

Built so far (T007): `port.ts`, `settings.ts`, `mapping.ts`. Not built yet: the vendor client, the connector and its
factory (T023), and retry, breaker, limiter and size limits (T060).
