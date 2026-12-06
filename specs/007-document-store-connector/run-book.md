# F-007 run book, monitoring and rollback

**Ready for review.** Simulated mode only. Nothing is deployed; there is no tenant or cloud resource to operate. Sandbox steps are a person's (`sandbox-handoff.md`).

## 1. Start the documents mock

| Step | Command or file | What you see |
|---|---|---|
| Start every local mock, the documents mock included | `npm run start:local` (`scripts/start-local.ts`) | The documents mock listens on `https://127.0.0.1:3444/v1.0` (`DOCUMENTS_MOCK_PORT` changes the port), on the same run manager as the other mocks, ready within 5 minutes (T-STR-01) |
| If it refuses to start | the error line printed by `npm run start:local` | A seed from another pack version (`data/synthetic/seeds/sys-004.json`; run `npm run generate`), a contract mismatch, or no `openssl` on the path |
| Its rules and version | `mocks/document-store/SPEC.md`; `createDocumentsMock(...).describe()` (`mocks/document-store/description.ts`) | DS-01 to DS-10 and which it applies |

## 2. Read the mock's status view

| What | Command or file | What it holds |
|---|---|---|
| A run's status, through mock-control | `GET /v1/mock-runs/{runId}/status` on the mock-control address (`mocks/shared/mock-control-server.ts`) | Run state, fault mode, simulated clock and the request log; each documents request is recorded as `operation:status` with its request id, never a file name, content or token |
| The documents view for one persona | `statusView(runId, personaId)` (`mocks/document-store/server.ts`) | The run's fault mode and requests, without any item the persona may not see (SIM-MCK-07) |
| Connector calls | each call's diagnostic (`onDiagnostic` setting, `connectors/document-store/document-store-connector.ts`) | Target, operation, outcome (`success` or a shared category), duration, retries, the request id, and the names of fields the data-class filter dropped (T082) |

## 3. A move that did not complete

A move across scopes that fails after its in-call repeats (500 ms doubling, at most 30,000 ms, until 840,000 ms from the request) returns `IncompleteMove` in the failure's details (`connectors/document-store/port.ts`).

| Step | Command or file | What happens |
|---|---|---|
| The gateway reports it | `services/bff/src/documents/documents-gateway.ts` `moveDocument` | One F-008 `flow.failed` event (`detail: step=<failedStep>;flowId=document-move`) and one alert to F-006 (`HeldMoveAlert`) |
| Read the hub status | `hubStatusOfMove(result)` in the same file | `moving` when `holdState` is `held_unreachable` (the old item is removed and the copy is not yet promoted); otherwise no change |
| Repeat it | call the gateway's `moveDocument` again with the same `hubDocumentId`, `from` and `parent`, and `journal` set to the `IncompleteMove.journal` returned, unchanged. F-006's cascade does this; it holds the entry in `srih_incompletemove` (DEC-F006-21) | The connector reads the journal: if the old item was removed by the earlier try and the staged copy is there, it promotes the copy and answers `moved` |
| A repeat answers `bad_data`, field `from` | the failure's `details` | The `from` item is not this move's. Nothing was deleted or promoted. A person checks the record's `driveItemId` |

## 4. Rollback

Rollback is **reverting the F-007 merge commit** (`git revert -m 1 <merge commit>`), then `npm ci`, `npm run generate` and `npm test`. There is **no partial rollback**: these parts depend on each other. The revert takes back, together:

- the connector, `connectors/document-store/`;
- the documents mock, `mocks/document-store/`, its export in `mocks/index.ts`, its start in `scripts/start-local.ts`, and the audit recorder added to `mocks/sys-010-audit-labels/`;
- the documents gateway, `services/bff/src/documents/`;
- the folder layout setting, `services/bff/src/config/document-folder-layout.json`;
- the four document doors of the ring-fence probe, `mocks/ring-fence-probe/door-registry.ts`;
- the generator extension, `data/synthetic/documents-seed.ts`, `documents-answer-key.ts` and their calls in `derive-seeds.ts` and `generate-pack.ts`;
- the pack back to its base version `2.3.0` (`data/synthetic/config/pack.json`) with its seeds. The seed count is read at run time, not written here (G4 decision 4): `ls data/synthetic/seeds/*.json | wc -l` after the revert and `npm run generate`;
- the optional `driveId` on the Document record (`packages/canonical-model/`) and the F-005 contract change `1.2.0` back to `1.1.0` (`specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`, CR-F007-01).

No data is held outside the repository in simulated mode, so nothing else needs to be undone.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/tasks.md` (T087) | G4, boxes ticked | `aa8d97dad45f` |
| `specs/007-document-store-connector/connector-specification.md` §11 | G4 | `ef1859e3d4dd` |
