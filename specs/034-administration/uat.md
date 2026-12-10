# F-034 user acceptance scenarios (draft, D09) — people run these

**Status: Needs input.** The admin screens are not built yet (T018 to T040 open); run these after the build. Use seeded users only; run in simulated mode first, then sandbox for the rows marked SANDBOX.

| # | Role | Scenario | Expected | Trace |
|---|---|---|---|---|
| 1 | Hub administrator | Open Admin, Reference lists; add, rename and retire a value | Value saved; retired value shows "(Retired)" and is never deleted | FR-001 to FR-005 |
| 2 | Hub administrator | Open a record that carries a retired name | Old name shown with "(Retired)" | FR-003, US2 |
| 3 | Non-administrator | Open `/admin` | Refused; no call made | FR-014, US4 |
| 4 | Hub administrator | Change a threshold in Settings with a bad value | Refused with the field message; input kept | FR-009 to FR-013 |
| 5 | Hub administrator | Open Usage; step to previous and next week | Tiles and empty-week words | FR-019, FR-020 |
| 6 | Hub administrator | Open Success measures; enter a manual result | Row status updates; change recorded | FR-023 to FR-028 |
| 7 | Compliance reviewer | Open Access report; choose a period | Rows or the empty-period words; refused period explained | FR-035, FR-036 |
| 8 | Any admin change | Check the admin action log | Each change recorded once | FR-032 |
| 9 | Person, SANDBOX | Real service: no delete on reference tables; create-only on weekly activity; access rules | Refused as specified | NFR-INT-11, T005 |
