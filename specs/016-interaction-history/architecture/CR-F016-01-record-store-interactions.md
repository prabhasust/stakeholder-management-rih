# CR-F016-01 — Record store (F-005: CON-08, records mock, canonical schema) for interactions

**Status**: Proposed; decision DEC-F016-01 (architect as F-005 owner, under WVR-001). **Additive** apart from part A
(an enum becomes a pattern; every existing value stays valid). Contract version: CON-08 port minor `+1`; mock SPEC
rules RS-05, RS-07, RS-12 amended, RS-20 added.

| Part | Change | Why (F-016 id) | Files (F-005's) |
|---|---|---|---|
| A | `interaction.interactionType`: enum → `pattern ^[a-z][a-z0-9-]{0,49}$`, checked against setting `interaction.types` (active code on create and on a type change). RS-05 reads `internalOnly` from that setting; RS-07 refuses a retired code; `interaction.internalOnlyTypes` retired | FR-026, FR-021; ADR-F016-03 | `packages/canonical-model/schemas/interaction.schema.json`, `types.ts`; `connectors/record-store/mapping.ts`; `mocks/record-store/record-rules.ts`, `SPEC.md`; `record-store-webapi.openapi.yaml` |
| B | New optional field `interaction.removal` (`archived` \| `soft-deleted`, class general; store `srih_removal`), written with `state` in one update; `restoreRecord(ctx, table, id, version)` for `interaction` only (sets `state: active`, `removal: null`); RS-12 amended: a restore is accepted only on `srih_interaction` with `srih_removal` set, every other restore still refused | FR-035; ADR-F016-05 | as A, plus `port.ts`, `record-store-connector.ts` |
| C | `ListQuery` additions: `linkedPersonIn` (1–100 person ids; interactions with an active link to any), `occurredBetween` (`from`, `to`, inclusive Canberra days), `textContains` (1–100 characters, case-insensitive, over `subject` and `summary`; a field hidden from the caller is not searched, RS-10), `relatedTo` (`{relationship: "topics", id}`), `after` (keyset start `{values[], id}` matching `orderBy`), `orderBy` over up to two fields plus id, `draftOwner` (interaction only: `status = confirmed` or (`status = draft` and `responsiblePerson = draftOwner`)), `removal` (with `includeArchived`) | FR-004, FR-007, FR-008, FR-012, FR-020, FR-035; R-02, R-03 | `port.ts`, `mapping.ts`, connector; mock `operations.ts` |
| D | `listRelated(ctx, table, id, "topics")` (the interaction's topic ids, as the user) and `disassociate(ctx, table, id, relationship, targetId)` | FR-027; R-10 | `port.ts`, connector, mock |
| E | Mock rule **RS-20**: an interaction with `srih_status = draft` is returned, counted, searched and changed only for the persona whose hub user is its `_srih_responsibleperson_value`; a link whose artefact is such a draft likewise. Early warning copy of CR-F016-02 part A | FR-020; ADR-F016-04 | mock `record-rules.ts`, `operations.ts`, `SPEC.md` |
| F | `applyChangeSet`: 2 to **60** writes (was 10), and two write kinds `associate` and `disassociate` (topics) | FR-013, FR-017; R-11 | `port.ts` (`RegisterStorePort`), connector, mock `$batch` |

**Tests** (in F-016's tasks; F-005's suites must still pass): each new operation and option has a contract test and the
five fault tests in simulated mode (TS-34); RS-20 tests per persona (TS-07); RS-12 still refuses every other table
(TS-34).

**Sandbox** (a person): the Dataverse forms of part C (`any()` over the link relationship, `contains`, range, keyset),
the `$batch` size, and whether Dataverse can also enforce RS-20 by row security (OI-F016-01, OI-F016-02).

**Rollback**: revert with F-016; the `removal` field is optional; part A's pattern accepts every value the enum did.
