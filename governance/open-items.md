<!-- id: D08 | version: 2.0.0 | owner: product-owner | stage: all | status: draft -->
# Assumptions and open questions log — `governance/open-items.md`
| ID | Type (Assumption / Question / Risk) | Statement | Raised by (agent/person) | Owner | Due | Resolution | Closed at gate |
|---|---|---|---|---|---|---|---|
| OI-F005-IMPL-01 | Question | The F-003 test `answer-key-isolation.test.ts` bans the substrings `roles`, `issues`, `risks`, `commitments` and `decisions` in every seed, but the approved F-005 seed schema and contract require `srih_roles`, `srih_issues`, `srih_risks`, `srih_commitments` and `srih_decisions` in `sys-006.json`. Options and recommendation in `governance/stops/2026-12-01-005-seed-names-vs-isolation-test.md`. A second conflict, `foundation-scan.test.ts` against `userToken` and `$skiptoken`/`$deltatoken`, is in the same note. | agent (F-005 implement) | tech-lead | Before T029 restarts | Open | — |
