# ADR-F022-04 — Approval as one change set, against a submission fingerprint; locked content refused by the store

**Status**: Proposed (G3). **Owner**: architect. **Source**: FR-015 to FR-017, FR-020, FR-022, FR-024; Story 3 sc. 3, 10, 15; NFR-003; IT-121; research R-04, R-06.

## Context
Approval must fix the number, lock the version, make it current, record who and when and set the review date in one
step that completes or leaves nothing (FR-017), and apply to exactly the content submitted (FR-016). In review and
approved content must not change by any route or role (FR-020, NFR-SEC-D06). F-014 already writes related rows with
`applyChangeSet` (**Observed**; ADR-F014-02).

## Decision
Submit stores `submittedFingerprint` (SHA-256 of the canonical JSON of `{wording, title, type, issue}`) and increments
`submissionNumber`. Approve sends the `submissionNumber` the approver read; the backend re-reads the version as the
approver, recomputes the fingerprint, and refuses (409 `stale_submission` or `content_changed`, logged) on any
difference. Then one change set: version (status, `locked`, `approvedBy`, `approvedOn`, audience emptied) and position
(`currentApprovedVersion`, status, approved title, type, issue, `nextReviewDate`, audience emptied), each with
`If-Match`. The store refuses any change of locked or in-review content (RS-21) and accepts the move to `approved`
only together with the position pointer. Idempotency-Key replies are kept (F-014's `once`) after a fresh decision (P7).

## Options
1. **Change set plus fingerprint (chosen)**: all or nothing; concurrent approve and return → one 412.
2. Two writes: half an approval is possible.
3. Compare `modifiedOn` only: misses a change behind the product's routes that keeps the same time.

## Consequences
A timeout after sending is `outcome_unknown`; the page asks the user to open the position again. Return and the
owner's return are single version writes with `If-Match`. Needs CR-F022-02 and CR-F022-03.
