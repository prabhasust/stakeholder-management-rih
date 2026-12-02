# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Relied on (Observed this session): `check_gate.py --feature 004 --gate G3` reports only `plan.md` and `quickstart.md` as STALE. That is expected: tasks feedback #1 changed both, and the person re-approves them with G4 (AGENTS.md). Nothing else is stale. `check_traceability.py --feature 004 --stage tasks` → TRACEABILITY PASSED (53 of 53 requirements covered, no task without a trace ID). `check_graph_scopes.py` → PASSED, 0 problems. Hashes in `tasks.md` "Sources used", `analysis.md` and the G4 pack match the current files (spec, plan, tasks, quickstart, traceability, analysis: all matched at 12 characters). Reviewed against E05 and the tasks items of `prompts/author-self-check.md`.

First item, files changed since G3 approval: `plan.md` (decisions table now records DG-03, 05, 06, 07, 10, 12, 13, 14, 25; "Commands" gains `--profile` and `--identity-seed`; "New packages" gains three packages; new "Changes to the G3-approved plan") and `quickstart.md` (step 5 options). The person re-approves both with G4.

## Earlier findings (pass 1)
- Blocking 1, T010 against the contract: **fixed**. T010 now limits the 401, 403, 429 and `X-Request-Id` check to `/api/*` and expects `security: []` on `/health/*`.
- Blocking 2, T009 before T007: **fixed**. T009 is the first task in Phase 1, and "Dependencies" and "Implementation strategy" say so. The register on this branch lists `access_as_user` and `Directory.Read.All` as approved (Observed).
- Blocking 3, T055 `--identity-seed` bypass: **fixed**. It is accepted only when a test harness sets it, T054 has a test that fails if the refusal is removed, and both options are in plan "Commands", quickstart and "Changes to the G3-approved plan". See the advisory note below.
- Blocking 4, open decisions DG-03, 05, 06, 10, 12, 13, 14, 25: **fixed**. Each is recorded in plan.md as decided on 2026-12-01 with an owner. DG-08, DG-11 and DG-15 stay Open with a gate and are not build blockers.
- Worth fixing, H1, H2, H4 prerequisites: **fixed or settled by decision**. H1 is done on the base branch. H2 uses the fixture profile until the pilot. H4 is the T140/T141 derivation script, with T104 waiting for F-048.
- Worth fixing, three type and test packages (T001): **fixed**. T001 installs eighteen packages, and they are listed in plan.
- Worth fixing, H table numbers (T104, T125): **fixed**.
- Worth fixing, HTTPS and TLS 1.2 on the Vite server (T044, T070): **fixed**.
- Worth fixing, `live` case in the `decideAuthOutcome` test (T036): **fixed**.
- Worth fixing, pack version in T008: **fixed**. It is read from `pack.json`.
- Worth fixing, T113 count from the answer key: **fixed**.
- Worth fixing, T137 carry-overs: **fixed**. Both items are present.
- Worth fixing, T038 multi-factor assertion, threat citations in T066 and T107, reviewer message list in T138: **fixed**.
- Worth fixing, analysis counts: **fixed**. `analysis.md` has one critical count (0), in the header and in the Metrics, and it is identical to `analysis-report.md` in the pack.

## What the fixes changed
Nothing broken found. The T140/T141 numbering sits after T139 but is placed in Phase 8, and "Dependencies" and "Parallel execution" use the same order. The H table, T104, "Coverage" (FR-024 and FR-033 list T140, T141) and the "Required task types" table agree.

## Blocking
None.

## Worth fixing
- T055 (advisory): "an environment variable that only files under `tests/` set" cannot be enforced by the process itself. T054 tests that an ordinary `start:local` call is refused, which is the control that matters. Name the variable in T055 so the T054 test and T112's "no caller turns the check off" test check the same thing.
- T104 and T125 stops depend on F-048 being merged and on a person recording H5. The approver should accept those stops knowingly. The tasks are written to stop safely at each.

## Assumed defaults for the approver (approving G4 confirms them)
| Item | Default | Source |
|---|---|---|
| DG-05 | CON-01 rate limit is a profile setting; tests use a placeholder, the real value is set before sandbox | tasks feedback #1 |
| DG-07 | Names derived from F-048's name lists by script | tasks feedback #1 |
| H2 | `start:local` uses the fixture profile until a person places the UST profile | tasks feedback #1 |

These are decisions by the product owner, not assumptions.

## Checked and found sound
- Every behaviour task has a failing-test task before it, and each test task states what a caller observes (spot-checked T036–T044, T054, T081–T083, T088–T097, T105–T115, T140).
- Refusal as well as grant is tested for access: T038, T095, T114, T115. CON-01 has contract, mode, data-class, service-token, five-fault-type and request-identifier tests (T088–T094). Sandbox-only checks are listed for a person (H8, T131).
- Test data is synthetic: simulation domains, placeholder names, a fixture seed outside `data/synthetic/seeds/`.
- No task writes a human-owned file: the CI additions go to `pipeline/proposed/` (T130), and `environments/` and the register are human prerequisites. `docs/architecture/architecture.md` (T133) is not human-owned.
- Task numbers in "Dependencies" and "Parallel execution" exist and match their phases.
- I did not run the gate check for G4, the gate under review.
