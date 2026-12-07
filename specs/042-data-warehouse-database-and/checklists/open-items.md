# Open items at G3: F-042

Each item has options, a recommendation, an owner and the gate by which it is decided. None is marked as satisfied.

| Id | Item | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| OI-01 | The catalogue approves no data class and records no location for SYS-016, SYS-025 and SYS-026. The G2 note says "due before G3", and it is still open (**Observed**: catalogue hash `1b2e5801a998` unchanged) | (a) Approve `general` and record an Australian location for each, so that F-047 can show them working. (b) Leave them empty, so the connectors stay blocked (built and tested with test-only records) | (b) does not block G3 or the build, because every behaviour is proven with the test-only record (A-04). Choose (a) before F-047's G2 if manifest decision 3 is to be met | Architect; compliance owner | Before F-047's G2; OI-04 records the shortfall |
| OI-02 | A vendor test system for CON-26 | Name one / none | None until a product is named; sandbox stays refused | Product owner | When a product is named |
| OI-03 | Identity for work with no user present (SIM §3.2 against SIM-CON-06 and NFR-SEC-A11) | A listed service identity per connector / none until needed | Decide when a feature first schedules a load (F-012) | Architect | Before any read or load with no user present |
| OI-04 | Accept that manifest decision 3 is not met for CON-24, CON-25 and CON-26 until OI-01 | Accept / do OI-01 now | Accept | Product owner | Before G7 and F-047's G2 |
| DEC-F042-01 | Two version-only review records for the pack bump (directory GEN and F-009 change records) | Write them when the implement stage stops for them / keep the pack at 2.10.0 (breaks FR-028) | Write them. This is the same pattern as F-014, F-019 and F-028, and the task is early so the stop comes early | Product owner (as reviewer, WVR-001) | At implement, when the pack-bump task stops |
| CR-F042-01 | Change to F-003's routing and pack kinds | Approve / reject | Approve (ADR-F042-04) | Tech lead | G3 |
| CR-F042-02 | New public interfaces: the backend reference routes and the three ports 1.0.0 | Approve / reject | Approve (ADR-F042-03) | Architect | G3 |
| P-05 | 1,500 ms backend budget, 1,000 ms call limit | Confirm / change | Confirm | Architect | G3 |
| P-06 | Opinion never sent | Confirm / relax | Confirm | Compliance owner | G3 |
| DEC-F042-08 | Limit values (R-16) | Confirm / change | Confirm | Architect | G3 |
| Contract lint | Spectral is not installed (precedent F-007, F-017) | Install and run / parse only | Parse in T-CTR-00 as the first task; lint by G5 | Tech lead | Tasks stage (parse); G5 (lint) |
| Storyline letters | The phrase banks put the baseline's storyline C and D subjects under other letters | Fix in a replanning item / leave | Replanning item (outside F-042) | Product owner | Replanning |

The requirements checklist (`checklists/requirements.md`) has every item ticked (16 of 16).
