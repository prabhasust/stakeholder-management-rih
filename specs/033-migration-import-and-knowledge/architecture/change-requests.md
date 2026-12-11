# Change requests on merged features — F-033

**Ready for review.** Each change to another feature's artifact goes through a change request (constitution P3). Each
is decided by a named person at G3 (`plan.md` "Decisions and waivers"); none is applied before. Each task in the
tasks stage carries one CR. "Additive" means every earlier caller and value still works.

## CR-F033-01 — F-005 record store and canonical model: migration, session and proposal tables

**Status**: Proposed, DEC-F033-11 (architect, F-005 owner under WVR-001). Additive. Canonical schemas minor bump;
records-mock rules RS-xx added (next free numbers taken at the task).

| Part | Change | Why (F-033 id) | Files |
|---|---|---|---|
| A | `migration-batch.schema.json`: `source` and `status` become enums (values in data-model §1.1); add `templateCode`, `fileKind`, `sourceName`, `startedBy`, `rowCount`, `discardedColumns`, `signedOffBy`, `signedOffAt`, `reconciliation` | FR-001, FR-003, FR-014, FR-015 | `packages/canonical-model/schemas/migration-batch.schema.json`, `types.ts` |
| B | `migration-row.schema.json`: add `rowNumber`, `sourceKey`, `checkResult`, `exceptionReason`, `outcome`, `reason`, `stewardAction`, `stewardActionBy`, `stewardActionAt`, `stewardNote`, `chosenOrganisation`, `mergeTarget`, `loadedRecord`, `conflicts`; `status` kept for compatibility, unused | FR-003 to FR-013 | `migration-row.schema.json`, `types.ts` |
| C | `knowledge-session.schema.json`: add `title`, `heldOn`, `status` enum, `spotCheckBy`, `spotCheckAt`, `spotCheckNote` | FR-027, FR-028 | `knowledge-session.schema.json`, `types.ts` |
| D | New `session-proposal.schema.json` (`srih_sessionproposal`, data-model §3.2), child of the session; `proposedValues` `x-secured` opinion | FR-023, FR-024 | new schema, `types.ts`, CON-08 table map |
| E | Records mock rules: a migration batch or row is readable and writable only in the caller's scope (as every business table); a session proposal's `decide` write is allowed only for the session's participant (copy of CR-F033-02 C) | FR-010, FR-029 | `mocks/record-store/record-rules.ts`, `SPEC.md` |

**Tests**: TS-31 (contract tests of the extended tables, five fault modes). **Sandbox**: a person creates the Dataverse
columns and runs the CON-08 suite (OI-F033-05). **Rollback**: new fields are optional; the new table is unused by
earlier features.

## CR-F033-02 — F-006 access model: migration and session rights, export narrowing, settings, registries

**Status**: Proposed, DEC-F033-08 (product owner as F-006 owner; security lead — part E narrows a security control,
not delegated under DLG-001: applied as the most restrictive interim). Additive except part E (narrows).

