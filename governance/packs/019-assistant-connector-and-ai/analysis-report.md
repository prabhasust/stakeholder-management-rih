# Analysis report — 019-assistant-connector-and-ai (run 1)

**Ready for review.** Summary of `specs/019-assistant-connector-and-ai/analysis.md` (SHA-256 `ce55848560701b9398f56746a89dccaab3d079f06343a2e8dbaa74c56e16cd1f`), which holds the full findings table, coverage table and metrics. Prepared 2026-12-05 by the analyze agent (role B07). `spec.md`, `plan.md` and `tasks.md` were not changed.

Critical Issues Count: 0

| ID | Severity | Summary | What a person decides or does |
|---|---|---|---|
| H1 | HIGH | G3 condition (2) asks T001 to parse **and lint** the contracts; T001 parses and validates, and lints only if Spectral is installed. P5 stays not passed. | Accept the lint at G5 by the tech lead (DEC-F019-11) as a G4 condition, or make Spectral available before implement. |
| M1 | MEDIUM | Edge case "AI switched off while a question is in flight" (P-03) has no test. | Add a case to T028, or accept the gap. |
| M2 | MEDIUM | Edge case "a UST support administrator asks" (FS-ACC-10) has no test, though the pack holds two such users. | Add a case to T024, or accept coverage through U4 by analogy. |
| M3 | MEDIUM | The start-path "five routes" part of T-START-01 is written after the routes (T035); P10 risk, mitigated by T019, T020, T028 running through `startSystem()` first. | Note at G5; no change needed now. |
| M4 | MEDIUM | G3 note asks the coordinator to review at about half the tasks; no checkpoint says so. | Condition: stop at the Phase 5 checkpoint (after T022). |
| M5 | MEDIUM | `G3.yaml` hashes 11 files; tasks also build from `spec.md`, `test-strategy.md`, the connector and mock specifications, the CRs and ADRs, which only the G3 pack hashes. **Observed**: all unchanged. | List them in the G4 approval record. |
| L1–L7 | LOW | Record field `conditions: []`; "bad data" vs `bad_request` wording; T-ASK-05 detail in T020; T001 may pass at once; web-app hop of the request id is F-028's; NFR-001/003 restate FRs; `[P]` on T016. | None required. |

**Coverage**: 37 of 37 active requirements and 15 of 15 success criteria have tasks; FR-020 is withdrawn and carried by T037. `check_traceability.py --stage tasks` **Observed** PASSED.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/analysis.md` | run 1 | `ce5584856070` |
| `specs/019-assistant-connector-and-ai/tasks.md` | tasks stage | `fbbd32f30563` |
| `specs/019-assistant-connector-and-ai/spec.md` | re-approved at G3 | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/plan.md` | G3-approved | `c208ad21735d` |
