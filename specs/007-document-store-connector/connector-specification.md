# Connector specification (D11) — CON-05 Document store

**Ready for review (G3).** Copied to `connectors/document-store/SPEC.md` as a pointer at implement. Tested against `mocks/document-store` in simulated mode; sandbox is run by a person against the UST simulation tenant. Labels: **Source**, **Decision**, **Proposal**, **[Confirm]** as in `research.md`.

## 1. Identity

| Field | Value |
|---|---|
| Connector name | Document store |
| Connector ID | `CON-05` |
| Target system | `SYS-004` SharePoint Online (catalogue 2.7.0: `pattern: bff + connector`, `acts_as: signed-in user; service for folder set-up`, classes `general`, `sensitive`, `restricted`, residency Australia) |
| Wave | 1 |
| Mock service | `mocks/document-store` (built in this feature, before the connector, CF-17) |
| Acts as | The signed-in user for every operation where a user is present, including the removal of the old item inside a move across scopes; the service identity for folder set-up only (FR-001, FR-008; ADR-003; C1, **Decision**, tasks feedback 1/2 item 1) |
| Owner | Connector engineer (tech lead in this build) |
| Requirement IDs | FR-001 to FR-019, FR-033 to FR-037, NFR-001 to NFR-004 |
| Live in release | F (catalogue); this build refuses live on every path |
| Approvals for the target | SharePoint Online is `adopt` on the radar; permissions per §4 (OI-01, OI-02) |

## 2. Pattern and port

