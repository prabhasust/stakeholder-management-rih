# Screens contract — F-033 (UI-F033)

**Ready for review.** What each screen shows and does, for the web app under `apps/web/src/features/migration/`,
`apps/web/src/features/knowledge/` and the shared block `apps/web/src/shared/export/`. Screens follow the accepted
design reference `design/design-system.md` (version 2) and reuse its tokens, F-013's building blocks (`RecordList`,
`ListPager`, `ListFilterBar`, `StatusChip`, `MaskedValue`, `EmptyState`, `ErrorState`, `problemMessage`) and F-013's
form and dialog patterns (P3, P21). Every call goes to the backend-for-frontend (`contracts/migration-bff.openapi.yaml`);
no direct call (NFR-INT-06). Words: data-model §8 (Proposal, DEC-F033-15). Dates "27 Nov 2026", times Canberra
(F-016 UI-07). No colour-only signal; every status has an icon and a word.

## Screens

| ID | Screen | Path | Who sees it | Built from |
|---|---|---|---|---|
| UI-01 | **Migration review (S19)** — batch list | `/migration` | SRIH Data Steward (navigation item `migration`, CR-F033-04 A) | `RecordList`; columns source, file, status, counts by outcome, started by, started; "Start an import" |
| UI-02 | Start an import (dialog) | from UI-01 | Data steward | template, scope, sensitivity, then a CSV file chooser (aria templates) or workbook path and table (`se-contacts`); after staging, discarded column names (P-02) |
| UI-03 | Batch page | `/migration/<batchId>` | Data steward | summary; progress of check and load steps (a progress bar with words, "Checked 150 of 300"); tabs **Exceptions**, **All rows**, **Conflict report**, **Reconciliation**; actions Check, Load, Sign off as `actions` allow |
| UI-04 | Exception row actions | in UI-03 | Data steward | each exception: row data, the failed check in words, the proposed match (name and link only for a record the steward may open), buttons Accept / Merge / Reject with a note; organisation and merge-target pickers use F-014's `searchStakeholders` |
| UI-05 | Import from OneNote (dialog) | from the capture inbox (F-018) | any user who may create capture items | own notebooks and their sections as a checklist; progress; summary: created, skipped (already imported), not imported with reason |
| UI-06 | OneNote capture item | F-018's capture review | the item's owner | F-018's review screen with source "OneNote page", the page title and changed time; the page text read on open (CON-06); AI proposals "AI suggested" when F-020 is merged, else `ai_unavailable` words; Confirm / Dismiss are F-018's |
| UI-07 | Knowledge sessions list | `/knowledge-sessions` | stewards and S&E leads in scope; facilitators and participants of a session (navigation item `knowledge-sessions`) | `RecordList`; title, participant, facilitator, date, status; "Plan a session" (stewards and S&E leads) |
| UI-08 | Session page | `/knowledge-sessions/<id>` | as UI-07 | status steps Planned → Held → Proposed → Confirmed → Closed; attach document (text file); "Ask for suggestions"; proposals list grouped by kind, each "AI suggested" with its source passage and Accept / Edit / Reject (participant only); spot-check and close |
| UI-09 | **Export to Excel** action | every registered list screen (CR-F033-04 B) | roles with export rights for that list (`listExportableLists`) | a button in the list's action bar; confirmation dialog when a workbook for the list exists (`refresh_overwrites`); result: workbook name, "Open in Excel" (https link only), rows written, the left-out note |
| UI-10 | **Refresh** action | as UI-09 | as UI-09 | "Refresh my workbook" with the warning P-07 before it runs; result as UI-09 |

## States (each screen; pictures taken in each, P21)

| State | UI-01 | UI-02 | UI-03 | UI-05 | UI-07 | UI-08 | UI-09/10 |
|---|---|---|---|---|---|---|---|
| Loading | ✔ | ✔ (staging) | ✔ (step running) | ✔ | ✔ | ✔ | ✔ |
| Empty | "No imports yet." | — | "No exceptions." | "You have no notebooks." | "No sessions yet." | "No suggestions." | — |
| Error (backend or connector down) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Refused (403 / 409 words) | — | file not in shape | `spreadsheet_first`, `exceptions_open`, `batch_closed` | — | — | `not_available_yet`, `proposals_open` | `too_many_rows` |
| Masked field | — | — | opinion column in a history row, as "Hidden" | — | — | opinion proposal value for a non-participant | — |
| AI unavailable | — | — | — | — | — | `ai_unavailable` with "Add records yourself" | — |
| Left-out note | — | — | — | — | — | — | ✔ |

## Viewports and themes (P21)

Pictures at **1440** and **390** CSS pixels, in the **light**, **dark** and **high-contrast** themes (F-052 theme
version 3), of every state above, from the system started by `npm run start:local` in simulated mode, compared with
`design/design-system.md`; each difference fixed or recorded with its reason (TS-38). Keyboard: every action
reachable; focus visible; dialogs trap focus and return it (NFR-UX-01, TS-37).

## Rules the screens keep

- Show only what the backend returned; buttons only from `actions`; never the word "scope".
- No workbook reference, notebook id or batch file is kept in browser storage; step progress is in memory only.
- The CSV file is read by the browser as text and sent in one request (`startMigrationBatch`); the browser never
  parses it for display before staging.
- "Open in Excel" opens only an `https://` link the backend returned (T-12).

## Sources used

As `plan.md` "Sources used".
