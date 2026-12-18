# G6 pack — F-021 commitments and obligations — prepared by agent for human review

**Needs input.** Convergence (second round, 2026-12-09) found the feature built in simulated mode with open items.
Phase 12 still holds three open tasks (T111, T113, T114; two need a person's approval to run a command, one needs a
change request). This round appended **Phase 13 (T117 to T120)**. Run `/speckit-implement` for them, then converge again.

## 1. Gate check (Observed)
`check_gate.py --feature 021 --gate G4`: only G3 STALE for `contracts/commitment-bff.openapi.yaml`, which T001 told the
implementer to fix (expected; carried on). Phase 12 also changed `specs/048-local-data-pack-at/contracts/local-pack.schema.json`
under CR-F021-11 (a person re-approves it at the code gate). I could not confirm that all G5 PRs are merged by humans; a person
confirms. `check-prerequisites.sh` is not executable here (permission denied); the three feature files were read directly.

## 2. Classification
**Observed this session:** `tests/contract/local-pack.test.ts` 6 passed; `tests/unit/f009-pack.test.ts` 25 passed;
`tests/system/interaction-store-calls.test.ts` still red (the T111 failure); `tests/integration/commitment-pack.test.ts`
14 of 15 passed, "items 8 and 9" timed out at 5 s (new, T118). Everything else is from `implementation-notes.md`
(**Observed** by the implementer; **Inferred** here). I did not re-run the full suite, e2e, performance or offline runs.

| Area | Class | Evidence | Task |
|---|---|---|---|
| FR-001 to FR-036 (doors, rules, screens, pack) | met (simulated) | notes per task; `tasks.md` Coverage | — |
| FR-035 local pack contract (T110) | met | contract test green, CR-F021-11 | done |
| FR-029 f009 pack (T112) | met | 25 passed; cause was the stale generation log | done |
| P10 test-first (T115), NFR-003 throttled cases (T116) | met | notes, convergence round | done |
| NFR-001 F-016 timeline store-call budgets | partial | 16 against 8, 33 against 14; skipping the read alone leaves the person at 9 against 8 | T111 (open) |
| FR-030 pictures | partial | UI-07 states untaken; 62 shot before last CSS | T113 (open, needs approval) |
| FR-027 secret scan | partial | gitleaks `not run` | T114 (open, needs approval) |
| FR-024 "None recorded" | partial | shows "Hidden"; `it.todo` in `commitment-page.test.ts`; 139 key cases | T117 |
| FR-032 pack test | partial | one test over the 5 s limit alone | T118 |
| FR-001 / S-4 linked people on the form | partial | no people search on the form | T119 |
| NFR-003 start time; NFR-001 board with `role` budget | partial | `start:local` not timed; case not exercised | T120 |
| NFR-001 / SC-008 95th percentile | not run, deferred | WVR-PERF-01 (approved; expiry F-036 G4 or 31 Mar 2027) | T107 hand-off |
| Extra | none unrequested found | edits to F-051, F-016, F-048 files are under CR-F021-03 to -05 and -11 | — |

Environment, not code: `start-command.test.ts` fails with `EADDRINUSE` on port 3000 when something holds it.
Housekeeping for a person: `git restore test-results` before commit (Playwright removed tracked files there).

## 3. What a person must still run in sandbox (mock evidence is early warning only)
TS-05, TS-27, TS-33 against the UST tenant; RS-22 append-only and column security on the history note; store roles for
consulted and informed; the listed reminder read; named users' groups. Commands: `sandbox-handoff.md`.
Access rules, report security and AI behaviour count only from real services (NFR-INT-11). Nothing here ran in a tenant.

## 4. Other
`uat.md` has 10 scenarios (unchanged this round), not run. No injection suspected.

## Sources used
| Path | Version | Hash (12) |
|---|---|---|
| `specs/021-commitments-and-obligations/tasks.md` | with Phases 12 and 13 | not computed |
| `specs/021-commitments-and-obligations/implementation-notes.md` | implement and convergence rounds | not computed |
