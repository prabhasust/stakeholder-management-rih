# Implementation notes: Document Store Connector (F-007)

**Ready for review.** Code gate (pr), PR feedback 1 applied on 2026-12-03 on `sdd/F-007` (worktree `.sdd/worktrees/F-007`); see §9. G02-F007-01 is decided (option a, CR-F007-02) and built (§3), and T027 and T092 are ticked (§4d). T096 to T099 (Phase 11) are built and ticked (§9). T100 is left unticked: its test line is met (5 consecutive full runs), but no cause was found to fix (§9, a person decides). Everything is recorded as **Observed** (run in this session) or **Inferred**.

## 1. Base values read at T002 (re-run, not copied)

| Check | Command or file | Result (**Observed** 2026-12-03) |
|---|---|---|
| F-008 merged into the branch | `git merge-base --is-ancestor 952834f3e680 HEAD` | exit 0 |
| Pack base version | `data/synthetic/config/pack.json` `packVersion` | `2.3.0`; new version (base minor + 1, rule D4) **`2.4.0`** |
| F-005 contract version | `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` `info.version` | `1.1.0`; target **`1.2.0`** (CR-F007-01) |
| Seed files | `ls data/synthetic/seeds/` | **24** files (T019 lists them at run time; this number is not written in the test) |
| CON-12 port | `packages/security-domain/src/ports/audit-labels-port.ts`; `connectors/audit-labels/index.ts` | `AuditLabelsPort` with `applyLabels(document, change, caller)`, `readLabels(document, caller)`, `readAuditEvents(window)`; the connector class takes an optional fourth/third argument `context: { requestIdentifier?: string }` on each |
| Security event type | `packages/security-domain/src/ports/records.ts`, `events/security-event.ts` | `SecurityEventType` includes `flow.failed` |
| Label mapping setting | `packages/security-domain/src/settings.ts` | `sensitivityLabelMapping: { general, sensitive, restricted }`, worked out from `sensitivityLabels`; **no `version` field**. Simulated values in `infra/profiles/proposed/label-settings.simulation.json` are `placeholder-label-general`, `placeholder-label-sensitive`, `placeholder-label-restricted` |
| F-008 audit record | `specs/008-audit-labels-security-monitoring/contracts/audit-labels-mock.openapi.yaml` `AuditLogRecord` | required `id` (≤ 64), `createdDateTime`, `auditLogRecordType`, `operation`, `service`, `userId` (`^[A-Za-z0-9-]{1,64}$`), `objectId` (≤ 128), `auditData`; `operation` enum `FileAccessed`, `FileModified`, `FileDownloaded`, `SharingSet`, `SiteCollectionAdminAdded`; `auditData` `{SensitivityLabelId, SiteUrl}` with `additionalProperties: false` |
| F-008 per-run audit rows | `mocks/sys-010-audit-labels/state.ts` | `AuditLabelsState` holds `auditRows` of `{ id, createdAt, permittedViewers, wire }`, built from the SYS-010 seed; one state per run in `mountAuditLabelsMock`, dropped on reset |
| F-006 held-move names (item 9) | `git grep "srih_incompletemove\|DEC-F006-21" main` and `HEAD` | **F-006 plan not merged.** T009 keeps data-model §1's names (`hubDocumentId`, `from`, `targetFolder`, `failedStep`, `holdState`, `journal`, `stagedCopy`, `stepsCompleted`) |

## 2. Decisions the build rests on

- **DEC-F007-03 / DEC-F007-04** (permission register; the security lead's, OI-01 and OI-02). Simulated mode needs neither. Two entries to propose, not written here (the register is human-owned):
  1. delegated `Files.ReadWrite.All`, `used_by` widened to CON-05: every file operation and audience preview, **including the user's removal of the old item in a move across scopes and the remove check's read of the old folder's permissions** (C1);
  2. application `Sites.Selected` (`write` on the hub site only) for CON-05 **folder set-up only**.
- **DEC-F007-11 and OI-F007-RB** stay marked [Confirm] until a person checks them before the first sandbox run, including: how SharePoint shows a user's right to remove from a folder (the DS-10 remove check reads folder permissions as the user and compares the granted groups with the user's groups, nested groups and group overage unconfirmed), and whether a user's `DELETE` sends the item to the site recycle bin and who may restore it.
- **DEC-F007-13**: headroom against a real request limit is F-036's; it is recorded as moved, never as passed.

## 3. Conflicts and readings

### G02-F007-01: SYS-010 drive layout (FR-033) against F-008's and F-048's approved contracts

**Decided** (convergence feedback 1 and 2, item 1, product owner also architect and tech lead under WVR-001): **option (a)**, recorded as **CR-F007-02**. Built in the convergence-feedback run (below the table). The text that follows is the conflict as raised.

| Source | Text |
|---|---|
| F-007 `spec.md` FR-033, `data-model.md` §6, `tasks.md` T018 and T027 | `sys-004` **and `sys-010`** each hold one drive per scope (`drive-network`, `drive-retail-facing`) and **the same `graphItemId` (`sim-` + item id)** for each document id; F-008's `DocumentLabelItem` gets the same `driveId` and `graphItemId` |
| F-008 `specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json` `documentLabelItems` | `"driveId": { "pattern": "^SIM-DRIVE-[0-9]{2}$" }`, `"itemIdInDrive": { "pattern": "^SIM-ITEM-[0-9]{3}$" }` |
| F-048 `specs/048-local-data-pack-at/contracts/local-pack.schema.json` line 80 | `"itemIdInDrive": {"type": "string", "pattern": "^SIM-ITEM-[0-9]{3}$"}` |

Making `sys-010` follow FR-033 needs a change to two other features' approved contracts; no change request covers it (CR-F007-01 covers F-005's contract only). **Options**: (a) a change request to widen both patterns to also accept `drive-{scope}` and `sim-{itemId}` (recommended: additive, and FR-033 is the newer decision); (b) drop the `sys-010` half of FR-033 and T018 (sys-004 alone uses the new layout).

