# Replanning items raised by F-042 (plan stage, 2026-12-08)

For the product owner at the next replanning. F-042 does not fix them.

| # | Item | Observed | Suggested owner |
|---|---|---|---|
| 1 | The storyline letters in `data/synthetic/content/phrase-banks.json` disagree with SYN v1.3 (storyline C at line 269, storyline D at line 289): `subjects.C` holds the land-development subjects (baseline D), `subjects.D` holds network pricing (in neither storyline), and `subjects.B` holds the EV and depot subjects (baseline C). F-042's new reference rows follow the baseline text | `phrase-banks.json` at pack 2.10.0 | F-003 / F-048 owner |
| 2 | F-047 (integration console) depends on OI-01 to show CON-24, CON-25 and CON-26 working, and should read `readiness()` (DEC-F042-21) | — | F-047 |
| 3 | Nine glossary terms proposed (spec "Key Entities"); `governance/harness/glossary.yaml` is human-owned | glossary 2.2.0 has none of them | Product owner |
| 4 | A scheduled warehouse load (SIM §5.10 "Reached by: A scheduled load") needs OI-03 and F-012's background service | — | Architect; F-012 |
| 5 | Every pack bump stops the builder for two version-only directory reviews (F-014, F-017, F-019, F-028, now F-042). A rule that version-only changes need no new review would remove the stop | `seed-review-check.ts` | Tech lead (F-004 FR-033 owner) |
