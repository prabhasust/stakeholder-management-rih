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
| Who sees it? | Users who may open the record (F-006); internal people: every role holder at `general` (G2 decision 1) | FR-002; FR-023 |
| Is anything sent outside the organisation? | No | governance flag |
| Retention | Archive only; no delete (BRU-10); retention rules are F-006/F-008 | FR-022 |
| Test data | Invented people only (cast), screened names, simulation domains, fictional phone range | FR-033 |

**Decisions for the compliance owner**: REG-003 (data about people) and REG-004 (profiling) applicability; whether
Roles seen needs a notice to stakeholders. The agent decides none.
