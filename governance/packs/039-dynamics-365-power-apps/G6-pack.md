# G6 pack — F-039 Dynamics 365, Power Apps and Power Pages connectors

**Blocked** — started-system evidence cannot be produced until a person writes two human-owned review records.

## Outcome: tasks_appended (Phase 10, T065 and T066)

## Classification (Observed this session, simulated mode)
| Item | Status | Evidence |
|---|---|---|
| Traceability (requirements to tasks and tests) | met | `check_traceability.py --feature 039 --stage implement` PASSED |
| build, lint, type-check | met | all three ran clean |
| CON-20 reply filter, contract tests | met | 22 tests passed in 2 files |
| Started-system behaviour (caller rule, app actions, Dynamics routes, portal job, start, record-cursor) | missing evidence | test files fail to start: "The seed GEN-035 has no review record yet"; 29 tests skipped |
| T062 NFR verification, T063 final checks | partial | unticked, blocked as above |
| Secret scan, residency, graph-scopes, full `npm test` | not run | |
| Extra (unrequested) | none found | |

## Needs a person
1. Write `governance/approvals/004-sign-in-with-entra/directory-review-GEN-035.yaml` and the F-009 record for `GEN-009-R25`.
2. Decide the PAC-14 / PAC-19 conflict, OI-01 and the other open items in `implementation-notes.md`.
3. Run sandbox for access rules, AI behaviour, report security and Microsoft platform limits (NFR-INT-11). No simulated result counts for these.
4. Run `specs/039-dynamics-365-power-apps/uat.md`.
5. Re-approve the stale plan documents at the code gate (F-004 identity contract, architecture §32, CON-19/20/21).

Limit: the assessment was bounded to the scope in the spec, plan and tasks and to the tests named in the implementation notes. It was not a line-by-line code walk of every requirement.

## Sources used
| Path | Version | Hash |
|---|---|---|
| specs/039-dynamics-365-power-apps/tasks.md | G4 approved 2026-12-18, plus Phase 10 | not computed |
| specs/039-dynamics-365-power-apps/implementation-notes.md | working copy | not computed |
