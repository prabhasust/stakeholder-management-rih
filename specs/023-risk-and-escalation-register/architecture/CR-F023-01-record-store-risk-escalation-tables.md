# CR-F023-01 — Record store (F-005): risk fields, rating rule, escalation and relation tables

**Status**: Proposed (G3). **Owning feature**: F-005 (merged). **Decision**: DEC-F023-01 (architect, F-005 owner under
WVR-001). **Additive except part A's type change of an unused column.** Connector and mock change together (P18).

## Part A — Risk fields (ADR-F023-02)
- `packages/canonical-model/schemas/risk.schema.json`: `escalatedTo` → `{type: string, enum: [elt, board],
  x-data-class: general}`; add `escalatedBy` `{type: string, format: uuid, x-data-class: general-personal}`; `status`
  stays text (values `open`, `closed` are F-023's, data-model §2).
- `connectors/record-store/mapping.ts`: remove `escalatedTo` from `USER_LOOKUPS`; add `escalatedBy`.
- `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`: the `srih_risks` schema follows.
- `mocks/record-store/columns.ts`: the same columns.

## Part B — Rating worked out by the store (research R-02)
- New mock rule **RS-20**: on create or update of `srih_risks` carrying `srih_likelihood` or `srih_consequence`, the
  mock sets `srih_rating` = likelihood × consequence (both read from the row after the change); a write that names
  `srih_rating` is refused `bad_data` with ruleId RS-20 (it is read-only).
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
- New mock rule **RS-21**: rows of `srih_riskescalations` and `srih_escalationevents` may be created and read; every
  update and archive by any persona is refused 403 (as RS-14 does for F-008's tables).
- Real store: a security role with create and read only on both tables (OI-F023-02, a person in sandbox).

## Part D — Risk relation table (ADR-F023-05)
- New schema `risk-relation.schema.json` (`x-table: srih_riskrelation`, `x-scope-rule: child-of:srih_risk`, required
  `risk`, `relatedTable`, `relatedRecord`; `relatedTable` enum `srih_issue`, `srih_interaction`).
- `TABLE_NAMES`, `table-rules.ts`, mapping (entity set `srih_riskrelations`), mock columns.

## Tests (each written first; `test-strategy.md`)
TS-05 (RS-20), TS-16 and TS-17 (change sets with the new tables), TS-34 (contract and five fault modes for every new
operation shape), TS-35 (RS-21 refusals). F-005's existing contract and mock suites must stay green.

## Rollback
Revert the CR commit; the new tables hold only F-023 rows; `escalatedTo` returns to its uuid type (no stored value
depends on either type in the Local pack before F-023).
