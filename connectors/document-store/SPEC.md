# CON-05 document store connector: pointer to the approved specification

The approved text is `specs/007-document-store-connector/connector-specification.md` (FR-011, FR-021, SIM-CON-02). This file does not repeat it.

- Target: `SYS-004` SharePoint document libraries, acting as the signed-in user for every file operation, the removal of the old item in a move across scopes included. The hub service identity is used for folder set-up only, and is refused outside simulated mode until OI-02 is approved.
- Port: `port.ts` (contracts/document-store-port.md). No caller delete and no label operation: labels are asked of CON-12 (F-008).
- Contract: `specs/007-document-store-connector/contracts/document-store-graph.openapi.yaml`, the file the documents mock also reads.
- Factory: `index.ts` builds the connector; `settings.ts` refuses `live`, a processing location outside Australia and an address that is not https.
- Files: `document-store-connector.ts` (operations, retries, breaker, limiter, diagnostics), `graph-operations.ts` (the only file with Graph addresses), `graph-client.ts` (https, TLS 1.2 or higher, the attempt limit, `client-request-id`), `vendor-errors.ts` (status to category), `access-checks.ts` (parent rule, remove check DS-10), `folder-directory.ts` and `folder-layout.ts` (library and folder ids by name), `store-once.ts` (exactly-once store), `move-within-library.ts`, `move-across-scopes.ts`, `move-repeat.ts` (in-move repeats), `folder-set-up.ts`, `mapping.ts`, `quick-xor-hash.ts`, `settings.ts`, `failure.ts`.
- Limits, as built: 8,000 ms an attempt, 30,000 ms a call, 840,000 ms a move, 2 retries, never sooner than `Retry-After`, breaker opens after 5 failed calls for 30,000 ms, 50% of the configured request limit for each user. Where the build differs from the specification, `specs/007-document-store-connector/implementation-notes.md` (§4a, T076) says so.
- "Every access logged" (FS-ACC-08) is met by CON-12's read of the SharePoint audit feed, not by this connector.
- Tests: `tests/integration/document-store-*.test.ts`, `tests/integration/documents-gateway*.test.ts`, `tests/unit/document-store-*.test.ts`, `tests/security/document-store-*.test.ts`.
