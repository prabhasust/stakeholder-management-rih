# Clarifications pending — F-022 Issues, positions and message library

Needs input

Written at the specify stage on 2026-12-08 with no person available (`prompts/clarify-headless.md`). Q1 to Q5 carry a default, applied in `spec.md` and marked **(assumed - pending review)**. These are not a person's decisions; the product owner confirms or changes each at the spec gate.

Each default follows step 3: the most restrictive, cheapest to reverse and closest to the approved baseline. No question met the conditions for leaving a `[NEEDS CLARIFICATION]` marker: no two approved sources conflict, and no default changes a human-owned file, needs a waiver, weakens a control or adds scope.

## Q1 — Who is the "one named approver" of a position?

**Why it matters**: FS-POS-04 says "One named approver approves" and "Only the approver can approve". FS 5.2 gives each position an approver field. FS open item O4 ("Who approves positions") is still open with the client. Who the approver is decides who can make wording official.

| Option | Answer | Implications |
|---|---|---|
| A | Each position names one approver, chosen by a user who may update the position from the hub users who hold SRIH Approver and may open the position. Only that person may approve or return | Matches the approver field and "one named approver"; narrowest set of people who can approve |
| B | One approver per scope (or per position type), held as a setting by the hub administrator | Fewer choices for authors; a settings change moves approval power; close to Release 2 routing (FS-R2-01) |
| C | Any user holding SRIH Approver who may open the position | Simplest; not "one named approver" |

**Recommended default: A.** It is what FS 5.2 and FS-POS-04 describe, and it is the most restrictive.
**If another option is picked**: B needs a setting and an admin screen (F-034); C widens who can approve and changes FR-013, FR-016 and SC-003.

## Q2 — Who may see a position version that is still a draft?

**Why it matters**: BRU-03 says "Drafts are private to their owner". F-006 left BRU-03 to "the features that hold drafts (F-016, F-018, F-022)". The approver must see a version to review it, and S&E leads "read all in scope" (FS 2.2).

| Option | Answer | Implications |
|---|---|---|
| A | A Draft version is seen only by the position's owner and the version's authors; In review also by the named approver. A position never approved is seen only by those people. Everyone else sees approved versions only | Closest to BRU-03; draft wording cannot leak to colleagues |
| B | As A, and S&E leads in scope also see drafts | Lets the team that governs messaging see work in progress; widens who sees unapproved wording |
| C | Drafts visible to everyone who may open the position, labelled "Draft" | Easiest collaboration; does not apply BRU-03 |

**Recommended default: A.** Most restrictive and closest to BRU-03.
**If another option is picked**: B or C change FR-019, Story 4 and SC-006, and the answer key's draft cases.

## Q3 — What does the approver's "update positions in review" right allow?

**Why it matters**: FS 2.2 gives SRIH Approver "Update: positions in review" and "Cannot approve own draft". If the approver can change the wording, the text approved may not be the text submitted, and the approver becomes an author.

| Option | Answer | Implications |
|---|---|---|
| A | The approver records a decision (approve, or return with a comment) and does not change the wording | Text approved is exactly the text submitted; separation of duties is simple to prove |
| B | The approver may change the wording; they then become an author and may not approve that version, so another approver must be named | Uses the full FS 2.2 right; more steps, and a second approver is needed |

**Recommended default: A.** Most restrictive; B can be added later without changing data already saved.
**If another option is picked**: B changes FR-016 and Story 3, and needs a test that an approver who edits cannot approve.

## Q4 — Which statuses does an issue have, and which count as "open"?

**Why it matters**: FS 5.2 gives an issue a status but no values. F-014 (Q2, decided) left "which values count as open" to F-022. Briefs list "current issues" (FS-BRF-02) and the record page may later filter to open issues.

| Option | Answer | Implications |
|---|---|---|
| A | Open and Closed; only Open counts as open | Smallest list; easy to extend later as a setting |
| B | Open, Monitoring, Closed; Open and Monitoring count as open | Matches common practice; adds a value no source names |
| C | A list the hub administrator sets | Flexible; needs F-034 screens and a default anyway |

**Recommended default: A.** Invents the least and is cheapest to extend.
**If another option is picked**: B adds a value to FR-003 and the pack; C adds a setting and moves the list to F-034.

## Q5 — Who may retire a position, and is retirement final?

**Why it matters**: FS-POS-04 ends at Retired but does not say who retires or whether a retired position can come back. A retired position must never be quoted (FS-POS-06).

| Option | Answer | Implications |
|---|---|---|
| A | A user who may update the position retires it in one action, recorded with who and when; retirement is final; wording is reused only through a new position | Simple and safe; nothing retired comes back by mistake |
| B | Retirement needs the named approver's approval | More control; retiring only removes wording from use, so the extra step guards little |
| C | As A, and a retired position may be reactivated by submitting a new version for approval | More flexible; a retired position can come back into use |

**Recommended default: A.** Most restrictive about bringing retired wording back, and cheapest to reverse.
**If another option is picked**: B adds an approval step to FR-021; C changes FR-021 and the answer key's retired case.

assumed=5 open=0
