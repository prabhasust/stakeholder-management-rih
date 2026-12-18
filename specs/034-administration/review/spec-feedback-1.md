# spec gate feedback #1

Spec feedback 1 (coordinator agent, acting for the product owner under the overnight delegation of 4 December 2026). This is the written decision for Q1 to Q5 and every finding in reviews/spec-review.md. Revise spec.md so that no [NEEDS CLARIFICATION] marker and no "assumed - pending review" line is left. This is the only spec reject: apply everything below in this round.

Blocking findings:
1. Q1 (FR-035): option A, which carries out the product owner's decision F-008 D-Q4. F-034 adds an "Access report" page that shows F-008's access report for a chosen period, with F-008's export, and an "Access report" navigation item under Care for the SRIH Compliance Reviewer only. Add the draft story to spec.md now. The page reads only through F-008's existing door; it adds no new data and no new export path. The ring-fencing assessment (D14) covers it.
2. The "Commitments" success measure (Story 6 scenario 4, FR-025): one definition, in FS §8.4 states: every commitment in state Open, In progress or Done that is not archived; Cancelled is left out. Use the same words in both places and in the answer key (P3).

Worth fixing, decided:
3. FR-017: cite SIM v1.5 §5.2 `admin.action` as the event. F-006's sender gains this one event type; record it now as a change request on F-006 to be accepted at G3 (it adds audit, it removes nothing).
4. FR-017, FR-003, Admin change log entry: reference and setting values are configuration-class values, not business-record field values (precedent F-006 FR-012). The change log is readable by the SRIH Compliance Reviewer only.
5. Edge case on notification defaults: "applies to every user who has not made their own choice; a user's own choice, including a mute, stands."
6. FR-019: AI suggestions are counted as Accepted, Edited and Rejected, each shown on its own; the "accepted" figure counts Accepted plus Edited, and says so.
7. FR-010: add the setting kind "minutes". Targets that are not a number ("answered with sources; checked as accurate") are fixed text that can be replaced only as a whole.
8. FR-002, Story 1: description and order only where FS §5.2 lists them (order on the Role table only). No new fields on F-005's tables, so no schema change.
9. FR-001, FR-002, FR-004: stakeholder groups get the same parent and cycle rule as topics and categories.
10. Status rating scale: rename, reorder, retire and reinstate only; no new values, because FS §9.2 gives exactly four status tokens.
11. FR-033: the pack's commitment without a due date is a migrated legacy row (FS-MIG), marked as such.
12. FR-025: when M is 0, show "No data for this period" with status "Not measured yet", as FR-026 does.
13. FR-011: cite FS §9.6 beside FS-DQ-05 for Canberra time.
14. FR-027 / FR-033: "who checked" in the pack is an invented seeded user; no name from the baseline reaches a fixture or the answer key.
15. Q2 to Q5: the recommended defaults stand as decided.

Anything else: apply the most restrictive option and record it as an assumption. Then rerun the self-check.
