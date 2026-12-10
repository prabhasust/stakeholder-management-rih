# CON-07 Excel workbooks connector — pointer

The approved specification is `S/connector-specifications/CON-07.md`, where S is `specs/033-migration-import-and-knowledge/`. The port is `S/contracts/notes-workbooks-ports.md` (`WorkbooksPort` 1.0.0) and the Graph interface it calls is `S/contracts/excel-graph.openapi.yaml`. The mock it is tested against is `mocks/excel-workbooks/`, which is never imported from here.

| File | What it holds |
|---|---|
| `port.ts` | `WorkbooksPort`, the hub types it returns and `WORKBOOKS_PORT_CAPABILITIES` (four names) |
| `mapping.ts` | The one place Graph names become hub names; keeps only the columns the caller may read |
| `graph-client.ts` | One HTTPS call (TLS 1.2 or higher) and the reply check against the contract file |
| `vendor-errors.ts` | Graph status to shared error category |
| `settings.ts`, `index.ts` | The mode, address and residency checks, and the factory; live mode is refused |
| `connector.ts` | `readTable` (T038). `writeListTable` (T072) and `health()` (T092) are stubs that refuse `unavailable` and send nothing (A-T1, A-T2) |

Retry, time limit, circuit breaker, per-user limiter and the data class filter on writes are T092 and T093.
