# CON-08 record store connector: pointer to the approved specification

The approved text is `specs/005-record-store-connector-and/connector-specification.md` (FR-006, FR-008, SIM-CON-02, SIM-CON-08). This file does not repeat it.

- Target: `SYS-006` Dataverse, acting as the signed-in user. A service identity is refused before any call.
- Port: `port.ts` (contracts/record-store-port.md). No delete and no restore.
- Contract: `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`, the file the records mock also reads.
- Factory: `index.ts` is the only place `CON08_MODE` is read. It refuses `live`, a processing location outside Australia and an address that is not https; sandbox mode also needs a configured request limit (F-036 supplies it).
- Files: `record-store-connector.ts` (operations, retries, breaker, diagnostics), `write-once.ts` (exactly-once saves), `mapping.ts` (the only file with vendor column names), `vendor-errors.ts` (status to category), `web-api-client.ts` (https, TLS 1.2 or higher, the attempt limit), `settings.ts` (limits, classes), `failure.ts`, `contract.ts`.
- Limits, as built: 8,000 ms an attempt, 30,000 ms a call, 2 retries, never sooner than `Retry-After`, breaker opens after 5 failed calls for 30,000 ms, 50% of the configured request limit for each user. Where the build differs from the specification, `implementation-notes.md` says so.
- Tests: `tests/integration/record-store-*.test.ts`, `tests/unit/record-store-*.test.ts`, `tests/contract/record-store-*.test.ts`.
