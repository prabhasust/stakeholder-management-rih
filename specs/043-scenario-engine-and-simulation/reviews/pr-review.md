# Independent review: pr gate

Pass: 2

Blocking findings: 0

Stale approvals (list, not a finding): `check_gate.py --gate G4` reports G3 STALE for `plan.md`, `data-model.md`, `quickstart.md`, `contracts/simulation-cast.schema.json` and `contracts/simulation-settings.schema.json`, and G4 STALE for `tasks.md`. These are the documents that pr-feedback-1 decisions 3, 4 and CR-F043-07 told the run to update, and the tasks.md changes beyond ticks. The person re-approves them at this gate. G2 passes (relied on the record). Residency and graph-scope checks pass (Observed).

## Earlier findings
- Blocking 1 (probe exemption in `computeRunResult`): **fixed.** `mocks/scenario-engine/run-report.ts` now uses the probe result directly. The validator refuses `probe_result: fail` (`scenario-validator.ts`). `tests/unit/run-result.test.ts:35` asserts that a probe `fail` gives `fail` and `incomplete` gives `incomplete` even with a passing `probe_result` expectation. `tests/unit/scenario-validator.test.ts:137` covers the refusal. CR-F043-03 records the decision (not accepted).
- Blocking 2 (T132 undecided): **fixed.** Decision 1 closes it, and T132 to T134 are ticked.
- D-1 settings path, R-3 scripts: **fixed** by CR-F043-05 and CR-F043-06. The documents name `mocks/simulation-settings/`; no document other than the T133 task text still names `environments/`.
- T135 and T136: **still open by decision** (pr-feedback-1 decision 5, for a person). Not re-raised.
- SC-008 (a business analyst reads three samples): still a person's action.

## Blocking
None.

## Worth fixing
- `tests/support/contract-shape.ts:8-9` still loads `js-yaml` through `createRequire`, but `js-yaml` is no longer declared in `package.json` (decision 2, CR-F043-04). It resolves today only because eslint depends on it, and the file's own comment says so. If that transitive copy changes, the contract tests fail. The comment says it is from F-012; confirm whether the line is the base branch's (not a run change). Fix: read the file with `mocks/shared/parse-yaml.ts` (the declared `yaml` package), or note the dependency in the ADR-001 change.
- `npx depcruise` and `gitleaks` were not run in this review (the tool permission asked for approval; `gitleaks` is not installed here). T135 stays open for a person; evidence for NFR-INT-10 and T127 remains partial. Spectral was not run.
- `npm ci` printed `allow-scripts` warnings for esbuild and fsevents, but installed; this is not an F-043 issue.
- `.sdd` working tree changes are uncommitted and the history is `wip(F-043)` commits, not one task per commit. A person should confirm how the commits are squashed.

## Checked and found sound
- **Observed in this review:** `npm ci`, `npm run build`, `npm run lint` and `npm run type-check` exited without error. `npm test` passed: 178 files, 851 tests.
- **Counted:** 14 sample scenarios in `tests/scenarios/samples`; the reference-week test plays 60 events and passes; pack version is `2.1.0` in `data/synthetic/config/pack.json` (the minor above F-048's 2.0.0, as decision 1 of CR-F043-07 says). `package.json` declares `yaml` 2.8.0 and no `js-yaml`.
- No unresolved merge conflict states in `git status`.
- The "14 of 14 on the test-only target; the probe attempt does not pass on the local profile" wording is recorded in CR-F043-03.
- Human-owned files: not touched by the run beyond the feature's own packs and approvals.
- Environment guard, loopback-only and synthetic-only tests pass; no connector is set to `live`; no secret seen in the diff sections read.

## Assumed defaults for the approver
| Item | Default | Note |
|---|---|---|
| PD-16 A | The IA-01 matrix does not apply to touchpoints that carry no hub data and are never deployed | Decided at the tasks gate |
| Control token reading | The run-bound mock credential is the "simulation control token" of NFR-007 | Consistent with F-001's scan rule |
| R-2, R-4, R-5 | Expectation outcomes, clock time-backwards rule, rate-limit counting | Proposals; none weakens a control |
