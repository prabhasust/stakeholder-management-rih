# Independent review: spec gate

Pass: 1

Blocking findings: 0

Reviewed: `spec.md` (hash `9c3694f2d906`, matches the G2 pack), `clarifications-pending.md`, `checklists/requirements.md`, against E01 and `prompts/author-self-check.md` (specify and clarify). G1 checked: `check_gate.py --gate G1` passed (WVR-001 noted). I did not run the G2 check.

## Blocking
- None.

## Worth fixing
- `spec.md` Story 8, Independent Test (line 195) and scenario 1 (line 199): both say "every case of FR-031". FR-031 is the Home card requirement; the pack cases are FR-032. A tester following the text would look in the wrong requirement. Fix: change both to FR-032.
- `spec.md` FR-015 and the Data table (line 473): a reminder for a restricted commitment (for example `COM-RESTRICTED`, Ministerial – restricted) carries its title, and F-032 will send that title through Teams and email. FR-015 only checks that the recipient may open the commitment. It does not say whether a restricted commitment's title may leave the hub in a reminder, or whether those reminders must hold the reference only. The data table also lists reminder recipients as general-personal while SYS-003 takes class `general` only. No scenario or pack case covers either point. Fix: state a rule for restricted commitments (title omitted, or sent as normal), have the security lead confirm it at G2 with Q5, and add a pack case if the rule differs by sensitivity.
- Q1 hand-off: `features.yml` describes F-032 as "FS section 6.17, with the Teams connector CON-04" and it depends only on F-017. It does not name commitment reminders, CON-02 mail, or a dependency on F-021. The spec's deferral of the FS-COM-03 "shall send" to F-032 therefore rests on a backlog entry that does not yet say it takes this over. The spec records the split in Scope coverage, so this is not blocking. Fix: ask the roadmap owner at G2 to add the hand-off and the dependency to F-032, or record it in the G2 approval.
- Story 5 sc. 3 and FR-019: FS-COM-05 says "card board by status" and FS S8 lists four columns. Cancelled commitments are on no column, so a user sees them only in the table with closed commitments included. This follows from Q3 and S8 and the spec says it plainly. Fix: the approver confirms it is intended.
- Story 7 sc. 1 and FR-031: the hero count covers only the current Monday-to-Sunday week. A commitment that went overdue in an earlier week is in the "Due soon" card but not in the count. This is consistent with SYN 9.4 and is labelled a Proposal (P-05). Fix: the approver confirms P-05.
- FR-032 item 12 and FR-033: the refusal inputs and schedule configurations are not counted, unlike items 1 to 10, which total 62. SC-009 says "in the counts stated". Fix: give the count for item 12, or say the plan fixes it.

## Checked and found sound
- Hashes of `spec.md`, `clarifications-pending.md` and `requirements.md` match the G2 pack. `spec.md` has 36 FRs, 3 NFRs and 11 SCs, as the pack says, and 0 `[NEEDS CLARIFICATION]` markers. `clarifications-pending.md` ends `assumed=5 open=0`.
- FR-032 case counts add to the stated 62 (10+6+3+1+1+6+5+2+2+26). T = 2026-12-01 is a Tuesday, so "2 before T and 4 from T on, in the week holding T" can be built (2 on Monday 30 Nov).
- FS-COM-01 to 05, FS 5.4, FS 8.4, FS S8 and FS-NOT-01 are cited correctly. The reminder offsets (7, 1, 0, then weekly), the 7-day due-soon window, 200 characters, 95% at 3 s and 5 s, and the page of 25 are restated in the requirements that use them.
- Q1 to Q5 each have options and a recommended default, are marked `(assumed - pending review)`, and none contradicts an approved source, weakens a control or adds scope. They are listed below for the approver.
- Scope coverage: every baseline id cited has a row with a covering requirement or a named carrying feature.
- No technology choices in the requirements. SYS-006/CON-08, SYS-003 and SYS-002 are named by catalogue id. Every governance flag is answered, each "Yes" names its assessment, and no flag decides whether a legal obligation applies.
- Nothing brings in customer CRM or media tools, or lets the system send outside the organisation. Consulted and informed must be hub users, and delivery is F-032, to hub users only.
- The refusal message for a name that is not a hub user is the same as for one who may not open the commitment, so it does not reveal whether a person exists (FR-006).
- The run did not change `.specify/feature.json` or any human-owned file I checked.
- A-03 (FS-COM-02's "6.16" read as 6.17) is correct against the functional spec. Assumptions and proposals carry an owner and a gate.

## Assumed defaults for the approver

| Q | Default applied (assumed - pending review) |
|---|---|
| Q1 | This feature answers which reminders are due; F-032 sends them |
| Q2 | Required: title, made by, owner, due date, status. Optional: description, consulted, informed, source interaction, closure note |
| Q3 | Statuses Open, In progress, Done, Cancelled. Overdue is worked out, never stored. Cancel reason kept in the closure note. Reopening allowed. The 3 stored "overdue" pack items become Open or In progress |
| Q4 | Builds the board and the page and list parts it needs. No quick-view drawer, inline editing or saved-views menu. Home: "Due soon", the count and the tile only |
| Q5 | Consulted and informed must be hub users who may open the commitment. Naming gives no access. Consulted users get no reminder |
