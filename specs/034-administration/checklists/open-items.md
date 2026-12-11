# Open items at the plan gate: Administration (F-034)

**Needs input.** Nothing here is claimed as met. `requirements.md` (the spec checklist) has every item ticked.

| Item | Question | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| DEC-F034-07 | How long are weekly usage marks and manual results kept? | A: until the pilot review, then delete marks; keep results. B: a fixed period in months for both. C: keep until the compliance owner says | **A**: the smallest period that still serves the pilot review | Compliance owner | Before any sandbox run; G7 at the latest |
| DEC-F034-14 | Which feature carries the AI spend cap (NFR-AI-09, IT-76)? | A: a new feature after F-019. B: add it to F-034 (a spec change at G2) | **A**: F-034's approved spec does not include it | Product owner, cost owner | Next replanning |
| DEC-F034-15 | Which feature builds the AI controls screens (the switch and the field modes)? | A: F-019 follow-up that registers the `ai-controls` admin section. B: add to F-034 (a spec change) | **A**: the registry and the link are ready for it | Product owner | Next replanning |
| R-34-01 | A small whole-hub count can hint that a restricted record exists. Accept? | A: accept. B: show small counts as "fewer than N" (a spec change) | **A**: no record, person or content is revealed | Compliance owner | G3 |
| R-34-02 | "N of M" in a tiny pilot can let the administrator guess who was inactive. Accept? | A: accept, and tell pilot users (privacy assessment §4). B: hide N below a pilot size | **A** | Compliance owner | G3 |
| DEC-F034-16 | WVR-PERF-01 has no record under `governance/decisions/` | A: the owner records it. B: run the 95% test in F-034 | **A**: it is already the owner's decision of 7 Dec 2026 | Product owner | G5 |
| DEC-F034-20 | The contract lint has not run | A: a person runs the command in `plan.md` "Commands" before approving. B: accept it at G5 with CI | **A**: plan feedback 1 asked for it before return | Tech lead | G3 |
