# Open items: F-052 (plan stage)

Each item has an owner, the gate by which it is decided, options and a recommendation. None is marked satisfied.

| Id | Item | Options | Recommendation | Owner | Decide by |
|---|---|---|---|---|---|
| OI-F052-01 | FS §9.2 departures: body 12 px and `#596779` (owner-decided); page background `#F2F6FC`, not white (coordinator under DLG-001) | (a) baseline change note to FS §9.2; (b) leave the departure recorded in the spec only | (a): the baseline owner writes the note; not a blocker for G3 to G6 | product owner (baseline owner) | G7 |
| OI-F052-02 | Q6: dark-set primary button is a light navy-blue fill `#A9BCEB` with a dark `#101A33` label . **Closed**: (a) accepted by the coordinator, product owner delegate under DLG-001 (plan feedback 1, 8 Dec 2026) | (a) accept; (b) a dark navy fill with a white label in the dark set | (a), accepted | product owner or delegate | decided |
| OI-F052-04 | Error text on `color.surface.alt` would be about 4.41:1 in light. Plan feedback 1 asks for it as a text pair, but no screen draws it, and FR-007 keeps the risk colour as today | (a) check surface and canvas; list `surface.alt` as not drawn, proved by V3-F; (b) lighten the proposed `color.surface.alt` to `#F0F3F9` (about 4.53:1) under FR-009 and add the pair | (a): no value changes for a pair nobody sees | coordinator | G3 |
| OI-F052-03 | Screens merged to the base before F-052's G5 | (a) add each to "Screens" and the route list at the rebase, theme through shared components, screenshot, and measure against the rebased base; (b) leave for the owning feature | (a), as FR-013 and FR-021 require | coordinator | G5 |
| DEC-F052-01 to -10 | Plan decisions (`plan.md` "Decisions and waivers") | accept or change at G3 | accept | architect | G3 |

No checklist from `/speckit.checklist` exists yet for the plan; it is the next human-run step.