| Part | Change | Why | Files |
|---|---|---|---|
| A | Grant condition `migration`: `create`, `edit`, `approve` on `srih_migrationbatch` and `srih_migrationrow` for `data_steward` only, in scope | FR-010 (Q3) | `packages/access-model/role-rights.ts`, `vocabulary.ts` |
| B | Grant condition `knowledge-session`: `create` on `srih_knowledgesession` for `data_steward` and `se_lead`; `spot-check` (`approve`) for `data_steward` | FR-029 (Q3) | same |
| C | Grant condition `session-participant`: `edit` on `srih_sessionproposal` when the record fact `participant` equals the user | FR-024, FR-029 | same; `decide-action.ts` facts |
| D | Setting validators `migration.mappingTemplates` (data-model §1.3) and `exports.workbookFolder` (1 to 100 characters, no `/`, `\`, `..`); hub administrator only | FR-001 (A-02), FR-033 | settings door validators |
| E | Engager `export` condition from "own records" to "own saved view" (no saved view exists until F-027, so every engager export is refused and logged). **Narrows** | FR-031 (Q3) | `role-rights.ts` |
| F | Table names in the vocabulary; ring-fencing surfaces `builtBy: "F-033"` (Migration review, rows, conflict report, reconciliation, sessions, proposals, export, refresh, OneNote import); probe door ids for the read doors | FR-005, FR-030; P10 | `tests/security/ring-fencing-surfaces.ts`, `mocks/ring-fence-probe/door-registry.ts` |

**Tests**: TS-04, TS-24 (`decideAction` over every role), TS-26. **Rollback**: remove the conditions; part E restores
"own records".

## CR-F033-03 — F-018 capture: OneNote page as a capture source

**Status**: Proposed, DEC-F033-12 (product owner, F-018 owner). Additive.

| Part | Change | Why | Files |
|---|---|---|---|
| A | `CaptureSourceType` gains `onenote-page`; capture item gains optional `sourceTitle` (≤ 200, sensitive) and `sourceChangedAt` | FR-018 | `capture-item.schema.json`, `specs/018-capture/contracts/capture-bff.openapi.yaml` (enum), `types.ts` |
| B | `openCaptureItem` and `getCaptureItemSource` for `onenote-page` read the page through the notes gateway (CON-06) as the owner; nothing is stored on the item | FR-017, FR-042 (ADR-F033-05) | `services/bff/src/capture/*` |
| C | `confirmCaptureItem` for `onenote-page` re-reads the page and stores it once as a document (CON-05, parent the new interaction, `hubDocumentId` from the capture item id) after the change set | FR-019 | `confirm-capture.ts` |
| D | `dismissCaptureItem` unchanged (keeps the F-018 minimum; `sourceTitle` and `sourceChangedAt` are emptied) | FR-019 | `dismiss-capture.ts` |

**Tests**: TS-15, TS-16. **Rollback**: the enum value stays valid; items of that type become unopenable.

## CR-F033-04 — F-010 navigation and the list screens of F-013, F-014, F-016, F-018, F-021, F-023, F-025: export action

**Status**: Proposed, DEC-F033-13 (product owner as owner of the screens; architect). Additive.

| Part | Change | Why | Files |
|---|---|---|---|
| A | Navigation items `migration` (data steward) and `knowledge-sessions` (stewards, S&E leads; participants reach their session from a link) | FR-011, FR-027 | `packages/navigation-catalogue/navigation-catalogue.ts` |
| B | Each list screen places `ExportToExcel` (shared block, `apps/web/src/shared/export/`) in its action bar or `RecordList` `slots.export`, passing its `listId` and current query: `StakeholderListPage`, `OrganisationPeople`, `RiskRegisterPage`, `EscalatedRisks`, `CommitmentsPage`, capture inbox, removed interactions, relationship priority list, `ProvingListPage` (via `RecordList`) | FR-030 ("every list") | those pages; `apps/web/src/shared/records/RecordList.tsx` (slot already declared) |
| C | Each list's backend query is registered in `services/bff/src/exports/export-lists.ts` with its columns and classes (read from the canonical schemas' `x-data-class`) | FR-030 | each feature's list module exports its query function (no change of behaviour) |

**Tests**: TS-20, TS-21, TS-38. **Rollback**: remove the block from each page.

## CR-F033-05 — Backend body limit for the two upload doors

**Status**: Proposed, DEC-F033-14 (architect; security lead consulted). Additive (per-route, as CR-F016-05).
`startMigrationBatch` 2,100,000 characters; `attachSessionDocument` 210,000 characters; every other route unchanged.
Over the limit: 413 `payload_too_large`, nothing read. **Tests**: TS-05, TS-17. **Files**: `services/bff/src/server.ts`
(`BODY_ROUTES` limits). **Rollback**: remove the two entries.

## CR-F033-06 — F-003 / F-048 generator: content types 14, 17 to 20, seeds sys-005 and sys-022, pack 2.18.0

**Status**: Proposed, DEC-F033-10 (synthetic-data owner, the product owner role). Additive minor.

| Part | Change | Why | Files |
|---|---|---|---|
| A | `PackItem.kind` gains `notes-page`, `workbook`, `aria-row`, `session-transcript`; new modules `notes-items.ts`, `workbook-items.ts`, `migration-items.ts`, `migration-answer-key.ts` | FR-047, FR-050, FR-054 | `data/synthetic/types.ts`, new modules, `generate-pack.ts` |
| B | `seed-routing.json` rules for CON-06 and CON-07; `derive-seeds.ts` branches for SYS-005 and SYS-022 (Graph real-interface forms) | FR-047 | `config/seed-routing.json`, `derive-seeds.ts` |
| C | Access plants for CON-06 and CON-07 name seeded hub users (`test-plants.ts`), replacing `MOCK-TEST-PERSONA`; the `sensitive` workbook plant is replaced by a `general-personal` one | FR-049 (Q4) | `test-plants.ts`, `config/local-generation-plan.json` |
| D | ARIA CSV files and the transcript written under `generated/migration/`; never into the records seed | FR-050 | `generate-pack.ts` |
| E | ≥ 1 migrated person and organisation `verified: false`, `source: "aria-extract"` in the records seed at T | Story 2 sc. 10 | records seed derivation |
| F | Required counts (local and pilot) in `reconciliation/local-required-values.json` and the answer key | FR-052 | that file |
| G | `pack.json` 2.17.0 → 2.18.0 (re-read the base first); every seed re-derived; every existing mock's start-up test passes | FR-053 | `config/pack.json`, `seeds/*.json` |
| H | Extend the F-048 required-values schema (`specs/048-local-data-pack-at/contracts/required-values.schema.json`, read by `tests/contract/required-values.test.ts`) so it accepts the five F-033 values `V-NOTES-PAGES`, `V-WORKBOOKS`, `V-ARIA-FILES`, `V-SESSION-TRANSCRIPTS`, `V-UNVERIFIED-AT-T`: five new `population` values, sections `9.4` and `9.5`, status `added-by-F-033`. Additive only, as CR-F024-07 did; no other value changes (coordinator decision under DLG-001, 11 Dec 2026, pr feedback 3 item 1) | FR-052 | F-048 schema |

**Reviewer note**: the feedback calls this "part G", but part G above already means the pack version raise (T025 cites it), so it is recorded as part H. Say if you want them renumbered.

**Tests**: TS-28 to TS-30, TS-33. **Rollback**: revert and `npm run generate` (rebuilds 2.17.0); revert the schema edit.

## CR-F033-07 — F-013 started system: two mock parts, two gateways, served contracts

**Status**: Proposed, DEC-F033-16 (architect). Additive (removes the two generic parts for `sys-005`, `sys-022`).
Parts `onenoteNotes` (3449) and `excelWorkbooks` (3450) after `outlookCalendar`; their seeds added to
`SEEDS_WITH_THEIR_OWN_PART`; gateways wired in `scripts/simulated-access-services.ts`; `migration-bff.openapi.yaml` in
`SERVED_CONTRACTS`; `onenote-graph.openapi.yaml` and `excel-graph.openapi.yaml` in `EXCLUDED_CONTRACTS` (consumed
vendor interfaces). **Tests**: TS-02, TS-34. **Rollback**: restore the generic parts.

## Not a change request

- **F-014 person and organisation `source` and `verified`** already exist (**Observed**; research R-01). FR-013 needs
  no F-014 change.
- **F-008 mass-export alert** exists (`record.export`, threshold 500): reused unchanged.
- **F-019 assistant mock seed (FR-055)**: follows F-020's proposal operation; raised when F-020 is planned
  (DEC-F033-01), not here.

## Sources used

As `plan.md` "Sources used".
