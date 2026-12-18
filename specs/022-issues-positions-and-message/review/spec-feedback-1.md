# spec gate feedback #1

Spec gate decision for F-022, pass 1 review, coordinator agent under DLG-001, 8 Dec 2026, 01:40. **Not approved yet.** Revise `spec.md` and `clarifications-pending.md` for the items below, then return to this gate. Each decision is the more restrictive choice.

## Blocking findings: decisions
- **B1, status per viewer.** A position that has a current approved version shows **Approved** to everyone who may open it, and filters as Approved. Only a user who may see the open draft also sees a second marker ("Draft v4 in progress" or "v4 in review"). A never-approved position shows its draft status only to those who may see the draft. Remove "only" from the version-move sentence; FR-017's return to Draft stands.
- **B2, who names the approver.** Only the position **owner** may change the named approver, and **never** while a version is In review. A named approver acting on a position in review may only approve or return the submitted version: not rename the approver, retire, change the review date or change links. This narrows F-006's edit right for positions in review; say so, and the plan raises the ADR and change request.
- **B3, freeze.** A version In review MUST NOT be changed by anyone, by any route. An approval applies to exactly the submitted text: record what was submitted (for example its hash) and refuse an approval if it differs. Add a scenario and a test.
- **B4, rights on drafts.**
  - Approver eligibility means role, scope and clearance, whatever the draft-visibility rule says.
  - Edit and submit a draft: the draft's owner and authors only, and only if they also hold the role right. Nobody acts on a draft they may not see.
  - Relationship Owner: **may not create positions** in this feature (they could never edit their own draft). Record **OI-F022-01** for the owner: "should a Relationship Owner create and edit their own position drafts?"
  - Stuck drafts: an S&E Lead may **discard** an open draft version without seeing its text. The version is kept, marked Discarded, hidden from everyone, and the discard is audited. No takeover (it would show hidden text).
  - A user whose edit is blocked by a draft they cannot see is told: "This position has a change in progress. Ask the position owner." Nothing else about the draft is shown.

## Worth fixing (all accepted)
- Author field: required, not optional. F-006's own-draft refusal must bar every author, not only the submitter; say this needs a change to F-006, the records mock copy and `position-version.schema.json`, so the plan raises the ADR and change request.
- Draft privacy on existing routes: generic record reads, record search over version wording, the change feed and the Ask pane. Require it, with a test through the Ask pane. Retiring clears `currentApprovedVersion`, and `source-check.ts` must refuse a position whose status is not Approved.
- Retire: allowed only from a position with a current approved version and **no open version**. A never-approved position cannot be retired; its draft is discarded instead. A retired position is seen by those who could open it before.
- Reclassification: scope and sensitivity may still change through F-006, and versions follow. Title, type and issue of an approved position change only through a new version that is approved.
- Sensitivity badge on the new issue and position pages and cards (FS 9.3, 9.5, NFR-UX-04).
- Read logging: reads of restricted and ring-fenced issues and positions are logged on every new route (FS-ACC-08, F-006 FR-016); refused approvals and tamper attempts are logged.
- Coverage rows: add FS-DQ-01 (named steward; F-031 carries it) and FS-ADM-01 (review periods; F-034).
- Scenarios for FR-009 (no delete) and FR-013 (ineligible approver refused; changing the approver).
- Showcase step 7: seed v4 as a **Draft** so the showcase plays submit then approve.
- Seed counts: keep SYN 9.4 exact (1 position awaiting approval at T). Extra in-review test cases are created by the tests, not seeded.

## Assumed defaults
- Q1, Q3, Q4: accepted. Q2: accepted with B1 and B4. Q5: replaced by the retire rule above. A-04: accepted.
- WVR-PERF-01: owner decision 7 Dec 2026, record pending; long speed runs are deferred.
