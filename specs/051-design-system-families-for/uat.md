# F-051 user acceptance scenarios (draft, D09)

**Draft for people to run. None has been run.** Simulated mode, synthetic data only (`npm run start:local`). Record the
result, the date and your name against each row. Access rules are not proved here: see `sandbox-handoff.md`.

| # | Who | Do this | You should see | Source | Result |
|---|---|---|---|---|---|
| UAT-01 | Any user | Sign out and look at the sign-in page, then sign in | A card with the mark, the app name, one sentence and an amber sign-in button | FR-037 |  |
| UAT-02 | Any user | Open five menu items, including one that is not built | Deep green sidebar, current item on a mint pill with a bar, breadcrumb, search field, "Simulated data" pill, serif title | FR-046 to FR-050, FR-064 |  |
| UAT-03 | Any user | Press Ctrl K, then use the search field | The same palette opens both ways. Say whether its words "people, records and topics" promise more than it finds | FR-036 |  |
| UAT-04 | S&E lead | Open Home | Greeting with your first name for the time in Canberra; only tiles you can use; counts of stakeholders and organisations; cards that say what will appear | FR-039 to FR-042, FR-055 |  |
| UAT-05 | Two users with different team areas | Compare Home counts with each user's own lists | Each count matches what that user can open | FR-041, SC-018 |  |
| UAT-06 | Engager | Stakeholders: search, filter, remove a chip, "Clear filters", switch table and card views | The list follows each step; the count line makes sense | FR-060, FR-062 |  |
| UAT-07 | Engager | Select a row by mouse, then with Up, Down, Enter; press Escape | The panel opens beside the list with facts and counts; Escape returns you to the row | FR-061 |  |
| UAT-08 | Engager, narrow window | Repeat UAT-07 at about 390 px and 1024 px wide | A full-screen sheet, then an overlay; nothing cut off | FR-061 |  |
| UAT-09 | Engager | Open a person and an organisation; look at each tab | Large initials circle, serif name, owner, roles, counts, key facts and trust strip | Amendment B |  |
| UAT-10 | Engager | Create a person; cause a missing-field error and a duplicate warning | The form and dialogs in the theme; focus returns to the button that opened a dialog | FR-056 |  |
| UAT-11 | Any user | Use only the keyboard on Home, the list and a form; zoom to 200% | Every control reachable with a visible ring; nothing lost | FR-025, NFR-001 |  |
| UAT-12 | Any user | Set the computer to dark, then to high contrast | Text stays readable on Home, sign-in, the list and a person page | FR-054 |  |
| UAT-13 | Product owner | Open `design/target.html` beside the app | The same theme. Decide the open points in the G6 pack, section 4 | FR-044 |  |
