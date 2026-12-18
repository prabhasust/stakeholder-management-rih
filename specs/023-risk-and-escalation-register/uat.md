# F-023 user acceptance scenarios (draft, D09)

**Draft for people to run. None has been run.** Simulated mode, synthetic data only (`npm run start:local`). Record the
result, the date and your name against each row. Access rules are not proved here: see `sandbox-handoff.md`.

**Before you start**: at pack 2.13.0 the local system does not start until the data review records
`directory-review-GEN-018.yaml` and `change-records-review-GEN-009-R8.yaml` exist.

| # | Who | Do this | You should see | Source | Result |
|---|---|---|---|---|---|
| UAT-01 | S&E lead | Create a risk with likelihood 4 and consequence 5; leave description and actions empty | Rating 20 with a band word and icon; you could not type the rating; "None yet." in the two empty places | FR-001, FR-003, FR-004 |  |
| UAT-02 | S&E lead | Save the form with the title empty, then name an executive as owner | Each refusal names the field and says what to do; what you typed is still there | FR-007, FR-024 |  |
| UAT-03 | S&E lead | Open Risks | Escalated risks first; each row has the risk icon, "Risk", rating, status, owner and escalation | FR-020, FR-030 |  |
| UAT-04 | S&E lead | Switch to the matrix; use the arrow keys; choose a cell; then "Show as a table" | 25 cells with counts and band words; the table is filtered to the cell; the same 25 as a table | FR-020, NFR-002 |  |
| UAT-05 | S&E lead | Filter by role "Regulator", by owner, by category, then search a title word; clear the filters | Only matching risks; the heading number matches the list | FR-017, FR-020 |  |
| UAT-06 | Two users in different teams | Compare the register totals and matrix; one opens the other's risk by its address | Each sees only their own; the address gives "not found" | FR-019 |  |
| UAT-07 | S&E lead | Open "Determination feedback may not be heard", escalate to ELT | A message with how many will be told, and no names; "Escalated to ELT"; a history line with who and when | FR-010, FR-013, FR-014 |  |
| UAT-08 | S&E lead | Escalate it to Board, try to close it, then clear with and without a note | Close and an empty note are refused with what to do; the note is kept in the history | FR-006, FR-011 |  |
| UAT-09 | Engager who is not the owner | Open the same risk | No Escalate or Clear button | FR-010 |  |
| UAT-10 | Any executive | Open "See escalated risks" | Newest first with level, who and when | FR-012 |  |
| UAT-11 | Risk owner | Change the owner, close the risk, then include closed risks | The earlier owner can no longer edit; the closed risk shows only when asked for | FR-006, FR-007 |  |
| UAT-12 | S&E lead or data steward | Archive a risk, then open it by its address | It leaves the list; the page opens, says it is archived and offers no change | FR-009 |  |
| UAT-13 | Engager who owns a risk | Add a person with a role, link an issue and an interaction, then remove each | The lists and their numbers follow; only roles that fit the person are offered | FR-015, FR-016 |  |
| UAT-14 | Engager | Open that person's page and their organisation's page; tick "Open risks only" | The risk with title, status and date; no rating anywhere | FR-018, FR-022 |  |
| UAT-15 | Any user | Use only the keyboard on the register, a risk page and the dialogs; try about 390 px wide and 200% zoom | Every control reachable with a visible ring; focus returns after a dialog; say whether the sideways-scrolling table on a phone is acceptable | NFR-002 |  |
| UAT-16 | Product owner | Compare `evidence/screens/` with the hub theme, after the pictures are retaken (T098) | The same theme. Decide the open points in the G6 pack, section 4 | FR-030 |  |
| UAT-17 | S&E lead | Paste a title of more than 200 characters into the risk form and save | A message beside the title says the limit and to shorten it; all you pasted is still there | FR-001, FR-024 |  |
| UAT-18 | S&E lead, then a user who may open no open risk | Open Home and look at "Open risks"; follow its link | A 5 by 5 grid with counts, band words and colours, and the link opens the register; the second user sees only the empty note, with no number | FR-031, FR-019 |  |
| UAT-19 | Risk owner | Paste more than 2,000 characters as the note when clearing an escalation | A message says the limit and to shorten it; all you pasted is still there | FR-011, FR-024 |  |
