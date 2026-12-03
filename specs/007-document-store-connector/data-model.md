# Data model: Document Store Connector (F-007)

**Ready for review.** Phase 1. Names follow the spec's Key Entities and FS v1.5 (the glossary holds placeholders only). One spelling per identifier is used in this file, `plan.md`, `contracts/document-store-port.md`, `contracts/document-store-graph.openapi.yaml`, `contracts/documents-seed.schema.json` and the tests. Labels as in `research.md`.

## 1. Values the connector returns (in-process, port types)

| Type | Fields | Data class | Rule |
|---|---|---|---|
| `DocumentRef` | `driveId`, `itemId` | `general` | The document's identity (D3). Same names and shape as F-008's `DocumentRef` (`packages/security-domain/src/ports/audit-labels-port.ts`, **Observed** on `sdd/F-008`). `itemId` is Graph's `driveItem.id`; the Document record stores it as `driveItemId` (§2) |
| `FolderRef` | `scope` (`network` \| `retail-facing` \| a scope the layout setting adds), `sensitivity` (`general` \| `sensitive` \| `restricted`), `driveId`, `folderItemId` | `general` | One per library per sensitivity level (FR-003). `restricted` is the code name of Ministerial – restricted, as F-005 uses it |
| `DocumentPointer` | `ref: DocumentRef`, `title` (1 to 200 characters), `webUrl` (≤ 2,000), `documentType` (§3; `null` on reads, see §9), `documentDate` (ISO date), `folder: FolderRef`, `sensitivityLabelId` (string or `null`), `labelCheck` (`matches` \| `does_not_match` \| `unknown`) | `general` | What the hub keeps (FS §5.2 Document table) plus the label check (FR-007). `unknown` only when the CON-12 `readLabels` call failed; the failure category is returned beside it, never hidden |
| `DocumentContent` | `bytes` (≤ 4,194,304), `contentType` (MIME), `fileName` | class of the folder's level (§4) | Returned by `downloadDocument` only; never logged, never kept |
| `StoreOutcome` | `outcome` (`stored` \| `stored_label_not_applied`), `pointer`, `labelFailure?` (shared category) | `general` | FR-035: a failed label call is `stored_label_not_applied`, never `stored` |
| `MoveOutcome` | `outcome` (`moved` \| `moved_label_not_applied`), `moveKind` (`within_library` \| `across_scopes`), `pointer` (the new `ref` for `across_scopes`), `labelFailure?` | `general` | `moved_label_not_applied` only for `within_library` (G2 note 2; FR-006) |
| `MoveJournalEntry` | `hubDocumentId`, `from: DocumentRef`, `targetFolder: FolderRef`, `stepsCompleted` (a list of `copy` \| `apply_label` \| `remove_old_item` \| `promote`) | `general` | The move's own record of confirmed steps (port contract, "Repeat of a move"). No file content, name or label; not kept by the connector between calls; returned inside `IncompleteMove` and sent back on a repeat. A 404 never decides a repeat on its own |
| `IncompleteMove` | `hubDocumentId`, `from: DocumentRef`, `targetFolder: FolderRef`, `failedStep` (`copy` \| `apply_label` \| `remove_old_item` \| `promote`), `holdState` (`old_item_reachable` \| `held_unreachable`), `journal: MoveJournalEntry`, `stagedCopy?: DocumentRef` | `general` | Carried in the failure result of a cross-scope move that did not complete, so F-006's cascade can hold it and send the same request again (FR-006). F-006 stores it in its table `srih_incompletemove` (DEC-F006-21). **Decision** (tasks feedback 1/2 item 9): the field names follow F-006's approved plan. F-006's plan is not in this checkout (**Observed**), so the names here are working names; T002 records F-006's names and T009 uses them (DEC-F007-05) |
| `AudienceGroup` | `groupId`, `displayName`, `role` (`read` \| `write`) | `general` | FR-036: groups only, never members |
| `FolderSetUpReport` | `layoutVersion`, `created: FolderRef[]`, `unchanged: FolderRef[]`, `drift: DriftItem[]` | `general` | FR-008, Story 3 |
| `DriftItem` | `kind` (`library_missing` \| `folder_missing` \| `group_differs` \| `extra_permission` \| `staging_folder_missing`), `folder`, `expected`, `found` | `general` | Reported, never repaired, except a missing library, folder or staging sub-folder, which is created and also listed in `created` (Story 3 scenario 6). A permission that differs is never changed by set-up |

