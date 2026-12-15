# Quickstart: validate F-040 in simulated mode

**Ready for review (G3).** A run guide, not an implementation. Detail of each check: `test-strategy.md`; shapes: `data-model.md` and `contracts/`.

## Prerequisites

- Node.js 24.18.0, npm 11.16.0 (`.nvmrc`); `npm ci` done.
- No tenant, no internet needed. Mode `simulated` (the default).
- The spec change (FR-004, FR-009, FR-023, FR-025) approved at G2 (`checklists/spec-changes.md`).

## Steps and expected outcomes

| Step | Command | Expected |
|---|---|---|
| 1. Regenerate the pack and seeds | `npm run generate` then `npm run reconcile` | all 25 seeds at the version in `config/pack.json`; `sys-020.json` holds exactly 18 messages plus 2 fixtures; reconcile clean (T-SEED-01, T-SEED-05) |
| 2. Validate the pack | `npm run validate` | passes |
| 3. Start everything | `npm run start:local` | part `messaging-mock` ready on `https://127.0.0.1:3448` within 5 minutes; no `mock-SYS-020` part (T-MCK-01) |
| 4. Read the mock description | `GET https://127.0.0.1:3448/_srih/description` | versions, rules MSG-01 to MSG-12, left-out list (T-MCK-03) |
| 5. Run the F-040 suites | `npx vitest run tests/unit/con-22 tests/contract/con-22 tests/integration/con-22 tests/security/con-22 tests/unit/messaging-seed` | all pass, offline (T-OFF-01) |
| 6. Fail-closed check | included in step 5 (T-DCF-03) | with the catalogue as it stands every publish and workflow call → `forbidden` (`no_approved_data_class: SYS-020`), mock log empty |
| 7. Fault modes | included in step 5 (T-FLT-01 to T-FLT-05, T-MCK-06) | each of the five modes behaves as `mock-specification.md` |
| 8. Whole-repository checks | `npm run build`, `npm run lint`, `npm run type-check`, `npm test`, `python3 governance/scripts/check_residency.py`, `python3 governance/scripts/check_graph_scopes.py` | all pass |

## Sandbox (a person only)

Not run by the agent. Preconditions: T-SBX-00 in `test-strategy.md`. Then set `CON22_MODE=sandbox` and the sandbox settings (`data-model.md` §8) name a token module in `CON22_PARITY_TOKEN_SOURCE`, and run `npx vitest run tests/contract/con-22-parity.test.ts` (T-SBX-01, T-PAR-01). A run whose output does not state the sandbox target is never sandbox evidence. Until a person records `general` for SYS-020 in the catalogue, publish and workflow calls are still refused in sandbox.
