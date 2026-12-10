# User acceptance scenarios — F-026 Accountability view (draft)

Ready for review. Drafted by the converge agent (D09). People run these in sandbox mode once the build exists. Nothing here was run: the feature is not built beyond T001 to T003.

| # | As (synthetic user) | Do | Expect | Trace |
|---|---|---|---|---|
| 1 | `engagerGeneral` | Open Accountability, choose stakeholder S1 | Open items grouped by owner; closed items hidden; no per-owner number | FR-001, FR-002, FR-004 |
| 2 | `engagerGeneral` | Filter owner + stakeholder, then stakeholder + role Regulator | Rows match the answer key; filters stated in words | FR-005 |
| 3 | `retailEngager` | Name S1 or a hidden owner in a filter | One neutral message; no hidden name; same shape as an unknown value | FR-006, FR-010 |
| 4 | `engagerGeneral` | Switch to the board | Four columns, no drag handle, no "Move to…"; Closed column says closed items are not included | FR-007, FR-009 |
| 5 | Any user | Open a commitment card, a risk card, an issue card | Commitment and risk open their record; the issue is not a link | FR-008 |
| 6 | `admin`, compliance reviewer, UST support administrator | Look for Accountability; visit `/accountability` | Not in navigation; refusal shown; door answers 403 | FR-011 |
| 7 | User with Restricted clearance | Open the list | Restricted item shows its sensitivity badge; one access-log entry per restricted row read | FR-012 |
| 8 | `engagerGeneral` | Look for the canary, hidden-only, soft-deleted and archived items | None appear in rows, cards, totals, owner choices | FR-010, FR-014 |
| 9 | Any user | Make the store unavailable, then slow | Same plain message and "Try again" | FR-016 |
| 10 | Keyboard only | Reach every filter, row and card | Visible focus; arrow keys never move a card | NFR-002 |
