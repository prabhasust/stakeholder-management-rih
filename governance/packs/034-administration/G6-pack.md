# G6 pack — F-034 Administration (convergence)

**Needs input.** Outcome: `tasks_appended` (Phase 13, T041 to T043).

## Gate check (Observed)
`check_gate.py --feature 034 --gate G4`: G3 STALE for `data-model.md`, `plan.md`, `contracts/admin-answer-key.schema.json`, `contracts/cross-feature-deltas.md`. Each is a file T001 to T006 or T014 told the implementer to update (expected; re-approve at the code gate). G5 PRs merged: not confirmed, no code PR exists yet.

## Classification
| Area | State | Evidence (mode) |
|---|---|---|
| FR-033, FR-034 pack and answer key | met | T014/T015 tests pass (Observed, simulated, per implementation-notes) |
| FR-006, FR-007, FR-022, FR-027 mock rules and records mock | met | T009/T010 tests (simulated; early warning only) |
| FR-019 to FR-022 connector, access rules, request id | met (T011 to T013) | simulated |
| FR-029, FR-031, shell menu (CR-07, CR-16) | partial | AdminArea module built; screens absent |
| FR-001 to FR-005, FR-008 | partial | T001, T015 only; T018 to T026 open |
| FR-009 to FR-013, FR-014 to FR-018, FR-019 to FR-021, FR-023 to FR-028, FR-030, FR-032, FR-035, FR-036 | missing | no admin routes, screens, runbook or e2e files; open in T018 to T040 |
| `commitment.reminders` form | contradicts | F-021 object form vs `[7,1,0]` (T041) |
| F-016 interaction-type tests | contradicts | 503 since RS-26 (T042) |
| Full-suite state | unknown | roughly 80 reds only sampled (T043) |
| Unrequested | none found | |

Counts: 3 contradicts, 3 tasks appended; 23 earlier tasks still open. Constitution: no MUST breach found (Inferred from file scan; not exhaustive).

## Person must run in sandbox (NFR-INT-11)
Reference-table no-delete, create-only weekly activity, access rules, report security, AI behaviour (T005, T040). Mocks give early warning only.

## Open decisions
A-T015-01 (reminders form) and T042 (a or b).

## Sources used
| Path | Version | Hash |
|---|---|---|
| specs/034-administration/tasks.md | current | not hashed |
| specs/034-administration/implementation-notes.md | current | not hashed |