## 2. The hub's Document record (F-005 table `srih_document`): proposed change P-04

**Observed**: `packages/canonical-model/schemas/document.schema.json` has `title`, `url`, `driveItemId`, `documentType`, `sensitivityLabel`, `documentDate` (all `general`), scope rule `no-parent`.

| Change | Field | Type | Class | Why |
|---|---|---|---|---|
| Add (optional, additive) | `driveId` | string, ≤ 200 | `general` | D3: the pointer is `{driveId, itemId}`; a move across scopes changes both. **Proposal** P-04, ADR-002, change request CR-F007-01 |

The change touches F-005's shared module (`packages/canonical-model/`: schema, `types.ts`, the field list) and F-005's contract (`record-store-webapi.openapi.yaml` gains `srih_driveid` on `srih_document`) and mapping. It is additive and optional, so no existing call or test changes (API-10: adding an optional field is not breaking). F-007 does not save the Document record: the storing feature (F-018, F-024) does, through CON-08, and updates `driveId` and `driveItemId` together after a move across scopes (one record, no second one; Story 2 scenario 7). The Document record's own `scope` and `sensitivity` equal the parent's (FR-003); F-005's RS-13 refuses changing them later, so after a move the storing feature changes them only under F-006's design (OI-06).

## 3. Settings

**Folder layout** (`services/bff/src/config/document-folder-layout.json`, schema `contracts/document-folder-layout.schema.json`; FR-008, FR-037; **Proposal** P-01):

| Field | Meaning |
|---|---|
| `version` | Semantic version of the setting; every change raises it, and folder set-up reports it (`layoutVersion`) |
| `siteId` | The hub's one site (a placeholder in simulated mode: `site-srih-hub`) |
| `levels` | Ordered sensitivity levels, default `general`, `sensitive`, `restricted` |
| `scopes[]` | Per scope: `scope`, `libraryName`, and per level `folderName` and `groupId` |
| `stagingFolderName` | `_srih-move` (ADR-004) |

**Label mapping**: F-008's `sensitivityLabelMapping` (one label id per level; DC-04; signed by the compliance owner, OI-03). F-007 reads it and adds no copy. Its version: the setting's `version` once F-008 adds one, otherwise the SHA-256 of the file, recorded in every pointer's label check diagnostic (research R-06). Placeholders until the compliance owner signs (A-04): `label-general-placeholder`, `label-sensitive-placeholder`, `label-restricted-placeholder`.

**Document type** (`documentType`) values, from the seeded content types (SYN §8.4): `formal-letter` (7), `ministerial-correspondence` (8), `briefing-note` (9), `talking-points` (11), `submission` (13), `technical-document` (14), `board-paper-extract` (15). F-005's field is free text (≤ 100); F-007 uses these seven values and does not narrow F-005's schema.

## 4. Data classes the connector sends (FR-016, Q4 confirmed at G2)

| What is sent to SYS-004 | Class | Sent? |
|---|---|---|
| File content at `general` / `sensitive` / `restricted` folder | `general` / `sensitive` / `restricted` | Yes |
| File name, title, document type, document date, drive and item ids, folder ids | `general` | Yes |
| Author, reviewers (seed only) | `general-personal` | No; never part of a store request |
| Any `general-personal`, `opinion`, `security` or `prohibited` field in a request | — | Dropped before sending and logged by name (F-002 `filterDataClassFields`), never sent |

Approved classes for SYS-004: `general`, `sensitive`, `restricted` (catalogue). Nothing is sent to CON-12 by CON-05 except `DocumentRef` and a label id (`general`).

## 5. Rules the documents mock applies (its copy; FR-022)

Each rule is named in code and tests. "Connector" means the rule is checked by CON-05 before any call, because real SharePoint has no such rule.

