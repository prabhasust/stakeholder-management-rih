# Clarifications pending — F-022 Issues, positions and message library

Needs input

Updated on 2026-12-08 after spec gate feedback #2 (`review/spec-feedback-2.md`, **F2**). F2 and feedback #1 (`review/spec-feedback-1.md`, **F1**) were given by the coordinator agent citing DLG-001. Their decisions are not the product owner's own; the product owner reviews them.

Q5 (in part), Q7 and Q8 carry a default, applied in `spec.md` and marked **(assumed - pending review)**. Each default adds no right beyond what has been decided. No `[NEEDS CLARIFICATION]` marker is left.

## Answered by spec gate feedback

| Question | Answer | Applied in |
|---|---|---|
| Q1 Who is the "one named approver"? (F1) | Option A, narrowed: an eligible SRIH Approver (role, scope, clearance). Only the position owner names or changes them, never while a version is In review | FR-013, FR-016 |
| Q2 Who may see a draft version? (F1) | Option A, with the status each viewer sees, the rights to act on drafts, and discard | FR-014, FR-019, FR-033 to FR-035 |
| Q3 What does the approver's "update positions in review" right allow? (F1) | Option A: approve or return the submitted version, and nothing else | FR-016, FR-020 |
| Q4 Which issue statuses, and which are "open"? (F1) | Option A: Open and Closed; only Open | FR-003 |
| Q5 When may a position be retired? (F1) | Replaced: only with a current approved version and no open version; a never-approved draft is discarded instead | FR-021 |
| Q6 A version In review that nobody can decide (F2) | The position owner returns it to Draft with an audited reason, names an eligible approver and submits again. No discard of a version In review | FR-038, FR-014, FR-034 |

## Q5 (rest) — Who retires a position, and is it final?

**Why it matters**: F1 settles when a position may be retired, not who does it or whether it can come back.

| Option | Answer | Implications |
|---|---|---|
| A | A user who may update the position (not through the approver right); final | Retired wording never returns by mistake |
| B | Retirement needs the named approver | More steps; the approver right is narrowed to approve and return (F1), so this widens it |
| C | As A, and a retired position may come back through a new approved version | Retired wording can return to use |

**Recommended default: A** (applied, assumed - pending review).
**If another option is picked**: FR-021 and the answer key's retired case change.

## Q7 — A stuck Draft of a never-approved position

**Why it matters**: a never-approved position is hidden from everyone but those who may see its draft (F1). An S&E Lead who is not one of them cannot find it, so cannot discard it if its owner and authors leave. (A first version In review whose approver is ineligible is Q6: its owner returns it.)

| Option | Answer | Implications |
|---|---|---|
| A | No route is offered. The Draft stays hidden; it blocks only its own position, and another position can be created | Nothing about hidden drafts is revealed; the record stays for good |
| B | S&E Leads get a list of hidden positions showing owner and date only, each with Discard | Tidier; tells S&E Leads that unseen drafts exist |

**Recommended default: A** (applied, assumed - pending review).
**If another option is picked**: B adds a screen and changes FR-019, FR-034 and SC-006.

## Q8 — Neither the approver nor the owner can act on a version In review

**Why it matters**: only the owner may return a version whose approver is no longer eligible (F2), and the owner cannot be changed while a version is open. If the owner has left, or lost the update right, scope or clearance, the version stays In review. The position then gets no new version and cannot be retired, so any current approved wording stays in use.

| Option | Answer | Implications |
|---|---|---|
| A | No one else may act; it waits until the owner or the approver can act again | No new right; an out-of-date approved position could stay in use |
| B | An S&E Lead in scope may return it to Draft with a reason, only in this case, without seeing its text; they may then discard it | A way out; widens what an S&E Lead may do |

**Recommended default: A** (applied, assumed - pending review), because B adds a right nobody has decided.
**If another option is picked**: FR-038, FR-034, Story 3 sc. 20 and the answer key change.

## Open item recorded for the product owner

**OI-F022-01**: should a Relationship Owner create and edit their own position drafts? Interim (F1): they may not create positions in this feature.

## For the reviewer

One point of F1 is not applied as written: seeding v4 as a Draft conflicts with SYN 12.1 step 7 ("Pricing position v4 in review"). See the Reviewer note in `spec.md`. F2 is applied in full.

assumed=3 open=0
