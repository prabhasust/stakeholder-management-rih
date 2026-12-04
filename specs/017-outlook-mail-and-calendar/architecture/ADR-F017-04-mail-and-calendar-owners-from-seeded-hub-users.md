# ADR-F017-04: Mail and calendar seed items belong to seeded hub users through a fixed cast-to-user mapping

**Status**: Proposed (G3). **Owner**: test lead (data); architect. **Date**: 2026-12-05. **Feature**: F-017.

## Context

**Observed** in pack 2.5.0: `sys-002` and `sys-021` items name mock personas (`MOCK-READONLY-PERSONA`, `MOCK-TEST-PERSONA`) as owner and viewers; people inside items are cast ids (`EVO-…`, `GOV-…`); no file maps an Evoenergy cast person to a seeded hub user. The spec needs a mailbox and a calendar per seeded hub user (SIM §5.16), plants that name seeded hub users (Story 4 scenario 11), every named person from the cast (A-09), and no new name.

## Decision

1. The generator adds `castToHubUser`, a fixed mapping from each of the 13 Evoenergy cast people to one seeded hub user, engagers first (the 8 cast engagers to seeded users with `personaKey` `engager`, in id order), chosen by the pack's fixed seed. It is written to `data/synthetic/generated/pack.json`.
2. A message to, or an event attended by, a mapped cast person is seeded as one copy in that hub user's mailbox or calendar (`ownerUserId`, `permittedViewers` = that one user). Addresses come from the seeded hub user (`evo-sim.example`); government people keep their `gov-sim.example` address.
3. Access plants name a seeded engager as owner and a different seeded engager as `hiddenFromUserId`.
4. Nothing in an item names a person outside the cast.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Fixed cast-to-user mapping (chosen)** | Every item has a real owner; names stay from the cast; deterministic | Hub users without a mapped cast person have empty mailboxes (fine for access tests) |
| B. Keep mock personas | No generator change | Fails Story 4 scenario 11 (plants must name seeded hub users) |
| C. New invented people per mailbox | Fuller mailboxes | Adds names outside the screened cast (A-09, manifest decision 5) |

## Consequences

- Seeds for other targets are re-derived with the new pack version but their content does not change (T-SEED-06 compares).
- The F-043 sample scenarios address `sim.engager01@evo-sim.example`; the intake resolves addresses through seeded hub users, so the samples keep working.
