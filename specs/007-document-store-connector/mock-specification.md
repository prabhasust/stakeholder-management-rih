# Mock specification (D15) — documents mock (SYS-004)

**Ready for review (G3).** Copied to `mocks/document-store/SPEC.md` as a pointer at implement. Test-only; never deployed to a client; synthetic data only (FR-025, SIM-MCK-18).

| Item | Value |
|---|---|
| Mock version | 1.0.0 |
| Copies | Microsoft Graph v1.0 drive, driveItem, permission and document-library list resources, the slice in `contracts/document-store-graph.openapi.yaml` [Confirm] (ADR-001) |
| Reads the contract | Yes, the same file as the connector's contract tests (FR-012, SIM-MCK-01) |
| Address | `https://127.0.0.1:3444/v1.0` (`DOCUMENTS_MOCK_PORT`), TLS 1.2 or higher, throw-away certificate from `scripts/create-local-certificate.ts`; no key committed |
| Framework | F-002 run manager, mock tokens, fault modes, request log, status view and seed loader (FR-024); started by `npm run start:local` with every other mock |
| Seed | `data/synthetic/seeds/sys-004.json`, refused if its pack version is not the current pack's (SYN-SEED-04); dates re-based at start |
| Tokens | Mock tokens only (F-002 `verifyMockToken`); a real token gets 401 (SIM-M365-04). `x-mock-token-kind` decides user or service; the wrong kind gets 403. The service kind is accepted only on the folder set-up routes; a service-token `DELETE` gets 403 `accessDenied` (DS-06; C1, tasks feedback 1/2 item 1) |

## State per run

Sites (one: `site-srih-hub`), drives (one per scope), folders (one per level, each with `_srih-move`), files (bytes, name, parent, size, `quickXorHash`, label id from the seed), folder permissions (group, role), copy monitors, and a change sequence for `getDelta`. All in memory; reset returns to the seed (SIM-MCK-06).

## Business rules it applies (FR-022)

DS-01 to DS-10, as data-model §5. In this feature the list covers the rules of FR-003 to FR-006 and FR-018; DS-03, DS-04, DS-05 and DS-07 are connector rules the mock does not apply (real SharePoint does not), stated so a reader does not assume the mock catches them.

- **DS-06 (delete)**: a `DELETE` is accepted only with a user token of a user who holds `write` in the item's folder; a service-token `DELETE`, and a user `DELETE` from a folder where the user holds `read` only, get 403 `accessDenied` and change nothing. The `hubDocumentId` prefix check is the connector's delete guard, not a mock rule.
- **DS-10 (remove right)**: a seeded user who may open a folder holds `write` in it, except where the test-only run setting **`readOnlyPersonas`** (persona → list of folders where it holds `read` only) says otherwise; MOCK-READONLY-PERSONA holds `read` only everywhere. For such a folder `listPermissions` also returns a reader group with role `read` holding that persona, and the mock token for that persona carries the reader group in its `groups`, so the connector's remove check sees it as on SharePoint. The mock refuses that user's `DELETE` and `moveItem` out of the folder with 403 (T-MOV-13).

## Fault modes (F-002, SIM-MCK-05)

