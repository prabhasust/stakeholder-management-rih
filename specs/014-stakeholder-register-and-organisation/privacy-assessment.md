# Privacy and automated-decision assessment (D12) — F-014

**Ready for review** (drafted by the agent; the compliance owner decides). Triggered by the governance flag "Scores,
ranks, profiles or records opinion about a person: Yes" (Roles seen, duplicate matching).

| Question | Answer | Source |
|---|---|---|
| Is opinion recorded or shown? | No. No notes, sentiment, views or relationship comment is added or shown; the assessment section is F-025 | spec "Data and classification"; FS-ACC-05 |
| Is a person scored or ranked? | No score, rank or rating. "Last contact" is a date; Roles seen is a count and a date per role | FR-001, FR-016 |
| Is a person profiled? | Roles seen summarises a named person's work roles on hub records the viewer may open. **Proposal**: this is a factual summary of work activity, not profiling for a decision; the compliance owner decides under REG-004 (To confirm) | FR-016; REG-004 |
| Is any decision made about a person automatically? | No. The duplicate warning suggests; the user decides (A-04). Owner assignment is a person's action | FR-008; FR-012 |
| What personal information is held? | Work details only: name, organisation, position title, branch, work email, work phone (DC-06); internal people from the directory, same fields | FR-007, FR-023 |
| Who sees it? | Users who may open the record (F-006); internal people: every role holder at `general` (G2 decision 1). The raw change history (who changed what, class `security`) is returned by no F-014 door; it is the compliance reviewer's, and that read is designed with F-006 by the feature named under OI-F014-08 (plan feedback 2 item 1). Its earlier and new values are filled only for a separate audit call context never given to a user route, so a user's history read carries none (plan feedback 3; CR-F014-01 part B; TS-44); other users see earlier owners (assignments) and an organisation's latest earlier name (DEC-F014-13; open item OI-F014-08) | FR-002; FR-023; data-classification-privacy-standard v2.4.0 |
| Is anything sent outside the organisation? | No | governance flag |
| Retention | Archive only; no delete (BRU-10); retention rules are F-006/F-008 | FR-022 |
| Test data | Invented people only (cast), screened names, simulation domains, fictional phone range | FR-033 |

**Decisions for the compliance owner**: REG-003 (data about people) and REG-004 (profiling) applicability; whether
Roles seen needs a notice to stakeholders. The agent decides none.
