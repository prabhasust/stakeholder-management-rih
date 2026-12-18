# Open items after the plan (F-027)

**Ready for review (G3).** Every item the plan leaves for a person, with the options and the agent's recommendation.
None is marked satisfied. Ids as `plan.md` "Decisions and waivers".

| Id | What is open | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| DEC-F027-07 / OI-01 | Delegated Power BI permissions for CON-10's on-behalf-of token | (a) record `Report.Read.All` and `Dataset.Read.All` **[Confirm]** in the permission register; (b) record only `Dataset.Read.All` if Microsoft's documentation shows it suffices for all three reads | (b) if confirmed (fewer rights), else (a). Simulated mode needs neither | Security lead; architect | Record and approve before the first sandbox run |
| OI-02 | SYS-008 capacity region is a catalogue placeholder | (a) record the region when the simulation tenant's capacity is known; (b) keep sandbox refused | (a); until then (b) holds by code (T-MODE-03) | Architect | Before sandbox |
| DEC-F027-10 | Vendor facts marked **[Confirm]** (paths, row key form, one query per request, row limit, refresh status values, workspace-member bypass of row-level security, export API formats, theme schema) | (a) a person checks each against Microsoft's documentation and records it; (b) a difference becomes contract version 1.1.0 | (a), then (b) for any difference | Architect | Before the first sandbox run |
| DEC-F027-11 | Spectral lint not run; vendor error bodies are `application/json` | (a) a ruleset exception for files carrying `x-copies-interface`; (b) a recorded exception per file | (a): it is the same need F-008, F-019 and F-041 have | Tech lead | G5 |
| OI-F027-01 | SYS-008 `pattern` wording ("reports embedded in the web app") | (a) reword to "bff + connector; the hub draws the views from the rows the viewer gets"; (b) keep and record ADR-F027-01 as a deviation | (a) | Catalogue owner | Next catalogue revision |
| OI-F027-02 | Sensitivity label on export files | (a) marking in the file only (this plan); (b) the client's own labelling tool applies a label when the user saves the file; (c) the hub applies a label through CON-12 before sending (needs the file stored or passed to SYS-010) | (a) now, (b) at client onboarding | Compliance owner | Before G7 |
| OI-F027-03 / DEC-F027-19 | D14 confirmation; whether a ring-fenced scope's General or Sensitive rows are class `restricted` | (a) as the spec: class by sensitivity level, ring-fenced numbers in reports (FS-RPT-04); (b) DC's reading: no ring-fenced row to SYS-008 (no Network or Retail-facing reporting where ring-fenced) | (a): FS-RPT-04 asks that "a ring-fenced user sees only their scope's numbers", which needs the rows | Compliance owner; security lead | Before G7 |
| OI-F027-04 | REG-004 (automated decision-making transparency) | (a) not applicable: no person scored or ranked, no AI; (b) applicable with a notice | (a) | Compliance owner | Before G7 |
| OI-F027-05 | E09 check of `FILTER-014`: now a fixed generator token (plan feedback 2, option (a)); no AI writer, WVR-002 not used | The provision is settled at G3; the E09 check of the pack text stays at G5 | (a) | Coordinator | G5 |
| SCH-07 (G3 carry-in 1; tasks feedback 1, item 1) | `spec.md` FR-043, the "Manifest decision 4 (WVR-002)" row and the governance flag "Adds an AI behaviour, source or agent" still describe the CON-10 opinion marker as agent-written under WVR-002. The plan is stricter: a fixed generator token `OPINION-MARKER-CON10-014`, no AI writer, WVR-002 not used | (a) a person applies the three edits to `spec.md` at the code gate, when the spec is re-approved, and records SCH-07 in `spec-changes.md`; (b) leave the spec as is and record the plan as the governing text | (a). Not done in the build: editing `spec.md` would make G2 stale and stop converge. The plan governs until then (T009, T012) | Coordinator | Code gate (G5) |
| OI-F027-06 | Personal views on the risk and interaction lists | (a) roadmap line: F-016, F-021, F-023 lists compose `ListFilterBar`/`RecordList`; (b) leave | (a) | Product owner | Next replanning |
| OI-F027-07 | Concept 04 (§12.6) not in this checkout | (a) the coordinator merges the base with §12.6 (or confirms F-021 has not added it) before the tasks are approved; (b) proceed with §8 only | (a), else (b) (the dashboards show commitments only as counts) | Coordinator | Before tasks are approved |
| OI-03 | FS-RPT-04 **[Confirm Power BI method]** and FS O13 | (a) the hub-drawn method of ADR-F027-01 is proposed to UST architecture; sandbox proof IT-18, IT-32 and the speed pass | (a) | UST architecture | Before pilot (F-036) |
| OI-04, OI-07, OI-08, OI-09 | As spec | As spec | As spec | As spec | As spec |
| OI-06 | LIC-005 quantity and price | (a) the cost owner states them before sandbox | (a) | Cost owner | Before sandbox |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/027-dashboards-and-role-based/plan.md` | this stage | see `governance/packs/027-dashboards-and-role-based/G3-pack.md` §1 |
| `specs/027-dashboards-and-role-based/spec.md` | changed at plan | see G3-pack §1 |
