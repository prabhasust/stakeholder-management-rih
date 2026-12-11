# ADR-F034-02: Interaction types and rating-scale values in two reference tables keyed by code (CR-03)

**Status:** **Accepted** with CR-03 (product owner, also tech lead; `review/plan-feedback-1.md`, 8 Dec 2026; spec FR-001, A-08, Q6). **Owner:** architect. **Date:** 2026-12-08.

## Context

FS-ADM-01 and FS-ADM-02 make interaction types and the rating-scale values administered reference values: add, rename, retire, reinstate, and the "internal only" mark for types.

**Observed today:**
- An interaction holds its type as one of six fixed codes (`srih_interactiontype`, enum `meeting, email, call, briefing, workshop, informal`).
- An assessment holds `srih_statusrating` (`strong, steady, cooling, at-risk`); interactions and assessments hold `srih_sentiment` (`positive, neutral, negative`).
- The display names of the two scales are two `srih_setting` rows of comma-separated text.
- Nothing holds a type's name, active state or "internal only" mark.

Spec feedback 3 keeps these in F-034, makes their storage change request CR-03 on F-005, and requires existing data to keep reading without loss. AGENTS.md: a schema change needs an ADR and a G3 change request.

## Decision

1. **Two new reference tables** (hub-wide, general, class `configuration`):
   - `srih_interactiontype`: code, name, internal only, active;
   - `srih_ratingvalue`: scale, code, name, order, active.
2. **Records keep the codes they already hold.**
   - The code is the key: set at create, never changed, unique (within its scale for rating values).
   - A rename changes only the name, so every record shows the new name and no business record is written (FR-003).
3. **Field changes on business tables:**
   - the canonical `interactionType` and both `sentiment` fields change from a closed enum to a code pattern;
   - the store checks that a code set on create, or changed, names an **active** row (rule RS-21), as RS-07 does for links;
   - `statusRating` stays a closed enum, because the status scale gains no value (FR-002, FS §9.2 four tokens). Its colours stay keyed by code. RS-21 checks it too, so a retired status is not given to a new assessment.
4. **Migration (`scripts/migrations/f034-existing-environment.ts`, `data-model.md` §2.4), three steps:**
   - `prepare` (hub administrator): creates the rows from the two setting rows (names by position) and the six FS-INT-01 names, with the new setting rows;
   - `check` (backend service identity, count-only; owner tech lead): for each field, the number of records with it set equals the sum over the known codes;
   - `archive` (hub administrator): archives the two scale rows, only with a passing check;
   - each step is idempotent and stops with no change if a row is not as expected; no interaction or assessment is written.
   - A person runs it in sandbox and client environments. In simulated mode the generator emits the migrated pack, and tests run the script on the pre-migration seed (T-AMIG-01, T-AMIG-02).
5. **Names on screens:** F-013's record views carry the current name and "Retired" for `interactionType`, `sentiment` and issue `category` (CR-15). Names on assessments and topics are not shown anywhere yet (F-025, F-016).

## Consequences

- **Story 1 scenario 10 holds by construction:** no record's code changes, so the answer key's count of records per code is the same before and after.
- **A breaking widening of a canonical type** (a union of literals becomes `string`). It changes F-005's contract to 1.4.0 and every TypeScript use of the union, found by the type check in the same task.
- **One definition of each scale after migration** (P3); the setting rows are archived, not deleted, so rollback can restore them.
- **F-016 (not built) reads interaction types from the new table.** This is noted for F-016 (spec impact note).
- **The mock's unseeded key `interaction.internalOnlyTypes` is replaced** by the table's `internalOnly`.
- **Rollback:** a record given a type or sentiment added after the migration is re-coded by a person before the closed enum returns.

## Alternatives considered

- **Lookup columns on interaction and assessment.** Rewrites every business record, touches secured opinion columns, and needs a business-data migration. Rejected as larger and riskier.
- **Category rows under parent categories (F-014 DEC-F014-05).** No column for "internal only" or order, and spec feedback 3 forbids new Category fields.
- **JSON lists in `srih_setting`.** No row version per value, so two administrators overwrite each other. Retire and reinstate would rewrite the whole list.

## Sources

Spec FR-001, FR-002, FR-005, A-08, Q6 (G2 `b3e4a85065f0`); `review/spec-feedback-3.md`; G2 approval conditions (`governance/approvals/034-administration/G2.yaml`); F-005 contract 1.3.0 lines 823, 833, 987, 988 (Observed); `data/synthetic/hub-records.ts:223-224` (Observed).

Ready for review
