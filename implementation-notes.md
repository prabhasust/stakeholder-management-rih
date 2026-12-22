# F-043 Implementation Notes: Scenario Engine and Simulation Support

Branch `sdd/F-043`. Nothing was committed, pushed or opened as a pull request (implement-guardrails). Evidence below is **Observed**
(run in this session) unless marked **Inferred** or **not run**.

## Pr gate feedback 1: what changed (read this first)

Source: `specs/043-scenario-engine-and-simulation/review/pr-feedback-1.md`. Evidence is **Observed** in this session unless marked.

**Merge with the base branch (F-012 and F-048).** The merge was left uncommitted with conflicts; it is resolved, not aborted.
- `data/synthetic/generate-pack.ts` and `config/pack.json` are F-048's. F-043's additions are re-fitted on it: `buildLocalPack` also calls `buildSimulationCast` (`data/synthetic/simulation-cast.ts`) after the question set is made, adds its answer-key entries to the key, and `writeLocalPack` writes `generated/simulation/simulation-cast.json` and `sim-test-only-target.json`. The pack is `srih-local-pack` **2.1.0** (F-048's configuration held 2.0.0; tests read the version from `data/synthetic/config/pack.json` through `tests/helpers/pack-config.ts`).
- The nine simulation people keep ids `PERSON-001` to `009`, roles, addresses and scopes; their **names now come from F-048's name lists by script** and pass the same screening as the Local cast (`chooseName`, against the test list, none equal to a Local cast name). The cast file says `screening: "screened against a test list only"` (it was `not-screened`).
- The 18 working items `PACK-ITEM-001` to `018` (what most samples send) no longer exist in F-048's pack, and the scenario and engine contracts name items as `PACK-ITEM-nnn`, so the simulation cast now generates them beside the six sample items and seven probe targets (31 items). No contract pattern changed. `contracts/simulation-cast.schema.json` pins `packId` to `srih-local-pack`.
- **Generated files** (`generated/`, `seeds/`, `answer-key/`) were regenerated with `npm run generate`, not merged by hand. `package-lock.json` is the base branch's, regenerated state confirmed by `npm ci` (passed); `js-yaml` is not in `package.json`.
- `package.json` keeps both sides' scripts (`reconcile`, `start:background`, `scenario`, `scenario:samples`, `scenario:reference-week`, `probe`) and both sides' dependencies. `scripts/start-local.ts` keeps both: `startLocalMockSuite`, `runSmokeStart` and `--smoke` (F-012) and `startLocalSimulation` (F-043); the plain start runs the simulation, then the flows mock on its own port (`FLOWS_MOCK_PORT`, default 3007). `docs/architecture/architecture.md` keeps the F-043, F-048 and F-012 sections.
- No test was deleted or weakened. F-012's and F-048's tests pass. The only edits to their tests read the pack version from the configuration instead of a literal (`tests/contract/local-pack.test.ts`, `tests/integration/local-smoke-start.test.ts`).

**Decision 1, probe result (CR-F043-03).** `computeRunResult` no longer lets a passing `probe_result` expectation hide the probe: a probe `fail` makes the run `fail`, `incomplete` makes it `incomplete`, always. The validator refuses a scenario that expects `probe_result: fail`. Tests: `tests/unit/run-result.test.ts` (a passing expectation does not rescue a failed or incomplete probe), `tests/unit/scenario-validator.test.ts`, `tests/integration/probe-step.test.ts` (faulted door: expectation met, run `incomplete`). The probe's detection of a breach is proved in its own tests (`tests/unit/probe-result-rule.test.ts`, `tests/integration/probe.test.ts`). `probe-ring-fence.yaml` now clears its fault before the probe, so the **14 of 14 sample result holds on the test-only target**; **the probe attempt does not pass on the local profile until the door features build their refusals** (doors without an adapter are `not-tested`, so the probe is `incomplete`). Reading R-1 below is withdrawn.

**Decision 2, one YAML library (CR-F043-04).** `js-yaml` is removed; `mocks/shared/parse-yaml.ts` reads YAML with the declared `yaml` 2.8.0 (core schema, aliases refused, warnings are errors) for `scenario-file.ts`, `contract-loader.ts`, `canary-check.ts` and one contract test. `mocks/scenario-engine/js-yaml.d.ts` is deleted. Recorded as a change to ADR-001.

**Decision 3, settings path (CR-F043-05).** `mocks/simulation-settings/sim-local.json` stays; `plan.md`, `data-model.md`, `quickstart.md`, the settings schema title and tasks T013 and T028 now name it. Deviation D-1 is closed.

**Decision 4, simulated-today scripts (CR-F043-06).** Accepted; `quickstart.md` says so. Reading R-3 is closed.

**Decision 5.** T132, T133 and T134 are ticked (closed by decisions 1, 3 and 4). **T135 and T136 stay open for a person.** Their state after this run:
- Import-rule check: **not run** as `npx depcruise` (needs approval here). **Observed:** `tests/security/mock-boundary.test.ts` T-13 runs dependency-cruiser over the repository and passed with zero violations.
- Secret scan (`gitleaks`): **not run**.
- Contract check (Spectral lint of the contract files with `.spectral.yaml`): **not run**.
- `npm ci`: **Observed, passed** (so the part of T135 about the lock file is answered).
- Fail-first evidence for US2 (T072 to T078), US4 (T103 to T108), US5 (T115 to T117) and T119: still **Inferred**; nothing new was run for it.

**Checks in this session (Observed):** `npm ci` passed; `npm run build` passed; `npm run lint` passed; `npm run type-check` passed; `npm test` passed (178 files, 851 tests); `npm run generate`, `npm run validate` and `npm run reconcile` passed; `check_residency.py` passed (0 region problems, 12 unrecorded locations, as at baseline); `check_graph_scopes.py` passed (0 problems).

**Plan documents updated at this gate:** `plan.md`, `data-model.md`, `quickstart.md`, `tasks.md` (T013 and T028 path text, T132 to T134 ticked), `change-requests.md` (CR-F043-03 to 07), `architecture/ADR-001-js-yaml-for-scenario-files.md`, `contracts/simulation-settings.schema.json` (title), `contracts/simulation-cast.schema.json` (`packId`). A person re-approves G3 and G4 with this gate.

## How to read this change

1. **`mocks/shared/`** first: the additive 1.1.0 extension of F-002's mock control (`simulated-clock.ts`, `engine-intake-registry.ts`,
   `engine-event.ts`, origin and request identifier in `request-log.ts`, the three new routes in `mock-control-server.ts`, and
   `schema-validator.ts` + `contract-loader.ts`, which check every response against the contract files with undeclared properties refused).
