# Implementation notes: Document Store Connector (F-007)

**Needs input.** Implement stage, run of 2026-12-03 on `sdd/F-007` (worktree `.sdd/worktrees/F-007`). One conflict between approved artefacts is raised below (G02-F007-01); the tasks it blocks are named and left unticked. Everything else is recorded as **Observed** (run in this session) or **Inferred**.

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

**Needs input** (architect; product owner under WVR-001). Not chosen by the agent (A4 rule 4).

| Source | Text |
|---|---|
| F-007 `spec.md` FR-033, `data-model.md` §6, `tasks.md` T018 and T027 | `sys-004` **and `sys-010`** each hold one drive per scope (`drive-network`, `drive-retail-facing`) and **the same `graphItemId` (`sim-` + item id)** for each document id; F-008's `DocumentLabelItem` gets the same `driveId` and `graphItemId` |
| F-008 `specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json` `documentLabelItems` | `"driveId": { "pattern": "^SIM-DRIVE-[0-9]{2}$" }`, `"itemIdInDrive": { "pattern": "^SIM-ITEM-[0-9]{3}$" }` |
| F-048 `specs/048-local-data-pack-at/contracts/local-pack.schema.json` line 80 | `"itemIdInDrive": {"type": "string", "pattern": "^SIM-ITEM-[0-9]{3}$"}` |

Making `sys-010` follow FR-033 needs a change to two other features' approved contracts; no change request covers it (CR-F007-01 covers F-005's contract only). **Options**: (a) a change request to widen both patterns to also accept `drive-{scope}` and `sim-{itemId}` (recommended: additive, and FR-033 is the newer decision); (b) drop the `sys-010` half of FR-033 and T018 (sys-004 alone uses the new layout). **Effect now**: the `sys-010` half of T018 and of T027 is not built; T018 and T027 stay unticked. The `sys-004` half is built.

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

**Needs input** (the reviewer named in F-004's directory review process). T027 raises the pack to 2.4.0, as DEC-F007-02 decides, and `npm run generate` therefore writes a new identity generation, `GEN-005`, in `data/synthetic/directory/generation-log.json` with review `pending`. The identity seed is refused until a person writes `governance/approvals/004-sign-in-with-entra/directory-review-GEN-005.yaml` (a human-owned path), as was done for `GEN-003` (pack 2.2.0) and `GEN-004` (pack 2.3.0). The directory records themselves are unchanged (record count 179, the same name list and configuration hashes); only the pack version differs. Until the record exists, these existing tests fail with "The seed GEN-005 has no review record yet" (**Observed**): `records-seed-version`, `records-offline`, `local-start-f008`, `local-start-simulation`. They are not changed or skipped.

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

## 4a. Notes per task

- **T008, T010 (CR-F007-01)**: two existing F-005 tests pinned the contract version at `1.1.0` (`tests/contract/record-store-contract-file.test.ts`, `tests/unit/records-mock-description.test.ts`). They now expect `1.2.0`, the version CR-F007-01 sets; no assertion was removed. `connectors/record-store/mapping.ts` needed no code change: its rules are read from the contract's `x-canonical` names, so adding `srih_driveid: {…, x-canonical: driveId}` to the contract maps it (proved by the round-trip case in the contract-file test).
- **T011**: `settings.ts` also holds `sitesSelectedApproved` (default `false`), which T064 reads; it is a setting only, with no behaviour until T064.
- **T026**: `data/synthetic/documents-seed.ts` derives the documents seed items; `derive-seeds.ts` calls it for SYS-004 only, and `generate-pack.ts` passes it the trap ids and label ids. `documents-seed.ts` imports neither `audit-items.ts` nor `local-interactions.ts`, so no import cycle is made through `derive-seeds.ts`. After `npm run generate`, the 23 other seeds differ from 2.3.0 in `packVersion` only, except `sys-010`, which gains the three added documents' labels and audit events (**Observed**, word diff).
- **T026 knock-on test changes (none weakened):** `tests/contract/seed-routing.test.ts` now checks `sys-004` against its own profile, `documents-seed.schema.json`, as it does for SYS-007, SYS-001 and SYS-010; `tests/unit/document-store-settings.test.ts` builds its placeholder token value from parts so the F-001 secret scan does not read it as a credential.
- **T027**: built for `sys-004` only (pack 2.4.0, `npm run generate` and `npm run validate` pass, **Observed**). The `sys-010` layout is blocked by G02-F007-01, so T027 stays unticked and T018's two `sys-010` cases fail (**Observed**).
- **T028–T031, T094**: the mock is `server.ts` (HTTP, tokens, faults, log), `operations.ts` (Graph operations), `access-rules.ts`, `store.ts`, `faults.ts`, `description.ts` and `audit-events.ts`. `connectors/document-store/quick-xor-hash.ts` is shared by the mock and, later, the connector (DS-08); its match with SharePoint's hash is a [Confirm] for the sandbox run (DEC-F007-11). T094 adds `appendAuditEvent` and `addedAuditEvents` to F-008's `AuditLabelsState`, registers a per-run lookup when the SYS-010 mock is mounted, and calls the recorder from its label-assign route; F-008's contract file is unchanged.
- **T032**: `startLocalMockSuite`, `startLocalMocks` and `startLocalSuite` start the documents mock on the shared run manager (port `DOCUMENTS_MOCK_PORT`, default 3444).
- **T033**: `mocks/document-store/SPEC.md` points to `mock-specification.md`; no difference found.
- **T036**: `data/synthetic/documents-answer-key.ts` adds SYS-004 (and SYS-010 where that seed labels the item), `expectedFolder` and per-persona `{test, persona, expected}` results to each documents item's existing entry, and appends two fault-fixture entries. `generate-pack.ts` applies it after the question set is made, so the question set is unchanged. `types.ts` gains `DocumentTestResult` and `expectedFolder?`. `npm run generate` (633 items) and `npm run validate` pass (**Observed**). T034's test needed a type cast for `scopes` only.

## 5. Packages

No package added. `npm ci` (**Observed** 2026-12-03) installed the lock file as it stands; `package.json` names `yaml` 2.8.0, `ajv` 8.17.1 and `ajv-formats` 3.0.1 at runtime and the plan's pins for the rest; `package.json` and `package-lock.json` are unchanged by this run.

Baseline before any change (**Observed**): `npm run build` exit 0 ("foundation: all placeholders build-accepted"); `npm run type-check` exit 0; `npm run lint` exit 0; `npm test` exit 0, **360 test files, 2,837 tests passed, 2 skipped**.

## 6. Plan documents updated

| File | Why | Task |
|---|---|---|
| `specs/007-document-store-connector/plan.md` | Spec hash `014c5bafeba5` → `faeba7bbea25` (line 3 and Sources table), as the G3 approval note asked | T001 |
| `governance/packs/007-document-store-connector/G3-pack.md` | Contract parse result recorded | T001 |

## 7. How to read this change

Filled in T091.
