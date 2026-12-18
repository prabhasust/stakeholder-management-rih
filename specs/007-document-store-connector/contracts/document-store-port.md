# Contract: Document store port (CON-05), the interface hub code calls

**Ready for review (G3).** An in-process TypeScript interface, not HTTP, so it is written here rather than in OpenAPI (API-01 covers HTTP and messages), as F-005 did for CON-08. Implemented in `connectors/document-store/port.ts` exactly as below. Types are in `data-model.md` §1. Version `1.1.0`; a breaking change is a new major version and a change request (IA-14).

**Version 1.1.0 (F-024, CR-F024-03).** Three additions, none breaking: (A) `storeDocument`'s request may carry `retentionLabelName` (1 to 200 characters), sent to CON-12 `applyLabels` in the same call as the sensitivity label; a refused label gives `stored_label_not_applied` as before. (B) A new operation `relabelDocument(ref, { retentionLabelName })`, as the signed-in user only (a service identity is `forbidden`, no call made): it finds the file's folder as for a read (a file the user may not open is `not_found`), then applies the folder level's sensitivity label and the retention label in one CON-12 call. It answers `{ outcome: "labelled" }` or `{ outcome: "label_not_applied", labelFailure }`. `capabilities()` lists it as the ninth operation. (C) `storeDocument`'s `documentType` is any code matching `^[a-z][a-z0-9-]{0,99}$` (the hub's document type setting); the connector no longer holds the list of seven. A code that breaks the pattern is `bad_data`, `fieldName: "documentType"`.

**Source**: FR-001 to FR-010, FR-017, FR-035, FR-036; SIM-CON-04; CF-01, CF-02, CF-06, CF-08; G2 approval note 2 and 3.

## Caller context (every operation)

| Field | Type | Rule |
|---|---|---|
| `identity` | `ConnectorIdentity` (F-002) | `kind: "signed-in"` for every operation except `setUpScopeFolders`, which requires `kind: "service"`. Any other pairing is refused with `forbidden` before any call (FR-001, FR-008, CF-06). There is no other service call: the removal of an old item, internal to `moveDocument`, is made with the user's token (C1, **Decision**, tasks feedback 1/2 item 1); `moveDocument` is never handed the service credential (T-ID-04) |
| `userToken` | string | The signed-in user's delegated token (a run-bound mock token in simulated mode). Passed to the target and to CON-12; never logged, never kept |
| `requestContext` | `RequestContext` (F-002) | The web app's request identifier, sent to SharePoint as `client-request-id` and to CON-12 unchanged (FR-017) |

## Operations

Every operation returns `ConnectorResult<T>` (F-002 `connectors/shared/result.ts`) and never throws for an expected failure. "Transient" means `throttled` (with `retryAfterMilliseconds`), `timeout`, `unavailable`. Limits are checked before any call; a value outside them is `bad_data` with `fieldName`.

| Operation | Input (limits) | Success value | Failures | Target calls (contract `operationId`) |
|---|---|---|---|---|
| `health()` | — | `{ status: "ok" \| "unavailable", mode }` | — | none (breaker state only) |
| `capabilities()` | — | exactly: `listFolders`, `listDocuments`, `readDocumentDetails`, `downloadDocument`, `storeDocument`, `moveDocument`, `previewAudience`, `setUpScopeFolders`, `relabelDocument` (from 1.1.0) | — | none |
| `listFolders(scope?)` | `scope` optional, one of the layout's scopes | `FolderRef[]` the user may open (never a `_srih-move` sub-folder) | `unauthorised`, `bad_data`, transient | `listDrives`, `listChildren` |
| `listDocuments(folder, page)` | `folder: FolderRef`; `page.size` 1 to 100 (default 50); `page.cursor` opaque | `{ documents: DocumentPointer[], nextCursor? }`, no document twice, none from `_srih-move` | `not_found` (a folder the user may not open, same as missing), `unauthorised`, `bad_data`, transient | `listChildren` |
| `readDocumentDetails(ref)` | `ref: DocumentRef` (each id 1 to 128 characters, `[A-Za-z0-9!_-]`) | `DocumentPointer` with `labelCheck` from CON-12 `readLabels` | `not_found` (hidden, missing, or inside `_srih-move`, one answer), `unauthorised`, `bad_data`, transient | `getItem`; CON-12 `readLabels` |
| `downloadDocument(ref)` | as above | `DocumentContent`, byte for byte | as `readDocumentDetails` | `getItemContent` (follows the 302 once; the pre-authenticated URL is never returned, logged or kept) |
| `storeDocument(request)` | `hubDocumentId` (UUID); `parent: { table, recordId, scope, sensitivity }` (exactly one; read by the calling hub service through CON-08, G2 note 3); `target: { scope, sensitivity }`; `fileName` 1 to 120 characters, no `/\:*?"<>|`; `title` 1 to 200; `documentType` (data-model §3); `documentDate` ISO date; `content` 1 to 4,194,304 bytes | `StoreOutcome` (`stored` or `stored_label_not_applied`) | `forbidden` (user may not open the target folder; checked first), `bad_data` (`parent`, `target.scope`, `target.sensitivity`, `fileName`, `content`…), `conflict` (same name, different content), `unauthorised`, transient. Never `stored` unless SharePoint confirmed it | `getItem` (target folder, as user), `uploadSmallFile`, on 409 `getItemByPath`; CON-12 `applyLabels` |
| `moveDocument(request)` | `hubDocumentId`; `from: DocumentRef`; `parentNow: { scope, sensitivity }` (the parent's new values, read through CON-08 by the caller); `target: { scope, sensitivity }`; `journal?: MoveJournalEntry` (only on a repeat; data-model §1) | `MoveOutcome` (`moved`, or `moved_label_not_applied` for `within_library` only) | `forbidden` (user may not open the old or the target folder; checked first), `forbidden` with `details.reason: "remove_not_permitted"` and the message "not permitted: you may not remove this file from its current folder" (the user may open both folders but may not remove items from the old one, DS-10; checked next, before any copy or `moveItem`; nothing is copied or written, T-MOV-13), `bad_data` (target differs from `parentNow`, field named), `not_found`, `conflict`, `unauthorised`, transient; a cross-scope move that did not complete carries `IncompleteMove` (`failedStep`, `holdState`, `journal`) in `error.details`. Answered within the move budget (840,000 ms) or `timeout`; a failed step is repeated inside the call (back-off 500 ms, doubling, at most 30,000 ms) until the budget ends | All as the user. Within a library: `getItem` ×2, `listPermissions` (old folder, remove check), `moveItem`, CON-12 `applyLabels`. Across scopes: `getItem` ×2, `listPermissions` (old folder, remove check), `copyItem`, `getCopyStatus`, CON-12 `applyLabels`, `getItem` of the `from` item (delete guard), `deleteItem` (user), `moveItem` (promote) |
| `previewAudience(folder)` | `folder: FolderRef` | `AudienceGroup[]` (groups only; a user or link permission is never returned) | `forbidden` (folder the user may not open, or a missing folder: one answer, Story 1 scenario 12), `unauthorised`, transient | `listPermissions` |
| `setUpScopeFolders(scope)` | `scope` in the layout setting; `identity.kind = "service"` | `FolderSetUpReport` | `forbidden` (not the service, or not simulated mode while `Sites.Selected` is unapproved, OI-02), `bad_data` (scope not in the setting), transient | `listDrives`, `createLibrary`, `listChildren`, `createFolder`, `listPermissions`, `grantFolderPermission` |

### Repeat of a move (journal rule)

A repeat of `moveDocument` finds out which steps are done from the move's own **journal entry** (`MoveJournalEntry`: `hubDocumentId`, `from`, `targetFolder`, `stepsCompleted`) and the staged copy named `{hubDocumentId}--{fileName}` in the target's `_srih-move`. The connector writes a step into the entry only after the target confirmed it, and returns the entry in `IncompleteMove.journal`; the caller sends it back unchanged. The entry holds no file content and the connector keeps none between calls (Q3).

| Repeat finds | Meaning | Result |
|---|---|---|
| `from` item present | Old item not removed yet | Continue from the first step not in `stepsCompleted`; the delete guard below still applies |
| `from` gives 404 **and** the journal has `remove_old_item` **and** the staged copy with the same `hubDocumentId` prefix is present in the target's `_srih-move` | Old item removed by an earlier try | Skip the removal; promote the staged copy |
| `from` gives 404 and there is **no** journal entry, or the entry names another `hubDocumentId`, or the staged copy is absent | Wrong item reference | `bad_data`, `fieldName: "from"`; nothing deleted, nothing promoted. A 404 alone never decides (T-MOV-10) |

### Remove check (DS-10, before any copy)

After both folders pass the open check, the connector confirms **as the user** that the user may remove items from the old folder: it reads the old folder's permissions (`listPermissions`) and allows the move only if a `write` or `owner` permission is held by a group in the user's token `groups` claim (**Proposal**; [Confirm] under DEC-F007-11 that this reflects the user's delete right on real SharePoint, including nested groups and group overage). A user who may not remove gets `forbidden` with `details.reason: "remove_not_permitted"`; no copy is made and nothing is written (T-MOV-13). A user who cannot delete in the old folder cannot move the file out of it (**Decision**, tasks feedback 1/2 item 1).

### Delete guard (second guard, before the user's `deleteItem`)

The connector reads the `from` item **as the user** and checks that its own name starts with the call's `hubDocumentId` followed by `--`; it also checks the staged copy's name has the same prefix and that `apply_label` is in `stepsCompleted`. Any check failing: `bad_data`, `fieldName: "from"`, no `deleteItem` sent, the old item untouched (T-MOV-11, T-ID-03). The `deleteItem` itself carries the user's token; SharePoint (and the mock, DS-06) refuses it if the user lost the right since the remove check, and the move ends with `failedStep: "remove_old_item"`, `holdState: "old_item_reachable"`.

### Held state and the hub status "moving"

If the promotion fails after the old item was removed, the file is held, unreachable, in the target's `_srih-move` (`IncompleteMove.holdState: "held_unreachable"`). The hub shows that record with the status `moving`, derived by the gateway from the held `IncompleteMove`, not as a missing file. No route returns the held item. After the move limit the failure is returned; the gateway sends one F-008 `flow.failed` event and hands the alert to F-006 (T-MOV-05, T-MOV-09, T-MOV-12).

There is **no** delete for a caller and no restore. `capabilities()` never lists one. A test checks that no `DELETE` is ever sent with the service token, and that `deleteItem` is sent, with the user's token, only inside a cross-scope move after the remove check passed, `apply_label` succeeded and the delete guard passed (T-MOV-07, T-MOV-11, T-MOV-13, T-ID-04). There is no label operation: labels go through CON-12 (D1, D2).

## Failure meaning (shared taxonomy, CF-08)

| Target reply | Category | Notes |
|---|---|---|
| 400 `invalidRequest`, or a body that fails the contract | `bad_data` | Malformed content is never passed on (Story 6 scenario 4) |
| 401 | `unauthorised` | |
| 403 `accessDenied` | `forbidden` | On a move's `deleteItem` (the user lost the right after the remove check): `IncompleteMove.failedStep = "remove_old_item"`, the old item stays the one place |
| Remove check fails (DS-10; no target call made after it) | `forbidden`, `details.reason: "remove_not_permitted"` | Before any copy or `moveItem`; nothing written |
| 404 `itemNotFound` | `not_found`; on the folder check of a store, a move or an audience preview, `forbidden` | One answer for hidden and missing (DS-09); the store/move check maps it to "not allowed" so a refusal never says whether a folder exists |
| 409 `nameAlreadyExists` on upload | success if the existing file has the same size and hash (earlier attempt succeeded), else `conflict` | research R-04 |
| 429 with `Retry-After` | `throttled`, `retryAfterMilliseconds` | Retried within the call budget, never sooner than `Retry-After` |
| 503, 502, 504, connection refused, breaker open | `unavailable` | |
| No reply within 8,000 ms | `timeout` | A write is not retried inside the call |
| The same item twice in a page | — | Returned once (`duplicate` is not surfaced for lists) |
| CON-12 `applyLabels` fails on a store or within-library move | — | Outcome `stored_label_not_applied` / `moved_label_not_applied` with `labelFailure` |
| CON-12 `applyLabels` fails in a cross-scope move | the CON-12 category | `IncompleteMove.failedStep = "apply_label"`; the old item stays the one place |
| CON-12 `readLabels` fails on a read | — | `labelCheck: "unknown"` with `labelFailure`; the pointer is still returned |

The caller is never told a file was stored or moved unless SharePoint confirmed it (FR-010). The connector keeps no queue and no copy of a file (Q3, confirmed at G2).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | After plan feedback 1 | `014c5bafeba5` |
| `specs/005-record-store-connector-and/contracts/record-store-port.md` | F-005 (pattern) | `b383c085d87e` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
