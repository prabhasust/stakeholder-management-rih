# Clarifications pending — F-021 Commitments and obligations

**Needs input.** Raised at specify on 8 Dec 2026 with no person available (`prompts/clarify-headless.md`). Each question has a recommended default, applied in `spec.md` and marked `(assumed - pending review)`. Nobody has decided any of them. The reviewer confirms or changes each at G2.

## Q1 — Who sends the commitment reminders?

**Question**: FS-COM-03 says "The hub shall send reminders before the due date". Does F-021 send them in Teams and email, or does it decide which reminders are due and to whom, leaving the scheduled sending to the notifications feature (F-032)?

**Why it matters**: Sending needs the Teams and mail connectors (CON-04, CON-02), a scheduled job and mute settings. F-012's approved spec already names F-032 as the owner of "reminders and notifications" (scope coverage row D18). Two features sending notifications would mean two sets of rules for mute, channels and the 5-minute target (NFR-PERF-08).

| Option | Answer | Implications |
|---|---|---|
| A | F-021 builds the reminder rule, the daily job and delivery in Teams and email | CON-04, CON-02, a send path and mute handling come into F-021; overlaps F-032 and contradicts F-012's split |
| B (default) | F-021 holds the rule and answers "which reminders are due on date D, and to whom"; F-032 runs the daily job, delivers in Teams and email, applies mute settings and proves IT-12 end to end | One owner for notifications; same split F-023 used for escalation (accepted at F-023 spec feedback 1); F-021 is testable alone with a set clock |
| C | F-021 builds the rule and the daily job, and records each reminder as an item for F-032 to deliver | Adds a stored reminder record and a job to F-021; F-032 still needed for delivery |

**Recommended default**: B. It follows F-012's approved split, keeps one owner for notifications, needs no new connector or permission, and is the cheapest to reverse.

## Q2 — Which fields are required?

**Question**: FS-COM-01's acceptance says "All fields required except closure note". Does that mean the fields FS-COM-01 names, or every field of the commitment table in FS 5.2?

**Why it matters**: FS 5.2 also lists description, consulted, informed and source interaction. A commitment made outside a meeting has no source interaction, and many have nobody consulted. The F-005 schema requires neither due date nor status, so the answer drives a schema change request at G3. The pilot measure is that 100% of commitments have an owner and a due date (FS 11).

| Option | Answer | Implications |
|---|---|---|
| A (default) | Required: title, made by, owner, due date, status. May be empty: description, consulted, informed, source interaction, closure note | Meets FS-COM-01 and FS 11; commitments not from a meeting can be saved |
| B | Every FS 5.2 field except closure note is required | No commitment without a source interaction, a consulted and an informed user; blocks quick entry |
| C | Required: title, made by, owner, due date, status and description | One more required field; no baseline source names it |

**Recommended default**: A. It is the reading closest to FS-COM-01's own field list and FS 11, and it does not block commitments made outside a meeting.

## Q3 — Statuses, "Overdue" and "Cancelled"

**Question**: FS 8.4 gives the lifecycle "Open → In progress → Done (closure note required) or Cancelled (reason required)" and says a commitment "past its due date and not Done shows Overdue". The board columns of S8 are Open, In progress, Overdue and Done. The pack stores "overdue" as a status for 3 commitments. Is Overdue a status? Where do Cancelled commitments go? Can a closed commitment be reopened?

**Why it matters**: If Overdue is stored, something must change the status every night and change it back when the date moves; if it is worked out, every view must use the same rule. FS 5.2 has no field for the cancel reason. The board needs a rule for which column each commitment is in.

