# UAT scenarios — F-022 Issues, positions and message library (DRAFT, D09)

**Needs input.** People run these in sandbox once US1 to US5 are built. Nothing here was run. Source: spec.md user stories (US1 to US5, US6 pack); expected values come from `data/synthetic/answer-key/message-library-answer-key.json`.

| # | Story | Scenario | Pass when |
|---|-------|----------|-----------|
| UAT-1 | US1 | Record an issue from an interaction, link two people with roles, set a state of play | Issue page shows the links and state; hidden people are absent and not counted |
| UAT-2 | US2 | Search the library as a user who may and a user who may not open a position | Only approved wording shows with the lock mark; hidden items are not counted |
| UAT-3 | US3 | Author submits a position; the named approver approves; the author tries to approve | Approval works for the approver only; the author is refused |
| UAT-4 | US3 | Approver returns a version with a reason | Position returns to draft with the reason shown |
| UAT-5 | US5 | Open an overdue and a retired position | Overdue flag shows; retired is not offered for use |
| UAT-6 | US4 | Author saves a draft; an outside user searches, reads, exports and asks the assistant | Draft is invisible by every route |
| UAT-7 | Tamper | Direct write that changes a status in the real store | Write refused and one refused-entry in the access log |
