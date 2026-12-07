# ADR-F042-04: Reference rows become a pack kind, and the routing to SYS-016, SYS-025 and SYS-026 follows SYN 8.3

**Status**: Proposed (G3). **Owner**: tech lead (F-003's generator), product owner (content). **Date**: 2026-12-08. **Feature**: F-042. **Change request**: CR-F042-01 (change to F-003's shared routing and pack kinds).

## Context

**Observed** in pack 2.10.0:
- R7 routes General commitments to `SYS-017`, `SYS-016` and `SYS-026`. So `sys-016` holds commitments only, and `sys-026` copies it.
- `sys-025` holds only its 2 fault fixtures.
- `connectorSystems` has no `CON-25`.
- No project or site exists in the pack.

SYN 8.3 asks for:
- warehouse rows from interactions, commitments and risks;
- 300 project and site rows consistent with storylines C and D, some retired;
- report rows from both scopes.

FR-026 states the counts, and SYN-SEED-01 says seeds are built by script, never by hand. P3 says a change to a merged feature's shared definition goes through a change request on its artefact.

## Decision

1. Add the `PackItem` kind `reference-row`, generated in `data/synthetic/reference-rows.ts`:
   - 60 projects and 240 sites, from fixed lists of synthetic project and locality names written at build time under WVR-002;
   - derived from storyline C (EV charging, batteries and grid connections) and storyline D (land development and new suburbs), using the **baseline** text (SYN v1.3);
   - the scope and sensitivity mix of A-06.
2. Change the routing (`seed-routing.json`):
   - R7 keeps `SYS-017` only;
   - add R10 (`reference-row` → SYS-025), R11 (warehouse) and R12 (reporting), as data-model §8 states;
   - add `"CON-25": "SYS-025"`.
3. Tag restricted records and plants in `sys-016` and `sys-026` with `mustExclude: true`. Give each CON-24 plant a `hubRecord` form, so it can be given to the connector directly (G2 note item 1).
4. Add answer-key entries for every item and fault fixture of the three seeds, and the new per-test `export-expectations.json` (data-model §9).
5. Raise the pack version one minor from the base at implement (2.10.0 → 2.11.0 observed now), and re-derive all seeds (FR-028).

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. New kind and routing rules (chosen)** | Seeds match SYN 8.3 and FR-026; counts are computed | Changes F-003's routing (CR-F042-01); every seed is re-derived |
| B. Hand-write the database seed | No generator change | Forbidden by SYN-SEED-01 |
| C. Derive projects from interaction subjects | Reuses text | There are not 300 distinct projects. The phrase banks' storyline letters disagree with the baseline (**Observed**), so derived rows would contradict SYN 8.3 |

## Consequences

- The `seed-routing.test.ts` rule at line 89 is extended, not weakened. A restricted item without `mustExclude` still fails it.
- Tests of other features that count pack items by kind are re-run after the bump. Any count that changes is because of the new kind, and is noted in `implementation-notes.md`.
- The phrase-bank storyline mismatch is reported in `review/replanning-items.md`. It is not fixed here.
- The pack bump changes the directory seeds' `packVersion`. A person writes two version-only review records before the started system will load them (DEC-F042-01).