| Mode | Graph-shaped reply |
|---|---|
| down | 503 `serviceNotAvailable` on every route |
| slow | 10-second delay, then the normal reply |
| throttled | 429 `activityLimitReached`, `Retry-After` (seconds, from the run's setting) |
| bad_data | a malformed JSON body (from `FAULT-SYS-004-MALFORMED`) |
| duplicate | the same item twice in a `listChildren` page (from `FAULT-SYS-004-DUPLICATE`) |

Plus a test-only **move delay** (run setting, simulated minutes) on `getCopyStatus` and `moveItem`, so the 15-minute tests can be run with fake timers (SC-004), and a test-only **fail step** setting (`copy`, `remove_old_item`, `promote`; the `apply_label` failure is set on the CON-12 side), with an optional **count** (fail the step that many times, then work; no count means every time) for T-MOV-05, T-MOV-07 to T-MOV-09, T-MOV-12. The mock's request log records, for each call, the token kind, the item and the time, so T-MOV-09 (back-off times), T-MOV-11 (a user-token read of the `from` item before every `deleteItem`), T-MOV-13 (no `copyItem` or `moveItem` after a refused remove check) and T-ID-03/T-ID-04 (every `deleteItem` carries a user token) can read it. The fail step `remove_old_item` fails the user's `DELETE`. A `getItem` or `deleteItem` of an item already removed is a 404 `itemNotFound`, as on Graph.

## Change notifications (SIM-M365-03)

`getDelta` is copied ("report changes", SIM §5.16), filtered by DS-01. The mock sends **no** change notifications: subscriptions (webhooks) are **not copied**, because the connector creates no subscription (DEC-F007-09); if a later feature uses one, it adds subscription, validation and expiry here first.

## Audit events (FS-ACC-08, FR-034)

**Decision** (product owner, tasks feedback 1/2 item 2, 2026-12-03; DEC-F007-18). This mirrors SharePoint feeding the Microsoft 365 audit log, which CON-12 reads (D5).

| Item | Value |
|---|---|
| Where | The SYS-010 mock's per-run store (F-008's `AuditLabelsState`, `mocks/sys-010-audit-labels/state.ts`), for the same run, found through the shared run manager (`runId`). Nothing is written to a file |
| Recorder | `mocks/sys-010-audit-labels/audit-recorder.ts`: an additive change to F-008's mock (`appendAuditEvent` on `AuditLabelsState` and a per-run lookup). The documents mock calls it; the SYS-010 mock's label assign route calls the same recorder for a label change on a document |
| When | Every read of a file (`getItem` of a file) → `FileAccessed`; download (`getItemContent`) → `FileDownloaded`; store (`uploadSmallFile`, and `updateListItemFields` when a store carries kept extra fields) → `FileModified`; each move step (`copyItem`, `deleteItem`, `moveItem`) → `FileModified`; label change (SYS-010 assign on a document) → `FileModified`. A refused call records nothing |
| Shape | F-008's `AuditLogRecord` unchanged: `id`, `createdDateTime` (the run's time), `auditLogRecordType: "SimulatedAuditRecord"`, `operation` (F-008's list), `service: "SharePoint"`, `userId` (the caller persona's synthetic directory id, as F-008's seed uses), `objectId` (the item id), `auditData` `{SensitivityLabelId, SiteUrl}` (a `simulated.invalid` address); the row carries `permittedViewers` as F-008's audit rows do |
| Request id | F-008's shape has no request-id field (`auditData` refuses other properties, **Observed** in `specs/008-audit-labels-security-monitoring/contracts/audit-labels-mock.openapi.yaml`). The event `id` is `DOC-{client-request-id}-{nn}` (`nn` counts events within one request; at most 64 characters), so CON-12's audit read returns it in `AuditRecord.id`. No change to F-008's contract |
| Tests | T-MCK-09 (the mock records one event per call kind with the request id in its `id`; a refused call records none; reset clears them); T-AUDIT-01 (read through CON-12) |

**Reviewer note**: real Microsoft 365 operations such as `FileMoved`, `FileDeleted`, `FileUploaded` and `SensitivityLabelApplied` are not in F-008's operation list, so they map to `FileModified`. Widening the list, or adding a correlation field to `auditData`, is F-008's change (a replanning item), not made here.

## What it leaves out (SIM-M365-05)

Versions and version history; check-in and check-out; co-authoring; upload sessions (files over 4 MiB); sharing links; site and list column definitions (a file's list item field values are kept as sent by `updateListItemFields`, and no column is checked; convergence feedback 1 item 2); retention labels and holds (F-008); real sensitivity-label protection (labels are names only); search; thumbnails; the recycle bin's restore (a deleted item is gone from the run); Graph `$select`/`$expand` beyond what the contract lists; real throttling limits; tenant-level policy.

## Status view

F-002's status view: per request, operation, persona, outcome and request id; never file content, and no file the viewer may not see (SIM-MCK-07, T-MCK-06).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | After plan feedback 1 | `014c5bafeba5` |
| `governance/baseline/integration-simulation-spec.md` (SIM §5.16, SIM-MCK-*, SIM-M365-*) | v1.5 | `8c40d051c99b` |
| `scripts/create-local-certificate.ts` | F-004 | `d8fd3779dc5e` |
| `data/synthetic/seeds/sys-004.json` | Pack 2.2.0 | `26024d7f13d4` |
| `specs/008-audit-labels-security-monitoring/contracts/audit-labels-mock.openapi.yaml` (`AuditLogRecord`) | F-008, merged at `64b5000` | `6be0cbb9cad4` |
| `mocks/sys-010-audit-labels/state.ts` | F-008, merged at `64b5000` | `0d969445b30d` |