| Option | Answer | Implications |
|---|---|---|
| A (default) | Statuses: Open, In progress, Done, Cancelled. Overdue is worked out (open and due date before today, Canberra time), never stored. Done needs a closure note; Cancelled needs a reason, kept in the closure note field. Cancelled is on no board column. A user who may update may reopen a closed commitment; the earlier note stays in the history. The 3 pack commitments stored as "overdue" are stored as Open or In progress with the same past due date | One rule for every view; no nightly status job; no new field; matches F-050's board column rule. Changes the stored word on 3 pack items (A-07) |
| B | Overdue is a stored status set by a nightly job | Needs a job, and a rule for moving back when the due date changes; FS 8.4 says "shows", not "becomes" |
| C | As A, but no reopening: Done and Cancelled are final | Simpler; a mistaken Done cannot be undone except by a new commitment, losing the link to history |
| D | As A, with a separate cancel reason field | Needs DC-02 classification, a schema change and an ADR |

**Recommended default**: A. It follows FS 8.4's words, adds no field or job, and keeps F-050's board column rule.

## Q4 — How much of the moved-out work-record family does F-021 take on?

**Question**: The first F-051 spec moved its work-record family (header highlights, related lists, saved-views place, quick-view drawer, pinned groups) and its board view to F-021 (`specs/051-design-system-families-for/review/moved-out.md`), asking the roadmap owner to add them to F-021's brief. The F-021 brief (FS section 6.6) does not mention them, and the hand-off says "None of them has agreed to this scope yet" (open item OI-F051-02). ADR-F051-01 also lists F-021 as registering the Home rows "Due soon", "Needs attention" and "Recent changes".

**Why it matters**: The board is FS-COM-05 and screen S8, so it is in scope either way. The quick-view drawer and inline table editing are not in the baseline; building them adds scope, not building them leaves them with the roadmap owner. "Needs attention" is about stakeholders (FS-PRI-05) and "Recent changes" about the feed (FS-SOC-01).

| Option | Answer | Implications |
|---|---|---|
| A (default) | F-021 builds the board (FS-COM-05, S8) and uses on its own screens the parts its requirements need: header highlights, related-list counts and the pinned "Overdue" and "Due soon" groups. The saved-views menu stays unshown until F-027. The quick-view drawer and inline table editing are not built. On Home, F-021 fills "Due soon", the hero count and the "Check commitments" tile only | Everything FS 6.6 and S8 need; no unrequested scope; drawer and inline edit stay open with the roadmap owner |
| B | As A, plus the quick-view drawer and inline table editing on F-021's screens | Adds two components and their tests; the roadmap entry `features.yml` F-051 design pointer 3 names them for F-021 to F-023, but the baseline does not |
| C | As B, plus the saved-views menu and the "Needs attention" and "Recent changes" Home rows | Takes on FS-RPT-06 (F-027), FS-PRI-05 (F-025) and part of FS-SOC-01 (F-035) |

**Recommended default**: A. It meets the brief and the baseline without adding scope the brief does not have; the reviewer can add B's parts if the roadmap owner wants them here.

## Q5 — Who may be consulted or informed, and what does naming them do?

**Question**: FS-COM-02 says "A commitment shall record who is responsible, consulted and informed" and its acceptance speaks of "consulted and informed users". May a stakeholder (an external person) be named? Must a named user be able to open the commitment? Does naming give access? What does each get?

**Why it matters**: Naming an external person would make the hub a channel to people outside the client (D20, NFR-INT-13). Naming a user who may not open the commitment would either leak it through reminders or give access outside the ring fence (FS-ACC-03, FS-ACC-04). FS-NOT-01 names "Owner; informed users when overdue" and no notification for consulted users.

| Option | Answer | Implications |
|---|---|---|
| A (default) | Only hub users who may open the commitment may be named; anyone else is refused with one message that does not reveal whether the person exists. Naming gives no access. Consulted users get no reminder; informed users get the overdue reminders | No new access path; nothing goes outside; follows FS-NOT-01 as written |
| B | Any hub user may be named; a named user who may not open it is kept but gets nothing, and the person naming them is told a count | Allows naming before access is arranged; the name list reveals a user's link to a record they may not see |
| C | Naming a user gives them read access to the commitment | A new access path outside the scope and sensitivity model; needs the security lead and a change to F-006 |

**Recommended default**: A. It is the most restrictive, adds no access path and sends nothing outside the client. The security lead may want to confirm it.

assumed=5 open=0