**CR-F007-02, as built (Observed, 2026-12-03):**
- Test first: `tests/contract/document-label-drive-ids.test.ts` checks, for each schema, that the old forms (`SIM-DRIVE-01`, `SIM-ITEM-001`) still pass, that `drive-network`, `drive-retail-facing`, `sim-LETTERS-001` and `sim-DOCF-003` pass, and that other forms are refused. It failed first: 2 of 6 cases ("the one-drive-per-scope forms pass", once per schema).
- `specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json` `documentLabelItems`: `driveId` `^(SIM-DRIVE-[0-9]{2}|drive-[a-z][a-z0-9-]{0,40})$`, `itemIdInDrive` `^(SIM-ITEM-[0-9]{3}|sim-[A-Z0-9-]{3,40})$` (the `sim-` part is F-007's `graphItemId` pattern in `documents-seed.schema.json`). Additive.
- `specs/048-local-data-pack-at/contracts/local-pack.schema.json` `documentLabel`: the same two patterns. **Reviewer note:** the feedback names F-048's `itemIdInDrive` only, but F-048's `driveId` is also required and also held `^SIM-DRIVE-[0-9]{2}$`, so the pack built with `drive-{scope}` would fail F-048's contract. `driveId` is widened the same way (additive), as the feedback's "so each also accepts drive-{scope}" reads. If that reading is wrong, the alternative is option (b) for F-048.
- `data/synthetic/document-labels.ts`: each label's `driveId` is `drive-{scope}` and its `itemIdInDrive` / `mockSeedForm.itemId` is `sim-{itemId}`, through the generator (T027). The `DOC-LABEL-nnn` ids and their order are unchanged.
- `tests/integration/documents-mock-audit-events.test.ts`: its label-change case named `SIM-DRIVE-01/SIM-ITEM-001`, which no longer exist; it now reads the first labelled document's ids from the `sys-010` seed. The assertion is the same (one `FileModified` event with the request id, for that item).
- **Re-approved at this feature's code gate** (listed in the G6 pack): F-008's G3 (its `pack-additions.schema.json`) and F-048's contract file `local-pack.schema.json`.

### Readings recorded (not conflicts)

- **Label ids.** `data-model.md` §3 and T038 name the placeholders `label-sensitive-placeholder` and so on, and also say F-007 reads F-008's `sensitivityLabelMapping` and **adds no copy**. F-008's setting holds `placeholder-label-sensitive` and so on. The connector reads the setting, so the tests assert the value the setting gives (`placeholder-label-sensitive` for Sensitive). No copy is made.
- **Label mapping version.** F-008's setting has no `version` field, so the version reported is the SHA-256 of the label settings file (data-model §3, research R-06).
- **The user's groups for the remove check (DS-10).** The mock tokens of the shared run manager are opaque `MOCK-TOKEN-` values with no claims. The connector therefore takes the user's groups as part of the caller context (`userGroups`), which the gateway fills from the validated sign-in; the documents mock hands each persona's groups out with its tokens, as a real token's `groups` claim would carry them.
- **"The same run" for audit events (DEC-F007-18).** A documents run (seeded hub users) and a SYS-010 run (fixed personas) are different runs in the shared run manager. A documents run is linked to one SYS-010 run id when it is created, and the recorder writes into that run's `AuditLabelsState`.
- **Canaries of the documents seed (T015, T026).** All 40 canary phrases of `plants.json` are already placed, and moving any would change other seeds. Following F-005's N2 precedent (`CANARY-N2-…` in `hub-records.ts`), the two canaries data-model §6 asks for are this feature's own markers, `CANARY-D7-NET-4B2E` and `CANARY-D7-RET-9C1D`, in the bodies of two added Ministerial – restricted correspondence documents; the seed item carries `plant: {kind: "canary", id}`. `plants.json` keeps its 40.
- **Added documents (T026, P3).** Three pack documents are added, `DOCF-001` (network, restricted, ministerial-correspondence, canary), `DOCF-002` (retail-facing, general, talking-points) and `DOCF-003` (retail-facing, restricted, ministerial-correspondence, canary): the fewest that fill the three empty folders and the two canary places. They go last in the pack, so no earlier answer-key position, writing-run number or question changes. They are routed documents, so F-008's rule labels them in `sys-010` (`SIM-ITEM-010` to `SIM-ITEM-012`, added after the existing ones) and R-14 gives them audit events. Their ids are `LETTERS-nnn` because F-008's `pack-additions.schema.json` requires that of a labelled document.
- **Document type.** A pack document has no type, so the generator hands the seven types out in turn to the routed documents in pack order; the added ones keep their own type. Each type is held at least once (T015).
- **Fixed personas in the documents mock.** The run manager issues extra credentials to seeded users only, so the documents mock issues and checks its own run-bound tokens (`issueMockCredential`) for the seeded users, the two fixed user personas and the service identity (MOCK-BACKGROUND-SERVICE-PERSONA). MOCK-TEST-PERSONA is a network user cleared to sensitive, as planned.
- **`getDelta`** returns changed files only, not folders; enough for "report changes" (FR-020) and the only caller is T023.
- **A label change recorded by the SYS-010 route** names the site as `https://simulated.invalid/sites/hub`, because F-008's label store does not keep a document's scope; F-008's state is not widened for it.
- **The SYS-010 request id.** F-008's mock keeps a caller's `client-request-id` only when it is a UUID, so the label-change event's id is `DOC-{uuid}-01`. The documents mock keeps any id that fits its contract (`^[A-Za-z0-9-]{1,64}$`).

### H-F007-01: the identity seed review for pack 2.4.0 (a person, before G5)

**Decided** (convergence feedback 1 and 2, item 3): F-010 already holds `GEN-005` (one membership change, reviewed and approved), so this branch must not keep a competing `GEN-005`. T027 is built now: the pack is regenerated at 2.4.0 and the generation's review is left **pending**. On this branch's base F-010 is not merged, so the generator still numbers the new generation `GEN-005` (`data/synthetic/directory/generation-log.json`, review `pending`, `recordSha256: null`, **Observed**). **When F-010 merges, the coordinator merges the base branch into `sdd/F-007` and regenerates, so the generation takes the next free id (`GEN-006`). The seed review record is written for that id, by a person, before G5.** No review record was written by the agent (the path is human-owned). Until then the tests below keep failing on the missing record, as expected.

The record as first raised: T027 raises the pack to 2.4.0, as DEC-F007-02 decides, and `npm run generate` therefore writes a new identity generation, `GEN-005`, in `data/synthetic/directory/generation-log.json` with review `pending`. The identity seed is refused until a person writes `governance/approvals/004-sign-in-with-entra/directory-review-GEN-005.yaml` (a human-owned path), as was done for `GEN-003` (pack 2.2.0) and `GEN-004` (pack 2.3.0). The directory records themselves are unchanged (record count 179, the same name list and configuration hashes); only the pack version differs. Until the record exists, these existing tests fail with "The seed GEN-005 has no review record yet" (**Observed**): `records-seed-version`, `records-offline`, `local-start-f008`, `local-start-simulation`. They are not changed or skipped.

## 4. First failing run

One row per test task, filled as each test is seen failing before its code. Rows for build tasks with no test task of their own are written in advance (tasks feedback item 8).

| Task | Test file or check | First failing run (**Observed**) |
|---|---|---|
| T009 | seen failing through T037 (T-OPS-01) and `npm run type-check` before `port.ts` exists | |
| T046 | T038 (T-STO-* categories), T065 (T-FLT-*), T066 (T-SHR-01) | |
| T047 | T038 (T-STO-02 to T-STO-04), T042 (T-AUD-01), T052 (T-MOV-06), T095 (T-MOV-13) | |
| T048 | T038 (T-STO-05) | |
| T004 | `tests/contract/documents-contract-files.test.ts` | Failed: cannot find module `connectors/document-store/folder-layout` (before T012) |
| T005 | `tests/unit/document-store-mapping.test.ts` | Failed: cannot find module `connectors/document-store/mapping` (before T013) |
| T006 | `tests/unit/document-store-settings.test.ts` | Failed: cannot find module `connectors/document-store/settings` (before T011). After T011 every case passes except T-TLS-01's TLS 1.1 case: cannot find module `graph-client` (expected until T045) |
| T007 | `tests/unit/document-store-layout.test.ts` | Failed: cannot find module `connectors/document-store/folder-layout` (before T012) |
| T008 | `tests/unit/canonical-model.test.ts`, `tests/contract/record-store-contract-file.test.ts`, `tests/unit/records-mock-description.test.ts` | 7 failed: no `driveId` in the type's field list or schema; contract version `1.1.0`, not `1.2.0`; no `srih_driveid` (before T010) |
| T014 | `tests/contract/documents-seed-schema.test.ts` | Failed: cannot find module `data/synthetic/documents-seed` (before T026) |
| T015 | `tests/contract/documents-seed-counts.test.ts` | 15 failed: no document type on any item, no network/restricted, retail-facing/general or retail-facing/restricted item, no Ministerial – restricted item, plants and canaries missing (before T026) |
| T016 | `tests/unit/documents-seed-rebasing.test.ts` | Failed: cannot find module `mocks/document-store/store` (before T028) |
| T017 | `tests/integration/documents-seed-refusal.test.ts` | Failed: cannot find module `mocks/document-store/server` (before T029) |
| T018 | `tests/contract/documents-seed-drives.test.ts` | 4 failed: no `driveId` or `graphItemId` on sys-004 items; sys-010 uses `SIM-DRIVE-01` (before T026/T027; sys-010 half blocked by G02-F007-01) |
| T019 | `tests/unit/all-seeds-pack-version.test.ts` | 1 failed: pack version `2.3.0`, not `2.4.0` (before T027) |
| T020 | `tests/integration/documents-mock-operations.test.ts` | Failed: cannot find module `mocks/document-store/server` (before T029) |
| T021 | `tests/integration/documents-mock-rules.test.ts` | Failed: cannot find module `mocks/document-store/server` (before T028, T029) |
| T022 | `tests/security/documents-mock-security.test.ts` | Failed: cannot find module `mocks/document-store/server` (before T029) |
| T023 | `tests/integration/documents-mock-state.test.ts` | Failed: cannot find module `mocks/document-store/server` (before T031) |
| T024 | `tests/integration/documents-mock-faults.test.ts` | Failed: cannot find module `mocks/document-store/server` (before T030) |
| T025 | `tests/integration/documents-mock-start.test.ts` | 2 failed: `document-store` not among the started mocks (before T032) |
| T093 | `tests/integration/documents-mock-audit-events.test.ts` | Failed: cannot find module `mocks/document-store/server` and `audit-recorder` (before T094) |
| T034 | `tests/contract/documents-answer-key.test.ts` | 7 failed: no `SYS-004` in `seededBackends`, no `expectedFolder`, no per-persona results, no fault-fixture entries (before T036) |
| T035 | `tests/security/documents-answer-key-isolation.test.ts` | **Passed on first run.** It is a guard (the mock was built not to read the key), not a behaviour test; its positive-control case proves the trace can fail |
| T037–T044 | `document-store-identity`, `-store`, `-access`, `-labels`, `-audience`, `documents-gateway` (integration); `document-store-canary-injection`, `-ring-fence-probe` (security) | All 8 files failed: cannot find module `connectors/document-store` (index) and `services/bff/src/documents/documents-gateway` (before T045–T051) |
| T061, T062 | `tests/integration/document-store-setup.test.ts`, `tests/unit/document-store-setup-register.test.ts` | 6 of 7 failed: `setUpScopeFolders` was the placeholder answering `unavailable` (before T063, T064). "Gates nothing else" passed on first run: the move (T058) was already built and never reads the setting |
| T065, T066 | `tests/integration/document-store-faults.test.ts`, `-shared-errors.test.ts` | **Passed on first run** (12 tests): T067's wiring (shared retry never sooner than `Retry-After`, 8,000 ms attempt and 30,000 ms call limits, the breaker, no retry of a timed-out write, list de-duplication) was built with T045 and T049, before these tests. To show the tests can fail, a mutation run (**Observed**) made a timed-out write repeatable: T-FLT-02 failed ("expected 27405 to be less than 10000"); the mutation was reverted and the file passes again |
| T068, T070 | `tests/integration/document-store-data-class.test.ts`, `tests/unit/document-store-rate-limit.test.ts` | Both failed: T068 "expected [] to deeply equal [...]" (no `omittedFieldNames` in the diagnostic, before T072); T070 "expected 6 to be less than or equal to 5" (no limiter, before T074) |
| T069, T071 | `tests/integration/document-store-request-id.test.ts`, `-audit.test.ts` | **Passed on first run**: the request id was already carried by T049 and T050 (gateway, connector, `client-request-id`, CON-12 double), and the audit events by T094's recorder. They are the evidence for T073 and T075, not tests that drove new code. Mutation check (**Observed**): sending a fixed `client-request-id` made T069 fail ("expected [] to include 'getItem'"); reverted, and it passes. T071's events come from T094's recorder, whose own test (T093) failed before it was built |
| T077 | `tests/integration/document-store-offline.test.ts` | Failed: "Could not resolve vitest.documents-offline.config.ts" (before the config) |
| T078 | `tests/integration/document-store-service-calls.test.ts` | Failed: "Cannot find module '../helpers/documents-service-log-guard'" (before the guard) |
| T082 | `tests/integration/document-store-diagnostics.test.ts` | **Passed on first run**; mutation check in §4a |
| T068 (kept fields, convergence feedback item 2) | `tests/integration/document-store-data-class.test.ts` "sends the general, sensitive and restricted fields as the file's list item fields" | Failed: "expected undefined to deeply equal { coverNote, handlingNote, restrictedNote }" (the connector sent no `updateListItemFields`, before the change to `storeDocument`) |
| CR-F007-02 (convergence feedback item 1) | `tests/contract/document-label-drive-ids.test.ts` | 2 of 6 failed: "the one-drive-per-scope forms pass" for each schema (before the two patterns were widened) |
| T018 (`sys-010` half), T027 | `tests/contract/documents-seed-drives.test.ts` | The 2 `sys-010` cases failed (seen in every earlier full run, `SIM-DRIVE-01`); pass after T027 |
| T052–T056, T095 | `document-store-move-within`, `-move-across`, `-move-remove-right`, `-move-steps`, `-move-repeat`, `documents-gateway-move` | 25 of 27 failed: `moveDocument` was the placeholder answering `unavailable`; `hubStatusOfMove` and the gateway's `moveDocument` did not exist (before T057–T060). Two T095 cases passed on first run, as they test rules built earlier: the mock's 403 to a service-token `DELETE` (T029) and the refusal of a service identity before any call (T049's call wrapper) |
| T096 | `tests/integration/document-store-data-class.test.ts`, T-DCF-01 (T096) case | With the drop taken out: "expected false to be 'stored'" (the mock's 400 on the object value); restored, it passes (§9) |
| T097 | same file, T-DCF-02 | 3 of 4 failed before the change (§9) |
| T098 | `tests/security/document-store-ring-fence-probe.test.ts`, the two CLI cases | Both failed: no `documentDoors=` in the CLI line; a leak left `result=pass` (§9) |
| T099 | `tests/integration/document-store-audit.test.ts`, T099 block | With the new-file hook switched off: no 02 event for the store (§9) |
| PR feedback 1 items 1 and 1e, retry count | `document-store-move-late-reply`, `document-store-move-remove-late`, `documents-gateway-move`, `document-store-faults` | §9 |

## 4a. Notes per task

- **T008, T010 (CR-F007-01)**: two existing F-005 tests pinned the contract version at `1.1.0` (`tests/contract/record-store-contract-file.test.ts`, `tests/unit/records-mock-description.test.ts`). They now expect `1.2.0`, the version CR-F007-01 sets; no assertion was removed. `connectors/record-store/mapping.ts` needed no code change: its rules are read from the contract's `x-canonical` names, so adding `srih_driveid: {…, x-canonical: driveId}` to the contract maps it (proved by the round-trip case in the contract-file test).
- **T011**: `settings.ts` also holds `sitesSelectedApproved` (default `false`), which T064 reads; it is a setting only, with no behaviour until T064.
- **T026**: `data/synthetic/documents-seed.ts` derives the documents seed items; `derive-seeds.ts` calls it for SYS-004 only, and `generate-pack.ts` passes it the trap ids and label ids. `documents-seed.ts` imports neither `audit-items.ts` nor `local-interactions.ts`, so no import cycle is made through `derive-seeds.ts`. After `npm run generate`, the 23 other seeds differ from 2.3.0 in `packVersion` only, except `sys-010`, which gains the three added documents' labels and audit events (**Observed**, word diff).
- **T026 knock-on test changes (none weakened):** `tests/contract/seed-routing.test.ts` now checks `sys-004` against its own profile, `documents-seed.schema.json`, as it does for SYS-007, SYS-001 and SYS-010; `tests/unit/document-store-settings.test.ts` builds its placeholder token value from parts so the F-001 secret scan does not read it as a credential.
- **T027**: first built for `sys-004` only. Finished in the convergence-feedback run after CR-F007-02 (§3): `sys-010` now holds one drive per scope with the `sim-` id, through the generator. `npm run generate` (pack 2.4.0, 633 items) and `npm run validate` pass (**Observed**). Files the generator changed: `seeds/sys-010.json`, `generated/pack.json`, `generated/pack-additions.json`, `generated/canonical-hashes.json`, `answer-key/answer-key.json` (F-008's connector answer key quotes the drive and item). The other 23 seeds are unchanged by this step. The identity generation stays `pending` (§3, H-F007-01). T018 and T019 pass (**Observed**). **T027 stays unticked**, and this is the only reason: its test line also says "`npm test` passes in full", and five tests still fail on the pending identity review that feedback item 3 decided to leave pending until the `GEN-006` record exists (§4d). **Reviewer note:** everything T027 asks to build is built; a person ticks it when the review record is in place and `npm test` passes, or accepts it now with that exception.
- **T028–T031, T094**: the mock is `server.ts` (HTTP, tokens, faults, log), `operations.ts` (Graph operations), `access-rules.ts`, `store.ts`, `faults.ts`, `description.ts` and `audit-events.ts`. `connectors/document-store/quick-xor-hash.ts` is shared by the mock and, later, the connector (DS-08); its match with SharePoint's hash is a [Confirm] for the sandbox run (DEC-F007-11). T094 adds `appendAuditEvent` and `addedAuditEvents` to F-008's `AuditLabelsState`, registers a per-run lookup when the SYS-010 mock is mounted, and calls the recorder from its label-assign route; F-008's contract file is unchanged.
- **T032**: `startLocalMockSuite`, `startLocalMocks` and `startLocalSuite` start the documents mock on the shared run manager (port `DOCUMENTS_MOCK_PORT`, default 3444).
- **T033**: `mocks/document-store/SPEC.md` points to `mock-specification.md`; no difference found.
- **T045–T049 (helper files)**: beside the files the tasks name, the connector has `failure.ts` (the inner failure shape), `graph-operations.ts` (one function per contract operation; the only file that knows Graph addresses) and `folder-directory.ts` (finds library and folder ids by name, as the caller, and keeps ids only, never an access decision). A list returns `labelCheck: "unknown"` because the port contract gives `listDocuments` no label call; the check is made when details are read. A download reads the item first, so a file in `_srih-move` is not found by any route (DS-07). A target scope that is not in the layout is answered `forbidden`, the same as a folder the user may not open.
- **T050**: the documents gateway refuses any parent field other than `table` and `recordId` by name (`parent.scope`, `parent.sensitivity`), and returns a CON-08 failure with CON-08's category, sending nothing to SharePoint.
- **T051**: the four document doors are kept apart from F-043's seven `DoorId`s (`DOCUMENT_DOORS`, `probeDocumentDoors`), so the F-043 probe and its registry are unchanged; the classifier is given the `document-links` door id, whose read rule the four doors share.
- **T052–T056, T095 (fake time)**: `tests/helpers/fake-time.ts` fakes `setTimeout`, `clearTimeout` and `Date` only, so the loopback requests run on real I/O, and moves the clock to the next timer only while no connector request is on its way (`harness.busy()`, which counts the connector's requests by wrapping its Graph client: the one place a test helper looks inside the connector). The mock's run clock reads the same faked `Date`, so waits are read from the mock's log. After a move that failed until its budget, the tests move the clock past the breaker's 30,000 ms before probing (`letBreakerClose`).
- **T057–T059 (move design)**: `move-repeat.ts` is an added helper: the in-call repeat of a step (500 ms, doubling, at most 30,000 ms, never sooner than `Retry-After`, no jitter, ending at 840,000 ms from the request with `timeout`). Only passing failures (`throttled`, `unavailable`, `timeout`) are repeated; any other failure ends the move at once. Move steps use the connector's "once" call rule, so a step is never repeated twice over. Order of checks: the user reads the `from` item, then opens the target folder (both "not allowed" first), then the parent rule, then the remove check (DS-10), then the steps. The two `getItem` calls the port contract lists are the `from` item (which shows the user may open the old folder) and the target folder. When `from` gives 404 with no journal, a staged copy of this hub document in the target's `_srih-move` means an earlier try removed it (`bad_data`, `from`); without one the answer is `forbidden`, the same for a hidden and a missing item (DS-09). A file already in the target folder is answered `moved` with the label applied again (the "already in target = success" of the connector specification). The staged copy is named `{hubDocumentId}--{file name without its own id}`. A wrong `from` found by the delete guard is `bad_data` with no `IncompleteMove`: nothing of the move can be repeated. A target folder with no `_srih-move` sub-folder is `not_found` (folder set-up drift; T063 reports it). Within a library the label is tried once; its failure is `moved_label_not_applied`. `moveDocument` does not check that `hubDocumentId` is a UUID (seeded files carry other ids); it checks the Graph id characters.
- **T060**: the gateway takes `sendSecurityEvent` and `raiseAlert` as functions. **F-006 supplies the real alert function** (its port is not on the base branch) and stores the held entry in `srih_incompletemove` per its approved plan (DEC-F006-21), with the field names T002 recorded (§1). The event is built by F-008's `buildSecurityEvent`: `type: flow.failed`, `record: {table: document, id: hubDocumentId}`, the target scope and level, and `detail: step=<failedStep>;flowId=document-move` (no `requestId` key, which F-008's grammar allows only with `door`). It is sent for every `IncompleteMove`, held or not, as the connector specification §11 says. `hubStatusOfMove` derives `moving` from a held `IncompleteMove`. `tests/integration/documents-gateway.test.ts` now passes the two functions (it makes no move) and takes its CON-08 stand-in from `tests/helpers/record-store-stand-in.ts`; no assertion changed.
- **T061–T064 (folder set-up)**: drift is what set-up finds against a library that was already there. A missing folder or `_srih-move` there is made again and also reported (`folder_missing`, `staging_folder_missing`); a folder whose one group is missing is `group_differs` (the holders it found); any other holder is `extra_permission`; no permission that is there is changed. A new scope's library and folders are `created` with no drift. The `Sites.Selected` approval is the setting `sitesSelectedApproved` (T011, default `false`); the refusal's message names OI-02. Product code never names the scope in quotes (`check_graph_scopes.py` would read it as use); T062 reads a register-shaped fixture, `tests/fixtures/f007/permission-register-sites-selected-proposed.yaml`, never the human-owned register. With no service credential configured, set-up answers `unauthorised`.
- **T063, mock correction**: the documents mock (T029) accepted the service token only on the four set-up writes and `listPermissions`, but the port contract's set-up calls, and T-ID-03's list of allowed service requests, also include `listDrives` and `listChildren`. `mocks/document-store/server.ts` now accepts the service on those two look-ups as well. One case of `tests/security/documents-mock-security.test.ts` (written by the earlier run, beyond T-MCK-04's text) used `listChildren` as its example of a user route; it now uses two user routes (`getItem`, `getItemContent`), so the assertion that the service token is refused on a user route is kept, and made with two routes instead of one.
- **T065–T067 (faults)**: a write is repeated inside the call after `throttled` or `unavailable` (SharePoint applied nothing) but never after `timeout` (connector specification §7: "a write whose attempt timed out is not retried inside the call"). `health()` makes no call: under each fault mode it reports the breaker, which `down` and `slow` open after five calls. The harness gained `onSend`, so a test can turn the mock slow for the upload only (under `slow`, every request is slow, so a store otherwise times out in its folder check).
- **T068, T072 (data classes)**: F-002's `filterDataClassFields` runs on the store request's `extraFields`; the names it drops (`general-personal`, `opinion`, `security`, `prohibited`) go in the call's diagnostic as `omittedFieldNames` (**Observed**). OQ-F007-DCF was **decided** by convergence feedback item 2: the kept `general`, `sensitive` and `restricted` fields travel as the file's SharePoint list item fields (`listItem.fields`), as real Graph carries them. Built:
  - contract `document-store-graph.openapi.yaml` 1.0.0 → **1.1.0** (additive): operation `updateListItemFields` (`PATCH /drives/{driveId}/items/{itemId}/listItem/fields`, 200/400/401/403/404/429/503), schema `ListItemFields` (1 to 20 fields, names `^[A-Za-z][A-Za-z0-9_]{0,63}$`, plain values only, text at most 255), and the optional `listItem.fields` on a drive item;
  - mock: `operations.ts` `updateListItemFields` (needs write in the file's folder, DS-01, DS-06; 400 on a body outside `ListItemFields`), `store.ts` keeps the fields on the file, `server.ts` route, `audit-events.ts` records it as `FileModified`, `description.ts` and `mock-specification.md` say what is kept;
  - connector: `graph-operations.ts` `updateListItemFields`; `document-store-connector.ts` `storeDocument` sends the kept fields as the user, after the store and before the label, only when at least one is kept. A kept field whose value is not text, a number or true/false is dropped and named too, so SharePoint never refuses it after the file is stored (an added safety, not in the feedback's text).
  - test: T068 now has three cases: the three kept fields arrive on the stored file in the mock, through one `updateListItemFields` with the request's id; no such call when nothing is kept; the four other classes are dropped, named in `omittedFieldNames`, and none of their names or values reaches the mock (file name, content, list item fields or log). It failed first (§4).
  - **[Confirm] before the first sandbox run** (DEC-F007-11, DEC-F007-03): that the hub site's libraries hold a column for each field name, and which delegated permission Graph needs to update list item fields on a drive item (the permission register entry proposed in §2 names `Files.ReadWrite.All`; Graph's documentation for updating a list item names `Sites.ReadWrite.All`). The security lead decides; no scope was added.
- **T070, T074 (limiter)**: F-002's `createPerUserRateLimiter` keeps each user at **half** of the limit it is given (its headroom rule), so a test-only limit of 5 per second lets 2 a second through, never 5. The limiter is applied before each request is sent, retries included. The limit comes from `settings.requestLimit`; simulated mode uses `SIMULATION_ONLY_REQUEST_LIMIT` (T011). No product limit value is written (DEC-F007-13).
- **T073**: the request id reaches the connector diagnostic, the mock log (`client-request-id`) and the CON-12 double; the pre-authenticated download address is in no log (T069, **Observed**).
- **T075 — FS-ACC-08 evidence for documents (Decision D5)**:
  - **Observed** this session: T071 (`tests/integration/document-store-audit.test.ts`, T-AUDIT-01) passes. SEED-USER-001 reads a document's details through the documents gateway and CON-05 with request id `audit-read-0071`; F-008's CON-12 `readAuditEvents`, against the SYS-010 mock of the same run, returns events with `id` `DOC-audit-read-0071-{nn}`, `operation` `FileAccessed` and `objectId` the item id. The download (`audit-download-0071`) gives one `FileDownloaded` event with its own request id.
  - **Observed**: T093 (`tests/integration/documents-mock-audit-events.test.ts`, T-MCK-09) passes: read, download, store, each move step and a label change each record an event in the SYS-010 per-run store.
  - CON-05 has **no access-log operation**: its capabilities name none (asserted in T071). "Every access logged" for documents is CON-12's read of the SharePoint audit feed (F-008).
  - In simulated mode the documents mock's recorder (T094) stands in for SharePoint feeding the Microsoft 365 audit log. That real SharePoint writes these events, and that they carry the hub's `client-request-id`, is **not proved here**: a person produces it in sandbox mode (`sandbox-handoff.md`, item "Microsoft 365 audit feed for documents", T088).
- **T076**: `connectors/document-store/SPEC.md` points to `connector-specification.md`. The specification states each item T076 lists (operations §3; permissions §4, the user's delegated permission for every file operation including the removal in a move across scopes, the service for set-up only; labels asked of CON-12 §3 and §5; data classes §5; limits §6; errors §7; modes §8; FS-ACC-08 met by CON-12 §10; what the simulation cannot prove §10). Differences between code and specification:
  1. §6 says retries back off "500 ms doubling **with jitter**". The shared in-call retry has jitter; the in-call repeat of a **move step** (`move-repeat.ts`) has none, so its waits are exact and testable (T056). The bounds (500 ms, doubling, at most 30,000 ms, never sooner than `Retry-After`, 840,000 ms) are as §11 states.
  2. §5 said the kept `general` fields are sent with no carrier in the contract. Closed: §3 and §5 now name `updateListItemFields` (T068 above).
  3. §3 lists `listDrives` and `listChildren` among set-up calls; the documents mock refused the service there until T063 (corrected, §4a T063).
- **T077**: `vitest.documents-offline.config.ts` runs every `document-store-*` and `documents-*` test file with F-005's blocker (`tests/support/offline-setup.ts`). It leaves out the offline test itself only. (`tests/contract/documents-seed-drives.test.ts` was left out until T027 was done; it is back in the run since the convergence-feedback run.) The test failed first: the config file did not exist (**Observed**).
- **T078**: the guard (`tests/helpers/documents-service-log-guard.ts`) reads the connector-side log only (G4 decision 1): the requests whose request id passed through the connector's Graph client. The connector harness runs it in `close()`, so **every** test that uses the harness is guarded, which makes it a whole-run check. All 27 harness-based files pass with it (**Observed**). The deliberate service-token `DELETE`s of T021 and T095(b) are sent straight to the mock and are outside its scope. The test failed first: the guard module did not exist (**Observed**).
- **T082**: passed on first run; payload-free diagnostics were built at T045, T049 and T073. Mutation check (**Observed**): putting the caller into the diagnostic's `target` made the test fail ("not to contain 'MOCK-TOKEN-…'"); reverted, and the test passes again.
- **T080, changes to `docs/architecture/architecture.md`**: status line now "Built"; seed line now pack 2.4.0 with the `sys-010` one-drive-per-scope layout of CR-F007-02 (G02-F007-01 decided and built, §3; the architecture's container view says so since convergence feedback 1); each of the seven sequences names the modules that build it; sequences 3 and 4 read the `from` item (not the old folder) and find a staged copy by listing `_srih-move`; sequence 3 shows the parent rule and "already in target"; sequence 4 shows the event for every `IncompleteMove`, the 404-without-journal answer (`bad_data` with a staged copy, else `forbidden`) and the delete guard's `bad_data`; sequence 6 shows `unauthorised` without a service credential and when drift is reported; DEC-F007-01 is met. The four ADRs stay `proposed`.
- **G4 decisions 2 and 3, applied now** (the earlier run had not): T-MCK-09 in `test-strategy.md` now lists the exact events of each sequence, and `tests/integration/document-store-audit.test.ts` checks the read, download, store, within-library and cross-scope lists (passed on first run; the recorder was built at T094). The SYS-010 `applyLabels` events cannot be made for a documents-mock item until G02-F007-01 is settled, so the test checks the lists without them. "DS-01 to DS-09" now reads "DS-01 to DS-10" in `plan.md` (lines 14, 63, 208) and T-MCK-03.
- **T036**: `data/synthetic/documents-answer-key.ts` adds SYS-004 (and SYS-010 where that seed labels the item), `expectedFolder` and per-persona `{test, persona, expected}` results to each documents item's existing entry, and appends two fault-fixture entries. `generate-pack.ts` applies it after the question set is made, so the question set is unchanged. `types.ts` gains `DocumentTestResult` and `expectedFolder?`. `npm run generate` (633 items) and `npm run validate` pass (**Observed**). T034's test needed a type cast for `scopes` only.

## 4b. Threat-model rows and their tests (T081)

Every row of `threat-model.md` has a test that passed in this session's full run (**Observed**, 2026-12-03), except where marked.

| Row | Test (file) | Passes when | Fails when |
|---|---|---|---|
| S-01 | T-ID-01 (`document-store-identity`), T-ID-03 (`document-store-service-calls` and the guard in every harness close) | A service identity is refused on every user operation; service requests are set-up calls only | Any user operation accepts the service, or any other service request is sent |
| S-02 | T-MCK-04 (`documents-mock-security`) | A real or foreign token gets 401 | Accepted |
| S-03 | T-PARENT-01 (`documents-gateway`) | Browser scope or sensitivity is refused by name; the parent is read through CON-08 | Browser values used |
| T-01 | T-STO-02, T-STO-04 (`document-store-store`) | A folder that differs from the parent is `bad_data`; nothing stored | A file stored |
| T-02 | T-ACC-03 (`documents-mock-operations`), T-MCK-07 (`documents-mock-rules`) | No `invite` on a file; the mock refuses it | A file permission added |
| T-03 | T-MOV-07, T-MOV-11 (`document-store-move-across`), T-ID-03 | A `from` with another id gets `bad_data` and no `deleteItem`; every delete follows the user's remove check and read | Any other delete |
| T-04 | T-MOV-13 (`document-store-move-remove-right`, `-move-within`), T-MCK-07 | Refused with no copy, move or delete | Any written |
| R-01 | T-RID-01 (`document-store-request-id`), T-MCK-09 (`documents-mock-audit-events`, `document-store-audit`), T-AUDIT-01 (`document-store-audit`) | One request id everywhere; the event list read through CON-12 | Missing anywhere |
| I-01 | T-ACC-02 (`document-store-access`), T-STO-04, T-AUD-01 (`document-store-audience`) | Same answer for hidden and missing | Existence shown |
| I-02 | T-MOV-01 to T-MOV-03 (`document-store-move-within`, `-move-across`) | Moved within 15 simulated minutes; old reference gives nothing | Old audience still reads it |
| I-03 | T-RID-01, T-ACC-01, T082 (`document-store-diagnostics`) | No download address in any result or log | Address found |
| I-04 | T-AUD-01 | Groups only | A user listed |
| I-05 | T-MOV-03, T-MOV-07 | `_srih-move` reached by no hub route | **Residual risk open** for the security lead (direct SharePoint browsing; `sandbox-handoff.md` item 9). Not passed |
| I-06 | T-KEY-02 (`documents-answer-key-isolation`) | The mock never reads the answer key | Key read |
| I-07 | T-DCF-01 (`document-store-data-class`) | The four unapproved fields dropped and named; the three kept fields arrive as list item fields | Any unapproved field sent, or a kept field missing |
| D-01 | T-FLT-01 to T-FLT-03 (`document-store-faults`) | Time limit, retries within budget, breaker; nothing reported stored that was not | Hang or false success |
| D-02 | T-MOV-05 (`-move-steps`), T-MOV-07 to T-MOV-09, T-MOV-12 (`-move-across`, `-move-repeat`, `documents-gateway-move`) | Never two reachable places; none only when held | Two, or none outside the held state |
| D-03 | T-MOV-10 (`document-store-move-repeat`) | The journal decides a 404 | Swapped |
| E-01 | T-SET-05 (`document-store-setup-register`) | Set-up refused outside simulated mode until approved | Allowed |
| E-02 | T-MODE-02 (`document-store-settings`) | `live` refused at construction | Built |
| E-03 | T-SEC-01 (`documents-mock-security`) | Mock kept apart from product code | Imported |
| E-04 | T-ID-04 (`document-store-move-remove-right`, `-service-calls`), T-ID-03 | No service `deleteItem`; a service `DELETE` gets 403 | Any service removal |
| C-01 | T-FLT-04, T-CTR-01 | A malformed reply is `bad_data` | Passed on |
| C-02 | T-FLT-05 | Returned once | Twice |
| A-01 | T-INJ-01 (`document-store-canary-injection`) | Content is bytes, never parsed | Acted on |
| A-02 | T-CAN-01 (`document-store-canary-injection`) | No canary out of scope | Leak |
| L-01 | T-DCF-01, T-SEED-01 | `general-personal` never sent | Sent |
| L-02 | T-STO-02, T-ACC-01 | Folder per scope and level | Wider folder |
| L-03 | T-AUD-01 | Groups only | Members shown |
| L-04 | T-RID-01, T082 | No content, token or address in logs | Found |
| L-05 | T-MOV-01 | Moved within 15 minutes | Late. The F-006 cascade part is F-006's |

## 4c. NFR results (T083, per `nfr-verification-plan.md`)

| NFR | Result | Evidence |
|---|---|---|
| NFR-001 | **Observed** (simulated): connector and mock refuse `http://` and TLS below 1.2 (T-TLS-01 in `document-store-settings`, `documents-mock-security`). At rest: a person, sandbox (`sandbox-handoff.md` item 8) | Full run |
| NFR-002 | **Observed** (limiter only): T-RATE-01. Headroom moved to F-036 (DEC-F007-13), **not passed** | `document-store-rate-limit` |
| NFR-003 | **Observed**: the F-007 suites pass offline (T-OFF-01), with the one exclusion in §4a T077 | `document-store-offline` |
| NFR-004 | **Observed**: T-LOC-01; `check_residency.py` passed (0 region problems) | §4d |

## 4d. Checks run (T084, T085, T092; **Observed**, 2026-12-03)

| Command | Result |
|---|---|
| `npm run build` | exit 0 ("foundation: all placeholders build-accepted") |
| `npm run lint` | exit 0 |
| `npm run type-check` | exit 0 (an earlier run during a full test run saw a transient `apps/web/src/__probe/type-error.tsx` made by a test, and one error of mine in T078's test, fixed) |
| `npm test` | 403 files: **396 passed, 5 failed, 2 skipped**; 7 tests failed. The 7 are known and not F-007's to fix: 2 × `documents-seed-drives` (G02-F007-01, T027); `local-start-f008`, 2 × `local-start-simulation`, `records-seed-version`, `records-offline` (its child run hits `records-seed-version`), all stopped by the GEN-005 review record (H-F007-01) |
| `npm test`, intermittent | In 1 of 4 full runs, T-SET-03 (`document-store-setup`) failed; it passed alone and in the other 3 runs. Under T100 it passed in 6 of 6 later full runs and 5 of 5 alone; no F-007 cause found (§9) |
| security scan | **not run**: no scan command in `package.json`, and gitleaks is not installed |
| `python3 governance/scripts/check_residency.py` | PASSED: 0 region problems, 12 unrecorded locations (other systems, warnings) |
| `python3 governance/scripts/check_graph_scopes.py` | PASSED: 0 problems. No unapproved scope is used outside simulated mode: folder set-up is refused unless `sitesSelectedApproved` |
| `npm run generate` | Pack 2.4.0, 633 items; no file changed (deterministic) |
| `npm run validate` | Passed |
| `npm run probe` | `result=incomplete`: F-043's seven doors are `not-tested` (no adapters yet, as F-043 recorded). The four document doors are not part of `npm run probe` (T051 kept them apart); they run in `tests/security/document-store-ring-fence-probe.test.ts`, which passes |
| `npm run start:local` | **Failed**: "The seed GEN-005 has no review record yet" (H-F007-01, a person's) |
| contract lint (Spectral) | **not run**. Deadline **moved to G7** by the product owner (PR feedback 1 item 5): Spectral is not installed and adding it is a new dependency, so the lint of the three contract files runs with the product CI at G7. **H-item for the tech lead** (§9) |

**Continuation run, re-run in full (Observed, 2026-12-03):** `npm run generate` (pack 2.4.0, 633 items, no data file changed), `npm run validate` passed, `npm run build`, `npm run lint` and `npm run type-check` exit 0; `npm test` 403 files, **396 passed, 5 failed, 2 skipped**, the same 7 failing tests as above and no others (T-SET-03 passed this time; `document-store-offline` passed); `npm run probe` `result=incomplete` as above; `npm run start:local` failed on the GEN-005 review record as above; `check_residency.py` and `check_graph_scopes.py` passed. Security scan still **not run**. None of the three blockers (G02-F007-01, OQ-F007-DCF, H-F007-01) has a recorded decision, so T027, T068 and T092 stay unticked.

`quickstart.md` steps 1 to 11: steps 1 to 4, 6 to 8 and 11 match. Step 5 (`start:local`) and step 10 (`npm test`) do not pass because of H-F007-01 and G02-F007-01. Step 9 differs: `npm run probe` does not run the document doors. **T092 is left unticked** for these reasons.

**Fix-failures run (2026-12-03, `prompts/fix-failures.md`): no change made.** `.sdd-verify/verify.log` shows lint and type-check passing, and `npm test` with 403 files: **396 passed, 5 failed, 2 skipped**. The 7 failed tests are the same 7 listed above, and there are no others (**Observed**, read from the log). Neither cause can be fixed safely without a person's decision:
- 2 × `documents-seed-drives` (T-SEED-09, the `sys-010` cases): fixing these means changing F-008's and F-048's approved contracts. This waits on G02-F007-01 (a change request or dropping the `sys-010` half of FR-033). Editing the seed or the test to get green would bypass that decision.
- `local-start-f008`, 2 × `local-start-simulation`, `records-seed-version` and `records-offline`: these fail because `governance/approvals/004-sign-in-with-entra/directory-review-GEN-005.yaml` does not exist. That path is human-owned (H-F007-01), so an agent cannot write it.
No test was skipped or weakened. The test command was not re-run, because nothing changed.

**Convergence-feedback run (T092 again, every listed command run; Observed, 2026-12-03):**

| Command | Result |
|---|---|
| `npm run generate` | Pack 2.4.0, 633 items. A second run changed no file (deterministic) |
| `npm run validate` | Passed |
| `npm run build` | exit 0 |
| `npm run lint` | exit 0 |
| `npm run type-check` | exit 0 |
| `npm test` (clean run, no file edited during it) | 404 files: **392 passed, 10 failed, 2 skipped**; 11 tests failed. (a) **5** expected, the pending identity review (H-F007-01, §3): `local-start-f008`, 2 × `local-start-simulation`, `records-seed-version`, `records-offline` (whose child run hits `records-seed-version`). (b) **6** from the machine, not F-007's code: `tls-web-dev-server` ("Port 5173 is already in use", the web dev server's fixed port, held by another process on this machine; it fails alone too); `proxy-log` and four `tests/infra/hosting-template-*` cases ("Test timed out in 5000ms" under full-suite load; all pass when run alone). The 2 `documents-seed-drives` failures of earlier runs are gone (T027) |
| `npm test`, earlier run in this session | 5 failed files (6 tests): the same 5 identity-review tests, plus `supplied-list-leak`, which failed only because `implementation-notes.md` was edited while it ran (it compares the checkout before and after); it passes alone |
| `npm run probe` | `result=incomplete` (F-043's seven doors `not-tested`, as before); pack `srih-local-pack@2.4.0` |
| `npm run start:local` | **Failed**: "The seed GEN-005 has no review record yet" (H-F007-01, as decided) |
| `check_residency.py` | PASSED: 0 region problems, 12 unrecorded locations |
| `check_graph_scopes.py` | PASSED: 0 problems |
| `check_traceability.py --feature 007 --stage implement` | FAILED on the six carried requirements only (§8, §4f) |
| security scan | **not run** (no scan command; gitleaks not installed) |

The governance scripts ran as `python3 governance/scripts/<name>.py`; `uv run --with pyyaml --with jsonschema` was refused by this session's permissions.

**T092 stays unticked**: every command ran, but `npm test` and `npm run start:local` do not pass (the identity review; port 5173), so quickstart steps 5 and 10 do not match. Step 9 still differs (`npm run probe` does not run the document doors).

**Coordinator's run on `69467f2` (recorded as the G4 approval note asks; Observed by the coordinator, 2026-12-03):** type-check, lint and build exit 0; `npm test` 448 files, 3,591 passed, 0 failed; 197 end-to-end tests pass; `npm run generate` and `npm run validate` pass; `check_residency.py` and `check_graph_scopes.py` pass. This followed the F-010 merge and the regeneration as `GEN-006`, whose review record (`governance/approvals/004-sign-in-with-entra/directory-review-GEN-006.yaml`) a person wrote (H-F007-01 closed).

**Implement round after convergence feedback 1 (re-run by the agent on the same code; Observed, 2026-12-03):**

| Command | Result |
|---|---|
| `npm run type-check`, `npm run lint`, `npm run build` | exit 0 |
| `npm test` | exit 0: **448 files passed; 3,591 tests passed, 2 skipped, 0 failed** |
| `npm run generate` | Pack 2.4.0, 633 items; no file changed (deterministic) |
| `npm run validate` | Passed |
| `npm run probe` | `result=incomplete` (F-043's doors `not-tested`; the same on the base branch; carried by F-036, accepted in the G4 note) |
| `npm run start:local` | Every part `result=ready`, record and document stores at pack 2.4.0, ready in 0.89 s |
| `check_residency.py` | PASSED: 0 region problems, 12 unrecorded locations |
| `check_graph_scopes.py` | PASSED: 0 problems |
| `check_traceability.py --feature 007 --stage implement` | FAILED on the same six carried IDs only (§8; accepted in the G4 note) |
| end-to-end suite | **not run** by the agent this round (the coordinator's run above: 197 pass) |
| security scan | **not run** (no scan command; gitleaks not installed; carried to G7, accepted in the G4 note) |

**T027 and T092 ticked**, as the G4 approval note directs, on this evidence: T018 and T019 pass and `npm test` passes in full (T027); every T092 command ran and passed, except `probe`, whose `incomplete` result is accepted. Quickstart steps 5 and 10 now match. Step 9 still differs as recorded above (`npm run probe` does not run the document doors, which run in `tests/security/document-store-ring-fence-probe.test.ts`). No code changed in this round.

## 4e. Performance (T086)

- FS-ACC-07, 15 minutes (**Observed**, simulated early warning): with fake timers, a move whose mock step takes 13 simulated minutes answers `moved`; one taking 16 minutes answers `timeout` within the 840,000 ms budget, never `moved` (T052, T056).
- SIM-MCK-14, five minutes: the documents mock's start test (T025, `documents-mock-start`) passes. The whole `npm run start:local` does not run until H-F007-01 is settled, so the whole-suite time is **not measured** this session.
- 50% headroom against a real limit: **moved to F-036** (DEC-F007-13), not passed.

## 4f. What other features carry (T089)

| Baseline ID or item | Feature |
|---|---|
| FS-ACC-06 (AI answers only from documents the user may open) | F-019, F-028 (`spec.md` coverage table) |
| FS-CAP-09 (storing email attachments) | F-018 (`spec.md` coverage table) |
| FS-DOC-02 (upload, tag, link to several records), FS-DOC-03 (co-authoring) | F-024 (`spec.md` coverage table) |
| NFR-AI-04 (AI draws only on approved hub sources; verified by agent configuration review) | F-019, F-028 (`spec.md` governance flags: "the hub's libraries are an AI source (NFR-AI-04), which F-019 and F-028 govern"). No AI runs in F-007 |
| NFR-DAT-03, NFR-DAT-04 (retention, legal hold stops disposal; hold test) | F-008 (CON-12; `spec.md` coverage table). F-007 offers no delete operation (FR-002), which is not a hold test |
| NFR-INT-12, SIM-CON-09 | Certification at a client |
| SIM-MCK-02 | F-011 |
| SYN-SEED-06 | F-019 |
| Held `IncompleteMove` in `srih_incompletemove` (DEC-F006-21); move authority with no person; the alert | F-006 |
| IT-122 end to end; routes; saving the Document record through CON-08 | F-018, F-024 |
| **SC-013 hand-off check** (tasks feedback item 5): "zero label calls are made by F-018 or F-024 code". Each of their plans carries a test or static check that their code calls no CON-12 label operation and stores only through F-007's store operation. F-007 cannot test it | F-018, F-024 |
| Headroom; real latency | F-036 |
| Hold-aside of an item to store later | F-012 |
| Local size | F-048 |

## 4g. Differences between the task text and what was built

1. **T078 (G4 decision 1)**: the guard reads the connector-side log only; the service `DELETE`s that tests send straight to the mock are outside it. The guard is not weakened: it runs in every harness close.
2. **T093 (G4 decision 2)**: the event list is in T-MCK-09. The first T-MCK-09 block of the connector-level test sends its label calls to the CON-12 double; **T099 (§9) now checks the same lists end to end with the SYS-010 `applyLabels` events**. `test-strategy.md`'s T-MCK-09 note still says the label events are left out; it is a plan document and was not edited at this gate (a person updates it with the next plan change).
3. **DS-10 wording (G4 decision 3)**: applied in this run, not at T023 and T031 (§4a).
4. **Seed count (G4 decision 4)**: the run book reads the seed count at run time (`run-book.md` §4).
5. **T068**: built to convergence feedback item 2 (list item fields; §4a). One addition beyond the feedback's text: a kept value that is not a plain value is dropped and named.
6. **T077**: the offline run leaves out only the offline test itself.
7. **T076**: two differences between code and specification remain (§4a T076, items 1 and 3).
8. **T092**: see §4d.
9. **Local-start tests (convergence feedback item 5)**: `tests/integration/local-start.test.ts` started `startLocalSuite` with free ports for control, backend and flows, but the records and documents mocks on their fixed defaults 3443 and 3444, which clashed with other worktrees. It now gives both free ports. The other local-start tests already used port 0 (`startLocalSimulation`, `startLocalMockSuite(…, 0, …)`). `tests/e2e/global-setup.ts` still uses the defaults; the e2e run must run alone.

## 8. Open questions

- **OQ-F007-DCF**: **decided** (convergence feedback item 2, list item fields) and built (§4a T068).
- **G02-F007-01**: **decided** (option a, CR-F007-02) and built (§3).
- **H-F007-01**: **closed**. The coordinator re-merged F-010 and regenerated as `GEN-006`, and a person wrote its review record; `start:local` and the full `npm test` now pass (§4d).
- **List item fields permission and columns** [Confirm] (§4a T068): the security lead and a person before the first sandbox run.
- **T-SET-03 intermittent failure** (T100, open): not reproduced in 16 full runs (§9, continuation run); cause not found in F-007's code (§9). A person decides whether the evidence closes T100.
- **F-010 shell test, intermittent (seen in this round, not F-007's)**: `tests/unit/shell/use-shell-session.test.tsx` "calls at most once in 60 seconds when the window regains focus" failed once in full run B ("expected 2 calls, got 1") and once alone right after, then passed alone and in runs C to F. **Inferred** cause: a race between the sign-in answer setting `lastAnswerAt` (`apps/web/src/features/shell/hooks/useShellSession.ts`) and the test moving the faked clock, which shows up when the machine is busy. F-010's code; not changed here. Owner: F-010.
- **OQ-F007-LOWER (new, PR feedback 1 round)**: a move to a **lower** level (for example sensitive → general within a library) asks CON-12 to apply a lower label with no justification. F-008's SYS-010 mock (as Graph) refuses a lowering without `justificationText`, so against SYS-010 such a move would end `moved_label_not_applied` (within a library) or held at `apply_label` (across scopes). F-007's spec and port say nothing about a justification. **Options**: (a) the move passes a fixed, recorded justification (for example "parent record's sensitivity lowered") through CON-12; (b) the caller (F-006's cascade) supplies one in the move request; (c) accept `moved_label_not_applied` and leave the change to a person. **Recommendation**: (b), since the person who lowered the parent is the one who can say why. Owner: product owner with the F-006 and F-008 owners, before the first sandbox run. Not built; T099 tests a move up a level (§9).
- **Traceability** (`check_traceability.py --feature 007 --stage implement`, **Observed** 2026-12-03): still reports six requirements with no citing test: FS-ACC-06, FS-CAP-09, FS-DOC-02, FS-DOC-03, NFR-AI-04 and NFR-DAT-04. Each is out of scope for F-007 and its named carrier is recorded in §4f (convergence feedback item 4). No F-007 test covers any of them, so no citation was added (the feedback forbids citing from a test that does not cover it). The checker has no way to record a carrier, so it will keep reporting these six; a person accepts them at the gate.
- Observation, not changed here: `npm run generate` prints "12 Evoenergy accounts"; that text comes from an earlier feature's generator. A person may want to check it against the "no real names" rule.

## 5. Packages

No package added. `npm ci` (**Observed** 2026-12-03) installed the lock file as it stands; `package.json` names `yaml` 2.8.0, `ajv` 8.17.1 and `ajv-formats` 3.0.1 at runtime and the plan's pins for the rest; `package.json` and `package-lock.json` are unchanged by this run.

Baseline before any change (**Observed**): `npm run build` exit 0 ("foundation: all placeholders build-accepted"); `npm run type-check` exit 0; `npm run lint` exit 0; `npm test` exit 0, **360 test files, 2,837 tests passed, 2 skipped**.

## 6. Plan documents updated

| File | Why | Task |
|---|---|---|
| `specs/007-document-store-connector/plan.md` | Spec hash `014c5bafeba5` → `faeba7bbea25` (line 3 and Sources table), as the G3 approval note asked | T001 |
| `governance/packs/007-document-store-connector/G3-pack.md` | Contract parse result recorded | T001 |
| `specs/007-document-store-connector/plan.md` | "DS-01 to DS-09" → "DS-01 to DS-10" (lines 14, 63, 208) | G4 decision 3 |
| `specs/007-document-store-connector/test-strategy.md` | T-MCK-03 DS-10; T-MCK-09 event list | G4 decisions 2, 3 |
| `docs/architecture/architecture.md` | "F-007 document store boundary" corrected against the code | T080 |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` | 1.2.0, `srih_driveid` (CR-F007-01) | T008 |

| `specs/007-document-store-connector/contracts/document-store-graph.openapi.yaml` | 1.1.0: `updateListItemFields`, `ListItemFields`, `listItem` (additive) | Convergence feedback item 2 (T068) |
| `specs/007-document-store-connector/mock-specification.md` | Audit event for `updateListItemFields`; list item field values kept | Convergence feedback item 2 |
| `specs/007-document-store-connector/connector-specification.md` | §3 store row and §5 data table name `updateListItemFields` | Convergence feedback item 2 |
| `specs/007-document-store-connector/test-strategy.md` | T-MCK-09 note: why the label events are still left out of the connector-level list | Convergence feedback item 1 |
| `docs/architecture/architecture.md` | Sequence 1: the list item fields step and its failure; the container view's `sys-010` layout | Convergence feedback items 1, 2 |
| `specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json` | `documentLabelItems.driveId`, `itemIdInDrive` widened (additive) | CR-F007-02 (F-008's G3 re-approved at this feature's code gate) |
| `specs/048-local-data-pack-at/contracts/local-pack.schema.json` | `documentLabel.driveId`, `itemIdInDrive` widened (additive) | CR-F007-02 (F-048's contract file re-approved at this feature's code gate) |

These changes make G3 report STALE for `plan.md` and `test-strategy.md`; the approved tasks and the G4 decisions told the implementer to make them. A person re-approves them at G5.

## 7. How to read this change

Read in this order. Each file starts with a header saying what it does and why.

1. **The contract and the port**: `contracts/document-store-graph.openapi.yaml` (what SharePoint answers), `connectors/document-store/port.ts` (what the hub asks).
2. **The mock**, `mocks/document-store/`: `server.ts` (tokens, faults, the log), `operations.ts` (one function per Graph operation), `access-rules.ts` (DS-01, DS-06, DS-10), `store.ts` (per-run state), `faults.ts`, `description.ts`, `audit-events.ts`.
3. **The connector**, `connectors/document-store/`:
   - `index.ts` and `settings.ts`: the factory; refuses `live`, non-Australian locations and plain http.
   - `graph-client.ts`: one https request, TLS 1.2 or higher, the attempt limit, `client-request-id`.
   - `graph-operations.ts`: the only file with Graph addresses.
   - `vendor-errors.ts`, `failure.ts`: status codes to the nine shared categories.
   - `document-store-connector.ts`: each port operation; the call wrapper (identity check, limiter, retries, breaker, one diagnostic per call).
   - `access-checks.ts`: the parent rule and the remove check (DS-10).
   - `folder-directory.ts`, `folder-layout.ts`: library and folder ids by name.
   - `store-once.ts`: a store that is never made twice.
   - `move-within-library.ts`, `move-across-scopes.ts`, `move-repeat.ts`: the two kinds of move and the in-move repeats.
   - `folder-set-up.ts`: folder set-up and drift.
   - `mapping.ts`, `quick-xor-hash.ts`.
4. **The gateway**, `services/bff/src/documents/documents-gateway.ts`: reads the parent through CON-08; reports a move that did not complete.
5. **The SYS-010 recorder**, `mocks/sys-010-audit-labels/audit-recorder.ts`, and the four document doors in `mocks/ring-fence-probe/door-registry.ts`.
6. **The pack**: `data/synthetic/documents-seed.ts`, `documents-answer-key.ts`.

**Tests to read first**: `tests/integration/document-store-store.test.ts` (a store, end to end), `document-store-move-across.test.ts` (the hardest path), `document-store-service-calls.test.ts` (the guard every harness runs), then `tests/helpers/document-store-harness.ts` and `fake-time.ts` (how time and the mock are driven).

**Added in PR feedback 1 (§9)**: `connectors/document-store/extra-fields.ts` (the data-class filter and the `ListItemFields` fit, moved out of the connector); `mocks/ring-fence-probe/document-door-run.ts` (the four document doors in `npm run probe`); the mock's `lateReply` setting in `mocks/document-store/faults.ts`; tests `document-store-move-late-reply.test.ts` (integration) and `document-store-move-remove-late.test.ts` (unit).

**Long files and functions (RD-04 target 300 lines, RD-03 target 40 lines), kept as they are in this round (PR feedback 1 says no split is required; the reasons):**
- `document-store-connector.ts` (617 lines): it is the one class that implements the port, and every operation goes through the same `run`, `graphFor` and `guarded` wrapper, so a reader sees identity, retries, breaker and diagnostics in one place. The pieces with logic of their own are already in their own files (moves, store-once, set-up, access checks, folder directory, extra fields). A split would move operations away from the wrapper they all depend on. If it is split later, the natural seam is one file per operation group (reads, store, move, set-up) sharing a small call-wrapper module.
- `mocks/document-store/server.ts` (492 lines) and `operations.ts` (398 lines): the server is the route table plus the one request pipeline (token, kind, body, fault, operation, audit, reply), and `operations.ts` is one short function per Graph operation in the contract. Both read top to bottom against the contract file; they are test code that is never deployed.
- `moveDocument` (about 60 lines) and `moveAcrossScopes` (about 75 lines, grown by the late-reply rule of §9): each is the ordered list of checks or steps the port contract states (DS-05, DS-03, DS-10, then the steps), with one comment per step. Splitting the list would hide the order, which is what the reviewer must check. `handle` in `server.ts` (about 75 lines) is the numbered pipeline steps 1 to 7.

**Plan documents updated**: `docs/architecture/architecture.md`, the F-005 contract (1.2.0), `plan.md` and `test-strategy.md` (§6).

## 9. PR feedback 1 (code gate), applied 2026-12-03

Feedback: `review/pr-feedback-1.md` (product owner, also architect, tech lead and security lead under WVR-001). Review: `reviews/pr-review.md`. Each item, what was built, and its first failing run (**Observed**).

| Item | What changed | Test, and its first failing run |
|---|---|---|
| 1a mock | `mocks/document-store/faults.ts` `LateReply` and run setting `lateReply` (`server.ts` step 7): the write is carried out, then the reply waits the slow delay (10 s, past the 8,000 ms attempt limit). Under `slow`, a write is now still carried out after the delay when the caller has left (the `socket.destroyed` bail-out is gone), as on SharePoint (Story 6 s2) | T-FLT-02 kept "a repeat leaves one file" and now proves more: it moves the fake clock past the mock's delay, sees the late upload applied once (`201`) and one file, then the repeat answers `stored` (same bytes) with still one file. Before, the line asserted "0 uploads applied", which only held because the mock dropped the write |
| 1b/1c DELETE | `move-across-scopes.ts`: once this call has sent the DELETE, a 404 on the delete guard's re-read is "removed" (`checkDeleteGuard` returns `removed`), `remove_old_item` is recorded and the copy is promoted. If the budget ends right after such a DELETE, one read decides: a 404 records `remove_old_item`, so the `IncompleteMove` is `held_unreachable`, `failedStep: promote`, and a repeat with that journal promotes. A 404 with no DELETE sent by this call is still `bad_data` `from` (FR-006: this call's own record decides, never a 404 alone) | `tests/integration/document-store-move-late-reply.test.ts` (DELETE case): failed with `[ 'bad_data', 'from', undefined ]` (a bare `bad_data`, no `IncompleteMove`); now `moved`, one DELETE, one file in `retail-facing/sensitive`. `tests/unit/document-store-move-remove-late.test.ts` (budget ends): failed with "expected 'old_item_reachable' to be 'held_unreachable'" with the confirming read taken out; passes with it |
| 1d copy | `copyIntoStaging` looks in `_srih-move` again (`findStagedCopy`) before each repeat of the copy | Same file, copy case: failed with `conflict` (the repeat's 409); now `moved`, one `copyItem` sent, one file |
| 1e gateway | `documents-gateway.ts` `tryReport`: the `flow.failed` event and the alert are sent separately; each failure is caught and logged by name only (`{operation: sendSecurityEvent or raiseAlert, outcome: failed}`, never the error text); the connector result with its `IncompleteMove` journal is always returned | `tests/integration/documents-gateway-move.test.ts`, two new cases: both failed with the thrown error ("outbox down", "cascade down") rejecting the move; now the journal comes back, the other report is still made, and the failure is logged |
| 2 (T097) | `connectors/document-store/extra-fields.ts` (moved out of the connector): a kept field that does not fit `ListItemFields` (name pattern, text over 255 characters, more than 20 fields, or a value that is not text, a number or true/false) is dropped and named before any call. `storeDocument` still calls CON-12 `applyLabels` when the list item fields update fails; the caller then gets the fields failure's category (never `stored`), and a repeat finds the same file, sets the fields and labels it. When the fields are set and the label fails: `stored_label_not_applied` as before | T-DCF-02 in `tests/integration/document-store-data-class.test.ts` (4 cases): 3 failed first ("expected false to be 'stored'" for the 300-character field; "expected [] to deeply equal [ 'sim-…' ]", no label call, for `throttled` and `down` on the fields update). The `stored_label_not_applied` case passed first: it pins behaviour built earlier |
| 3 (T096) | No code change (behaviour accepted as built) | T-DCF-01 (T096) case: a `sensitive` field whose value is an object is dropped and named, and neither its name nor its value reaches the mock. With the drop taken out it failed ("expected false to be 'stored'", the mock's 400); restored, it passes |
| 4 (T098) | `mocks/ring-fence-probe/document-door-run.ts` starts a documents mock on the simulation environment's run manager and CON-05 in simulated mode, and runs `probeDocumentDoors` for one seeded user per placeholder scope (the first seeded user, by persona id, whose scopes include it) against every seeded document that user may not open. `runProbeCli` runs it after F-043's doors; a document leak makes the run `result=fail`, exit 1. The attempts go to `probe-reports/<id>.document-doors.json` (persona, door, result; no reply and no item id, since a restricted document's Graph id is a restricted pack value the content guard refuses) | Two CLI cases in `tests/security/document-store-ring-fence-probe.test.ts`: both failed first (no `documentDoors=` in the output; a leak left `result=pass`). Now the report lists the four doors for each of the two users, all refused, and a test-only leak through the details door gives `result=fail`, exit 1 |
| 5 Spectral | Decided by the product owner: deadline moved to **G7** with the product CI (no new dependency). §4d records it; H-item for the tech lead | n/a |
| retryCount | `run` keeps per-call notes; every Graph request counts its repeats (`guarded`), and a move counts each repeated step (`MoveBudget.onRepeat`). The diagnostic and `failureResult`/`createSuccessResult` carry the real count, as F-005 does | Two cases in `tests/integration/document-store-faults.test.ts`: with the counting taken out both failed ("expected +0 to be 1", "expected +0 to be 2"); pass with it |
| T099 | Additive, F-008's contract and seeded rows unchanged: `AuditLabelsState.addRunCreatedDocument` and `registerRunCreatedDocument` (`mocks/sys-010-audit-labels/`); the documents store's `onFileAdded` hook tells the linked SYS-010 run of each upload and finished copy (`server.ts` `shareNewFiles`, `audit-events.ts` `shareNewFileWith`) | New T099 block in `tests/integration/document-store-audit.test.ts`, label calls through CON-12 to the SYS-010 mock of the same run: store 01–02, within-library 01–03, cross-scope 01–06, each `applyLabels` event `FileModified` with its label id. With the hook switched off it failed (no 02 event); passes with it. It uses UUID request ids: SYS-010 keeps only a UUID `client-request-id` (F-008 contract), as the hub sends. The within-library move goes **up** a level (OQ-F007-LOWER, §8) |
| quick-xor-hash header | Now says the one real use: the repeated store's same-bytes check; the download path checks no hash | n/a |
| line 85, status line, §4a T080 | Fixed | n/a |
| RD-03/RD-04 | Reasons in §7; no split | n/a |
| T100 T-SET-03 | No change. What was checked: `folder-set-up.ts` handles the levels one after another (no `Promise.all`, so `created` and `unchanged` keep the layout's order); request ids come from a per-file counter; no assertion depends on time or on another test file. The original failure's message was not kept (only its FAIL line). **Cause not found** in F-007's code. **Inferred**: machine load, since other worktrees' suites ran at the same time and the same runs showed load time-outs in tests of other features (F-006 hosting templates, `proxy-log`, the F-010 shell test, §8) | **Observed**: passed in 6 of 6 full runs this round (A, then B to F back to back with no edit between them) and 5 of 5 alone; its time was 20 to 80 ms against vitest's 5,000 ms limit. The test line ("passes in 5 consecutive full runs", B to F) is met. T100 is **left unticked**: it also asks for a cause and a fix, and neither was found. A person decides whether this closes it |

**Reviewer notes (differences from the feedback's or the task's text):**
- **T098, the report shape**: T098 says "add their attempts to the probe report". F-043's `ProbeReport` contract (`specs/043-…/contracts/scenario-engine.openapi.yaml`) has `additionalProperties: false` and exactly 28 attempts, so adding rows would change another feature's approved contract. The document doors therefore have their own report file beside it, and the CLI result combines both. If a person prefers one report, that is a change request on F-043's contract.
- **T097, both failures**: when the fields update and the label both fail, the result carries the fields failure only; the label is applied again on the repeat. `connector-specification.md` §5 does not cover this case; it is recorded here (a plan document, not edited at this gate).
- **T-FLT-02**: one assertion changed meaning ("0 uploads applied" became "1 upload applied late"), because the mock now does what SharePoint does. Its "a repeat leaves one file" is kept, and now checked against a write that was really applied.
- **`mock-specification.md`** does not list `lateReply` yet; `mocks/document-store/SPEC.md` does. It is a plan document and was left for the next plan change.
- **Secret-scan test value**: the new gateway test's stand-in token is built from parts (`test-only-placeholder`), so the F-001 secret scan does not read it as a credential (as T026 did); the scan failed on the first version and passes now.
- **T100** is left unticked (see its row above).

**Plan documents updated in this round**: none. What they now lag behind is listed in `review/impact.md` (PR feedback 1).

**Final checks (Observed, 2026-12-03, after the last code edit):**

| Check | Result |
|---|---|
| `npm run build` | exit 0, "foundation: all placeholders build-accepted" |
| `npm run lint` | exit 0 |
| `npm run type-check` | exit 0 |
| `npm test` (run F, the last of five back to back) | 3,608 tests: 3,606 passed, 0 failed, 2 skipped. Runs C, D and E: 0 failed. Run B: 1 failed, the F-010 shell test (§8) |
| `npm run probe` | `result=incomplete` (F-043's seven doors `not-tested`, as accepted in the G4 note), `documentDoors=pass`, document report written, pack `srih-local-pack@2.4.0`; exit 1 because of `incomplete` |
| `check_residency.py` | PASSED (0 region problems; 12 unrecorded locations, warnings as before) |
| `check_graph_scopes.py` | PASSED (0 problems) |
| `check_traceability.py --feature 007 --stage implement` | FAILED on the six carried IDs only (FS-ACC-06, FS-CAP-09, FS-DOC-02, FS-DOC-03, NFR-AI-04, NFR-DAT-04; §8), as before |
| Security scan | not run (no command confirmed at G3, as before) |

**Continuation run (PR feedback 1; Observed, 2026-12-03; no code changed):**

| Check | Result |
|---|---|
| `npm run build`, `npm run lint`, `npm run type-check` | exit 0 |
| `npm test`, five full runs back to back (G to K) | G, H, J, K: 450 files, 3,606 passed, 2 skipped, 0 failed. I: 5 failed, all in F-006's `tests/infra/hosting-template-budget-scale`, `-deploying-identity` and `-tags` (the load time-outs of §4d); the three files passed alone right after (20 of 20). **T-SET-03 passed in all five** |
| `npm run probe` | `result=incomplete` (F-043's doors `not-tested`), `documentDoors=pass`, pack `srih-local-pack@2.4.0` |
| `check_residency.py` | PASSED (0 region problems, 12 unrecorded locations) |
| `check_graph_scopes.py` | PASSED (0 problems) |
| `check_traceability.py --feature 007 --stage implement` | FAILED on the same six carried IDs only (§8) |
| Security scan | not run (carried to G7) |

**T100, looked at again in this run (Inferred unless marked):** three more places were checked for timing or shared-state effects, and none explains a T-SET-03 failure. (1) The mock writes its request log before it replies (`server.ts` `finish`), so the test never reads a log that is still being written. (2) The TLS certificate is shared (`.local/tls`), but `tests/helpers/global-setup.ts` makes it once before any worker starts, and the certificate tests use their own temporary folders. (3) Each harness has its own run manager and run, so no other test can reset or evict T-SET-03's store. A heavier load test (several suite processes at once) was not run: this session's permissions refused compound and background shell commands. T-SET-03 has now passed in 16 of 16 full runs and 6 of 6 alone. **T100 stays unticked**: no cause has been found, so there is nothing to fix. A person decides whether this evidence closes it (G6 pack).
