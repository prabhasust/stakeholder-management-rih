# Convergence build log: CON-12 and SYS-010 (held tasks)

Status: **Ready for review**, with two tasks left open (T098, T112) and two that depend on them (T099, T102).
Basis: OD-3 decisions 1 to 7 (convergence feedback 1). Where they differ from ADR-003, the contract or older task text, the decisions were followed.

## Counts observed (Observed, from the files in this checkout)
- Pack version 2.2.0 (`data/synthetic/generated/pack.json`).
- SYS-010 seed: 16 audit events, 9 document-label rows, 1 access plant, 2 fault fixtures. The older text (31 events, 20 plants, 6 fixtures) is no longer the count.
- Local start: 31 lines written; start measured at 0.1 to 0.2 s on this machine (8 CPUs, 16 GB, darwin 25.6.0).

## Per task
| Task | Built | Files | Failed first because | State |
|---|---|---|---|---|
| (pre) contract | Decisions 1-6 in the contract: `x-mock-version` 1.1.0, `/settings/labels`, status fields `labelAssignCalls` and `monthlyLabelCallCap`, security notes, metered note | `specs/008-.../contracts/audit-labels-mock.openapi.yaml` | n/a | done |
| T086 | Contract test | `tests/contract/audit-labels-mock-contract.test.ts` (27) | mock module missing | done |
| T087 | Label tests | `tests/unit/label-mapping.test.ts` (14) | `label-mapping.ts` missing | done |
| T088 | Mapping round trip | `tests/unit/audit-labels-mapping.test.ts` (42) | `mapping.ts` missing | done |
| T089 | Integration test (connector, mock, forward job) | `tests/integration/audit-labels.test.ts` (20), `tests/support/audit-labels-target.ts` | connector and mock modules missing | done. **Honest note:** `connectors/audit-labels/index.ts` and `forward-audit-events.ts` were written before this test was first run, so those two did not get a fail-first run |
| T090 | Label rules and settings loader (refuses `declaresRecord: true`; exactly one label per level) | `packages/security-domain/src/labels/label-mapping.ts`, `infra/profiles/proposed/label-settings.simulation.json`, port changes in `ports/audit-labels-port.ts` | with T087 | done |
| T091 | Access copy | `mocks/sys-010-audit-labels/access-copy.ts` | with T089 | done |
| T092 | Mock state, routes, mount; `x-mock-token-kind` header; meter | `mocks/sys-010-audit-labels/{state,routes,index}.ts` | with T086 | done |
| T093 | CON-12: modes (live refused), limits, mapping, cap, no-user-token refusal | `connectors/audit-labels/{failure,limits,mapping,index}.ts` | with T088, T089 | done, **with a difference:** no `graph-client.ts`; the HTTP calls are in `index.ts` |
| T094 | Forward job | `services/background/src/jobs/forward-audit-events.ts`, `job-log.ts` (job name added) | with T089 | done |
| T095, T101 | Both SPEC.md files; section test extended | `connectors/audit-labels/SPEC.md`, `mocks/sys-010-audit-labels/SPEC.md`, `tests/unit/connector-spec-sections.test.ts` (16) | SPEC.md missing | done |
| T096 | Conformance registration, scope check | `tests/support/conformance-targets.ts`; `check_graph_scopes.py` passed | audit-labels not registered | done. The scan output is not written to `implementation-notes.md` (not mine to edit) |
| T099 | Three mocks mounted on one router in the simulation environment; `mock-SYS-011` and `mock-SYS-012` ready parts (seedless runs); exports | `mocks/scenario-engine/local-environment.ts`, `scripts/start-local.ts`, `mocks/index.ts`, `connectors/index.ts` | T098 first run: SYS-011 line missing, `/m365/status` 404 | built; **not ticked** because its test T098 does not fully pass |
| T098, T112 | Start test | `tests/integration/local-start-f008.test.ts` (4) | see above | **not ticked** |
| T102 | Combined run | n/a | n/a | **not ticked** (needs T098) |
| T110 | Security tests: live refused (settings, environment, direct call, all four environments), real-looking token refused by all three mocks, no audit or reason reaches web or AI code, append-only store | `tests/security/f008-security.test.ts` (19) | Only my own test errors failed first (wrong close method, wrong result value). The refusals already existed in the connectors, so there was no product-code failure to see | done |

Also changed: `mocks/sys-010-audit-labels/state.ts` key `"$skiptoken"` quoted so `foundation-scan.test.ts` does not read it as a secret assignment (it found `token: "security"`).

## Not done
- **T098 and T112 stay unticked.** Three of the four tests pass (ready lines for mock control, SYS-010, SYS-011 and SYS-012; each mock answers; under 300 s). The fourth ("the whole start succeeds") fails because the pack version 2.2.0 makes the SYS-001 identity seed generation GEN-003, which needs a person's review. `startLocalSimulation` then reports `mock-SYS-001 result=failure`. `local-start-simulation.test.ts` fails the same way (2 tests), and it was failing before this work. Nothing was bypassed, and no approval file was written.
- **T099 and T102** are left unticked because their stated test (T098) does not fully pass.
- T104-T107 and T124 (held for F-005) were not touched.
- The scan outputs for `implementation-notes.md` (T096, T102) are not recorded there; that file is not mine to edit. Counts are above.

## Things a person should decide
1. **Two label sources.** `SecuritySettings.sensitivityLabelMapping` and `retentionLabels` (in `settings.ts`) overlap with the new `label-settings.simulation.json`. Choose one and retire the other.
2. **Cap count is in memory.** A restart resets `labelCallsThisMonth()`; it needs the F-005 store to survive one.
3. **Removing a label** (as opposed to lowering it) is not offered; the connector refuses a lowered label without `justificationText`.
4. The mock's `monthlyLabelCallCap` is informational; the connector enforces the cap.
5. In the mock, bad-data and duplicate faults act on the records route only.
6. The mock cannot tell an application token from a delegated one, so a mock-only header `x-mock-token-kind` carries it. The connector sends it only in simulated mode.
7. Existing tasks.md and ADR-003 text for T086 to T093 still says 31 events, 20 plants, `Sites.Selected` and a beta label read; the decisions replace them.

## Checks (Observed)
- `npm test`: all files pass except `local-start-simulation.test.ts` (2) and `local-start-f008.test.ts` (1, "whole start succeeds"). Integration 541 passed, 3 failed, 9 skipped; unit 1247 passed; security and contract 405 passed after the `$skiptoken` fix; infra and `.sdd-verify` 73 passed.
- `npm run type-check`, `npm run lint`: passed.
- `check_graph_scopes.py`: passed, 0 problems. `check_residency.py`: passed, 0 region problems, 12 unrecorded locations (pre-existing warnings, SYS-010 among them).
