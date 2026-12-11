# CON-07 Excel workbooks connector — pointer

The approved specification is `S/connector-specifications/CON-07.md`, where S is `specs/033-migration-import-and-knowledge/`. The port is `S/contracts/notes-workbooks-ports.md` (`WorkbooksPort` 1.0.0) and the Graph interface it calls is `S/contracts/excel-graph.openapi.yaml`. The mock it is tested against is `mocks/excel-workbooks/`, which is never imported from here.

| File | What it holds |
|---|---|
| `port.ts` | `WorkbooksPort`, the hub types it returns and `WORKBOOKS_PORT_CAPABILITIES` (four names) |
| `mapping.ts` | The one place Graph names become hub names; keeps only the columns the caller may read |
| `graph-client.ts` | One HTTPS call (TLS 1.2 or higher) and the reply check against the contract file |
| `vendor-errors.ts` | Graph status to shared error category |
| `settings.ts`, `index.ts` | The mode, address and residency checks, and the factory; live mode is refused |
| `connector.ts` | `readTable` (T038), `writeListTable` (T072). Every request goes through the shared guard (T093); `health()` is a TLS connect plus the breaker state, never a workbook read; `stateReport()` is test-only |

Framework rules (T093, `connectors/shared/call-guard.ts`): the per-user limiter at half the configured (test-only) limit comes first, so a held-back request never reaches Graph; then the breaker (5 failures, open 30 s); then each attempt is cut off at 8 s and a throttled, unavailable or timed-out answer is repeated at most twice, with growing waits and never sooner than `Retry-After`, inside a 30 s call budget. A write is repeated only when throttled, because a write that timed out may have been made. The class filter on write drops a column of a class SYS-022 does not carry and names it in the diagnostic, never sending its header or values. The request id is sent as `client-request-id` on every request and is in the diagnostic. `lowerLimits` is a test-only setting that can only shorten the limits.

What simulation cannot prove (a person's sandbox run, `S/sandbox-handoff.md`; CON-07 §10): that real Graph limits a delegated `Files.ReadWrite` token to the signed-in user's own drive, that the blank workbook opens in Excel for the web, that `clearRange` removes a table before `addTable`, the real request limit (the one here is test-only), and where SYS-022 processes data (OI-03).
