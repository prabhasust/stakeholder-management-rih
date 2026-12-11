# F-027 user acceptance scenarios (draft, D09)

**Draft for people to run. None has been run.** Simulated mode, synthetic data only (`npm run start:local`). Record the
result, the date and your name against each row. Access rules are not proved here: see `sandbox-handoff.md`.

**Who to sign in as**: the seeded viewers of `data-model.md` §10 (V1 to V10).

**Before you start**: open points T073 to T079 (Phase 13 of `tasks.md`) are not built. UAT-06 will show 0 open and 0
in-progress commitments until T074 is decided.

| # | Who | Do this | You should see | Source | Result |
|---|---|---|---|---|---|
| UAT-01 | Executive (V4) | Open Dashboards | You land on Executive; only Executive and Board are offered | US1/AC1 |  |
| UAT-02 | Engager (V1) | Open Dashboards, then try the Executive address directly | Engager view only, set to "Me"; the other address is refused | US1/AC2 |  |
| UAT-03 | S&E lead (V6) | Open Dashboards and each tab | Lands on Executive; all three views open | US1/AC3, AC12 |  |
| UAT-04 | Hub administrator (V8), board reader (V7) | Look for Dashboards; open its address | No entry; "not allowed" | US1/AC4, US4/AC7 |  |
| UAT-05 | Executive | Read the Executive and Board views | Four areas; escalated risks newest first with level, role and date; no person's name anywhere | US1/AC5 to AC8 |  |
| UAT-06 | Executive | Compare "Outstanding commitments" with the commitments you know are open | Open, In progress and Overdue all counted | US1/AC5, FR-003 |  |
| UAT-07 | Executive | Select a figure, page through it, open a row | The rows add up to the figure; links open the record | US1/AC9 |  |
| UAT-08 | Executive | Set role, topic, organisation, owner and period one at a time, then together | Every area follows; the filters are stated in words; **Clear filters** works | US3/AC1 to AC4 |  |
| UAT-09 | Executive | Choose filters that match nothing | One sentence per area and **Clear filters** | US3/AC5 |  |
| UAT-10 | V1 and V3 | Compare their figures and rows | Neither sees the other team's records | US2/AC1 to AC3 |  |
| UAT-11 | Any viewer | Read any view, drill-through and exported file | "Restricted records are not included in reports"; no notes, sentiment or views of people | US2/AC4, AC12 |  |
| UAT-12 | Executive | Export the view to Excel, Word and PowerPoint; open each in Office | Same figures and filters; sensitivity marking; "SIMULATED DATA" in the footer | US4/AC1, AC4 |  |
| UAT-13 | Engager (V3) | Look for Export | Not offered | US4/AC2 |  |
| UAT-14 | Executive | On Board choose **Produce board pack** | One PowerPoint file; nothing is sent to anyone; no slide overruns | US4/AC5, AC6 |  |
| UAT-15 | Engager | On Stakeholders set filters, save a view with a chart, reopen, rename, delete | The filters return; the chart total equals the list total | US5/AC1, AC2, AC4, AC6 |  |
| UAT-16 | A second engager and the administrator | Look for the first engager's view | They cannot see it or learn it exists | US5/AC3 |  |
| UAT-17 | Test author | Switch each of the five faults on, then open a view and the stakeholder list | A plain message or a correct view; the list still works | US8/AC1 to AC6 |  |
| UAT-18 | Any viewer | Use only the keyboard; try about 390 px wide and 200% zoom | Every control reachable; say whether the sideways-scrolling organisation table on a phone is acceptable | US1/AC14 |  |
| UAT-19 | Any viewer | Turn AI off and repeat UAT-07, UAT-12 and UAT-15 | Everything still works | US1/AC15 |  |
