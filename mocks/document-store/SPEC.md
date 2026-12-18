# Documents mock (SYS-004): pointer to the approved specification

The approved text is `specs/007-document-store-connector/mock-specification.md` (FR-021, SIM-MCK-17). This file does not repeat it.
Test code; never deployed to a client (FR-025, SIM-MCK-18, SIM-CON-10).

- Stands in for `SYS-004` SharePoint document libraries, for connector `CON-05`.
- Copies the Microsoft Graph v1.0 drive slice in `specs/007-document-store-connector/contracts/document-store-graph.openapi.yaml`, the file CON-05 also reads (FR-012).
- Address: `https://127.0.0.1:3444/v1.0` (`DOCUMENTS_MOCK_PORT`), TLS 1.2 or higher, with the shared local certificate from `scripts/create-local-certificate.ts` under `.local/` (no key committed; DEC-F007-12).
- Starts with `npm run start:local`, on the same run manager as the other mocks, from `data/synthetic/seeds/sys-004.json`. It refuses a seed built from another pack version (SYN-SEED-04). Dates are whole days from T, re-based when a run starts.
- Tokens: mock tokens it issued for the run only; a real token gets 401. `x-mock-token-kind` says user or service; the wrong kind gets 403. The service token works on the folder set-up calls of the port contract only (`listDrives`, `listChildren`, `createLibrary`, `createFolder`, `grantFolderPermission`, `listPermissions`; the two look-ups were added at T063); its `DELETE` gets 403 `accessDenied` (DS-06).
- Describes itself: `createDocumentsMock(...).describe()` gives its version, the Graph version it copies, the contract version, DS-01 to DS-10 with whether it applies each, what it leaves out, and why it sends no change notifications (`description.ts`, tested by `tests/integration/documents-mock-state.test.ts`).
- Access: DS-01, DS-02, DS-06, DS-08, DS-09 and DS-10 are a copy of SharePoint's folder permissions, early warning only (NFR-INT-11). Test-only run setting `readOnlyPersonas`; MOCK-TEST-PERSONA is a network user cleared to sensitive; MOCK-READONLY-PERSONA may open the general folders of both scopes and holds read only.
- Faults: the five F-002 modes, plus the test-only `moveDelayMinutes`, `failStep` (`copy`, `remove_old_item`, `promote`, with an optional count) and `lateReply` (a write is carried out, then answered after the slow delay, with an optional count) run settings (`faults.ts`). Under `slow`, a write is still carried out after the delay when the caller has given up, as on SharePoint (spec Story 6 scenario 2).
- Audit events: with the run setting `auditRunId`, each read, download, store and move step is written to that SYS-010 run's audit store through `mocks/sys-010-audit-labels/audit-recorder.ts` (`audit-events.ts`; DEC-F007-18).
- Files: `server.ts` (HTTPS loopback, tokens, faults, request log, status view), `operations.ts` (the Graph operations), `access-rules.ts` (DS-01, DS-06, DS-10), `store.ts` (per-run state), `faults.ts`, `description.ts`, `audit-events.ts`.

## Rules the mock applies (FR-022)

The same list is `RULES` in `description.ts`. Source: `data-model.md` section 5.

| Rule | Applied by the mock | Refusal |
|---|---|---|
| DS-01 | Yes | 404 `itemNotFound` (DS-09) |
| DS-02 | Yes | 400 `invalidRequest` on an invite to a file |
| DS-03, DS-04, DS-05, DS-07 | No: connector rules, as on real SharePoint | — |
| DS-06 | Yes | 403 `accessDenied` |
| DS-08 | Yes | — (bytes served unchanged, with their QuickXorHash) |
| DS-09 | Yes | the same 404 body for a hidden and a missing item |
| DS-10 | Yes | 403 `accessDenied` on a read-only user's `DELETE` or move out of the folder |

## What it leaves out (F-024 change, CR-F024-03 D)

The list is `LEFT_OUT` in `description.ts`. Retention labels are no longer on it: the store step of CON-05 applies the retention label through the SYS-010 labels mock in the same CON-12 call as the sensitivity label, and `relabelDocument` applies them again. The item now reads "Holds (F-008 D-Q5)": only holds stay out. This mock still holds no label itself; the labels live in the SYS-010 mock.

## Where it differs from the approved specification

None found at T033 (compared with `mock-specification.md` after T031). Two readings are recorded in `specs/007-document-store-connector/implementation-notes.md` §3: `getDelta` returns changed files only, not folders; and a label change recorded by the SYS-010 route names the site as `hub`, because F-008's label store does not keep a document's scope.
