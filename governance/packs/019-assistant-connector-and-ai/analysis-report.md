# Analysis report — 019-assistant-connector-and-ai (run 1, re-checked after tasks feedback 1)

**Ready for review.** Summary of `specs/019-assistant-connector-and-ai/analysis.md` (SHA-256 `d33feedeab6d532999374e36a25b59977ecbd7a07cc1f2f15c2d7934cb6c5138`), which holds the full findings table, the re-check table after tasks feedback 1 (Decision TF1, 2026-12-05), the coverage table and metrics. Run 1 prepared 2026-12-05 by the analyze agent (role B07); `tasks.md` revised in place under TF1 and the report re-checked against it. `spec.md` and `plan.md` were not changed.

Critical Issues Count: 0

| ID | Severity | Summary | State after TF1 |
|---|---|---|---|
| Review B1 | blocking | `listAiFieldModes` neither built nor tested; T-START-01 checked five routes | Resolved: T029 builds, T028 T-CTL-13 tests, T-START-01 checks six operations |
| Review B2 | blocking | Read rule for the AI controls had no grant or refusal test | Resolved: T028 T-CTL-12 (U1 grant, U5 refusal 403 logged) |
| H1 | HIGH | T001 parses and validates; lints only if Spectral is installed | Decided: written G4 condition, lint due by G5 for the tech lead |
| M1 | MEDIUM | In-flight AI switch edge case had no test | Resolved: T028 T-CTL-11 |
| M2 | MEDIUM | UST support administrator edge case had no test | Resolved: T024 T-PERM-05 (U6) |
| M3 | MEDIUM | Start-path routes part written after the routes | Resolved: first-failing row points to T019, T020, T028 |
| M4 | MEDIUM | No stop for the coordinator's mid-build review | Resolved: STOP after T022 |
| M5 | MEDIUM | Plan-stage files not hashed in an approval record | Decided: the coordinator lists them in the G4 record |
| L1–L7 | LOW | See the analysis report | L2, L3, L5 applied; L1 human-owned; others no action |

**Coverage**: 37 of 37 active requirements and 15 of 15 success criteria have tasks; FR-020 is withdrawn and carried by T037. `check_traceability.py --feature 019 --stage tasks` **Observed** PASSED after the revision. 39 tasks.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/analysis.md` | run 1, re-checked after TF1 | `d33feedeab6d` |
| `specs/019-assistant-connector-and-ai/tasks.md` | revised after TF1 | `951fd7c4cd86` |
| `specs/019-assistant-connector-and-ai/review/tasks-feedback-1.md` | Decision TF1 | `7cb7b98e89b3` |
| `specs/019-assistant-connector-and-ai/spec.md` | re-approved at G3 | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/plan.md` | G3-approved | `c208ad21735d` |
