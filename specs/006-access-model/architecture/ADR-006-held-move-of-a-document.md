# ADR-006 — A scope change holds one `IncompleteMove` per linked Document until F-007 completes it

- **Status:** accepted at the pr gate on 2026-12-04 by the product owner, acting as tech lead under WVR-001 (pr feedback 2, decision 5); the held move it decides is built in F-049 (CR-F006-04). Was: proposed (the tech lead accepts at G3; DEC-F006-21). A schema change: table 27 `srih_incompletemove` in the canonical model (covered by the G3 change request). F-007's field names are confirmed by F-007's plan.
- **Requirements driving it:** FR-014 (moving documents is F-007), BRU-11, FS-ACC-07; plan feedback 1 items 8 and 13; F-007 open item OI-06; threat S-35.
- **Context:** F-005 gives Document `no-parent`, so a scope change by the bound action (ADR-003) does not move a record's documents. Until F-007 moves them, a document could look as though it still sits in the old scope, or be visible there. F-007's spec is not on this branch (**Observed**), so its OI-06 text was not read; the shape below is this plan's.
- **Options considered:**
  - **A. A new table `srih_incompletemove`**, one row per Document per scope change, created in the same transaction as the change. Pros: no change to F-005's Document table; the row is hidden wherever the Document is hidden; F-007 completes it with one call. Cons: one more table.
  - **B. A `moveStatus` column on `srih_document`.** Cons: a schema change to another feature's table, and no record of where the document is moving from and to.
  - **C. Add Document to the cascade now** (CHK035 option A in the checklist). Cons: moves the metadata row but not the file, which is F-007's, and gives no sign that the file has not moved.
- **Decision:** A. Fields: `documentId`, `fromScope`, `fromSensitivity`, `toScope`, `toSensitivity`, `requestId`, `state` (`held` or `completed`). A Document reply shows `moveStatus: moving` while a `held` row exists and is visible only to users who can see both the old and the new scope (the stricter of the two, as the link rule). F-006 never sets `completed`.
- **Consequences:** the scope-change result and the log entry carry `documentsHeld`. A failed held-move write rolls the whole change back. The residual risk that the file itself stays in the old SharePoint location until F-007 moves it is named in threat-model §5, owner F-007, for the next replanning.
- **Reversal:** revert the merge; in simulated mode the table lives only in the mock's memory.
- **Sources:** spec (`96fd3dc3aafd`); `specs/006-access-model/review/plan-feedback-1.md`; F-005 data model (`867e12f0f8bb`).
