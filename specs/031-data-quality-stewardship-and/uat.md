# F-031 User acceptance scenarios (draft, D09) — people run them

**Status**: Needs input. Most of F-031 is not built (see `governance/packs/031-data-quality-stewardship-and/G6-pack.md`), so these can be run only for the parts that exist. All data is synthetic pack 2.30.0 (2.31.0 once T033 is built). Run in simulated mode first; the access and digest checks need sandbox mode.

| UAT | Story / FR | Steps | Expected | Runnable now |
|---|---|---|---|---|
| UAT-01 | US1 / FR-001, FR-002 | As a data steward, open a person with no steward, assign one from the candidate list | The record shows the steward's name; the record leaves "No steward" | No (T038 to T042) |
| UAT-02 | US1 / FR-002 | As an engager, try to assign a steward | Refused, in plain words, no hint of why | No |
| UAT-03 | US2 / FR-005, FR-006 | As a data steward, open "Reviews due", recertify one record | Next review date moves on by the setting; a second recertify at once says "just recertified" | No (blocked by T013 decision) |
| UAT-04 | US2 / FR-006 | As the S&E lead, try to recertify | Refused; only the data steward may | No |
| UAT-05 | US3 / FR-007, FR-008 | Open the seeded stale records | Reasons match the answer key; a hidden contact is not revealed | No |
| UAT-06 | US4 / FR-010 to FR-014 | Open Data quality | Five tabs with counts, four measures, words as well as colour, per-user counts | No |
| UAT-07 | US5 / FR-015 | After the seeded leaver change, open "Leaver handover" | Every part the leaver looked after is listed with Assign steward / Change owner | No |
| UAT-08 | US6, US7 / FR-017 to FR-019 | Open `/digest` as each seeded role | Sections equal the key; no commitments; the lead sees "New interactions by role" | No |
| UAT-09 | US8 / FR-021 | Save a channel and day on the profile page | Choice reads back; another user cannot see it | No |
| UAT-10 | US10 / FR-028 | Use the page with keyboard only and at 390 px wide | Every action reachable; no loss of content | No |
| UAT-11 | US6 / FR-016, FR-020 | Weekly notice | **Not built (DEC-F031-01 open).** Reported as not met | No |
| UAT-12 | Navigation / FR-010 | Open the shell menu | A "Data quality" item is present; its door answers (501 for now) | Yes (built T021 to T023) |
