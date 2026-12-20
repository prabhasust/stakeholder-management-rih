# Privacy and automated-decision assessment (D12) — F-024

**Ready for review.** Drafted by the agent; the **compliance owner decides** (P8). Nothing here is a regulatory
decision.

| Question | Answer | Source |
|---|---|---|
| What personal information is new? | Person links with a role on documents (`srih_link`, existing table, general-personal); the responsible person and the history's `actedBy` (hub users, general-personal). Files may hold views about named stakeholders (briefing notes, talking points, letters) | spec governance flags; data classification table |
| Where is a file's content held? | Only in SharePoint (SYS-004), in the folder of its parent's scope and sensitivity, with the matching sensitivity and retention labels. Never in Dataverse, the backend, a log, a cache or a queue | FR-002, FS-DOC-01, FS D12, Q6 |
| Who can see it? | Only users who may open its folder, by the same F-006 rule as the record; links never widen access; a link may join only records and people of the same scope and sensitivity | FR-009, FR-012, FR-022 |
| Is anything scored, ranked, profiled or decided automatically? | **No.** F-024 shows titles, types, dates, labels, links and history; no score, rank, sentiment or AI | spec governance flags |
| Is opinion recorded in a hub field? | No new opinion field; no column-secured field shown or added. Opinion can only be inside a file, protected as above | data classification table |
| Is AI used? | No AI runs in the hub or a mock. The coding agent writes invented titles, letter text and list values in the generator configuration under WVR-002, logged in the writing audit and screened (E09 check: OI-F024-05) | FR-030 |
| Retention and disposal | The retention label of the parent kind is applied on upload; disposal follows the label in Microsoft 365, outside the hub (F-008 D-Q5 feature). History rows kept at least seven years | FR-003, FR-019, FR-021 |
| Is anything sent outside? | No. No "Email" action (A-08); "Edit in Microsoft 365" opens the file in the client's own SharePoint | FR-016, NFR-INT-13 |
| Regulatory rows (compliance owner decides applicability) | REG-001 (ring fence on new surfaces), REG-002 (files in Australia), REG-003 (files about people), REG-004 (To confirm; nothing profiled here), REG-006 (retention labels), REG-007 (documents as evidence; To confirm), REG-008 (accessibility) | spec governance flags |

**Open for the compliance owner** (OI-F024-02): confirm DC-02 classification of the new columns and tables
(`data-model.md` §§1, 2, 5), that F-024 is not automated decision-making or profiling (REG-003, REG-004), and the
retention mapping's owner with the client's records management (NFR open item N9; P-01).

## Sources used

As `plan.md` "Sources used".