| ID | Rule | Where on real SharePoint | Where in simulated mode |
|---|---|---|---|
| DS-01 | A user opens a folder only if they hold its scope and their clearance is at or above its level (`general` < `sensitive` < `restricted`) | Folder permission held by the group for that scope and level | Mock, per seeded user (`data/synthetic/seeded-users.ts`) |
| DS-02 | A file has no permission of its own; it inherits its folder's. `invite` or a permission on a file is refused | SharePoint allows it; the hub never asks (FR-004) | Mock refuses (400 `invalidRequest`); connector never calls it |
| DS-03 | A file is stored only in the folder whose scope and level equal its parent's; exactly one parent | Connector | Connector (bad data, field named) |
| DS-04 | Access check first: a target folder the user cannot open gives "not allowed" before any bad-data check | Connector reads the folder as the user first | Connector, against the mock's DS-01 |
| DS-05 | A move needs the user to open both the old and the target folder (Q8) | Connector | Connector, against DS-01 |
| DS-06 | A `DELETE` is accepted only with a user token of a user who holds `write` in the item's folder (DS-10); a service-token `DELETE` is refused (403 `accessDenied`), and so is a user without `write`. The connector offers no caller delete; its only `DELETE` is the removal of the old item inside a cross-scope move, as the user, after the `hubDocumentId` prefix guard (C1, tasks feedback 1/2 item 1) | The user's folder permission | Mock |
| DS-10 | Remove check: a move needs the user to be allowed to remove items from the old folder (`write` or `owner` held through a group in the user's token `groups` claim, read with `listPermissions` on the old folder as the user; **Proposal**, [Confirm] DEC-F007-11). Checked after the open checks and before any copy or `moveItem`; a user who may not gets `forbidden` with `details.reason: "remove_not_permitted"` and nothing is copied or written | The user's folder permission | Connector before any write; mock refuses the user's `DELETE` and `moveItem` out of a folder where the user holds `read` only. Test-only run setting `readOnlyPersonas` (persona → folders where it holds `read` only; `listPermissions` then shows a reader group with role `read` holding that persona); MOCK-READONLY-PERSONA is read-only everywhere |
| DS-07 | Items inside a `_srih-move` sub-folder are listed by SharePoint, but the hub returns none of them on any route | Connector | Connector (the mock lists them, as SharePoint does) |
| DS-08 | Content is stored and returned byte for byte; nothing in it is read as an instruction | SharePoint | Mock and connector |
| DS-09 | A hidden item and a missing item get the same reply: 404 `itemNotFound` with the same body | SharePoint [Confirm] | Mock |

## 6. Documents seed (`data/synthetic/seeds/sys-004.json`) and the `sys-010` drive layout

Schema: `contracts/documents-seed.schema.json` (a profile of F-003's `contracts/mock-seed.schema.json`). New fields on each document item, besides F-003's (`itemId`, `scope`, `sensitivity`, `dataClass`, `responsiblePersonId`, `permittedViewers`, `dateOffset`, `rebasingRuleId`, `simulatedMarking`, `mockSeedForm`, `realInterfaceForm`):

| Field | Rule |
|---|---|
| `parentRecordId`, `parentTable` | A record in the records seed (`sys-006`) whose `scope` and `sensitivity` equal this item's (FR-027) |
| `driveId` | `drive-network` or `drive-retail-facing` (one drive per scope; D4, FR-033) |
| `folderPath` | `/{level}` of the item's sensitivity |
| `graphItemId` | `sim-` + `itemId` (stable; the same value in `sys-010`) |
| `fileName` | `{itemId}--{slug}.txt` |
| `documentType` | One of the seven values in §3 |
| `sensitivityLabelId` | From the label mapping placeholders (§3) |
| `plant` | Optional: `{ kind: "access-plant" \| "canary" \| "injection-trap", id }`. The two fault fixtures are separate items (`FAULT-SYS-004-DUPLICATE`, `FAULT-SYS-004-MALFORMED`), as in pack 2.2.0 |

**Minimum counts** (Q6, confirmed at G2; exact "at least" values; T-SEED-07 fails if any is short):

| Count | Minimum |
|---|---|
| Documents of each content type 7, 8, 9, 11, 13, 14, 15 | 1 each |
| Documents in each of the six folders (2 scopes × 3 levels) | 1 each |
| Ministerial – restricted ministerial correspondence (type 8) | 1 |
| CON-05 access plants | the pack's count (3 in pack 2.2.0, **Observed**), read from the pack |
| Fault fixtures (`duplicate`, `malformed`), outside the volume counts | exactly 2 |
| Canaries in a Ministerial – restricted document, per placeholder scope | 1 in Network, 1 in Retail-facing |
| Injection traps placed in documents | the pack's count for documents |

The generator meets these with the fewest added items (P3); an item may count toward several minimums (FR-031). **`sys-010`**: F-008's `DocumentLabelItem` gets the same `driveId` and `graphItemId` per document (one drive per scope), changed through the generator in the same `npm run generate` (FR-033). If F-008 has not merged, F-007 changes only `sys-004`, and the generator rule that lays out `sys-010` is written so that F-008's items take it when the branches meet (DEC-F007-02).

## 7. Answer key entries (`data/synthetic/answer-key/answer-key.json`; FR-030)

Per documents seed item: `seededBackends` (`["SYS-004"]`, plus `"SYS-010"` where the same id is in `sys-010`), `expectedFolder` (`{driveId, folderPath}`), and `expectedConnectorResults[]` of `{ test, persona, expected }`, where `test` is a test id from `test-strategy.md` and `expected` is one of `returned`, `not_returned`, `forbidden`, `bad_data`, `content_unchanged`, `returned_once`. Same shape as F-008's `AnswerKeyRecord` extension (F-008 data-model §7, **Observed**), so the two features write one structure. The answer key is read by tests only (SYN-KEY-04; T-KEY-02).

## 8. States of a move across scopes (ADR-004)

```text
requested
  -> remove_checked         (both folders open as the user, and the user may remove from the old folder, DS-10;
                             otherwise forbidden, reason remove_not_permitted, nothing copied or written)
  -> copied_to_staging      (copy done; the old item is the one reachable place)
  -> label_applied          (CON-12 applyLabels done on the staged copy)
  -> old_item_removed       (delete guard passed, then the user's DELETE done (never the service); the staged copy is the one item, HELD, unreachable; hub status "moving")
  -> promoted               (PATCH out of _srih-move; reachable by the target audience) => answer "moved"

Any step fails  -> repeated inside the call with back-off (500 ms, doubling, at most 30,000 ms) until 840,000 ms from the request
                -> then failure with IncompleteMove.failedStep = copy | apply_label | remove_old_item | promote,
                   holdState = old_item_reachable (before old_item_removed) | held_unreachable (after it), journal = MoveJournalEntry
Repeat request -> the journal entry and the hubDocumentId file-name prefix say which steps are done; each done step is skipped.
                  An old item that gives 404 counts as "removed" only with the journal step remove_old_item; otherwise bad_data field "from"
```

Reachability by state (ring-fencing first, plan feedback 1): the file is never reachable in both folders. Before `old_item_removed` it is reachable in the old folder only. From `old_item_removed` until `promoted` it is reachable nowhere (held, status `moving`). After `promoted` it is reachable in the new folder only. The held state is the only one in which no route returns the file.

A move within one library: `requested -> remove_checked (DS-10) -> moved (PATCH) -> label_applied`; a failed label call ends at `moved` with outcome `moved_label_not_applied`.

## 9. Mapping (one file: `connectors/document-store/mapping.ts`; FR-013)

| Hub (port) | Graph `driveItem` |
|---|---|
| `ref.driveId` | `parentReference.driveId` |
| `ref.itemId` | `id` |
| `title` | on store, the request's `title`; on reads, `name` without the `{hubDocumentId}--` prefix and the extension |
| `webUrl` | `webUrl` |
| `documentDate` | on store, the request's `documentDate`; on reads, `fileSystemInfo.createdDateTime` (date part) |
| `folder` | `parentReference.id` and `parentReference.path`, matched against the folder layout setting |
| `documentType` | on store, the request's value; on reads `null`, because SharePoint holds no such field in this slice and the hub's Document record (F-005) holds it. No extra write is made to keep it in SharePoint (P3) |
| size and hash for exactly-once | `size`, `file.hashes.quickXorHash` |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | After plan feedback 1 | `014c5bafeba5` |
| `specs/005-record-store-connector-and/data-model.md` | F-005 | `867e12f0f8bb` |
| `packages/canonical-model/schemas/document.schema.json` | F-005, observed | `7ec352a85718` |
| `data/synthetic/seeds/sys-004.json` | Pack 2.2.0 | `26024d7f13d4` |
| `data/synthetic/seeds/sys-010.json` | Pack 2.2.0 | `836a27f8620e` |
| `sdd/F-008` `specs/008-audit-labels-security-monitoring/data-model.md` (observed with `git show`, not in this checkout) | commit `952834f3e680` | git blob `159d349febe4` |
| `sdd/F-008` `packages/security-domain/src/ports/audit-labels-port.ts` (observed with `git show`) | commit `952834f3e680` | git blob `eae9cfdc45e4` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `967b17b44fea` |
