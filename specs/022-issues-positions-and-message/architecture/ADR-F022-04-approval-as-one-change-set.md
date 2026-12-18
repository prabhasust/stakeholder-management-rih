# ADR-F022-04 — Approval and every other state change as one store action, against a submission fingerprint

**Status**: Proposed (G3); built in simulated mode (T072), awaiting G5, where a person decides it. **Owner**: architect; security lead (reviews the real-store rule). **Source**: FR-013 to FR-017, FR-020 to FR-022, FR-024, FR-038; Story 3 sc. 3, 10, 15; NFR-003; IT-121; research R-04, R-06; plan gate feedback 1 (B4).

(The file name keeps "change-set" from the first draft; approval is no longer a change set.)

## Context
Approval must fix the number, lock the version, make it current, record who and when and set the review date in one
step that completes or leaves nothing (FR-017), and apply to exactly the content submitted (FR-016). In review and
approved content, and the position's approved facts, must not change by any route or role (FR-020, NFR-SEC-D06), and an
author must not approve (A-04). A rule on a single row write cannot see who may move a status together with the other
row that must move with it, so a direct write could approve, pull back or move a version.

## Decision
**Approval is a store action, and so is every other state change.** `srih_ChangePositionState`, bound to the position
and called as the user, makes only the transitions of `data-model.md` §2.1 and §2.2. For `approve` the store itself
checks that the caller is the named approver and eligible, is not an author, that the version is In review, that
`submissionNumber` is the current one and that the fingerprint recomputed from the stored content equals
`submittedFingerprint` (SHA-256 of the canonical JSON `{wording, title, type, issue}`, stored by `submit`). It then
writes the version, the position and the access-log entry in one transaction. A plain write can never change a status
or an approved fact (RS-21). Plain writes remain for creating a position or version, editing Draft content, the review
date and the owner. The backend decides first (F-006) so the user gets the right reason; the store decides again.
Idempotency-Key replies are kept (F-014's `once`) and given only after a fresh check of sight and role right (P7); the
version's status is not re-tested, or a retried approval would be refused by its own success.

## Options
1. **Store action for every state change (chosen)**: the store holds the whole rule; all or nothing.
2. A change set of two plain writes with column rules (the first draft): each write is judged alone, so the store cannot
   hold "approved only with the pointer, only by the named approver".
3. Action for approval only: submit, return, discard and retire would need the same cross-row checks as plain writes.

## Consequences
A timeout after sending is `outcome_unknown`; the page asks the user to open the position again. Concurrent approve and
return → one 412. The real store needs the plug-in of DEC-F022-05, built only after the security lead's review and
tested in sandbox by a person before any live use; until then the connector refuses these tables and actions outside
simulated mode. Needs CR-F022-02 and CR-F022-03.
