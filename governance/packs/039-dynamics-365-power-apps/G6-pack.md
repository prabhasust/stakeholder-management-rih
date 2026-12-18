# G6 pack — F-039 Dynamics 365, Power Apps and Power Pages connectors

**Needs input** — the review records now exist and the started-system tests pass. Four earlier-feature tests still fail in the full run, and a person must decide whether they are F-039's to fix.

## Outcome: tasks_appended (Phase 11, T067). Phase 10 is done except T066, which waits on T067.

## Classification (simulated mode only)
| Item | Status | Evidence |
|---|---|---|
| Traceability (requirements to tasks and tests) | met | `check_traceability.py --feature 039 --stage implement` PASSED (Observed in the last implement round, per `implementation-notes.md`) |
| build, lint, type-check, residency, graph-scopes | met | Observed in the last implement round, per `implementation-notes.md` |
| Started-system behaviour (caller rule, app actions, Dynamics routes, portal job, start, record-cursor) | met (simulated) | T065 ticked: 6 files, 45 tests passed (`implementation-notes.md`) |
| T062 NFR verification | met (simulated) | ticked: `vitest run f039` 268 of 268 passed. NFR-INT-11 is a review item; NFR-INT-12 is out of scope |
| T063 final checks, T066 | partial | `npm test` fails: 4 tests in 2 earlier-feature files (below) |
| Secret scan | not run | refused by this session's permissions; a person runs `gitleaks detect --config .gitleaks.toml` |
| Extra (unrequested) | none found | |

Failing tests (Observed this session, run alone): `tests/system/relationship-budgets.test.ts` (3: `listNeedsAttention` 94 store calls against 62, twice; holder register list timed out at 5,259 ms) and `tests/system/document-store-calls.test.ts` (1: role filter 34 against 25). Whether they fail on the base is not shown. The diff review in `implementation-notes.md` found no F-039 change on the records path, so the cause is not found (Inferred).

## What I could not verify
Sandbox evidence for access rules, AI behaviour, report security and Microsoft platform limits (NFR-INT-11). A simulated result is early warning only.

## Needs a person
1. Decide T067: do the two budget files fail on the base? If so, the budgets are another feature's contract. If not, F-039 raised the call counts and the implementer fixes it.
2. Run the secret scan.
3. Decide the PAC-14 / PAC-19 conflict, OI-01 and the other open items in `implementation-notes.md`.
4. Run sandbox for NFR-INT-11 rows (T-SBX-01 to 03).
5. Run `specs/039-dynamics-365-power-apps/uat.md` (UAT-1 to UAT-7, all pending).
6. Re-approve the stale plan documents at the code gate (F-004 identity contract, architecture §32, CON-19/20/21; `tasks.md` is also stale after the appended phase).
7. Restore the run noise `test-results/interaction-store-calls.json` and `test-results/register-duplicate-timing.json` if unwanted.

Limit: the assessment was bounded to the scope in the spec, plan and tasks and to the tests named in the implementation notes. It was not a line-by-line code walk of every requirement.

## Sources used
| Path | Version | Hash |
|---|---|---|
| specs/039-dynamics-365-power-apps/tasks.md | G4 approved 2026-12-18, plus Phases 10 and 11 | not computed |
| specs/039-dynamics-365-power-apps/implementation-notes.md | working copy | not computed |
