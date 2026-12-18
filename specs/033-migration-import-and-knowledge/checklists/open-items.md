# Open items — F-033 (plan stage)

**Needs input.** Every open point is a named decision or open item with an owner and the gate where it is decided.
Where a decision is not delegated under DLG-001 (security controls, data handling, residency, cost), the most
restrictive interim applies until the owner decides. Every item in `checklists/requirements.md` is ticked.

## Decisions (DEC-F033)

| Id | Decision | Interim applied in the plan | Owner | Gate |
|---|---|---|---|---|
| DEC-F033-01 | AI proposals and page extraction only through F-020; FR-022, FR-023, AI part of FR-025, FR-055, SC-013 held (TS-40) | seam `ProposalSource` answers `ai_unavailable` | product owner, architect | G3; re-opened when F-020 merges |
| DEC-F033-02 | issue and state-of-play proposals need F-022 | accept → 409 `not_available_yet` | product owner | G3 |
| DEC-F033-03 | delegated `Notes.Read` and `Files.ReadWrite` (proposed register entries) | no scope string in code; simulated only | security lead | G3 (OI-01) |
| DEC-F033-04 | the S&E spreadsheet is read from the steward's own drive only | no `.All` scope | security lead | G3 |
| DEC-F033-05 | spreadsheet comments and status colour not mapped | discarded on import | compliance owner | G3 |
| DEC-F033-06 | limits (file size, rows, columns, step sizes) | **Decided** (coordinator, 10 Dec 2026, plan feedback 1): CSV import 1,000 rows, workbook import 2,000 rows; `rowCount` and `rowNumber` maximum 2,000; see research R-13 | architect | decided; step sizes tuned at F-036 |
| DEC-F033-07 | spreadsheet-first load order (ADR-F033-02) | `spreadsheet_first` refusal | architect, product owner | G3 |
| DEC-F033-08 | CR-F033-02 to F-006, incl. part E narrowing engager export | engager export only from own saved views | product owner (F-006 owner), security lead | G3 |
| DEC-F033-09 | imported interactions confirmed and owned by the steward | as stated | product owner | G3 |
| DEC-F033-10 | pack 2.18.0 (CR-F033-06) | built in this feature | product owner (synthetic-data owner) | G3 |
| DEC-F033-11 | CR-F033-01 F-005 schemas and record-store rules | additive | architect | G3 |
| DEC-F033-12 | CR-F033-03 F-018 `onenote-page` capture type | additive | product owner | G3 |
| DEC-F033-13 | CR-F033-04 navigation and list-screen export slot | additive | product owner, architect | G3 |
| DEC-F033-14 | CR-F033-05 body limits 2,100,000 / 210,000 characters | per route | architect, security lead | G3 |
| DEC-F033-15 | message words (data-model §8) | as proposed | product owner | G3; read at G5 (RC-F033-RL) |
| DEC-F033-16 | CR-F033-07 started system parts replace generic mocks | additive | architect | G3 |
| DEC-F033-17 | retention of staging rows after sign-off | kept with the batch (not deleted) | compliance owner | G3 |

## Open items

| Id | Item | Interim | Owner | Gate |
|---|---|---|---|---|
| OI-01 | permission register has no OneNote or own-drive workbook entry | simulated only; proposal in `plan.md` | security lead | G3 |
| OI-02 | roadmap dependencies F-007, F-018, F-019 merged; F-020, F-022 not | held parts (DEC-F033-01, 02) | product owner | G3 |
| OI-03 | residency of SYS-005 and SYS-022 is a placeholder | simulated only | compliance owner | before sandbox |
| OI-04 | ring-fenced notes and workbooks while Q4 stands | owner-only pages; own drive only | compliance owner | G3 |
| OI-05 | Q5 export classes | interim A: `general`, `general-personal` | product owner, compliance owner | G3 |
| OI-06 | closing a session whose participant has left | the session cannot close; a steward reassigns | product owner | G3 |
| OI-F017-03 | on-behalf-of token exchange in sandbox | simulated only | security lead | before sandbox |
| OI-F033-03 | blank workbook opens in Excel for the web; `clearRange` removes a table for `addTable` [Confirm] | simulated only | tech lead (sandbox run by a person) | before G6 |
| OI-F033-05 | CR-F033-01 columns exist in the Dataverse sandbox | simulated only | tech lead | before G6 |

## Waivers in force

WVR-001 (changes to merged features' files through change requests), WVR-002 (build-time synthetic writer).
