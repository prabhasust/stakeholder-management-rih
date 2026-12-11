# ADR-F020-01 — The AI proposal is held in its AI Suggestion log rows, with one small new column on the capture item

- **Status:** proposed (the architect accepts at G3). Date 2026-12-10.
- **Requirements driving it:** FR-001, FR-002 (stored on the item; no second request), FR-014, FR-015, FR-016, FR-018 (no copy beyond the stored proposal), FR-022 (sentiment column-secured), FR-026; NFR-INT-03; DC-01, DC-08.
- **Context:** Q3 (assumed) stores the proposal on the item. F-018's `proposedSummaryAndFields` (4,000 characters, restricted) can be filled to its limit by the attachment list (**Observed** `fit-to-column.ts`, F-018 data-model §2.2), and F-018 plan feedback 2 N2 forbids losing an attachment to make room. A proposed summary alone may be 4,000 characters. Sentiment is `opinion` and must be column-secured (FR-015, FS-ACC-05). FR-015 already requires one log row per proposed value, holding the value, written when the proposal is stored.
- **Options considered:**
  1. **Values in the log rows; request state in a new small column `aiProposal` (chosen).** One place per value; sentiment secured by F-005's `by-target-field` class; no duplicate copy; the summary fits one row (≤ 4,000). Cost: an additive column and CR-F020-01; reads list rows by `targetRecord`.
  2. **Whole proposal in `proposedSummaryAndFields`.** No schema change, but does not fit with 20 attachments, and would hold sentiment in a column that is not secured. Rejected.
  3. **A new wide column holding the whole proposal, plus the log rows.** Two copies of every value (FR-018, P3 "one definition"), sentiment unsecured in the wide column. Rejected.
  4. **A new table for proposals.** A second definition of what FS 5.2 `srih_aisuggestion` already is (P3). Rejected.
- **Decision:** option 1 (`data-model.md` §2, §3).
- **Consequences:** security - rows are owner-only through their parent while the target is the capture item (CR-F020-01 `parentTables`); data - `aiProposal` is restricted and never holds a suggested value; cost - none; run - one more list read when an item is reopened; lock-in - none beyond F-005's tables.
- **Reversal:** drop the column (it is optional and emptied at confirm or dismissal) and stop writing rows; no migration in simulated mode.
- **Sources:** FS v1.5 §5.2; F-018 `data-model.md`; F-005 `ai-suggestion.schema.json`, `capture-item.schema.json` (observed).
