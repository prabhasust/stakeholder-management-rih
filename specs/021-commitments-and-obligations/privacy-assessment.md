# Privacy and automated-decision assessment (D12) — F-021

**Ready for review.** Drafted by the agent; the compliance owner decides (GTE-PRV-01). The spec's governance flag
"scores, ranks, profiles or records opinion about a person" is **No**. This assessment checks that answer. The flag
"adds an AI behaviour" is **Yes**, but only for the coding agent's pack text (WVR-002).

| ID | Question | Finding | Decision needed |
|---|---|---|---|
| P-01 | What personal data does the feature add or use? | All of it is hub users' ids and display names, class `general-personal`, in their work role only (DC-02): **Source** FS 5.2, FS-COM-02; data-model §1.<br>- `responsiblePerson` (owner, existing)<br>- consulted and informed (existing relationships to the user's internal person record)<br>- `closedBy` (new)<br>- `commitment-history.actedBy` (new)<br>- history `fromValue` and `toValue` for owner changes<br>- reminder recipients (hub user ids only, class general by G2 condition 1)<br>Links to people are existing F-005 data, synthetic only in this build. | None |
| P-02 | Purpose and minimisation | Each item is needed by a requirement: the owner (FR-005); consulted and informed (FR-006); who closed it (FR-008); the history (FR-009, FR-029); recipients (FR-014, FR-015). A reminder carries the least data: reference, link and recipient ids. Kind, days, title and due date are added only for a `general` commitment, and description, notes, people or stakeholder names never (FR-015; G2 condition 1). | None |
| P-03 | Does anything score, rank or profile a person? | **Inferred: no.** "Overdue" and "due soon" are facts about a commitment's due date, not about its owner. The owner filter lists commitments and gives no count, ranking or measure per person. Home shows the user only their own count. The history records changes to the commitment, not judgements. No automated decision is made about anyone: a reminder only tells the owner and the informed users. Accountability views (F-026) and dashboards (F-027) are other features' surfaces and must be assessed there. | Compliance owner confirms "not profiling" (REG-003, REG-004 rows, To confirm): **OI-F021-05**, before G5 |
| P-04 | Opinion about a person? | No opinion field is added or shown. Description, closure note and the cancel reason are free text of class `sensitive` about the work. The dialog asks "what was done" or "why it is cancelled". The history closure note is masked whenever the description is hidden from the viewer. | Security lead: sandbox column security on the history note (OI-F021-06) |
| P-05 | Who sees it? | Users who may open the commitment (F-006). Consulted and informed names are shown only to such users, and only names the viewer may see. Naming someone gives them no access. No door returns the reminder answer to a user. | None |
| P-06 | Does anything leave the organisation? | No. F-021 sends nothing (P19). F-032 delivers reminders to hub users only, and consulted and informed users must be hub users (FR-006). | None |
| P-07 | Retention | The change history is kept for at least 7 years (F-006, F-008). History rows and closure notes are business records that are never deleted (RS-22; BRU-10). | Compliance owner notes REG-007 (commitment history and closure notes as evidence, To confirm): **OI-F021-05** |
| P-08 | A person who loses access, or leaves | They stop being a reminder recipient and stop being shown to viewers who may not see them. Their name stays in the history (FS-ACC-09; Story 2 sc. 6). Reassignment is F-031 (NFR-DAT-09). | None |
| P-09 | AI | No AI runs in the hub or a mock. The coding agent writes invented commitment titles, descriptions, closure notes and reasons into `data/synthetic/config/commitment-plan.json` under WVR-002. This text is recorded in the writing audit and screened (decision 5; FR-036). | E09 check: the plan's provision at G3, the text itself at G5 (**OI-F021-08**) |

**Proposal**: no further privacy control is needed beyond those above. The compliance owner decides.

## Sources used

As `plan.md` "Sources used".
