# ADR-F037-04: Four new synthetic pack item kinds

**Status**: Proposed (architect, G3). **Date**: 2026-12-08. **Feature**: F-037. **Decision**: DEC-F037-18. **Change request**: CR-F037-05 (schema change to F-003's pack).

## Context

FR-024 to FR-027 need directory changes, policy items, consultations and submissions in the pack, with seed forms and answer-key records. F-003's `PackItem.kind` union (`data/synthetic/types.ts`) has none of them. The simulation cast file already uses four of these words for F-043's handed items, which are a separate list and are not changed.

## Decision

- Add `directory-change`, `policy-item`, `consultation` and `submission` to `PackItem.kind`.
- Their identifiers are `PACK-ITEM-71nnnn` (directory change), `72nnnn` (policy item), `73nnnn` (consultation) and `74nnnn` (submission), a range the simulation cast (`PACK-ITEM-001` to `031`) does not use (data-model §2 says how this was checked). F-043's merged contracts accept this form, so they are not widened (plan feedback 2, B5). Each kind's `realInterfaceForm` and `mockSeedForm` is a closed schema (`contracts/public-sources-seed.schema.json`).
- Forms hold no absolute date. Dates come from the item's `dateOffsetDays` (and a consultation's `closesOffsetDays`) when the seed is re-based.
- An item with `servedFrom: engine` is in the pack and the seed but is served only after a scenario step plays it.
- For SYS-013 and SYS-023 only, the generator gives the two fault fixtures the access values of data-model §3 and adds `duplicateOfPolicy` to the feeds duplicate fixture. Other seeds' fixtures are unchanged.
- The pack takes the next minor version (DEC-F037-10).

## Consequences

- An additive change: no existing kind, item or field changes. Every seed is re-derived because the pack version moves.
- F-003's published `synthetic-pack.schema.json` `kind` list is already behind the code (`review/replanning-items.md` item 4); F-037 does not widen or fix it.

## Alternatives considered

1. Hand-written mock seeds: forbidden (SYN-SEED-01).
2. Reuse the simulation cast's handed items: placeholder content with no field a connector can read.
3. A prefix per kind (`SRC-…`): refused by the scenario schema, the engine event, the receipt and the run log, so it needs four of F-043's merged contracts widened. Not taken (plan feedback 2, B5).
