# Implementation notes: F-030 One-click Briefing Pack

## How to read this change
Nothing is built yet. This run stopped at T001 (see `governance/stops/2026-12-15-030-base-type-check.md`). The only change is this file and the stop note.

## Progress
- T001 **not ticked**. Base values below recorded; the base `type-check` fails, so the task's stop condition holds.

## Base values (T001, Observed this session)
- `packVersion` in `data/synthetic/config/pack.json`: `2.30.0`. The last change to it is commit `08958894` (F-015 took 2.30.0). No other feature has taken `2.31.0` in this checkout's history, so the next free minor is `2.31.0` (re-read at T011).
- Files in `data/synthetic/seeds/`: 25.
- Seeded Approver users (`personaKey` `approver`, role `approver`, scope network): `0e5a1000-0000-5000-8000-45edfd1e94a5` (first; used in T021 and T030) and `0e5a1000-0000-5000-8000-117c13b77750`. The alias file `seeded-user-aliases.json` maps `…45edfd1e94a5` to `SEED-USER-005`.
- F-018 calendar switch: `CALENDAR_MATCHING_SWITCHED_ON = false` in `services/bff/src/capture/calendar-matching-switch.ts` (ships off).
- F-022: no `specs/022-*` folder in this checkout.
- Five named test users (Fiona, Satoshi, Asha, Thuy, Yumi): their `hubUserId`s are **not yet confirmed**. The generated file holds no persona key such as `fiona-network-engager`; the mapping from those keys to ids is a generator task (T010).
- DEC-F030-03, DEC-F030-19, DEC-F030-04: as in the G3 record's `notes` (read this session): DEC-F030-03 and CR-F030-04 not approved (no AI lines, no RS-28a extension); DEC-F030-19 caps interim, every cut said in words. Blocked tasks: T018, T019, T020.

## Base commands (T001)
| Command | Result |
|---|---|
| `npm run build` | ✔ |
| `npm run lint` | ✔ |
| `npm run type-check` | ✘ 2 errors, both outside F-030 (`apps/web/src/features/risks/risk-register-view.test.ts`, `apps/web/src/features/capture/ai/ProposalPanel.tsx`) |
| `npm run validate` | ✔ |
| `npm run reconcile` | ✔ |
| `npm test`, `npm run generate`, `npm run probe` | not run (stopped at first failure) |

## First failing run
(empty)

## Plan documents updated
(none)

## Blocked tasks
T018, T019, T020 (DEC-F030-03).

## Decisions taken by default
(none)
