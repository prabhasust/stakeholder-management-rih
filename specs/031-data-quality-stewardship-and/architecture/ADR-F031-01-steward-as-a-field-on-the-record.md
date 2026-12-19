# ADR-F031-01 — The steward is a field on the record, for all four stewarded types

**Status**: Proposed (architect). **Date**: 2026-12-15. **Feature**: F-031. **Resolves**: spec OI-03.

## Context

FR-001 needs one named steward on each external person, organisation, issue and position. Person and organisation
already hold `steward` (uuid, `general-personal`); issue and position hold none (**Observed**, F-005 schemas). F-005 also
lists a relationship assignment type `steward`, whose `stakeholder` names a person or organisation only and whose scope
rule is `child-of:<stakeholder>` (**Observed**). FR-017 counts a steward change as a **changed** item, dated by the
record's own `modifiedOn`.

## Decision

- The steward is the `steward` field on the record. Issue and position gain `steward` (uuid, `general-personal`)
  (CR-F031-02 part A). No F-031 door writes an assignment of type `steward`.
- The field is set only by `assignSteward` (as the user, `If-Match`), by the pack generator, and never on an internal
  person (FR-029).
- The earlier and new steward are kept by the store's change history (`security`), which no F-031 door reads.

## Consequences

- One home per fact (P3); a steward change moves `modifiedOn` (FR-017 needs nothing more).
- The assignment type `steward` stays unused in F-005's enum; removing it is not needed.
- Two schema additions need this ADR and the G3 change request (CR-F031-02).

## Alternatives rejected

Assignments for person and organisation plus fields for issue and position (two homes); assignments for all four (a
wider `stakeholder` column and a new scope rule). See `research.md` R-01.
