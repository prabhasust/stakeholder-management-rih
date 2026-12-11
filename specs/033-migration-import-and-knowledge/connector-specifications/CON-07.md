# Connector specification (D11) — CON-07 Excel

**Ready for review (G3).** Copied to `connectors/excel-workbooks/SPEC.md` as a pointer at implement. Tested against
`mocks/excel-workbooks` in simulated mode; sandbox is run by a person against the UST simulation tenant.

## 1. Identity

| Field | Value |
|---|---|
| Connector name | Excel workbooks |
| Connector ID | `CON-07` |
| Target system | `SYS-022` Excel (catalogue 2.7.0: `pattern: bff + connector`, `acts_as: signed-in user`, classes `general`, `general-personal`, residency `<confirm tenant location; must be Australia>`, release MVP) |
| Wave | 1 |
| Mock service | `mocks/excel-workbooks` (built in F-033 before the connector, CF-17) |
| Acts as | The signed-in user only, in their own drive only (DEC-F033-04). No application permission, no service identity |
| Owner | Connector engineer (tech lead in this build) |
| Requirement IDs | FR-002, FR-030, FR-033 to FR-043; Stories 1, 4, 8 |
| Live in release | MVP (catalogue); this build refuses live on every path |

## 2. Pattern and port

- Pattern: BFF + connector (IA-01: hub access rules and Q5's class rule apply before anything is written; the target
  throttles).
- Port: `WorkbooksPort` 1.0.0 (`contracts/notes-workbooks-ports.md`).
- Called by: `services/bff/src/exports/workbooks-gateway.ts` (export, refresh, and the spreadsheet import step).
- Settings: `CON07_MODE`, `CON07_SIMULATED_URL`, `CON07_SANDBOX_URL`, `CON07_PROCESSING_LOCATION`,
  `CON07_REQUEST_LIMIT_PER_SECOND`, `CON07_SIMULATED_CA_PATH`.

## 3. Operations

| Operation | Direction | Graph v1.0 (`excel-graph.openapi.yaml` operationId) | Sync | Idempotent |
|---|---|---|---|---|
| Read a named table | read | `getItemByPath`, `listTableColumns`, `listTableRows` | sync | Yes |
| Write a list table | write | `getItemByPath`, `createWorkbookFile` (only when missing), `createSession`, `clearRange`, `writeRange`, `addTable`, `renameTable`, `closeSession` | sync | Yes: the same request gives the same workbook content (the sheet is cleared and rewritten) |
| Health | — | TLS connect only | sync | Yes |
| List of operations | — | none | sync | Yes |

Not offered (P-05): delete of a workbook or file, read or write of another user's file or another drive, sharing,
change notifications. The only file creation is the export workbook, with conflict `fail`.

## 4. Authentication and permissions

| Identity used | Type | Permission | Register entry |
|---|---|---|---|
| The signed-in user | delegated | `Files.ReadWrite` (the user's own files) | **Missing** for this use (**Observed**: register 2.7.0 holds `Files.ReadWrite.All` and `Files.Read.All` only for F-008 label work under CON-12, class `general`). Entry proposed in `plan.md` "Permissions to register" (OI-01). `Files.Read.All` / `Files.ReadWrite.All` are **not** used: other users' files are out of reach by design |

## 5. Data

| Hub field | Class | Sent to target? | Reason |
|---|---|---|---|
| path, table name, request id | `general` | Yes | to reach the user's own workbook |
| List columns and rows (export, refresh) | `general`, `general-personal` only | Yes | Q5 interim A, NFR-INT-08; any other column dropped by `filterDataClassFields` and named in the diagnostic |
| `SRIHAbout` rows (list, filters, sort, time, left-out names and count, simulated note) | `general` | Yes | FR-030, P-09 |
| Returned: spreadsheet columns in `allowedColumns` | `general`, `general-personal` | — | FR-002; other columns not passed on (FR-034) |

## 6. Limits and behaviour (**Proposal**)

| Item | Value |
|---|---|
| Rate limit | per-user limiter at half a test-only limit; SYS-022 records none; headroom F-036 (CF-07) |
| Time limit per attempt / budget | 8,000 ms / 30,000 ms per Graph request; a write's whole sequence ≤ 60,000 ms |
| Retries | 2 for reads; for writes only `createSession`, `clearRange` and `writeRange` (each idempotent on a cleared sheet); never sooner than `Retry-After` |
| Circuit breaker | 5 in a row → open 30,000 ms |
| Read table | ≤ 2,000 rows, ≤ 60 columns, 500 rows per request |
| Write table | ≤ 10,000 rows, ≤ 60 columns, written in blocks of 1,000 rows (`writeRange` per block) |
| Blank workbook | ≤ 65,536 bytes (ADR-F033-04) |

## 7. Errors

| Vendor response | Shared category | What the hub does |
|---|---|---|
| 400; a reply failing the contract | `bad_data` | nothing passed on |
| 401 | `unauthorised` | user signs in again |
| 403 | `forbidden` | report |
| 404 `itemNotFound`; table missing | `not_found` | refresh: "not found", nothing written |
| 409 `nameAlreadyExists` on create; file exists and `replaceExisting` false | `conflict` | the screen asks to confirm replacing |
| 429 + `Retry-After` | `throttled` | wait, retry within budget |
| 502, 503, 504, breaker open | `unavailable` | export not made; the user tries again |
| no reply in 8,000 ms | `timeout` | retry; a write timed out after sending → `outcome_unknown` to the user |
| same row twice (duplicate mode, read) | — | returned once (by row `index`); one migration row results |

## 8. Modes

| Mode | Address | Data | Available? |
|---|---|---|---|
| simulated | `https://127.0.0.1:3450/v1.0` (workbooks mock) | synthetic | Yes |
| sandbox | `https://graph.microsoft.com/v1.0`, UST simulation tenant | synthetic | Run by a person after OI-01, OI-03, OI-F017-03, OI-F033-03 |
| live | client tenant | real | Refused on every path in this build |

## 9. Tests

`test-strategy.md`: TS-06, TS-21 to TS-23, TS-25, TS-27, TS-32, TS-35, TS-36 (CON-07 rows), TS-34 (mock).

## 10. What the simulation cannot prove

That `Files.ReadWrite` confines the connector to the user's own drive on real OneDrive; that Excel for the web opens
the blank workbook and that `clearRange` with `applyTo: All` removes an earlier table so `addTable` can recreate it
(OI-F033-03, [Confirm]); real throttling; residency; consent records.

## 11. Operations

Payload-free diagnostics (target `CON-07`, operation, outcome, duration, retries, rows written as a count, request id
as `client-request-id`). No cell value is logged.

## 12. Certification checklist

- [ ] (all items in D11 section 12; ticked by a person before live, at a client only)

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/033-migration-import-and-knowledge/spec.md` | G2-approved | `92cc668ae574` |
| `governance/semantics/integration-catalogue.yaml` (SYS-022) | 2.7.0 | `14193be7f1d5` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
