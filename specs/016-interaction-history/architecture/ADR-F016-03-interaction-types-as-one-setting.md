# ADR-F016-03 — Interaction types as one setting, `interaction.types`; the interaction keeps a code

**Status**: Proposed (schema change: needs the architect and CR-F016-01 part A). **Source**: FR-026; FS-INT-01, FS-DM-02,
FS-DM-06, FS-ADM-02, BRU-09; NFR-CAP-03; D9.

## Context
`interactionType` is a fixed enum of six values (`interaction.schema.json:12`); about 30 files and tests use those
strings; a new type would need a code release (fails FR-026). "Internal only" (FS-DM-02) is read by the records
mock from an unused setting `interaction.internalOnlyTypes` (`record-rules.ts:20`).

## Decision
The list of types is one setting row, `interaction.types`: a JSON array of `{code, name, internalOnly, active}`
(≤ 4,000 characters, so ≤ 40 types). The interaction stores the **code**; the six defaults keep their existing codes,
so no stored record, seed or existing test changes. The schema enum becomes a pattern; CON-08, the records mock (RS-05,
RS-07) and the backend check the code against the setting. The hub administrator changes it through F-006's existing
setting-change door (CR-F016-02 part E adds the validator: unique codes, codes never removed once used, at most 40).
`interaction.internalOnlyTypes` is retired. The administrator's screen is F-034.

## Options considered
1. Category rows under a parent "Interaction type" (the F-014 ADR-F014-05 pattern) — the interaction would hold a row
   id: every record, seed and test with a type string changes, and "internal only" needs a new category column.
   Rejected as the larger change.
2. A new `srih_interactiontype` table — a new table and schema change. Rejected.
3. **One setting (chosen).**

## Consequences
At most 40 types (stated limit). Codes are permanent once used; names can change. Reports (F-027) read names from the
setting.
