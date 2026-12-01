# Independent review: pr gate

Pass: 1

Blocking findings: 2

Stale approvals (list, not a finding): `check_gate.py --gate G4` reports **G4 STALE**: `tasks.md` changed after approval. The cause is expected: the converge stage added T132 to T136 (five unticked tasks) and ticked boxes, so it changed more than ticks. The person re-approves G4 at this gate. The G3 documents were not reported stale in this run.

## Blocking
- `mocks/scenario-engine/run-report.ts` (`computeRunResult`, the `probe` constant), against `data-model.md` "Result rule" (RunReport) and FR-024: a passing `probe_result` expectation makes the engine ignore the probe's own `fail` and `incomplete`. The data-model rule has no such exemption, and FR-024 makes a probe `fail` a security result. A scenario that writes `probe_result: fail` can pass while a door was reached, which would turn a ring-fence breach into a green run. `probe-attempt.yaml` expects `pass`, so on the `local` profile the probe reports `fail` and the run is not `pass` (implementation-notes quickstart walk). The two approved sources conflict (data-model against T051 and T089), and the build chose a side in code. T132 says to stop for the product owner, but CR-F043-03 was never drafted: `change-requests.md` ends at CR-F043-02. Fix: draft CR-F043-03 with both texts and the options, and get a person's decision. Then apply T132: a fail-first test in `tests/unit/run-result.test.ts` (it has no test of this exemption today) and a `run-report.ts` change to match. At minimum the exemption must not turn a probe `fail` into a pass.
- `tasks.md` T132 is unticked and marked HIGH, and the implementer's own notes (R-1) record this as unresolved. Approving G5 would leave a decision a person must make undecided. Fix: the decision on CR-F043-03 (above) before approval, or an explicit written acceptance by the approver that T132 is carried forward.

## Worth fixing
- D-1: the settings file is `mocks/simulation-settings/sim-local.json`, but `plan.md`, `data-model.md` and T028 name `mocks/environments/sim-local.json`. The cause is a permission rule that denies `environments/`. Open T133: lift the rule and `git mv`, or raise a change request to rename the path in the documents.
- R-3: `npm run scenario:samples` and `scenario:reference-week` set a simulated "today", while T006 says the scripts are "exactly as in plan". Open T134: record it by change request, and update `quickstart.md` through it.
- Not run (T135): `depcruise`, `gitleaks`, the Spectral lint of the six contract files and `npm ci` for the hand-edited `package-lock.json`. Evidence for NV-06 and T127 is therefore partial. The scan tests pass.
- Fail-first evidence for US2 (T072 to T078), US4 (T103 to T108), US5 (T115 to T117) and T119 is **Inferred**, not Observed (T136). T093 passed before its build task. The notes say two tests were adjusted after their first run (disclosed). The test-first rule is not shown for those groups.
- SC-008 (a business analyst reads three samples) is **not run**; the hand-off table is empty. It is a person's action.
- `.sdd` working tree: `implementation-notes.md`, `tasks.md`, `uat.md`, `G5-pack.md` and `G6-pack.md` are uncommitted; the last commit is `wip(F-043)`. The commit history is not "one task per commit, `T### [FR-###]`", and the notes say nothing was committed. A person should confirm how the commits will be squashed or kept. The "How to read this change" section exists in `implementation-notes.md` and matches the folder layout.
- The `local` profile run reports `probe-attempt` as `fail` where the sample expects `pass`, so the "14 of 14 pass" result holds only on `test-only-target`. This is a consequence of the first blocking finding and should be stated in the report text.
- Items still open for a person in the notes: glossary terms for the retail-side vocabulary (CHK011), S1, and the one-sentence additions to the briefs in `features.yml`.

## Checked and found sound
- **Observed in this review:** `npm test` passed (97 files, 468 tests); `npm run lint`, `npm run type-check` and `npm run build` ran and exited without error.
- **Counted:** 14 sample scenarios (`tests/scenarios/samples`); the reference week asserts 60 events (`reference-week-play.test.ts`); the simulation cast asserts 9 people (`simulation-cast.test.ts`). These match the spec's figures. The 12-event closed list (FR-001, D-08) is in the validator.
- **Human-owned files:** no change by the run to `AGENTS.md`, `CLAUDE.md`, `.github/`, `.claude/settings.json`, `prompts/` or `governance/**` outside the gate packs and approvals for this feature. A CI workflow was written to `pipeline/proposed/` with a hand-off note, as required.
- Environment guard, loopback-only URLs and the refusal of every environment mode other than `simulated` have tests in `environment-guard.test.ts`, `proxy-start.test.ts` and `synthetic-only.test.ts`.
- The control credential is a run-bound mock credential; no real secret or tenant appears in the diff I sampled. No connector is set to `live`.
- Design deviations are disclosed in `implementation-notes.md` with the reason and the way back, rather than hidden.

## Assumed defaults for the approver
| Item | Default | Note |
|---|---|---|
| PD-16 A | The IA-01 matrix does not apply to touchpoints that carry no hub data and are never deployed | Decided at the tasks gate; not re-raised |
| Control token reading | The run-bound mock credential is the "simulation control token" of NFR-007 | Consistent with F-001's scan rule |
| R-2, R-4, R-5 | Expectation outcomes, clock time-backwards rule, rate-limit counting | Proposals; none weakens a control |
