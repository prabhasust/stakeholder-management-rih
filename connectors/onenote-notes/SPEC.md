# CON-06 OneNote notes connector — pointer

The approved specification is `S/connector-specifications/CON-06.md`, where S is `specs/033-migration-import-and-knowledge/`. The port is `S/contracts/notes-workbooks-ports.md` (`NotesPort` 1.0.0) and the Graph interface it calls is `S/contracts/onenote-graph.openapi.yaml`. The mock it is tested against is `mocks/onenote-notes/`, which is never imported from here.

The connector is read only: nothing creates, changes, moves or deletes (MS-33). It lists only notebooks the signed-in user owns, and it holds no copy of a page and logs no page content (FR-042).

| File | What it holds |
|---|---|
| `port.ts` | `NotesPort`, the hub types it returns and `NOTES_PORT_CAPABILITIES` (six names) |
| `mapping.ts` | The one place Graph names become hub names, and the page text extraction (tags dropped, entities decoded, whitespace folded, at most 100,000 characters) |
| `graph-client.ts` | One HTTPS call (TLS 1.2 or higher), the HTML read cut off at the ceiling, and the reply check against the contract file |
| `vendor-errors.ts` | Graph status to shared error category |
| `settings.ts`, `index.ts` | The mode, address, ceiling and residency checks, and the factory; live mode is refused |
| `connector.ts` | `listOwnNotebooks`, `listSections`, `listPages`, `readPage` (T061). Every request goes through the shared guard (T092); `health()` is a TLS connect plus the breaker state, never a notebook read; `stateReport()` is test-only |

Framework rules (T092, `connectors/shared/call-guard.ts`): the per-user limiter at half the configured (test-only) limit comes first, so a held-back request never reaches Graph; then the breaker (5 failures, open 30 s); then each attempt is cut off at 8 s and a throttled, unavailable or timed-out answer is repeated at most twice, with growing waits and never sooner than `Retry-After`, inside a 30 s call budget. A `Retry-After` longer than the time left ends the call as `throttled` with the wait. The request id is sent as `client-request-id` on every request and is in the diagnostic. The connector sends no request body, so the data-class filter has nothing to run on here. `lowerLimits` is a test-only setting that can only shorten the limits.

What simulation cannot prove (a person's sandbox run, `S/sandbox-handoff.md`; CON-06 §10): that real Graph limits a delegated `Notes.Read` token to the signed-in user's notebooks, how OneNote sharing shows up in `userRole`, the real request limit (the one here is test-only), and where SYS-005 processes data (OI-03).
