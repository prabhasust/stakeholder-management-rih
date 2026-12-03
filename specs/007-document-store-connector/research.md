# Research: Document Store Connector (F-007)

**Ready for review.** Phase 0 of the plan. Each item is a decision the plan needs, written as Decision, Rationale, Alternatives considered. Labels: **Source** (with ID), **Decision** (a person's, with date), **Proposal** (this plan's, confirmed by approving G3 unless a row says otherwise), **Observed** (checked in this checkout on 2026-12-03), **[Confirm]** (a vendor fact a person checks against Microsoft's documentation before the first sandbox run; see DEC-F007-11). No `NEEDS CLARIFICATION` remains: every unknown below is either decided, proposed with a default, or a named decision with an owner and a gate.

## R-01 Which SharePoint interface the connector and the mock use

- **Decision (Proposal)**: Microsoft Graph v1.0 `drive` and `driveItem` resources (`/sites/{siteId}/drives`, `/drives/{driveId}/items/{itemId}…`), one contract file `contracts/document-store-graph.openapi.yaml` read by the connector's contract tests and by the documents mock (ADR-001).
- **Rationale**: the permission register is a Graph register (`Sites.Selected`, `Files.*`); CON-12 already uses the same `{driveId, itemId}` addressing on Graph (F-008 `connectors/audit-labels/SPEC.md` §3, **Observed** on `sdd/F-008` at `952834f3e680`), so D3's pointer matches CON-12's `DocumentRef` with no mapping. SIM-M365-01 asks the mock to copy the documented interface's addresses, names, paging and errors; Graph is the documented interface. **Source**: SIM-M365-01, SIM-CON-03, SIM-MCK-01; MS-06; CF-19.
- **Alternatives**: SharePoint REST (`/_api/web/...`): richer permission calls but a second token audience and no match with CON-12's addressing; rejected. A vendor SDK (`@microsoft/microsoft-graph-client`): a new dependency for a handful of calls (P3, P15); rejected, `node:https` as F-005 does.

## R-02 Operations and the Graph calls behind them

| Port operation | Graph call (v1.0) | Identity | [Confirm] |
|---|---|---|---|
| `listFolders` | `GET /sites/{siteId}/drives`, then `GET /drives/{d}/root/children?$filter=folder ne null` | user | The `$filter` on `folder` is supported on drive children |
| `listDocuments` | `GET /drives/{d}/items/{folderId}/children?$top=` with `@odata.nextLink` | user | Max `$top` 200 for this route |
| `readDocumentDetails` | `GET /drives/{d}/items/{i}` | user | — |
| `downloadDocument` | `GET /drives/{d}/items/{i}/content` → `302` to a short-lived pre-authenticated URL | user | The 302 behaviour; the URL needs no token |
| `storeDocument` | `PUT /drives/{d}/items/{folderId}:/{fileName}:/content?@microsoft.graph.conflictBehavior=fail` | user | Simple upload size limit (see R-09) |
| `moveDocument` within one library | `PATCH /drives/{d}/items/{i}` with `parentReference.id` | user | A PATCH move keeps the item id |
| `moveDocument` across scopes | remove check `GET /drives/{d}/items/{oldFolderId}/permissions` (DS-10) → `POST /drives/{d}/items/{i}/copy` (202, `Location` monitor) → poll the monitor → CON-12 `applyLabels` → `DELETE /drives/{d}/items/{i}` (user) → `PATCH` the new item out of the staging sub-folder | user for every step (C1, tasks feedback 1/2 item 1) | Copy across drives in one site; the monitor URL needs no token; a user `DELETE` sends the item to the site recycle bin; the folder's permission list read as the user, matched against the token's `groups` claim, tells whether the user may delete in it (roles `write` or `owner`; nested groups and group overage) |
| `previewAudience` | `GET /drives/{d}/items/{folderId}/permissions` | user | A member who is not an owner can read a folder's permissions; group shown in `grantedToV2.group` |
| `setUpScopeFolders` | `POST /sites/{siteId}/lists` (document library), `POST /drives/{d}/root/children` (folder), `POST /drives/{d}/items/{folderId}/invite` (`sendInvitation: false`, group recipient), `GET …/permissions` (drift read) | service | Breaking inheritance and granting a group on a folder through Graph; otherwise SharePoint REST is needed (an ADR change) |
| (mock only, FR-020) | `GET /drives/{d}/root/delta` | user | — |

**Rationale**: the smallest set of calls that covers FR-002. **Source**: FR-002, FR-006, FR-008, FR-020, FR-036.

## R-03 How a move across scopes keeps "one place" and "unreachable until removed"

- **Decision (Proposal, ADR-004)**: each sensitivity folder holds one staging sub-folder `_srih-move` that inherits the folder's permission. A move across scopes copies the file as the user into the target folder's `_srih-move`, calls CON-12 `applyLabels` on the copy, removes the old item as the user (C1, tasks feedback 1/2 item 1; before the copy, the remove check DS-10 refuses a user who may not delete in the old folder, so no copy is made), then moves the copy (PATCH, same item id) out of `_srih-move` into the target folder, then answers "moved". The connector returns no item inside `_srih-move` on any route (list, details, download, direct link), so the copy is unreachable through the hub until it is promoted. The copy's file name starts with the call's `hubDocumentId`, so a repeat finds an existing copy and makes no second one. **Decision** (G2 approval note 2, product owner, 2026-12-03) fixes the order copy → label → removal.
- **Rationale**: the file is never reachable in both places (FR-006, Story 2 scenarios 5 and 7; plan feedback 1, ring-fencing first). Until the removal the old item is its one reachable place. After the removal and before the promotion the copy is held, unreachable, inside the target folder's sub-folder: the hub shows the record as "moving", the connector repeats the promotion with back-off inside the 840,000 ms move limit, and then answers "not complete" with `failedStep: "promote"` and `holdState: "held_unreachable"`; a later repeat promotes it. Because the sub-folder inherits the target folder's permission, a person who browses SharePoint directly (not through the hub) can see a staged copy only if they are in the target folder's own group, which is the file's final audience. **Source**: FR-006; NFR-INT-03; FS-ACC-07.
- **Alternatives**: (a) copy straight into the target folder: the new item is reachable before the old is removed; breaks the note. (b) A column marking the copy "pending" (a list-item field): needs a second write after the copy, leaving a short unmarked window; rejected. (c) A staging folder held by the service only: the copy would have to be made by the service, which FR-001 forbids. (d) Copy as the service: breaks Q8.
- **Residual risk**: on real SharePoint the hub's hiding of `_srih-move` is a connector rule, not a SharePoint rule (threat model I-05). Recorded in "What the simulation cannot prove".

## R-04 Exactly-once store and move

- **Decision (Proposal)**: the caller passes `hubDocumentId` (a UUID it made for this document; the BFF gateway makes it once per user action). The stored file name is `{hubDocumentId}--{safeFileName}`. Upload uses `conflictBehavior=fail`; a `409 nameAlreadyExists` on a repeat is followed by `GET …:/{name}` and compared on size and `file.hashes.quickXorHash`: equal means the earlier attempt succeeded (success, stored once); different means `conflict`. A move repeats safely: within a library, a PATCH that finds the item already in the target folder is success; across scopes, the steps in R-03 each check whether they are already done by the move's journal entry and the name prefix, and a 404 on the old item means "removed by an earlier try" only when the journal says so (a 404 with no entry is a wrong reference, `bad_data` field `from`). **Source**: FR-010, NFR-INT-03; F-005 R-06 pattern (`connectors/record-store/write-once.ts`, **Observed**).
- **Alternatives**: `conflictBehavior=replace` (a repeat could overwrite another user's file of the same name); a hub-side journal (a copy or queue, forbidden by D12).
- **Note**: a slow store that times out is not retried inside the call (its outcome is unknown), as F-005 decided (DEC-F005-10); a repeat of the call with the same `hubDocumentId` leaves one file (Story 6 scenario 2).

## R-05 Who calls CON-12, and before F-008 merges

- **Decision (Proposal, DEC-F007-01)**: CON-05 is constructed with a `DocumentLabelsPort` (the `applyLabels` and `readLabels` members of F-008's `AuditLabelsPort`, `packages/security-domain/src/ports/audit-labels-port.ts` on `sdd/F-008` at `952834f3e680`, **Observed**). The BFF documents gateway wires the CON-12 adapter into it and hands the user's token to both. CON-05 makes no label call to Graph itself and holds no label permission (D2). Order (**Decision**, plan feedback 1 item 5): F-008 merges first (it is at its pr gate); F-007's implement starts after F-008 merges, and F-007 imports the type from `packages/security-domain`. There is no fallback and no local declaration or stub of the port. **Source**: D1, D2; OI-05; plan-context rule 4.
- **Observed**: `applyDocumentLabels`, which F-008's `SPEC.md` says F-007 calls, is not found on `sdd/F-008` at `952834f3e680` (`git grep`). F-007 therefore calls the port's `applyLabels` directly; if F-008 adds `applyDocumentLabels` before merging, F-007 uses it instead (a cross-feature need, plan "Cross-feature dependencies").
- **Alternatives**: the BFF orchestrates CON-05 and CON-12 step by step: then CON-05 would have to expose the steps of a cross-scope move (copy, remove, promote) to callers, which breaks FR-002 (no delete for a caller). Rejected.

## R-06 The label mapping and the folder layout as versioned settings

- **Decision (Proposal, DEC-F007-10)**: the **label mapping** is F-008's setting `sensitivityLabelMapping` (F-008 `data-model.md` §6, **Observed**), not a second copy. Its version is its `version` field if F-008 adds one; until then CON-05 records the SHA-256 of the mapping file as its version (cross-feature need). The **folder layout** is a new setting file `services/bff/src/config/document-folder-layout.json`, schema `contracts/document-folder-layout.schema.json`, with a semantic `version`, the site, one library per scope, the sensitivity levels and one group per scope and level. **Source**: FR-037, P-01; DC-04; P16.
- **Alternatives**: hard-coded scopes (breaks P16, FR-037); a Dataverse table (a schema change for a value that changes rarely).

## R-07 Pack version and seeds

- **Decision**: **Observed**: the base branch `chore/sdd-factory-setup` is at `c90b7c2` (the same commit as this branch's HEAD) and holds pack `2.2.0` (`data/synthetic/config/pack.json`). By D4 the new version is `2.3.0`. **Observed**: `sdd/F-008` (not merged) also sets `2.3.0`. **Decision rule** (D4, product owner): the version is the base branch's at plan start plus one minor; so if F-008 merges first, F-007 takes the base again and becomes `2.4.0`. T001 of implement re-reads the base branch's version and stops if it is not `2.2.0` without a person's note (DEC-F007-02). All 24 seeds are re-derived by `npm run generate` in the same change (FR-027).
- **Rationale**: SYN-SEED-04 makes a mock refuse a seed from another pack version, so a generator change cannot keep the old version.

## R-08 Documents seed content and size

- **Decision (Q6, confirmed at G2)**: the generator adds document items of the seven content types (7, 8, 9, 11, 13, 14, 15), each with a parent hub record from the records seed (`sys-006`) whose scope and sensitivity it equals; at least one in each of the six folders; at least one Ministerial – restricted ministerial correspondence; the pack's CON-05 access plants (three in pack 2.2.0, **Observed** `PLANT-ACCESS-008` to `-010`); the 2 fault fixtures; the pack's injection traps placed in documents; and at least one canary in a Ministerial – restricted document in each of Network and Retail-facing. **Observed**: today's `sys-004.json` holds 14 items, none at restricted and none in Retail-facing General, and no item names a parent. Data-model §6 gives the exact minimums the count test (T-SEED-07) checks.
- **Rationale**: SYN-SEED-01 (generator, never by hand); SYN §9.6.

## R-09 File size and upload

- **Decision (Proposal, DEC-F007-07)**: a single upload of at most 4 MiB (4,194,304 bytes) per file; a larger file is refused with `bad_data` naming `content` before any call. Upload sessions for larger files are left to F-024 (upload screens), which owns the user's file choice. [Confirm] the Graph simple-upload limit.
- **Rationale**: the seeded documents are short text; the spec states no size. A limit is needed for API-05 (input limits) and to bound memory (no file is held after the call).
- **Alternative**: upload sessions now (more calls, more states, no requirement in F-007).

## R-10 Time limits, retries, breaker and the 15-minute move budget

| Item | Value | Label |
|---|---|---|
| Time limit per attempt | 8,000 ms (shorter than the 10-second slow mode, FR-011) | Proposal |
| Budget per call (store, read, list, preview) | 30,000 ms | Proposal |
| Retries | 2, only for `timeout` on reads, `unavailable` and `throttled` (IA-09); a write whose attempt timed out is not retried inside the call | Proposal |
| Back-off | 500 ms, doubling, with jitter; never sooner than `Retry-After` | Proposal |
| Circuit breaker | opens after 5 calls in a row that ended `unavailable` or `timeout`; stays open 30,000 ms | Proposal |
| Move budget (move and its label call) | 840,000 ms (14 minutes), leaving one minute of the FS-ACC-07 15 minutes for the caller's own hops | Proposal; **Source** for the 15 minutes: FS-ACC-07 |
| Copy monitor poll | every 2,000 ms, inside the move budget | Proposal |

The connector reads time only from an injected clock and sleeps only through an injected sleep, so the 15-minute tests (Story 2 scenario 1, SC-004) run with Vitest fake timers and a mock move delay of 13 and of 16 simulated minutes. These are the same numbers F-005 uses where they overlap (F-005 R-07), so the two connectors behave alike.

## R-11 Change notifications (SIM-M365-03)

- **Decision (Proposal, DEC-F007-09)**: the connector uses no subscription and no delta query; FR-002 has no operation that needs one. The documents mock copies `GET /drives/{d}/root/delta` ("report changes", SIM §5.16) and its description says subscriptions are not copied because no connector operation uses them. T-MCK-09 tests delta: it returns only items the caller may see.
- **Alternative**: copy subscriptions now (a webhook receiver with validation and expiry, for no caller).

## R-12 Delegated and service permissions

- **Decision (Proposal; the security lead decides, DEC-F007-03 and DEC-F007-04)**:
  - File operations and the audience preview as the user: delegated `Files.ReadWrite.All`, which the register already approves for CON-12 (**Observed**, `graph-permission-register.yaml`), with `used_by` widened to CON-05 file operations. A delegated permission reaches only what the user may already open. `Sites.ReadWrite.All` (delegated) is the alternative if `Files.*` does not cover reading a folder's permissions [Confirm].
  - The removal of the old item after a cross-scope move, and the remove check's read of the old folder's permissions: the same delegated permission, as the user (C1, **Decision**, tasks feedback 1/2 item 1). The user's own SharePoint rights decide whether the removal may happen; the service is never used for it.
  - Folder set-up only: `Sites.Selected` (application), granted the `write` role on the hub's one site only; ADR-003. Creating a library may need `manage` [Confirm]. Until approved, folder set-up runs in simulated mode only (OI-02).
- **Rationale**: MS-06, MS-08; NFR-SEC-A11.
- **Note**: the register is human-owned. The plan proposes; nothing in code uses a permission outside simulated mode until the register says `approved` (`check_graph_scopes.py`).

## R-13 Where the access rule is enforced

- **Decision**: on real SharePoint by the folder permissions (one group per scope and level, FR-004); in simulated mode by the documents mock's copy of the rule (mock rules DS-01 to DS-10, data-model §5), using the seeded users of `data/synthetic/seeded-users.ts` (**Observed**: SEED-USER-001 to -006 with scopes and clearances). The connector adds four checks of its own before any write: the user can open the target folder (and, for a move, the old folder), for a move the user may remove items from the old folder (DS-10), the parent's scope and sensitivity equal the folder's, and exactly one parent is named. **Source**: FR-003, FR-005, FR-006; CF-21 (a mock copy is early warning).

## R-14 Documents mock hosting and TLS

- **Decision (Proposal, DEC-F007-12)**: `mocks/document-store/` on the F-002 run manager, its own HTTPS loopback listener on `127.0.0.1:3444` (`DOCUMENTS_MOCK_PORT`), certificate from `scripts/create-local-certificate.ts` (F-004, reused by F-005); no key committed. The audit and labels mock (F-008) keeps its own address; the two share document ids (D4), not state.
- **Alternative**: one Graph mock for both SYS-004 and SYS-010 (closer to real Graph, but F-008's mock is not merged and D4 chose two seeds with shared ids).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | After plan feedback 1 (current) | `014c5bafeba5` |
| `governance/approvals/007-document-store-connector/G2.yaml` | 2026-12-03 | `0120f0e3a905` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `data/synthetic/config/pack.json` | 2.2.0 | `0ddcd04f8c29` |
| `data/synthetic/seeds/sys-004.json` | Pack 2.2.0 | `26024d7f13d4` |
| `sdd/F-008` `connectors/audit-labels/SPEC.md` (observed with `git show`, not merged) | commit `952834f3e680` | git blob `7e7d2c55ed69` |
| `sdd/F-008` `packages/security-domain/src/ports/audit-labels-port.ts` (observed with `git show`) | commit `952834f3e680` | git blob `eae9cfdc45e4` |
| `specs/005-record-store-connector-and/plan.md` | F-005 | `412609e38497` |
