# Implementation notes — F-042

## How to read this change
Nothing has been built yet. The run stopped at T001 because the base fails type check (see `governance/stops/2026-12-18-F-042-base-type-check-fails.md`). No source, test or seed file was changed.

## Progress
- T001 (not ticked) 2026-12-18: base `npm run build` passed, `npm run lint` passed, `npm run type-check` FAILED (1 error, `tests/system/record-cursor.test.ts(89,53)`, missing `simulated`, not an F-042 file). `npm test`, `generate`, `validate`, `reconcile`, `probe` not run. Stopped under G01.

## T001 base values (Observed)
- `packVersion` in `data/synthetic/config/pack.json`: `2.31.0` (T035 gives `2.32.0`).
- Highest routing id in `seed-routing.json`: R16 (new rules R17 to R19).
- Files in `data/synthetic/seeds/`: 25.
- Ports 3443 to 3454 taken in `scripts/local-system/system-definition.ts`; 3455, 3456, 3457 free.
- SYS-016, SYS-025, SYS-026 in the integration catalogue: `data_classes: []`, `residency: "<must be Australia>"`, `status: "not_approved"` (unchanged; no G01 needed for this).
- `DECISIONS.md`: DEC-F042-OI01 present; WVR-PERF-01 present.
- Six requester ids against `seeded-hub-users.json` (DEC-F042-19): not checked, run stopped first.

## First failing run
| Task | Test | Command | Failure seen |
|---|---|---|---|
| (none yet) | | | |

## Decisions taken by default
None yet.

## Plan documents updated
None yet.
