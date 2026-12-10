# ADR-F023-02 — "Escalated to" holds a level; "escalated by" is added (schema change)

**Status**: Proposed (G3). **Owner**: architect. **Source**: spec A-03, A-04; FS 5.2, FS 8.5 step 1, FS-RSK-02; research R-04.

## Context
`risk.schema.json` types `escalatedTo` as a uuid of class `general-personal`, and the connector maps it as a user
lookup (`connectors/record-store/mapping.ts:44`, **Observed**). FS 8.5 step 1 says the user "chooses ELT or Board".
FS-RSK-02 requires the flag to record who; FS 5.2 has no "escalated by" column.

## Decision
- `escalatedTo`: `type: string, enum: [elt, board]`, class `general`; removed from `USER_LOOKUPS`.
- New `escalatedBy`: uuid user lookup, class `general-personal` (DC-02: a hub user's id, work context only).
- Applied by CR-F023-01 part A on F-005 (schema, mapping, Web API contract `x-schema-by-entity-set`, records mock
  columns). No data migration: no stored or seeded risk is escalated (**Observed**: every
  `srih_escalated` value in `data/synthetic/seeds/sys-006.json` is `false` — 36 occurrences for 18 distinct risks).

## Consequences
The risk carries its current escalation (level, who, when) so lists need no extra read (NFR-001). Data class of the
level falls from `general-personal` to `general`, which is its true class (it names no person).

## Alternatives
A category row id in `escalatedTo` (Dataverse refuses a non-user id in a user lookup); a second column `escalationLevel`
beside an unused `escalatedTo` (two columns for one fact).