- Pattern: BFF + connector (IA-01: hub access rules on the result; data Sensitive or higher and ring-fenced; the target throttles; folder set-up needs an application permission).
- Port: `DocumentStorePort` (`contracts/document-store-port.md`).
- Called by: the BFF documents gateway `services/bff/src/documents/documents-gateway.ts` (F-007), used later by F-018 (capture) and F-024 (documents screens); they call the store operation and make no label call (D1).
- Depends on: `DocumentLabelsPort` (the `applyLabels` and `readLabels` members of F-008's `AuditLabelsPort`), wired by the gateway (research R-05).
- Settings it reads: `documentStoreAddress`, the mode, `document-folder-layout.json` (version, site, levels, scopes, groups), F-008's `sensitivityLabelMapping`, limits (§6).

## 3. Operations

| Operation | Direction | Graph v1.0 call(s) (contract `operationId`) | Sync or async | Idempotent? |
|---|---|---|---|---|
| List folders | read | `listDrives`, `listChildren` | sync | Yes |
| List documents | read | `listChildren` (paged, `$top` ≤ 100, `@odata.nextLink`) | sync | Yes |
| Read details | read | `getItem`; CON-12 `readLabels` | sync | Yes |
| Download | read | `getItemContent` (302 followed once) | sync | Yes |
| Store | write | `getItem` (folder check), `uploadSmallFile` (`conflictBehavior=fail`), on 409 `getItemByPath`; `updateListItemFields` when kept extra fields exist (§5); CON-12 `applyLabels` | sync | Yes, by `hubDocumentId` name prefix (R-04) |
| Move within one library | write | `getItem` ×2, `listPermissions` (remove check, DS-10), `moveItem`; CON-12 `applyLabels` | sync | Yes (already in target = success) |
| Move across scopes | write (all as the user) | `getItem` ×2, `listPermissions` (remove check, DS-10, before any copy), `copyItem`, `getCopyStatus` (poll 2,000 ms), CON-12 `applyLabels`, `getItem` (delete guard), `deleteItem` (user), `moveItem` (promote) | async copy inside one call, within 840,000 ms | Yes, each step checks whether it is done (ADR-004) |
| Audience preview | read | `listPermissions` | sync | Yes |
| Set up a scope's folders | write (service) | `listDrives`, `createLibrary`, `listChildren`, `createFolder`, `listPermissions`, `grantFolderPermission` | sync | Yes; drift reported, never repaired (FR-008) |

No caller delete (FR-002). Labels are asked of CON-12; since port 1.1.0 (F-024 CR-F024-03) `storeDocument` may carry a retention label name and `relabelDocument` applies the labels again, as the signed-in user. Change notifications: none used (DEC-F007-09).

## 4. Authentication and permissions

| Identity used | Type | Permission | Register entry |
|---|---|---|---|
| The signed-in user, through the BFF (on-behalf-of from F-004) | delegated | **Proposal** `Files.ReadWrite.All` (store, read, list, move including the removal of the old item in a move across scopes and the remove check's permission read, download, audience preview) | Exists and is `approved` for CON-12 labels; `used_by` must be widened to CON-05 file operations by the security lead (OI-01, DEC-F007-03). Not used outside simulated mode until then |
| Hub service identity (managed identity in sandbox and live; mock token in simulated) | application | `Sites.Selected`, `write` role on the hub's one site (`manage` only if creating a library needs it [Confirm]) | `proposed` (OI-02, ADR-003, DEC-F007-04). Folder set-up only; never a delete or a file read or write. Simulated mode only until approved |

CON-05 has **no label permission** of its own (D2). In simulated mode each call states its token kind in the mock-only header `x-mock-token-kind` (F-008 convention); the mock refuses the wrong kind with 403; a real call never sends it.

## 5. Data

| Canonical field | Data class | Sent to target? | Reason |
|---|---|---|---|
| File content | class of the folder's level: `general`, `sensitive` or `restricted` | Yes | FR-016 (Q4) |
| File name (`{hubDocumentId}--{safeFileName}`), drive, item and folder ids | `general` | Yes | Identify the file |
| Title, document type, document date | `general` | Title in the file name only; type and date not sent | The hub record holds them (data-model §9) |
| Group id (set-up only) | `general` | Yes | FR-004 |
| A store request's extra fields of class `general`, `sensitive` or `restricted` | that class | Yes, as the file's list item fields (`listItem.fields`, contract operation `updateListItemFields`), as the user, after the store and only when at least one is kept; a value that is not text, a number or true/false is dropped and named | FR-016; convergence feedback 1, item 2. That the hub site's libraries hold a column for each name is [Confirm] (DEC-F007-11) |
| Any `general-personal`, `opinion`, `security`, `prohibited` field | — | No | Dropped and named in the diagnostic (CF-09) |

- Classes the target may receive: `general`, `sensitive`, `restricted` (catalogue SYS-004).
- To CON-12: `DocumentRef` and the label id (`general`), with the user's token.
- Tokens and the pre-authenticated download address are never logged or kept.
- Processing location: Australia (catalogue SYS-004, NFR-ARC-02). The connector refuses to start unless the limits record `Australia`.

## 6. Limits and behaviour (all **Proposal**, research R-10; confirmed by approving G3)

| Item | Value |
|---|---|
| Rate limit | Per-user limiter; SYS-004 has no recorded limit, so a test-only limit is used and the headroom measure is F-036's (Q7, confirmed at G2) |
| Time limit per attempt | 8,000 ms (shorter than the mock's 10-second slow mode, FR-011) |
| Budget per call | 30,000 ms; a move and its label call: 840,000 ms (FS-ACC-07: 15 minutes) |
| Retries and back-off | 2; 500 ms doubling with jitter; never sooner than `Retry-After`; a write whose attempt timed out is not retried inside the call |
| Circuit breaker | opens after 5 calls in a row that ended `unavailable` or `timeout`; 30,000 ms |
| File size | 1 to 4,194,304 bytes per file (DEC-F007-07) |
| Page size | 1 to 100 (default 50) |

## 7. Errors

| Vendor response | Taxonomy | What the hub does |
|---|---|---|
| 400 `invalidRequest` / malformed body | `bad_data` | Nothing passed on |
| 401 | `unauthorised` | Report; the user signs in again (F-004) |
| 403 `accessDenied` | `forbidden` | Report |
| 404 `itemNotFound` | `not_found` (reads); `forbidden` on the folder check of a store, move or audience preview | One answer for hidden and missing |
| 409 `nameAlreadyExists` | success if same size and hash, else `conflict` | R-04 |
| 429 + `Retry-After` | `throttled` | Wait, retry within budget |
| 502, 503, 504, refused, breaker open | `unavailable` | Back off, retry within budget; breaker |
| No reply in 8,000 ms | `timeout` | Write not retried inside the call |
| Same item twice in a page | — | Returned once |
| CON-12 failure | see the port contract | `*_label_not_applied`, `labelCheck: "unknown"`, or `IncompleteMove` (`apply_label`) |

## 8. Modes

| Mode | Address (setting `documentStoreAddress`) | Data | Available? |
|---|---|---|---|
| simulated | `https://127.0.0.1:3444/v1.0` (documents mock) | synthetic | Yes |
| sandbox | `https://graph.microsoft.com/v1.0`, UST simulation tenant | synthetic | Run by a person; folder set-up (the only service operation) refused until OI-02 is approved |
| live | client tenant | real | Refused on every path in this build |

## 9. Tests

See `test-strategy.md`. Contract and parity: T-CTR-01, T-PAR-01 (person). Mapping: T-MAP-01. Faults: T-FLT-01 to T-FLT-05. Filter, modes, location, request id: T-DCF-01, T-MODE-01, T-MODE-02, T-LOC-01, T-RID-01. Access: T-ACC-01 to T-ACC-04, T-CAN-01. Moves: T-MOV-01 to T-MOV-13. Identity: T-ID-01 to T-ID-04. Audit: T-MCK-09, T-AUDIT-01. Labels: T-LBL-01 to T-LBL-03. Set-up: T-SET-01 to T-SET-05.

## 10. What the simulation cannot prove

That SharePoint's folder permissions really give each group only its folder (the mock copies the rule; early warning only, CF-21, NFR-INT-11); that a delegated `Files.ReadWrite.All` token reaches only what the user may open in the client's sites; real Graph throttling and copy latency (the 15-minute measure on real SharePoint is F-036's); the [Confirm] facts in research R-02 (copy monitor, 302 download, `invite` to a group on a folder, a member's read of a folder's permissions, the recycle-bin behaviour of a user's DELETE, the simple-upload limit, and whether a folder's permission list read as the user plus the token's `groups` claim reflects the user's delete right for the remove check DS-10); that a label applied by CON-12 really protects a file; that the hub's hiding of `_srih-move` holds against a person browsing SharePoint directly (ADR-004 residual risk; threat I-05); tenant residency.

**"Every access logged" (FS-ACC-08) for documents is met by CON-12's SharePoint audit read (F-008), not by CON-05** (**Decision** D5). CON-05 has no access-log operation; it sends the request id as `client-request-id` so an audit event can be matched to a call. In simulated mode the documents mock stands in for SharePoint feeding the Microsoft 365 audit log: it records an audit event in the SYS-010 mock's per-run store, in F-008's `AuditLogRecord` shape, for every read, download, store, move step and label change, with the event `id` `DOC-{client-request-id}-{nn}`, so CON-12's audit read returns it (DEC-F007-18, **Decision**, tasks feedback 1/2 item 2; `mock-specification.md` "Audit events"; T-MCK-09, T-AUDIT-01). That real SharePoint audit records match the hub's request id is not proved by the simulation; a person checks it in sandbox mode.

## 11. Operations

Down: callers get `unavailable`; nothing is queued in the connector; a job that must store later holds the item through F-012 (Q3, confirmed at G2). A cross-scope move that did not complete is repeated by the connector itself with back-off inside the 840,000 ms move limit (500 ms, doubling, at most 30,000 ms between tries); if it is still not complete it returns `IncompleteMove`, the gateway sends one F-008 `flow.failed` event, and F-006's cascade holds it and raises the alert (OI-04 (c)). In the held state (promotion failed after the old item was removed) the hub shows the record as "moving" and no route returns the item. Diagnostics: one payload-free diagnostic per call (target, operation, outcome, duration, retries, request id; F-002).

## 12. Certification checklist

- [ ] (all items in D11 section 12; ticked by a person before live, at a client only)

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | After plan feedback 1 | `014c5bafeba5` |
| `governance/semantics/integration-catalogue.yaml` (SYS-004, SYS-010) | 2.7.0 | `967b17b44fea` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `sdd/F-008` `connectors/audit-labels/SPEC.md` (observed with `git show`) | commit `952834f3e680` | git blob `7e7d2c55ed69` |
