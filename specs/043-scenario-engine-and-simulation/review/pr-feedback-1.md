# pr gate feedback #1

Code-gate feedback by the product owner, also holding the tech lead, security lead and test lead roles under WVR-001.

The base branch (with F-012 and F-048 merged) has been merged into this branch by a person and is uncommitted in this folder, with conflicts left for you. Do not abort it; the driver commits it with the feature. Resolve it first:
- F-048 rebuilt the synthetic data generator (pack srih-local-pack 2.0.0, Local size, seed routing, plants, name lists). Its design wins. Re-fit this feature's additions (the probe identity, the three probe users, their items, the sample scenario items) onto it. Names come from F-048's name lists, by script. The pack rises to the next minor version above what the pack configuration holds; tests read the version from the configuration.
- Generated files (data/synthetic/generated, seeds, answer-key) are regenerated with the repository's commands, never merged by hand. package-lock.json is regenerated with npm ci after package.json is resolved, never edited by hand.
- Keep every script and dependency of both sides in package.json, every feature's section in docs/architecture/architecture.md, and both sides' behaviour in scripts/start-local.ts.
- Do not delete a test or weaken what it proves. The tests of F-012 and F-048 that pass on the base branch must still pass.

Decisions:
1. Probe result (CR-F043-03 is not accepted). The data-model rule stands with no exemption: a probe result of fail or incomplete always makes the run not pass, whatever an expectation says. A breach is never a green run. Fix computeRunResult and its tests. A scenario may not expect a probe fail; prove the probe's detection in the probe's own tests. Say in the report text that the 14 of 14 result holds on the test-only target and that the probe attempt does not pass on the local profile until the door features build their refusals.
2. One YAML library. Use the declared yaml package (now on the base branch) in place of js-yaml, and remove js-yaml from package.json. Record it as a change to ADR-001.
3. Settings path. The file stays at mocks/simulation-settings/sim-local.json; update plan.md, data-model.md and the tasks by change request to that path.
4. The two scripts that set a simulated today are accepted; update quickstart.md to match.
5. T132 is closed by decision 1. T133 and T134 are closed by decisions 3 and 4. T135 and T136 stay open for a person: the import-rule check, the secret scan and the contract check were not run, and fail-first evidence for the listed groups is inferred.

Run npm ci, npm run build, npm run lint, npm run type-check and npm test; all must pass. Update implementation-notes.md and the G5 pack.