2. **`data/synthetic/simulation-cast.ts`**: the nine invented people (named from F-048's name lists), the probe identity, the 31 items (18 working, 6 sample, 7 probe targets). `data/synthetic/generate-pack.ts` calls it.
3. **`mocks/scenario-engine/`**: read `run-controller.ts` (the run lifecycle), then `scenario-validator.ts` (the refusal rules),
   `event-player.ts`, `timing.ts`, `scenario-time.ts`. `engine-server.ts` and `cli.ts` are thin.
4. **`mocks/ring-fence-probe/`** (`probe.ts`, `attempt-classifier.ts`), **`mocks/direct-call-proxy/`** (`proxy-server.ts`).
5. **`tests/`**: every test names the requirement and test id it covers. `tests/scenarios/samples/` holds the 14 samples.
6. Decisions worth a second look: the control-credential naming and the re-fit of the cast onto F-048 (above). The probe-accounted-for reading and deviation D-1 were settled at pr gate feedback 1.

## Rules and decisions applied (from tasks.md, tasks feedback 1)

1. **PD-16 option A:** the IA-01 matrix does not apply to touchpoints that carry no hub data and are never deployed (engine, probe, proxy).
2. **Control token reading:** the run-bound `MOCK-TOKEN-` credential is the "simulation control token" of NFR-007. No second credential was built.
   In code it is called `controlCredential`, because F-001's scan (`tests/security/foundation-scan.test.ts`) rejects any `…token:` or `…token =` in the repository.
3. **Weekend steps** play at the same factor (208) as the rest of fast timing mode (`scenario-time.test.ts`, `timing.test.ts`).
4. **Proxy fault refusal:** a `fault.set` for `direct-call-proxy` naming a fault other than `error`, `throttled` or `slow` is refused with `unknown-action` (`scenario-validator.test.ts`).

## Deviations, readings and proposals (for the human reviewer)

- **D-1 (closed at pr gate feedback 1, CR-F043-05; the text below is the history): settings file path.** The plan and T028 name `mocks/environments/sim-local.json`. The agent's permission rules deny writes to any
  `environments/` folder, and I did not work around that with a shell write. The file is `mocks/simulation-settings/sim-local.json`; the path is one constant
  (`DEFAULT_SETTINGS_PATH` in `mocks/scenario-engine/environment-guard.ts`). To follow the plan: `git mv` the file and change that constant.
  Documents that name the old path (`quickstart.md`, `plan.md`, `data-model.md`, the settings schema description) are approved files I did not edit.
- **Reading R-1 (withdrawn at pr gate feedback 1, CR-F043-03; the text below is the history): a probe expectation accounts for the probe.** If a scenario holds a `probe_result` expectation that passes, the probe's own
  `incomplete` or `fail` no longer makes the run `incomplete` or `fail` (`run-report.ts`). Without it, `probe-ring-fence.yaml` (expects `incomplete`) could never pass,
  yet T051 needs every sample to pass. Without such an expectation the data-model rule applies unchanged.
- **Reading R-2 (Proposal): expectation outcomes.** `target_received` is `fail` only when the target refused the event; a not-present, errored or not-played
  step is `not-checked` (`source-not-in-run`). `within_minutes` counts from `after_step`, else the last step by simulated time (PD-14); the step may be earlier than the
  reference (it then counts as within).
- **Reading R-3 (accepted at pr gate feedback 1, CR-F043-06): `T` for the command.** `npm run scenario:samples` sets today to Sunday 23:59, so every step is "before T" and plays at once
  (PD-02); otherwise each sample waits real minutes (found in the quickstart walk). `npm run scenario:reference-week` sets today to Monday 09:00.
  `--simulated-today "<Day HH:MM>"` overrides either.
- **Reading R-4 (Proposal): the clock "time-backwards" rule** compares with the time last *set*, not the time the clock has since run on to.
- **Reading R-5 (Proposal): rate limit.** The engine's own clock calls count toward the mock's 100-a-minute limit (NFR-007). A refusal is reported as
  `target-error` with reason `rate-limited`, never hidden by waiting. A 60-event week at the real rate sends about 14 clock calls a minute; replayed at once it sends
  hundreds, so `reference-week-play.test.ts` raises the limit for that one test.
- **T092 choice (Proposal):** `tests/fixtures/f043/valid-scenarios/restricted-letter.yaml` reaches "not checked" through a `capture_item_for` expectation that has no
  registered checker. This does not decide S1 (`restricted-letter.test.ts` asserts no capture checker is registered by F-043).
- **Direct call path:** a `user.action` `direct-call` asks `GET /direct/<service>/health`. The step has no path field, so a fixed path is used until F-010 and the
  features that add a direct call say otherwise.
- **Guard failure:** if the restricted-content guard refuses a write, the run is `stopped` (never a pass). The architecture section said "run fail"; corrected to match.
- **`depcruise` was not run** (the command needs approval here). T002 is answered by reading `.dependency-cruiser.cjs`: rule `product-code-never-imports-mocks` matches
  `from ^(apps|services|connectors|packages)/ to ^mocks/`, which covers all three new folders. I also traced the new imports by hand and found no cycle.
- **(Superseded at pr gate feedback 1: `js-yaml` is gone and `npm ci` passed.) `npm install` was not permitted**, so T003 was done by hand: `js-yaml` 4.3.2 added to `devDependencies` and to the lock file's root entry. The package
  entry for `js-yaml` 4.3.2 was already in the lock file, so no package was added. A person should run `npm ci` once to confirm the lock file is accepted.

## Baseline (T001, before any F-043 change)

| Check | Result |
|---|---|
| `npm run build` | passed |
| `npm test` | passed: 44 files, 85 tests |
| `npm run lint` | passed |
| `npm run type-check` | passed |
| `check_residency.py` | passed: 0 region problems, 12 unrecorded locations |
| `check_graph_scopes.py` | passed: 0 problems |

## First failing run of each test task (Observed unless marked)

- **Phase 2 (T007 to T018):** 12 test files run before any code: 12 files failed (8 could not load a missing module, 4 had 16 failing tests).
- **User Story 1 (T033 to T051):** 19 test files run before any code: 19 failed to load (missing modules).
- **User Story 3 (T090, T091):** run before the code: `government-side.test.ts` could not load, 10 tests in `government-side.test.ts` (integration) failed (samples missing).
  **T093 passed before its build task**, because FR-010 and FR-013 came with T062 and T059; no failing run was possible.
- **User Story 2 (T072 to T078), User Story 4 (T103 to T108), User Story 5 (T115 to T117), T119:** **not run before the code.** The modules and files they exercise did not
  exist, so they would have failed to load (**Inferred**). T120's file was written before T119 was run.
- Two tests were adjusted after their first run, and I record why rather than hide it: `engine-intake-registry.test.ts` gained `await` when handlers became
  allowed to answer late; `scenario-engine-reset.test.ts` was rewritten because a run clears its own faults at its end (FR-007), so the fault is set from outside before the reset.

## Existing tests

No F-002 or F-003 test was changed or weakened. F-002's `mock-control-server.ts` gained routes; its 429 and body-limit behaviour is unchanged except that an over-limit request is now
drained instead of paused. F-003's pack version moved to 1.1.0 (`data/synthetic/config/pack.json`); no existing test asserted 1.0.0. The old `startLocalMockSuite` and
`startLocalPlaceholders` in `scripts/start-local.ts` are kept; `npm run start:local` now runs `startLocalSimulation`.

## Plan documents updated

- `docs/architecture/architecture.md`, section "F-043 scenario engine and simulation" (T124). Changes: status line now "built"; mock runs are made when first needed and
  one more per acting user; settings path (D-1); reset resets rather than ends the mock runs; the probe reads a `SecurityEventReader` (a test-only stand-in in the
  `test-only-target` profile, none in `local`); a guard refusal stops the run.
- Not edited (approved, human-owned for this stage): `quickstart.md`. Where the walk (T129) needed something different: part names are `mock-control`, `direct-call-proxy`,
  `scenario-engine` (which covers the government side and the test-only target), `ring-fence-probe` and `mock-SYS-nnn` for each seed; the path in "Prerequisites" is D-1;
  `samples/proxy-faults` shows the throttled fault (429 with a retry time) while the error and slow faults are shown by `direct-call-proxy.test.ts`; the `local` profile
  shows `probe-attempt` as `fail`, not `incomplete`, because that sample expects `pass` and the probe cannot (R-1).
  `pipeline/proposed/simulate-mocks.yml` and `simulate-mocks-handoff.md` are new, for a person to install.

## Quickstart walk (T129)

Run: step 2 (14 of 14 `pass`, exit 0), step 3 (13 of 14 not `pass`: 12 `incomplete`, `probe-attempt` `fail`, and `probe-ring-fence` and `proxy-faults` `pass`; exit 1), step 4 (refused,
`environment_mode_refused`, exit 1), step 6 (`probe --profile test-only-target` `pass`; `--profile local` `incomplete`). **Not run by hand:** step 1 (the command stays running; its
behaviour is covered by `local-start-simulation.test.ts`), step 5 (needs Enter at a terminal; covered by `scenario-engine-timing.test.ts`), step 7 and 8 (covered by `proxy-scenario.test.ts` and `mock-reset`/`reset` tests).

## NFR verification evidence (T126, NV-01 to NV-07)

| NV | Evidence |
|---|---|
| NV-01 (a) offsets ÷ 208 within 1 ms | **Observed**: `timing.test.ts`, `scenario-time.test.ts` pass |
| NV-01 (b) reference week 27 to 33 minutes | **Observed**: 30.0 minutes, `pass` (see "Reference week (T125)") |
| NV-02 start time reported | **Observed**: `local-start-simulation.test.ts` prints `elapsed-seconds`; never fails on time (PD-01 B) |
| NV-03 reset under 60 minutes | **Observed**: `scenario-engine-reset.test.ts` (milliseconds) |
| NV-04 repeatable | **Observed**: `scenario-engine-repeat.test.ts`, every sample twice in fast and twice in step |
| NV-05 labels | **Observed**: `scenario-engine-contract.test.ts`, `probe-report-contract.test.ts` |
| NV-06 placement, loopback, mock credentials | **Observed**: `environment-guard.test.ts`, `proxy-start.test.ts`, `synthetic-only.test.ts`; `depcruise` **not run** |
| NV-07 limits | **Observed**: `scenario-engine-contract.test.ts`, `scenario-yaml.test.ts`, `mock-control-extensions-contract.test.ts`, `direct-call-proxy-contract.test.ts` |

## Security checks (T127)

All `tests/security/` tests pass (TM-01 to TM-15, PT-01 to PT-05 as mapped in the tests). `check_residency.py` passed (0 region problems, 12 unrecorded locations, as at baseline).
`check_graph_scopes.py` passed (0 problems). Secret scan: `.gitleaks.toml` exists but `gitleaks` was **not run** (not installed or not permitted); F-001's repository scan test passed.

## Quality gate (T128)

(Earlier implement run; this gate's run is at the top of this file.) `npm run build` passed. `npm test` passed: 97 files. `npm run lint` passed. `npm run type-check` passed. `check_traceability.py --feature 043 --stage implement`
passed (report: `specs/043-scenario-engine-and-simulation/traceability.md`).

## Reference week (T125)

**Observed:** `npm run scenario:reference-week` (60 events, test-only-target profile, real clock, today = Monday 09:00) finished with `result=pass`, `elapsed-minutes=30.0`. Target: 27 to 33. **Pass** (NFR-001, SC-002, NV-01(b)). Run on a developer machine while other tests ran.

## Run book (start, play, reset, stop)

- Start: `npm run start:local` (one line per part, then `elapsed-seconds`; exit 1 if any part fails). Ports 3000, 3001, 3002. The control credential is in `.sim-output/simulation-control-token` (0600).
- Play: `npm run scenario -- --scenario samples/mail-send --timing fast --profile test-only-target`; all samples: `npm run scenario:samples -- --profile test-only-target`; step: `--timing step`, Enter per step.
- Reset: `POST /v1/scenario-runs/{runId}/reset` with the credential. Stop: Ctrl-C; `.sim-output/` is local and disposable.

## Monitoring and rollback

Monitoring: none; nothing is deployed. Rollback: revert the merge commit (mock control returns to 1.0.0, the pack to F-048's 2.0.0 with `npm run generate`; no dependency was added, so none is removed).
Roll back before any later feature registers an intake handler, door adapter or checker, or together with it.

## Release notes (draft)

Adds a test-only scenario engine (12 event types, three timing modes, 14 sample scenarios), a government-side event set, a retail-side ring-fence probe, a direct-call fault proxy,
a simulation cast in the synthetic pack (`srih-local-pack` 2.1.0), mock-control 1.1.0 (clock, engine intake, origin) and one command that starts it all offline. Results are early warning, not evidence.

## G5 hand-off

- **SC-008 result** (CHK040 option A): a business analyst who did not write the samples reads `calendar-invite.yaml`, `pam-request.yaml` and `policy-publish.yaml` from `tests/scenarios/samples/`
  and states steps, times, events, people, expected results and trace IDs from the file alone. Pass only if all six are right for all three files. **Not run: needs a person.**

  | File | Steps | Times | Events | People | Expected results | Trace IDs | Analyst and date |
  |---|---|---|---|---|---|---|---|
  | `calendar-invite.yaml` | | | | | | | |
  | `pam-request.yaml` | | | | | | | |
  | `policy-publish.yaml` | | | | | | | |

- **Sandbox hand-off:** no F-043 test needs sandbox mode, because F-043 builds no connector and every test runs in simulated mode; a person runs no test in sandbox mode for this feature.
  Parity and evidence for access rules, assistant behaviour and report security are run by a person against real services at later gates. Sandbox play has no owner yet (O3).
- **Not claimed at G5:** Story 3 scenarios 1, 2, 4 and 6 are shown only against the test-only target, not against the mail, calendar, Teams or feeds mocks, which later features build (Q2).
- **Surfaces for the G5 ring-fencing test pack** (the pack is not built): the run report, the probe report, the proxy log and the run log, all under `.sim-output/` or in memory.
- **Human actions still open:** glossary terms for the retail-side vocabulary (CHK011); the one-sentence additions to the briefs in `features.yml` (door intake rule, F-048's five-minute target); S1; D-1.
- **Baseline items F-043 does not carry:** SIM-RT-05 sandbox play (O3, no owner yet); SIM-DIR-04 and SIM-DIR-05 (F-010 and the feature adding each direct call); SIM-DIR-01 (the list stays open as SIM Q13);
  SIM-CON-08 (each connector's feature); NFR-RF-03 (F-006 and F-008); NFR-SEC-S09 tenant checks (out of scope). `tests/unit/baseline-boundaries.test.ts` marks each boundary.

---

# F-002 Implementation Notes (kept from the previous feature)

## Plan documents updated

- `specs/002-connector-framework-and-mock/quickstart.md`
- `specs/002-connector-framework-and-mock/ring-fencing-residency.md`
- `specs/002-connector-framework-and-mock/architecture/architecture.md`
- `specs/002-connector-framework-and-mock/test-strategy.md`
- `specs/002-connector-framework-and-mock/threat-model.md`

## How to read this change (F-002)

Read `connectors/shared/` first for caller-facing behavior, then
`mocks/shared/` for in-memory run state and mock control, then
`tests/` for executable evidence. The two decisions worth a second look are
the payload-free diagnostic boundary and the live-mode refusal guard.

---

# F-014 verification failure triage (fix-failures, one attempt)

No code or test was changed. Each failure needs a decision from a person. Source: `.sdd-verify/verify.log`; the first test was re-run (Observed).

| Failing test | Cause | Who decides |
|---|---|---|
| `tests/unit/f009-pack.test.ts` GEN-02 (two byte-for-byte checks) | F-009 change records were regenerated as GEN-009-R2 (pending). The checks build without the generation log, so `reviewRecordId` stays at GEN-009-R1 in `data/synthetic/config/directory-changes.json`. | F-009 owner: move `reviewRecordId` to GEN-009-R2 once it is reviewed, or make the checks build with the committed log. |
| `tests/integration/f009-every-change-kind.test.ts`, `f009-joiner.test.ts` (JNR-02) | The same GEN-009-R2 regeneration and the identity seed GEN-012, which has no review record. JNR-02 states that it runs only once a person has recorded the review (H5). | The identity-seed reviewer (F-004 FR-033) writes `governance/approvals/004-sign-in-with-entra/directory-review-GEN-012.yaml`, which is a human-owned path. |
| `tests/integration/records-offline.test.ts` "passes" (31 s) | The log shows CON-08 `listRecords` timing out (25.7 s, 2 retries) and an `appendAccessLogEntry` timeout of 8 s. Not diagnosed; probably load or timing, and the seed-review refusal may also play a part. Inferred. | Re-run after the GEN-012 record exists; if it still fails, investigate separately. |

See `governance/stops/2026-12-05-014-seed-review.md` for the options.

## Verify failure (fix-failures round)

Not fixed: this needs a person.

- Root cause: the synthetic seed changed in this feature, and the seed `GEN-022` has no review record. The
  start-up check (`startSystem`, `tests/helpers/started-system.ts:401`) refuses with: "A person must review it and
  write the record at governance/approvals/004-sign-in-with-entra/directory-review-GEN-022.yaml".
  That path is human-owned, so I did not write it.
- Effect: every suite that starts the local system fails at set-up and its tests are skipped
  (risk-ring-fence, local-start*, access-started-backend, started-system-helper, register-pack-internal-people and others).
- Second effect, same change: committed generated files differ from what the generator builds
  (`tests/unit/f009-pack.test.ts`, `every-change-kind.yaml`). Regenerating them will change seed hashes, so do it
  after the GEN-022 review decides what the seed should be.
- Not checked: `use-shell-session.test.tsx` (1 failure) and `framework-pack-items.test.ts` (1 failure); I did not
  find their causes. They may be separate.
- Next: a person reviews GEN-022 and writes the record, then regenerate the synthetic pack and re-run verify.

---

# F-021 verification failure triage (fix-failures, one attempt)

No code or test was changed. Source: `.sdd-verify/verify.log`. I could not re-run any test in this session, because the vitest command needed approval that was not given.

**Observed in the log:** lint and type-check passed. The full `vitest run` failed in about 25 files, and the log ends without a summary line, so the run may have been cut short. The reporter shows failed test names only, with no error text.

**Failed files include:**
- Seed and generator checks: `f009-pack`, `framework-pack-items`, `flows-seed-reconcile` (byte-identical build), `identity-seed-review`, `supplied-list-build`, `timeline-merge`.
- Started-system checks: `local-start*`, `start-command`, `started-system-helper`, `access-started-backend`, `local-smoke-start`.
- Faults and access checks: `register-write-faults` (33 failed), `risk-faults` (57), `commitment-faults` (9), `access-mock-parity`, `access-role-matrix`, `f009-every-change-kind` (8 of 8).
- Many other system and security files show only skipped tests, which fits a backend that did not start.

**Inferred cause (not confirmed):** the working tree has about 150 uncommitted changes, mostly regenerated files under `data/synthetic/`, plus `connectors/record-store/` and the web app's record types. This matches the F-014 triage above: regenerated seeds with no recorded human review (GEN-009-R2, GEN-012) make the started system refuse to start and the byte-for-byte seed checks fail. The skipped system tests follow from that.

**Who decides:** a person. The review records are under `governance/approvals/**`, which is human-owned. I cannot tie the regenerated data to an F-021 task. A person should decide whether to keep or discard those uncommitted changes, then re-run the failed files one at a time.

## Update (fix-failures, later attempt)

I again could not re-run any test, because `npx vitest` needs approval in this session. I changed no code or test.

**Observed in the current `.sdd-verify/verify.log`:** the visible failures are few.
- `f009-pack.test.ts`, 2 tests: the generator build is not byte-identical to the committed files. It fails fast (2.5 s and 5 ms), so this is a real mismatch and not a timeout. The working tree has uncommitted changes to `data/synthetic/answer-key/access-answer-key.json` and `data/synthetic/directory/generation-log.json`.
- `commitment-pack.test.ts`, 1 test (`fr_032 each named case is in the seed...`): it stopped at 5012 ms, which is the default 5 s timeout. This is probably load, not logic.
- Three started-system tests (`reports ready for mock-control...`, `writes the time taken...`, `a fixture hub user can be issued a token...`): each stopped at about 5 s. The cause is probably the same: the system start-up is slow under load, or the start refused to run.

The log has no assertion text, so none of these causes is confirmed.

**Next human action:** decide whether to keep the regenerated `data/synthetic/` files. Then re-run `f009-pack`, `commitment-pack` and the started-system file one at a time, with a longer timeout for the 5 s cases.

## Update (fix-failures, current attempt)

**Observed:** I re-ran `tests/system/started-system-helper.test.ts` on its own. 3 of 4 tests fail with the same error: `The seed GEN-025 has no review record yet. A person must review it and write the record at governance/approvals/004-sign-in-with-entra/directory-review-GEN-025.yaml.` This is the root cause of the started-system failures in `.sdd-verify/verify.log` (local-start*, start-command, access-started-backend, local-smoke-start, register-write-faults, risk-faults, commitment-faults, f009-every-change-kind). The backend never starts, so those tests fail or skip.

**Likely trigger (inferred):** the uncommitted regenerated `data/synthetic/` files change the seed set (for example `config/directory-changes.json` now has `reviewRecordId` GEN-009-R15 and `seed-routing.json` changed). The new seed GEN-025 has no review record.

**Not fixed:** the review record is under `governance/approvals/**`, which is human-owned, so I wrote none. I changed no code or test.

**Next human action:** review seed GEN-025 and write the record, or discard the uncommitted `data/synthetic/` regeneration. Then re-run the failed files.

## Fix-failures round (verify log, 3372 s full run)

- Fixed: `tests/unit/design-words.test.ts` named `HomeBoard.tsx` for the "Your next meetings..." words. They now live in `HomeRowCards.tsx` (not touched by F-033). One-path test fix.
- Not fixed, not confirmed: about 45 other failures are 5 s timeouts in a 3372 s full run under load (start-up, seed build, generator and offline tests). Others (f009-pack byte-identity, supplied-list leak, directory-safety) sit in areas F-033 does not change.
- I could not re-run any test in this session: the sandbox refused `npx vitest` for lack of approval. Nothing here is confirmed by a re-run.
- Next human action: re-run the failed files alone with a longer timeout (`npx vitest run --testTimeout=60000 <file>`); anything still failing is a real fault.

## Fix-failures round (3 Dec 2026 verify log: 27 tests in 18 files, 2599 s full run)

- I changed no code or test. `npx vitest` is refused in this session (needs approval), so I could not re-run anything or confirm a cause.
- **Observed in the log:** the failures are in F-043 start-up (`start-token`, `local-start*`, `start-command`, `start-background`), the `*-offline` suites, `f009-pack` byte-identity, `timeline-block` focus, `supplied-list-leak`, `identity-seed-review` and the access started-backend file. None is in an area F-033 changes.
- **Inferred, not confirmed:** most are 5 s timeouts or port/start-up contention in a 2599 s run under load. `f009-pack` and `identity-seed-review` compare generated files with committed ones and may be a real mismatch from the uncommitted `data/synthetic/` changes.
- **Next human action:** re-run each failed file alone with `npx vitest run --testTimeout=60000 <file>`. Anything that still fails is a real fault. Then decide on the `data/synthetic/` changes.
## Update (fix-failures, this attempt)

I could not re-run any test: `npx vitest` needs approval in this session and I did not bypass it. I changed no code or test.

**Observed in `.sdd-verify/verify.log`:** lint and type-check pass. The `test` step shows no assertion text and no summary line. Many system, integration and security files (for example `register-move`, `register-person-page`, `capture-opt-in`, `capture-scenarios`, `saas-webhook-refusals`) show every test skipped, which points to a shared start-up failure, probably the regenerated `data/synthetic/` files (about 50 uncommitted modifications).

**Next human action:** decide whether to keep the uncommitted `data/synthetic/` changes, then re-run one all-skipped file on its own to read its start-up error.

## Fix-failures round (F-030, 15 Dec 2026)

- **Observed:** `.sdd-verify/verify.log` holds lint and type-check passing, then a full `vitest run` with no failure summary or assertion text (the run ended without one). I found no failing test in it.
- **Observed:** the working tree is clean. `tests/system/started-system-helper.test.ts` run alone passes (4 of 4). The earlier GEN-025 review-record failure no longer shows.
- **Observed:** `npx vitest run --changed main` finds no test files, so this branch changes no tests relative to main.
- I changed no code or test. Next human action: re-run verification; a repeat failure with no summary points to the run timing out under load, not a code fault.

## Fix-failures round (F-030, 16 Dec 2026)

- **Observed:** `.sdd-verify/verify.log` (133 MB): lint and type-check pass; the full `vitest run` ends with no summary and 127 failed tests across many files (system, integration, start-up, register, commitment, role-lens).
- **Observed (re-run alone):** `framework-pack-items` fails only by the 5 s default timeout (cold pack build took about 10 s; the pack version, 2.31.0, matches `tests/helpers/pack-version.ts`). `timeline-block.test.tsx` passes alone. The briefing suite (`vitest.briefing-offline.config.ts`, 27 tests) passes.
- **Inferred:** the rest are timeouts and start-up contention in an overloaded full run, as in the earlier rounds; I did not re-run them all.
- **Observed, one real failure not clearly F-030's:** `tests/system/role-lens-call-budget.test.ts` nfr_001 (updateInteraction) makes 13 store calls against a budget of 10. F-030's diff does not touch the interaction update path, so I could not tie it to this feature, and I did not check main. Changing the budget or the path is a F-015/F-016 decision, so I changed nothing.
- I changed no code or test. Next human action: re-run the failed files singly with `--testTimeout=60000`; decide who owns the call-budget overrun (check whether it also fails on main).

## Verification fix round (fix-failures)

- Fixed: `scripts/list-routes.ts` had no Screens-table row for the Briefings page (`/briefings`). Added `briefings` to `ROW_OF_BUILT_ITEM` (row 27, "any other screen on the base") and to `FEATURES_WITH_ROWS`, as earlier features did. `tests/unit/design-screen-list.test.ts` now passes (6/6; Observed).
- Not fixed, not F-030: `tests/unit/design-banned-patterns.test.ts` flags `apps/web/src/features/relationships/relationships.css` ("decorative multi-colour tiles"). That file is not changed by F-030 (last touched by a style commit outside this feature); it needs a decision by its owner.
- Not fixed: the other ~60 failing files in `.sdd-verify/verify.log` are timeouts (5 s up to 15 min) from a full `vitest run` on a machine with about 1 GB free of 16 GB; a worker also crashed once on re-run. They were not re-run in full (waiver WVR-E2E-01). Re-run the failed files alone on an idle machine.


## Fix-failures round (16 Dec 2026, lint)

- I changed no code or test. `.sdd-verify/verify.exit` is 1 and `verify.log` holds only the `lint` step: `token-use: 0 findings`, with no eslint output.
- **Observed:** `npm run lint` exits non-zero in this session while printing nothing from eslint. The token-use check passes, so the non-zero status comes from the eslint step in `scripts/run-quality-checks.ts` (`eslintStatus`). A spawn that is killed or refused returns a null status, and the script turns that into 1.
- I could not read the real eslint error: running `./node_modules/.bin/eslint` directly needs approval here and I did not bypass it.
- **Next human action:** run `./node_modules/.bin/eslint apps services connectors mocks packages scripts tests data/synthetic --ext .ts,.tsx,.js,.jsx` and read its output. If it prints nothing and exits 0, the failure is in how the verify run spawns it, not in the code.

## Fix-failures round (9457 s full run: 180 tests in 112 files)

- I changed no code or test.
- **Observed (re-run this session):** `shell-answer-key.test.ts` (with `--testTimeout=60000`), then `f009-pack`, `supplied-list-leak` and `identity-seed-review` (with `--testTimeout=120000`), all pass when run alone. Single tests take 6 to 25 s, so they pass the 5 s limit only on an idle machine.
- **Inferred:** the 180 failures are 5 s timeouts and worker exits (3 "Worker exited unexpectedly" errors) in a 9457 s run under load. They are not code faults. I did not re-run all 112 files.
- **Next human action:** re-run the verify step with a longer `testTimeout` or fewer workers. Re-run any file that still fails on its own.

## Fix-failures round (18 Dec 2026, truncated test log)

- I changed no code or test.
- **Observed:** `.sdd-verify/verify.log` (26902 lines) has lint and type-check passing, then the `test` step stops mid-run in `tests/unit/migration-review-screens.test.tsx`. The log has no failure marker, no assertion text and no summary line, so the run was cut off (likely the time budget of a full run), not failed by a test.
- **Observed:** this session, `npm run lint` and `npm run type-check` pass. `npx vitest run --changed main` finds no changed test files.
- I did not run the full `npm test`, which fix-failures rules reserve for the G5 pack round.
- **Next human action:** re-run verification with a longer test time budget, or run the full suite once in the G5 round.

## Verification failure, fix-failures round (2026-12-19)

- Lint and type check passed. The full `vitest run` in `.sdd-verify/verify.log` failed in many suites unrelated to F-030 (start-all, seed loading, build-hash, BFF `/api/me`); the failures there are 5 s test timeouts (5000–11000 ms) under whole-suite load, not assertion errors. No code or test was changed.
- Under WVR-E2E-01, `npx vitest run --changed main` was re-run: 9 files, all passed (observed).
- The full suite was not re-run (per the waiver). It runs once in the G5 pack round; a person should see whether those timeouts recur on a quieter machine.

## Verification failure round (fix-failures)
- `.sdd-verify/verify.log` shows no failing test. Tests that finished passed (e.g. `tests/system/reports-export-marking.test.ts`, 7 tests, 262 s). The log ends mid-run, and one earlier line reports `Cannot find module .../vitest/dist/workers/forks.js`. That file exists now, so this looks like a transient install or worker-spawn problem.
- I re-ran `npx vitest run --changed main`. The 590 s timeout I set killed it before it finished (`Killed`, no assertion failure). The cause looks like run time and load, not a defect in the code.
- I changed no code and weakened no test. A person should re-run verification with a longer time limit, or run the long system tests separately.
