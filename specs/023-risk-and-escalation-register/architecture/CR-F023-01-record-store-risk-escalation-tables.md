# CR-F023-01 — Record store (F-005): risk fields, rating rule, escalation and relation tables

**Status**: Approved with the completions below (plan feedback 1, 7 Dec 2026, coordinator under DLG-001; DEC-F023-01);
the architect re-checks at G5. **Owning feature**: F-005 (merged). **Additive except part A's type change of an unused
column.** Connector and mock change together (P18).

## Part A — Risk fields (ADR-F023-02)
- `packages/canonical-model/schemas/risk.schema.json`: `escalatedTo` → `{type: string, enum: [elt, board],
  x-data-class: general}`; add `escalatedBy` `{type: string, format: uuid, x-data-class: general-personal}`; `status`
  stays text (values `open`, `closed` are F-023's, data-model §2).
- `packages/canonical-model/types.ts`: the `Risk` type and its field list gain `escalatedBy`; `escalatedTo` is the level.
- `connectors/record-store/mapping.ts`: remove `escalatedTo` from `USER_LOOKUPS`; add `escalatedBy`.
- `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`: the `srih_risks` schema follows.
- `mocks/record-store/columns.ts`: the same columns.

## Part B — Rating worked out by the store (research R-02)
- New mock rule **RS-20**: on create or update of `srih_risks` carrying `srih_likelihood` or `srih_consequence`, the
  mock sets `srih_rating` = likelihood × consequence (both read from the row after the change). A write that names
  `srih_rating` needs no new rule: the column is already `readOnly`, so the existing RS-08 refuses it.
- Real store: `srih_rating` is a calculated column. A person confirms in sandbox that it is recalculated inside a
  `$batch` change set (OI-F023-01).
- `mocks/record-store/SPEC.md`: RS-20 row; `description.ts` `RULES` gains RS-20 and RS-21 (it holds RS-01 to RS-14
  today; F-023 adds only its own two rows).

## Part C — Escalation history and event tables (ADR-F023-03, ADR-F023-04)
- New schemas `risk-escalation.schema.json` (`x-table: srih_riskescalation`, `x-scope-rule: child-of:srih_risk`,
  required `risk`, `entryType`, `level`, `actedBy`, `actedOn`) and `escalation-event.schema.json`
  (`x-table: srih_escalationevent`, `x-scope-rule: child-of:srih_risk`, required every field of
  `contracts/escalation-event.md` but `notNotifiedCount` defaulting to 0); both `additionalProperties: false`.
- `packages/canonical-model/types.ts` `TABLE_NAMES` and `table-rules.ts`: `risk-escalation` and `escalation-event` as
  `{kind: "child-of", parentField: "risk", parentTables: ["risk"]}`.
- Mapping: entity sets `srih_riskescalations`, `srih_escalationevents`; user lookups `actedBy`, `flaggedBy`.
- New mock rule **RS-21**, in `mocks/record-store/table-privileges.ts`: rows of `srih_riskescalations` and
  `srih_escalationevents` may be created and read; every update, archive and delete by any persona is refused 403 (as
  RS-14 does there for F-008's tables). F-005's scope change still moves them with their risk.
- Real store: a security role with create and read only on both tables (OI-F023-02, a person in sandbox).

## Part D — Risk relation table (ADR-F023-05)
- New schema `risk-relation.schema.json` (`x-table: srih_riskrelation`, `x-scope-rule: child-of:srih_risk`, required
  `risk`, `relatedTable`, `relatedRecord`; `relatedTable` enum `srih_issue`, `srih_interaction`).
- `TABLE_NAMES`, `table-rules.ts`, mapping (entity set `srih_riskrelations`), mock columns.

## Completions for all three new tables (parts C and D)
- `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`: a schema for each and its
  `x-schema-by-entity-set` entry. The mock reads its columns from this contract.
- `connectors/record-store/mapping.ts` `LOOKUP_TARGETS`: `risk` → `srih_risks`.
- `mocks/record-store/record-rules.ts` `PARENT_COLUMN`: `srih_riskescalations`, `srih_escalationevents` and
  `srih_riskrelations` → `srih_risk@odata.bind`. Without it rows are saved with no scope and nobody can see them; the
  scope change also finds children through this list.
- `mocks/record-store/role-rights-copy.ts` `KIND_CLASS_OF_ENTITY_SET`: the three entity sets → `business`. Without it
  the mock skips the role step on them. The mock judges `view` only, so CR-F023-02's grant has no row there.

## Tests (each written first; `test-strategy.md`)
TS-05 (RS-20, and RS-08 for a typed rating), TS-16 (change sets with the new tables, all or none), TS-17 (RS-21 refusals), TS-32 (CON-08 contract
tests and the five fault modes for every new table and change-set shape). F-005's existing contract and mock suites must stay green.

## Rollback
Revert the CR commit; the new tables hold only F-023 rows; `escalatedTo` returns to its uuid type (no stored value
depends on either type in the Local pack before F-023).
