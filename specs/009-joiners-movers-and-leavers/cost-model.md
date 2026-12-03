# Cost model — F-009 Joiners, movers and leavers (D13)

**Cost owner**: tech lead (register `governance/standards/licence-consumption-register.yaml`). Prices and quantities
are filled by people; no price is estimated here. Classes are **proposed**; finance confirms them.

## Summary

| | Pilot (MVP) | Year 1 | Year 3 | Three-year total |
|---|---|---|---|---|
| Build | Build effort only (unpriced; class build proposed) | — | — | Unpriced |
| Run | **Zero new charge** | Zero new charge | Zero new charge | Zero |

**Why the run cost is zero**: F-009 adds no Azure resource, store, licence, SaaS, AI or premium connector. The
pick-up runs inside the existing backend container (F-011, LIC-007), using the existing `Directory.Read.All`
application permission, which carries no Graph metering charge for directory reads. In-memory state adds no
storage. Events use F-008's existing route and monitoring tool. The job-control relay (DEC-F009-04 (b)) is code
in the existing backend calling the existing background service: no new resource, no new charge. The one-minute
health timer and the occasional `getUserAccount` read (only for users who left every group) are in-process work
and directory reads with no metering charge.

## Cost lines

| # | Item | Register ID | Quantity | Proposed class | F-009 adds a charge? |
|---|---|---|---|---|---|
| 1 | Backend hosting (Container Apps) | LIC-007 | Unchanged replicas | run | No: a few directory reads every 15 minutes per replica |
| 2 | Entra ID features relied on to drive joiner, mover and leaver changes (NFR-SEC-A13, FS O22) | LIC-014 | — | run | **No feature is relied on.** F-009 reads plain group membership. Lifecycle workflows, access reviews and PIM are not used by the hub (PIM is F-008's SYS-012). The client's identity team may use them; that is the client's licence. |
| 3 | Simulation tenant Evo-Sim for sandbox runs by a person | LIC-009 | Existing | build | No |
| 4 | Coding agent use | LIC-012 | Existing | build | Existing line |
| 5 | Build effort | — | Filled by tech lead | build | Build effort only |

## Rollback

Revert the F-009 commits and regenerate the pack at 2.4.0 (`npm run generate`). Restore environment profiles to
1.2.0 by removing `directoryPickup` and `jobControl` (a person, in `environments/`). There is no resource to delete and no data to
migrate. While rolled back, access follows the token only (F-006 D2), so the hour is not met. That is a known
state, to be stated in the release note.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `specs/004-sign-in-with-entra/cost-model.md` | F-004 | `62311d8a3054` |
| `infra/profiles/ust-internal.proposed.profile.json` | F-011 | `9a65edb2c415` |
