# ADR-F022-06 — Two new tables: the issue–interaction relation and the return reason record

**Status**: Proposed (G3); built in simulated mode (T072), awaiting G5, where a person decides it. **Owner**: architect; compliance owner (return reasons, DEC-F022-12). **Source**: FR-002, FR-004, FR-007, FR-008, FR-017, FR-024, FR-038; plan gate feedback 1 (B1 and the `returnComment` item).

## Context
`srih_link` joins a **person** to an artefact and requires a person and a role (**Observed**, `link.schema.json`; mock
rule RS-04), so it cannot say that an interaction belongs to an issue. No other such relation exists. A return reason
must be audited (FR-038), but the version row's `returnComment` is overwritten by the next return and is readable with
the approved row, and the access log holds no free text.

## Decision
1. **`srih_issueinteraction`** (`data-model.md` §1.5): one row per issue and interaction, many to many. The store sets
   the shared scope and the **stricter** level of the two, and returns the row only to a caller who may open both
   (RS-25). Written under `edit` on the issue (or as part of its create). Never changed or deleted.
2. **`srih_positionreturn`** (§1.6): one append-only row per return, written inside the return action (RS-26). No hub
   door and no signed-in user reads it until the compliance owner decides who may (DEC-F022-12). `returnComment` on the
   version is cleared at the next submit.

## Options
1. **A relation table (chosen)**: carries its own scope and level, like a person link.
2. Reuse `srih_link` with the person made optional: changes the meaning of a link and every reader of it (ruled out by
   the gate feedback).
3. A many-to-many association (as interaction–topic): has no row of its own, so no scope, level or change feed.
4. An `issue` field on the interaction: an interaction could belong to only one issue, which no source says.
5. Return reasons in the access log: no free-text column, and it would put sensitive text in a security log.

## Consequences
Two schema changes (CR-F022-11) with mock rules, access rules, ring-fencing entries and seed data. No licence or
service; storage is zero in this build (simulated). Rolling back removes both tables from the mock and seed.
