# tasks gate feedback #2

Second tasks revision (small), then return to the tasks gate.
1. Blocking (tasks review pass 2): put T053, the failing TS-17 system test including its unreadable-schedule alert part, before T052, and say so in the dependencies section.
2. T085: it must fail first and go green when its code lands. Move it to after the last commitment door is built (after T076) and before T106, or split it so each door's log assertion sits beside that door's own tests.
3. analysis.md: state the critical count once, in one place.
4. Regenerate the G4 pack so its opening line and critical count match analysis.md (it still says Blocked and 2).
5. Coverage table: add T108 to the FR-029 row.
6. Do not edit plan.md or test-strategy.md for the stale DEC-F021-01 and TS-18 wording; the catalogue governs. Note it for the implementer in tasks.md.
