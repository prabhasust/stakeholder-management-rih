# Stop: F-042 converge — implement is only 9 of 39 tasks done

**Status: Blocked.** G01 stop note. Feature F-042, stage converge, branch `sdd/F-042`, last safe state `7e4a6800` (T035 pack-version pins). This run changed no file except this note.

## What I was doing
`/speckit-converge` for F-042. It runs only after `/speckit-implement` has finished the current `tasks.md`, and all G5 pull requests must be merged by people first.

## What blocked me (Observed, run in this session)
| Check | Result |
|---|---|
| `check_gate.py --feature F-042 --gate G4` | passed |
| `tasks.md` | 9 ticked (T001 to T007, T035, T039), 30 unticked (T008 to T038 except T035) |
| `implementation-notes.md` | implement stopped at T008 on a G01 stop note: pack kind `reference-row` is not in `specs/048-local-data-pack-at/contracts/local-pack.schema.json` (grep count 0, so still true) |
| Mocks, connectors and gateways named in the plan (T011 to T038) | not built |
| G5 pull request or pack for F-042 | none (`governance/packs/042-.../` holds G2, G3, G4 only) |

## Why converge would be wrong now
T008 to T038 are already open tasks that cover the remaining work. A Convergence phase would copy them under new IDs. There is no complete implementation to assess, and no sandbox or mock evidence to classify. I did not append to `tasks.md` and did not write `uat.md` or `G6-pack.md`.

## Options
1. **A person decides the T008 stop note**: option 1 (allow one additive `reference-row` entry in the F-048 `local-pack.schema.json` `kind` list; recommended in the note) or option 2 (a G3 plan change). Then restart `/speckit-implement` at T008, with the two T035 directory review records written by the driver. Run G5, then converge.
2. Run converge now. Not recommended: it only duplicates T008 to T038.

## Who decides
The person who owns the sdd run for F-042 (tech lead / product owner).

## Noted
- The working tree holds uncommitted T007 and T008 work (generator, seeds, tests). It builds and type-checks but leaves other features' tests red (listed in `implementation-notes.md`). It is not a clean state.
- `.specify/scripts/bash/check-prerequisites.sh` is not executable; I ran it with `bash`. It reported the feature folder and tasks.md correctly.
- Pre-hook `speckit.govgates.check` (G4) is the check above and passed. No `after_converge` hooks are registered.
