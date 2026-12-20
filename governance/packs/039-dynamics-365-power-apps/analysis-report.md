Ready for review

# Analysis report — 039-dynamics-365-power-apps

Run 1, 2026-12-18, updated after tasks feedback 1. Prepared by the agent (role B07), read-only for spec and plan; not an independent review. Full report: `specs/039-dynamics-365-power-apps/analysis.md` (SHA-256 `b5845b80b0d1…`).

Critical Issues Count: 0

## Findings and status

| ID | Severity | Location | Status |
|---|---|---|---|
| H1 | HIGH | T001, T003, T036 | **Resolved** (option B). T001 lists `f039-bff.openapi.yaml` as served and the two vendor slices as excluded, with 501 stubs, so `npm test` is green from T001. T003 records the base after that |
| M2 | MEDIUM | T021, T023 | Resolved: run-time "no sensitivity is most restrictive" case |
| M3 | MEDIUM | T032 | Resolved: token expiry on page 2, no later mock call |
| M4 | MEDIUM | T018, T035 | Resolved: zero-visibility user, 200 with an empty list from the answer key |
| M5 | MEDIUM | T035 | PROPOSAL for the approver: a test client stands in for the web app (no screen); recorded under "Hand-offs" |
| M6 | MEDIUM | T044, T047 | Resolved: `bad_request` is the HTTP form of `bad_data`, one table, tested |
| L1 | LOW | T049 | Resolved: `power-app` token on app actions, `web-app` token on Dynamics routes |
| L2 | LOW | T060, T064 | Resolved: SIM §13 hand-off added |
| L5 | LOW | T049, T051, T054, T064 | Resolved: each regression guard names one mutation and is listed for E06 and G5 |
| M1, L4 | MEDIUM, LOW | `spec.md` | Open: a person amends at the next spec revision |
| L3, L6 | LOW | tags; P5 | Accepted; contract lint `not run` (DEC-F039-17) |

## Coverage

- FR-001 to FR-035 and SC-001 to SC-008 (43 requirements) each have tasks. Requirements without tasks: none. 64 tasks; none added or removed.
- All ten spec edge cases now map to a test.
- The 64-task size (usual 40) is a product owner decision held by the coordinator; `tasks.md` lists each story's tasks.
