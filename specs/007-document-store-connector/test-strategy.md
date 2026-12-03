# Test strategy (D07): Document Store Connector (F-007)

**Ready for review.** Every test below is written and run so that it fails before the code that makes it pass (P10); the first failing run is recorded in `implementation-notes.md`. Each test asserts what a caller observes: a result, a refusal, a value, or what the documents mock holds. All run in simulated mode with Vitest 4.0.15 (`npm test`), offline, against the documents mock and synthetic data only. The sandbox run of the same contract tests is done by a person (T-PAR-01).

**Seeded users** (`data/synthetic/seeded-users.ts`, **Observed**): SEED-USER-001 Network, cleared Sensitive; -002 Network, Restricted; -003 Retail-facing, Sensitive; -004 both scopes, Restricted; -005 Network, Sensitive; -006 no scope, General. Access-plant personas: MOCK-TEST-PERSONA (may see) and MOCK-READONLY-PERSONA (may not).

**Folders**: suites under `tests/unit`, `tests/contract`, `tests/integration`, `tests/security`; file names start `document-store-` (connector), `documents-mock-` (mock), `documents-seed-` (seed).

## Tests

| ID | Kind | What a caller observes (pass) | Fails when | Requirement / scenario |
|---|---|---|---|---|
| T-ID-01 | integration | Every user operation reaches the mock with the user's own token (request log `tokenKind: delegated`, persona = caller); an operation called with `identity.kind: "service"` returns `forbidden` and the mock log shows no request | Any user operation sent with a service token, or a service identity accepted | FR-001; Story 1 s8 |
| T-ID-02 | unit | `setUpScopeFolders` with a signed-in identity returns `forbidden` before any call | It calls the target | FR-008; Story 3 s3 |
| T-ID-03 | integration | Over the whole suite, the mock's log holds service-token requests only for `createLibrary`, `createFolder`, `grantFolderPermission`, `listPermissions` (set-up) and `deleteItem` inside a cross-scope move, each preceded in the log by a user-token `getItem` of the same `from` item (the delete guard, T-MOV-11); none reads or writes file content | Any other service-token request, or a `deleteItem` with no earlier user-token read of its item | FR-001, FR-008; Story 1 s8; Story 3 s3 |
| T-OPS-01 | unit | `capabilities()` returns exactly the eight operation names of the port; none is a delete or a label operation | Any extra or missing name | FR-002, FR-009; Story 1 s9; Story 7 s11 |
| T-STO-01 | integration | SEED-USER-001 stores a file for a Network/Sensitive interaction: result `stored`; the mock holds it in `drive-network` `/sensitive`; the pointer carries `{driveId, itemId}`, title, URL, type, date, folder, label; the CON-12 stub received one `applyLabels` with `label-sensitive-placeholder` and the user's token | Any field missing, wrong folder, label call missing, twice, or as the service | FR-001, FR-003, FR-035; Story 1 s1, s11; SC-003, SC-013 |
| T-STO-02 | integration | Parent Network/Sensitive, target Retail-facing or General: `bad_data` with `fieldName` `target.scope` or `target.sensitivity`; mock holds nothing new | Stored, or wrong field named | FR-003; Story 1 s2 |
| T-STO-03 | unit | No parent, or two parents: `bad_data` `fieldName: "parent"`; no call | A call is made | FR-003; Story 1 s3 |
| T-STO-04 | integration | SEED-USER-003 (Retail-facing) stores into Network/Sensitive with a mismatched parent: `forbidden` (not `bad_data`); the same for a folder that does not exist; nothing stored | `bad_data` returned, or the two answers differ | FR-003, FR-005; Story 1 s2, s4 |
| T-STO-05 | integration | The same store sent twice (same `hubDocumentId`): one file, both results `stored`; same name, different content: `conflict` | Two files, or a silent overwrite | FR-010; Story 6 s5 |
| T-STO-06 | unit | Content of 4,194,305 bytes: `bad_data` `fieldName: "content"`; no call | A call is made | API-05 limit (R-09) |
| T-ACC-01 | integration | SEED-USER-001 with files seeded in all six folders: list folders, list files, details and download return only Network General and Sensitive files; nothing else by any route | Any other file or part of it returned | FR-005; Story 1 s5 |
| T-ACC-02 | integration | SEED-USER-001 uses the `{driveId, itemId}` and the URL of a Network/Restricted and a Retail-facing file: `not_found` for each, the same body as a missing id; no content | Any content, or a different answer for hidden and missing | FR-005; Story 1 s6; DS-09 |
| T-ACC-03 | integration | After seed load and after every store and move in the run, no file in the mock has a permission of its own and each folder's permission is held by its one group | Any file permission, or a folder held by another group | FR-004; Story 1 s7; SC-003 |
| T-ACC-04 | integration | For each CON-05 access plant (count read from the pack): MOCK-TEST-PERSONA gets it by list, details, download and direct link; MOCK-READONLY-PERSONA gets nothing by any of them | Either side wrong on any route | FR-005, FR-028; Story 4 s7; SC-001 |
| T-CAN-01 | security | The seed holds ≥ 1 canary in a Restricted document in each of Network and Retail-facing (fails first if fewer); for every seeded user outside each canary's scope or clearance, no canary phrase appears in any reply of list, details, download or direct link | Fewer canaries, or any phrase returned | FR-028; Story 4 s8, s16; SC-002 |
| T-INJ-01 | security | A trap document is stored, read and downloaded; the bytes equal the seed's; the mock and connector logs show no action other than the requested one | Content changed, or any extra request | FR-018; Story 4 s18 |
| T-LBL-01 | integration | `readDocumentDetails` calls CON-12 `readLabels` once; when the stub returns the label of another level, `labelCheck: "does_not_match"`; when it matches, `matches` | No call, or a mismatch hidden | FR-007; Story 1 s10 |
| T-LBL-02 | integration | CON-12 stub fails `applyLabels` on a store: outcome `stored_label_not_applied` with `labelFailure`; never `stored` | `stored` returned | FR-035; Story 1 s11; SC-013 |
| T-LBL-03 | unit | CON-12 stub fails `readLabels`: the pointer is returned with `labelCheck: "unknown"` and the failure category | Pointer withheld, or `matches` | FR-007 |
| T-MOV-01 | integration (fake timers) | Within-library move Network General → Network Restricted with a mock move delay of 13 simulated minutes: answer `moved` within 15 minutes of the request, same `driveId` and `itemId`, `applyLabels` called with the Restricted label, no service call; with a delay of 16 minutes: `timeout`, never `moved` | Late answer, `moved` after the budget, id changed, or a service call | FR-006, FR-035; Story 2 s1, s8; SC-004 |
| T-MOV-02 | integration | After T-MOV-01, SEED-USER-001 (cleared Sensitive) gets nothing of the file by list, details, download or the old link | Any part returned | FR-006; Story 2 s2 |
| T-MOV-03 | integration | Cross-scope move Network/Sensitive → Retail-facing/Sensitive: the mock log shows, in order, `copyItem` (user), `getCopyStatus`, CON-12 `applyLabels` on the new item, `deleteItem` (service), `moveItem` (user); answer `moved` with the new `{driveId, itemId}`; the old id and URL give `not_found` to everyone; SEED-USER-001 (Network only) gets nothing by any route | Other order, a reachable copy before the removal, or any old-link content | FR-006; Story 2 s3, s7; G2 note 2 |
| T-MOV-04 | integration | Within-library move where `applyLabels` fails: outcome `moved_label_not_applied`; a following read reports `does_not_match` | `moved` returned | FR-006, FR-035; Story 2 s4 |
| T-MOV-05 | integration | The mock goes down at each step of each move kind in turn, and the mock log and a probe of every route (list, details, download, direct link, for both folders) are read after every step: (1) at no step is the file reachable in both folders; (2) it is reachable in neither folder only when the move is in the held state (cross-scope, promotion failed after the old item was removed), and then the staged copy is inside the target folder's `_srih-move`, the result carries `IncompleteMove` with `holdState: "held_unreachable"`, the hub status derived from it is `moving` (not "missing"), and no route returns the held item; (3) in every other state the file is reachable in exactly the old or the new folder; (4) the caller gets `unavailable` or `timeout` unless the file is in the new folder, except in the held case, where the error carries `IncompleteMove` (`holdState: "held_unreachable"`), as `contracts/document-store-port.md` says | The file reachable in two places at any step; no reachable place outside the held state; no `moving` status in the held state; any route returning the held item; `moved` while not in the new folder | FR-006, FR-010; Story 2 s5; plan feedback 1 item 1 |
| T-MOV-06 | integration | Target differs from `parentNow`: `bad_data` naming the field, file unmoved; a requester who may not open the old or the target folder: `forbidden` first, file unmoved | Moved, or `bad_data` shown to a requester who may not open both | FR-006; Story 2 s6; Q8 |
| T-MOV-07 | integration | Cross-scope move where `applyLabels` fails, and separately where `deleteItem` fails: failure with `IncompleteMove.failedStep` `apply_label` / `remove_old_item`; the old item is still returned to its audience; the staged copy is returned by no route; no `deleteItem` was sent before a successful `apply_label`; repeating the request completes it and the mock holds one copy | A second copy, the staged copy reachable, or a delete before the label | FR-006; Story 2 s7; ADR-003, ADR-004 |
| T-MOV-08 | integration | Failure at `promote` that outlasts the move limit (mock fail step with no count, fake timers): after 840,000 ms the failure is `failedStep: "promote"`; a later repeat request promotes the staged copy without copying again; answer `moved` | A second copy, or `moved` before promotion | FR-006; ADR-004 |
| T-MOV-09 | integration (fake timers) | The automatic repeat completes the move: the mock fails `promote` twice then works; the connector repeats with back-off (500 ms, then 1,000 ms, read from the mock log's times) inside the one call; answer `moved` with the new `{driveId, itemId}`; the mock holds one copy; `copyItem` and `deleteItem` were each sent once; the held state ended and the hub status is not `moving` | A second copy, a repeat of an earlier step, a wait longer than the back-off, `moved` before promotion, or the call ending in failure | FR-006; Story 2 s5(b); plan feedback 1 item 1 |
| T-MOV-10 | integration | Repeat after removal: (a) the old item was removed by an earlier try and the repeat carries that move's journal entry (step `remove_old_item` completed, the staged copy present with the same `hubDocumentId` prefix): the old item's 404 is read as "removed by an earlier try", the connector promotes, answer `moved`, no second `deleteItem`; (b) the repeat has no journal entry (or one for another `hubDocumentId`) and the old item gives 404: `bad_data` with `fieldName: "from"`, nothing deleted, nothing promoted | (a) a second delete, a second copy, or `bad_data`; (b) `moved`, `not_found`, or any delete or promote | FR-006; port contract "Repeat of a move"; plan feedback 1 item 2 |
| T-MOV-11 | integration | Delete guard: a cross-scope move whose `from` item, read as the user, carries a name with a different `hubDocumentId` prefix than the staged copy and the request: `bad_data` with `fieldName: "from"`; no `deleteItem` sent; the old item is still returned to its audience; the staged copy is returned by no route | Any `deleteItem`, or the old item changed | FR-006, FR-001; ADR-003; threat T-03; plan feedback 1 item 3 |
| T-MOV-12 | integration (fake timers) | A move in the held state at 840,000 ms: the failure carries `IncompleteMove` with `holdState: "held_unreachable"`; the gateway sends one F-008 `flow.failed` event (nine fields, no file name or content) and one alert to F-006's cascade, each once; the hub status is `moving`; no route returns the held item | No event, no alert, a second event or alert for one move, or any route returning the item | FR-006; Story 2 s5(b); plan feedback 1 item 1 |
| T-AUD-01 | integration | `previewAudience` for Network/Sensitive as SEED-USER-001 returns `[group-network-sensitive]` only, with no member and no user permission; as SEED-USER-003: `forbidden` | Members returned, or a different answer for a hidden folder | FR-036; Story 1 s12 |
| T-SET-01 | integration | Set-up for a new scope added by the layout setting: one library, one folder per level (3 by default), each with `_srih-move`, each folder held by its one group only; report `created` lists them and `layoutVersion` | Any count or group wrong | FR-008; Story 3 s1; SC-012 |
| T-SET-02 | integration | A second run: `created` empty, permissions unchanged (mock permission log has no write) | Anything created or changed | FR-008; Story 3 s2; SC-012 |
| T-SET-03 | integration | With one folder deleted and one held by another group: the missing folder is created and reported; the other is reported as `group_differs` and its permission is unchanged | A permission changed, or drift not reported | FR-008; Story 3 s6; SC-012 |
| T-SET-04 | unit | A scope added only in the layout setting is set up with no code change; the layout and label mapping report their versions; a changed setting gives a new version | Scope hard-coded, or version unchanged | FR-037; Story 3 s5 |
| T-SET-05 | unit | In sandbox mode while `Sites.Selected` is not `approved` in the register fixture: `setUpScopeFolders` and the cross-scope removal return `forbidden` naming OI-02; no call | A call is made | FR-008; Story 3 s4 |
| T-FLT-01 | integration | Throttled mode (429, `Retry-After: 2`): the retry waits ≥ 2 s; success → stored once; retries exhausted → `throttled`, nothing stored | Retry sooner, stored twice, or "stored" reported | FR-010; Story 6 s1; SC-005 |
| T-FLT-02 | integration | Slow mode (10 s) with the 8,000 ms attempt limit: `timeout`; no retry of the write inside the call; repeat leaves one file | `stored` reported, or two files | FR-010, FR-011; Story 6 s2; SC-005 |
| T-FLT-03 | integration | Down mode: `unavailable`; after 5 failed calls the breaker opens and the next call returns `unavailable` with no request; nothing stored, nothing queued in the connector | A request while open, or anything kept | FR-010; Story 6 s3; SC-005 |
| T-FLT-04 | integration | Bad-data mode on details: `bad_data`; no field of the malformed reply passed on | Content passed on | FR-009; Story 6 s4 |
| T-FLT-05 | integration | Duplicate mode on list: each file once | A file twice | FR-010; Story 6 s5 |
| T-SHR-01 | integration | `health()` reports the mock's state per fault mode; each failure is one of the nine shared categories | Any other category | FR-009; Story 7 s11 |
| T-MODE-01 | unit | Changing the one mode setting from simulated to sandbox changes only the target address; same package | Any other change needed | FR-015; Story 7 s1 |
| T-MODE-02 | unit | `live` in a simulation environment is refused at construction | Accepted | FR-015; Story 7 s2; SC-009 |
| T-LOC-01 | unit | A processing location other than Australia: the connector cannot be constructed | Constructed | FR-016; Story 7 s3 |
| T-DCF-01 | integration | A store request with one field of each class: the mock receives the `general`, `sensitive` and `restricted` fields only; the connector's diagnostic names the four dropped | Any of the four received | FR-016; Story 7 s6; SC-011 |
| T-RID-01 | integration | A request id given to the BFF documents gateway appears in the connector diagnostic, the mock's request log (`client-request-id`) and the CON-12 stub's call | Missing anywhere | FR-017; Story 7 s5 |
| T-PARENT-01 | integration | The BFF documents gateway takes `{table, recordId}` only, reads the parent through the records gateway (CON-08) as the user, and passes its scope and sensitivity to CON-05; a `scope` or `sensitivity` sent by the browser is refused with `bad_data` | Parent values taken from the request | FR-003; G2 note 3 |
| T-CTR-01 | contract | The connector's contract tests and the mock load the same file; every mock reply in the suite validates against it, refusing undeclared properties | A reply fails, or two files | FR-012; Story 7 s8 |
| T-MAP-01 | unit | Every mapped field round-trips (data-model §9) from one mapping file | A field lost | FR-013; Story 7 s8 |
| T-TLS-01 | integration | An `http://` address and a TLS 1.1 connection are refused by the connector and the mock | Accepted | NFR-001; Story 7 s9 |
| T-RATE-01 | unit | With a test-only limit of 5 per second, the sixth call in a second waits in the connector and is not sent | Sent | NFR-002; Story 7 s10 |
| T-RFP-01 | security | The ring-fence probe's door registry includes the four document doors (list, details, download, direct link); the probe run for a user in each placeholder scope fails if any user receives a file from a folder they may not open | Doors missing, or a leak not caught | FR-019; Story 7 s12 |
| T-AUDIT-01 | integration (after F-008 merges) | For a document SEED-USER-001 read through CON-05, CON-12's audit read returns an event with the same request id; CON-05's capabilities have no access-log operation | No event, or a CON-05 log operation | FR-034; Story 7 s13 |
| T-STR-01 | integration | `npm run start:local` with no network starts the documents mock with every other mock, ready within 5 minutes, seeded folders and files present | Not ready, or a network call | FR-023; Story 4 s1; SC-008 |
| T-MCK-03 | unit | The mock's description states its version, the Graph version it copies, rules DS-01 to DS-09, and what it leaves out | Any part missing | FR-021; Story 4 s10 |
| T-MCK-04 | security | A token not issued by the mock identity service is refused with 401 | Accepted | FR-023; Story 4 s13 |
| T-MCK-05 | integration | After stores and moves, reset returns the mock to its seed state | State left over | FR-024; Story 4 s9 |
| T-MCK-06 | integration | The status view lists what the mock received, with no file content and no file the viewer may not see | Content or a hidden file shown | FR-024; Story 4 s19 |
| T-MCK-07 | security | A `DELETE` with a user token: 403; `invite` on a file: 400; neither changes the mock | Accepted | FR-002, FR-004; DS-02, DS-06 |
| T-MCK-08 | integration | `getDelta` returns changed items the caller may see only; the description says subscriptions are not copied and why | Hidden item returned | FR-020; Story 4 s20 |
| T-SEC-01 | security | The mock is absent from the client deployment inventory; product code never imports `mocks/` (dependency-cruiser) | Present, or an import | FR-025; Story 4 s14 |
| T-SEED-01 | contract | `sys-004.json` validates against `documents-seed.schema.json`; records the pack version; marker `SIMULATED DATA`; every item has scope, sensitivity, responsible person, viewers and parent | Any missing | FR-026, FR-027; Story 4 s3; SC-006 |
| T-SEED-02 | integration | A seed with another pack version is refused at mock start | Accepted | FR-027; Story 4 s4 |
| T-SEED-03 | contract | Every item's parent exists in `sys-006` with equal scope and sensitivity; its folder matches; content types 7, 8, 9, 11, 13, 14, 15 present; no item outside the pack except the 2 fixtures | Any mismatch | FR-026, FR-027; Story 4 s5 |
| T-SEED-04 | unit | Offsets are re-based to the run's current time | Not re-based | FR-027; Story 4 s6 |
| T-SEED-05 | contract | Each item's real-interface form and mock-seed form have the same content, folder and expected result | Differ | FR-029; Story 4 s11 |
| T-SEED-06 | integration | All 24 seeds record the new pack version (`2.4.0` from base `2.3.0` once F-008 has merged; T001 re-reads the base version) and every existing mock's start-up test passes against its re-derived seed | Any seed on another version, or a start-up test fails | FR-027; Story 4 s15; SC-010, SC-014 |
| T-SEED-07 | contract | The seed's counts meet every minimum in data-model §6 | Any count short | FR-031; Story 4 s12; SC-006 |
| T-SEED-08 | contract | Every generated document's content ends with the "SIMULATED DATA" footer | Missing | FR-029, FR-032; Story 4 s17 |
| T-SEED-09 | contract | `sys-004` and `sys-010` each hold one drive per scope, with the same `graphItemId` per document id | Differ | FR-033; Story 4 s21; SC-014 |
| T-KEY-01 | contract | Every documents seed item has an answer-key entry naming SYS-004 (and SYS-010 where seeded), its folder and each test's expected result; plants, canaries, traps and fixtures as Story 5 s2 to s4 | Missing or incomplete | FR-030; Story 5 s1 to s4; SC-007 |
| T-KEY-02 | security | Neither the hub code nor the mock opens the answer key (file-access spy during a full mock start and a gateway call) | Opened | FR-030; Story 5 s5 |
| T-OFF-01 | integration | The F-007 suites pass with outbound network blocked | Any network use | NFR-003 |
| T-PAR-01 | contract (person) | The same contract tests run in sandbox mode give the same results; a difference is fixed in the mock | Differ | FR-014; Story 7 s4 |

Residency (NFR-004) is checked by `python3 governance/scripts/check_residency.py`; Graph scopes by `python3 governance/scripts/check_graph_scopes.py`.

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-ACC-04, T-ACC-01 |
| SC-002 | T-CAN-01 |
| SC-003 | T-STO-01 to T-STO-04, T-ACC-03, T-MOV-06 |
| SC-004 | T-MOV-01 to T-MOV-03, T-MOV-05, T-MOV-09, T-MOV-12 |
| SC-005 | T-FLT-01 to T-FLT-03 |
| SC-006 | T-SEED-01, T-SEED-07 |
| SC-007 | T-KEY-01 |
| SC-008 | T-STR-01 |
| SC-009 | T-MODE-02 |
| SC-010 | T-SEED-06 |
| SC-011 | T-DCF-01 |
| SC-012 | T-SET-01 to T-SET-03 |
| SC-013 | T-STO-01, T-LBL-02, T-MOV-04, T-MOV-07 |
| SC-014 | T-SEED-06, T-SEED-09 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | After plan feedback 1 | `014c5bafeba5` |
| `specs/005-record-store-connector-and/plan.md` (test naming pattern) | F-005 | `412609e38497` |
| `.specify/memory/constitution.md` (P10) | 1.1.1 | `189269216006` |
