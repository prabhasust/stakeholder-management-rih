# Implementation notes: SaaS Product Connector (F-041)

## Base values (T001, 2026-12-08)

- **Observed** pack version on this branch: `2.11.0` (the plan and tasks say `2.10.0`; the branch has moved since).
- **Observed** base branch `chore/sdd-factory-setup` has since taken pack `2.12.0` (F-016), and review ids `GEN-018` and `GEN-009-R8`. This matters at T045.
- **Observed** 25 files in `data/synthetic/seeds/`.
- **Observed** `npm run build`, `lint`, `type-check`: pass. `npm test -- --maxWorkers=3`: 817 files pass, 1 fails (7109 tests pass, 1 fails, 19 skipped, 4 todo). The one failure is the expected `served-contracts.test.ts`.
- **Observed** `generate`, `validate`, `reconcile`: pass, no tracked file changed. `probe`: `result=incomplete` (`recordDoors` and `assistantDoor` not tested; `documentDoors` and `outlookDoors` pass).
- **Observed** DEC-F041-OI01, OI02, REG and DC02 are now in `governance/decisions/DECISIONS.md`. Compared with the plan: no contradiction (empty class list kept and linked stakeholder reference not sent; location placeholder; REG-001 to 003 apply; the approved classes include `customFields` per value, raised to at least `sensitive` for a sensitive source).
- The test run wrote two untracked files under `test-results/`; they were removed.

## Progress

| Task | Time | Check |
|---|---|---|
| T001 | 15:29 | base runs above |
| T004, T005 | 15:29 | `npm test -- tests/unit/saas-domain-stores.test.ts`: 7 pass; `type-check` pass |
| T002 | 15:30 | `saas-contracts`, `served-contracts`: 9 pass. Spectral: `not run` (not installed) |
| T003 | 15:30 | `saas-contracts`: 5 pass |
| T006, T007 | 15:36 | `generate`, `validate`, `reconcile` pass; only `sys-017.json` changed among the seeds; seed, routing and pack tests pass |
| T008 to T011 | not noted | mock, fault and webhook tests: 25 pass (all 4 files failed to load first) |
| T012, T013 | not noted | start, secrets, deployment and local start tests pass; `type-check` pass |
| T014, T015 | not noted | answer-key, reconcile and routing tests: 243 pass; T-KEY-02 mutation file failed the scan, then removed |
| T016, T017 | not noted | `saas-outbound-filter`: 19 pass |
| T018, T019 | not noted | `saas-connector`, `saas-connector-read`, `saas-data-class-filter`, `saas-outbound-filter`: 39 pass |
| T020, T021 | not noted | `saas-send-requests` with the connector tests: 54 pass; `type-check` pass |
| T022 to T025 | not noted | SaaS, background, local start, door inventory and served contract tests: 47 files pass; `type-check`, `lint` pass. T-SEND-03 mutation (the job asks for its own send) failed, then reverted |
| T026 to T029 | 15:57 | `saas-webhook*`, `saas-tls`, `door-inventory`, `served-contracts`, record door tests: all pass after one correction to my own new test (a reason that is also the public problem type cannot be absent from the reply); `type-check`, `lint` pass |
| T030, T031 | 16:00 | `saas-outcomes`, `saas-webhook-processing`, `saas-send`: 27 pass; `type-check`, `lint` pass |
| T032, T033 | 16:06 | `saas-probe` with the existing probe and environment guard tests: 9 files, 50 pass; `type-check`, `lint` pass |
| T034 | 16:08 | `saas-web-isolation`: 3 pass, one of them the planted mutation |
| T035, T036 | 16:09 | `npm test -- saas- background`: 286 pass and T-OPS-01 failed on the new `circuitState` member; the test now names every member exactly, and passes; `type-check`, `lint` pass |
| T037, T038 | 16:11 | `npm test -- background held-aside job-identity job-control contract-files-parse`: 24 files, 100 pass; `type-check` pass |
| T039, T040 | 16:14 | `npm test -- saas- background held-aside`: 50 files, 316 pass; `type-check`, `lint` pass |
| T041 to T044 | 16:23 | `npm test -- saas- door-inventory served-contracts record-door`: 325 pass, 2 of my own expectations corrected and re-run (connector member list now has `health`; one mode case needed an Australian location to reach the missing limit); `saas-modes saas-disabled saas-health saas-telemetry saas-tls` pass; `type-check`, `lint` pass. T-MODE-01 mutation (variable `CON23_BASE_URL` ignored) failed, then reverted |
| T045 | 8 Dec | ticked after the review records; see its later rows and "Convergence feedback 2" |
| T046 | 16:25 | `npm test -- saas-offline`: 2 pass; `check_residency.py`, `check_graph_scopes.py` pass; gitleaks `not run` |
| T047 | 16:25 | `npm test -- saas-contracts saas-connector saas-mock`: 45 pass |
| T048 | 16:28 | documents only; the run book's send back (`202`, delivered once) and discard (`200`, never sent) match T-HLD-03 |
| T049 | 16:50 | `npm test -- --maxWorkers=3`: 855 files pass, 2 fail (7390 tests pass, 2 fail, 19 skipped, 4 todo); both fixed and only those files re-run, pass. `build`, `lint`, `type-check`, `generate`, `validate`, `reconcile` pass after the fixes. Browser smoke set: 55 pass, 2 skipped. Run before T045, so the full suite runs again after it |
| T050 | 8 Dec 18:00 | T-SEND-05 failed first (the send was `delivered` after the scope was ring-fenced). Then `npm test -- saas-`: 38 files, 275 pass; `type-check`, `lint` pass |
| T051 | 8 Dec | T-FLT-08 failed first (500, 501, 505 were tried three times); then pass |
| T052 | 8 Dec | T-FLT-09 failed first (429 answers opened the circuit; a wait for the hub's own limit ended in a late call); then pass |
| T053 | 8 Dec | no code: decision recorded below |
| T054 | 8 Dec | T-SET-01 failed first, 5 of 5; then pass |
| T055 | 8 Dec | T-MCK-05 failed first, 4 of 4; then pass |
| T056 | 8 Dec | T-READ-05 failed first (newest-first order kept the older copy); then pass |
| T057 | 8 Dec | T-FLT-10 failed first, 2 of 2; then pass |
| T050 to T057 together | 8 Dec | `npm test -- saas-`: 39 files, 296 pass; `build`, `type-check`, `lint` pass |
| T045 (earlier run) | 8 Dec 16:55 | blocked then: the base was not merged. Re-run: `build`, `lint`, `type-check` pass; `npm test -- saas- tests/security/foundation-scan.test.ts background-item-alerts served-contracts door-inventory`: 43 files, 295 pass; residency, Graph scope and traceability checks pass. The coordinator then merged the base (`9b92d77d`) |
| Full run, pack `2.13.0` | 8 Dec | `npm test -- --maxWorkers=3`, 980 files: no failed test in any. `tls-web-dev-server` did not run (4 skipped): port 5173 was already in use, also when run alone. I stopped the run while `risk-offline` was silent; run alone, its 7 tests pass (about 13 minutes). So no summary line exists for this run. Browser smoke set: 55 pass, 2 skipped; tracked `test-results/` unchanged |
| T045 | 8 Dec | T-SEED-06 failed first; passes at `2.14.0`. `generate` (1885 items), `validate`, `reconcile`, `build`, `type-check`, `lint` pass. `npm test -- tests/unit tests/contract tests/security/foundation-scan.test.ts --maxWorkers=3`: 452 files pass, 3 fail (5218 pass, 27 skipped), all three with "The seed GEN-020 has no review record yet". Not ticked then: see the stop note |

## Convergence feedback 1 (8 December 2026)

**Not one commit per task.** The feedback asks for one commit for each task. This run's permissions refused `git commit` (and `prompts/apply-feedback.md` says not to commit). The workflow's own snapshot commits (`561a28b7`, `a6831a52`) hold T050 to T057 together; T045 and the last document edits are not committed. These are each task's files, for reading or splitting; `tasks.md` and these notes go with any of them.

| Task | Files |
|---|---|
| T050 | `packages/saas-domain/ports.ts`, `send-requests.ts`; `connectors/saas-product/outbound-filter.ts`, `index.ts`, `saas-product-connector.ts`*; `scripts/simulated-saas-services.ts`*, `scripts/local-system/system-definition.ts`*; `contracts/saas-ports.md`; `tests/integration/saas-send.test.ts` |
| T051 | `connectors/saas-product/vendor-errors.ts`*, `resilience.ts`*, `saas-product-connector.ts`*; `connector-specifications/CON-23.md`; `tests/unit/saas-connector.test.ts`* |
| T052 | `connectors/saas-product/resilience.ts`*, `vendor-errors.ts`*; `data-model.md`; `tests/integration/saas-resilience.test.ts` |
| T054 | `connectors/saas-product/settings.ts`; `services/bff/src/saas/settings.ts`, `webhook-route.ts`; `scripts/simulated-saas-services.ts`*, `scripts/local-system/system-definition.ts`*, `start-system.ts`; `tests/helpers/started-system.ts`, `tests/integration/saas-start-settings.test.ts` |
| T055 | `mocks/saas-product/server.ts`, `received-fields.ts`; `mock-specifications/saas-mock.md`; `tests/security/saas-mock-security.test.ts` |
| T056 | `connectors/saas-product/saas-product-connector.ts`*; `tests/unit/saas-connector.test.ts`* |
| T057 | `connectors/saas-product/resilience.ts`*; `tests/unit/saas-connector.test.ts`* |

\* holds changes of more than one task.

**Decisions**

- **T053, product owner** (`review/convergence-feedback-1.md` item 4): the webhook door's address stays in the probe's plan file, as F-043's probe already reads it. F-043's guard is not changed, and `webhook-entry-point` stays `null` in `mocks/simulation-settings/sim-local.json`. This replaces the address wording of DEC-F041-14 and the "simulation settings" part of FR-009; `spec.md` and `plan.md` keep their approved text.
- ASSUMPTION (T050): the ring-fenced scopes are read as the user who asked for the send, the only way without an identity that sees more than a user (P6). A hosted run needs a way to act for that user at delivery.
- ASSUMPTION (T052): a refusal by the hub's own limit neither adds to the breaker's count nor clears it, because the product was not asked.
- ASSUMPTION (T054): a simulated start refuses a `CON23_BASE_URL` that is not on this computer, and a limit below 1 (other than the retry limit) disables the connector (fail closed).

## Convergence feedback 2 (8 December 2026)

**Decision, product owner** (`review/convergence-feedback-2.md` item 4), **record store down at delivery**: keep it as built. The ring-fenced scopes cannot be read, so the send ends `not_sent` (detail `no_field_passes`), support gets one alert, and nothing is sent. No change request.

**Reviewer note (one part of item 4 does not match the build).** The item also says support can send it back. It cannot. `not_sent` is final (data-model §4.3), nothing is held aside, and a send-back answers `409` (T-HLD-02). When the record store is back, a hub administrator asks for the send again with `POST /api/v1/saas/send-requests` and a new `Idempotency-Key`. If a send-back is wanted instead, that changes data-model §4.2 and §4.3 and the code; it is not made here.

**Test added for the decision**: one case in T-HLD-02 (`tests/integration/saas-held-aside.test.ts`): record store down at delivery gives `not_sent`, one alert, nothing offered, and `409` on send-back after the store is back. The behaviour already existed, so it is a regression guard: with the unreadable setting made to read as "no ring-fenced scope", it failed (`delivered`), then the code was put back.

**T045 closed**: both review records are on the branch (`fbffe613`). **Observed** `npm run generate` changed only `generation-log.json` (both reviews now `approved`); both seed hashes are unchanged and match the records. The base branch has no commit this branch lacks and is still at pack `2.13.0`.

**Test evidence** (**Observed**, 8 December 2026, simulated mode; DEC-TEST-LOAD-01):

| Run | Result |
|---|---|
| `generate`, `validate`, `reconcile`, `build`, `lint`, `type-check` | pass |
| `npm test -- --maxWorkers=3` (full) | 976 files pass, 4 fail; 8956 tests pass, 3 fail, 19 skipped, 4 todo |
| First re-run of the 4 files, one command, one worker, load average still high | `interaction-change-history` and `register-pack-items` pass; `register-offline` and `earlier-features-on-pack-2-8` **fail again** on time limits |
| Second re-run, each of those 2 files in its own command, load lower | both pass (1 of 1 in 435 s of its 600 s; 4 of 4) |
| Browser smoke set | 1 fail: `register-list-and-pages` UI-01, a filter not found in 5 s. Playwright recorded no other failure; the total line was cut from the captured output |
| `register-list-and-pages.spec.ts` alone | 7 of 7 pass |
| `saas-held-aside` with the new case | 13 of 13 pass |

| File that failed in the full run | Reason seen |
|---|---|
| `contract/interaction-change-history` | 60 s hook time limit |
| `integration/register-offline` | its inner run passed 600 s (status 143) |
| `system/earlier-features-on-pack-2-8` | its inner run: `register-pack-items` passed 5 s |
| `unit/register-pack-items` | 5 s time limit |

DEC-TEST-LOAD-01 says a file that also fails when re-run alone is a failure. The first re-run was one command for four files; **a person decides at the gate** whether the second re-run counts. No test or time limit was changed. The runs rewrote or removed tracked files in `test-results/`; each was written back from the last commit.

## Notes from the first build

**What the full run found** (both from this feature, neither seen by the filtered runs):
- `foundation-scan`: names that read like a secret being assigned (`SERVICE_KEY_SECRET`, a wrong key `"wrong"`, a custom field called `secret`). Renamed, or marked `test-only-`; the scan is unchanged. No secret value was involved.
- `reconciliation`: with a commitment pointing at an unknown interaction, the SaaS seed comparison threw, so reconciliation stopped instead of naming the broken value. The comparison now answers "does not match" (`data/synthetic/derive-seeds.ts`).

The browser run removed the tracked `test-results/contrast-report.json` and `themed-performance.json`; both were written back from the last commit and show no difference.

In T-HLD-02, "the source was removed" and "the user may no longer see it" are one test case, because the source reader answers `not_found` for both.

`local-start-simulation.test.ts` maps seed `sys-017` to its own part, as it does for the Outlook and assistant seeds. `local-environment.ts` now returns its backend router, so the SaaS mock can mount its controls after mock control has started.

`seed-routing.json` needed no change: events are routed on the item itself. Two existing tests gained a SYS-017 case: `seed-routing.test.ts` compares SaaS records with the SaaS derivation, and `framework-pack-items.test.ts` expects the events appended last.

## Stop note: T045, two seed review records (G01)

**Closed** by the records at `fbffe613` (see "Convergence feedback 2"). Kept as history. It read: **Needs input.** The pack is generated at `2.14.0`. Both directory seeds changed, so the system refuses to start until the product owner has reviewed them (`review/convergence-feedback-1.md`). No record was written by the agent.

| Record to write | Seed | `generationId` | `seedSha256` |
|---|---|---|---|
| `governance/approvals/004-sign-in-with-entra/directory-review-GEN-020.yaml` | `data/synthetic/seeds/sys-001.json` | `GEN-020` | `e93da2eafc35d180726ce6a1fafe529df2635d3641e734e40002a27846f9fe9d` |
| `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R10.yaml` | `data/synthetic/seeds/sys-001-changes.json` | `GEN-009-R10` | `80a583b944b217082d54477dad11392488facd631cd92c26c636942b27959f31` |

**Observed** by word diff: in both seeds only the generation id and the pack version (`2.13.0` to `2.14.0`) differ.

**After the records exist**: `npm run generate`; `npm test -- --maxWorkers=3` and the browser smoke set; tick T045; then the code gate. `tls-web-dev-server` needs port 5173 free.

**Other features' files changed by the version raise**, as every earlier raise did: `specs/006-access-model/contracts/access-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json` and `directory-change-records.schema.json`, and `tests/scenarios/f009/every-change-kind.yaml`.

## Security evidence (T046)

**Observed** 8 December 2026, simulated mode, before T045 (the order in tasks.md puts T045 first; nothing here depends on the pack version, and the full suite runs again after it).

- `saas-offline` (T-OFF-01): the F-041 suites pass with only loopback; the planted outside connection fails the run.
- `check_residency.py`: passed, 0 region problems (12 warnings for other features' unrecorded locations). `check_graph_scopes.py`: passed.
- gitleaks: **`not run`**. It is installed, but this run is not permitted to start it. A person runs `gitleaks dir . --config .gitleaks.toml --redact`.

Every row of `threat-model.md` has a passing test. File names are under `tests/`.

| Row | Test | File |
|---|---|---|
| S-01, I-03 | T-WH-02, T-WH-03 | `integration/saas-webhook`, `security/saas-webhook-refusals` |
| S-02 | T-ID-02 | `saas-mock-security` |
| S-03 | T-AUTH-01 to 03 | `saas-send-auth`, `saas-changes-auth`, `integration/saas-health` |
| T-01 | T-WH-04, T-WH-05 | `saas-webhook`, `saas-webhook-processing` |
| T-02 | T-FLT-06, T-SEND-04 | `integration/saas-resilience`, `integration/saas-send` |
| T-03 | T-WH-07, T-FLT-04, T-INJ-01 | `saas-webhook` tests, `saas-connector-read` |
| T-04 | T-HLD-02 | `integration/saas-held-aside` |
| T-05 | T-DCF-04 | `unit/saas-outbound-filter` |
| R-01 | T-WH-02, T-WH-07, T-WH-09, T-SEND-02 | `saas-webhook-refusals`, `saas-send` |
| I-01, P-L1, P-I1, P-D1 | T-SEND-01, T-DCF-01, T-DCF-02 | `saas-send`, `integration/saas-data-class-filter` |
| I-02 | T-SEC-02, T-WEB-01 | `saas-secrets`, `security/saas-web-isolation` (the gitleaks part is `not run`) |
| I-04 | T-CTR-01 | `saas-send`, `saas-changes`, `integration/saas-health` |
| D-01 | T-WH-09 | `saas-webhook-refusals` |
| D-02 | T-FLT-02, T-FLT-03, T-HLD-01, T-HLD-03 | `saas-resilience`, `integration/saas-health`, `saas-held-aside` |
| D-03 | T-READ-03 | `saas-connector-read` |
| EP-01 | T-WEB-01, and T-WH-12 for the secret clause | `saas-web-isolation`, `saas-webhook` tests |
| EP-02 | T-DCF-03 | `saas-outbound-filter` and connector tests |
| EP-03 | T-MODE-02, T-MODE-03 | `unit/saas-modes`, `integration/saas-disabled` |
| EP-04 | T-SEC-01 | `saas-deployment` |
| EP-05 | T-RFP-02 (a plain start has no state route), T-SEC-01 | `integration/saas-probe`, `security/saas-deployment` |
| P-U1 | T-WH-01, and the exact outcome members | `saas-webhook-processing`, `unit/saas-outcomes` |
| P-N1 | T-TEL-01 | `integration/saas-telemetry` |
| P-D2 | T-HLD-02, T-HLD-03 | `saas-held-aside` |

## First failing run

| Test | Task | First failing result |
|---|---|---|
| `tests/unit/saas-domain-stores.test.ts` | T004 | file fails to load: no `packages/saas-domain/in-memory-stores` |
| `tests/unit/saas-seed.test.ts`, `tests/contract/saas-seed-schema.test.ts` | T006 | 6 of 14 fail: no linked stakeholder, change time, event or profile fields |
| `saas-mock`, `saas-mock-faults`, `saas-mock-webhook`, `saas-mock-security` | T008, T009 | all 4 files fail to load: no `mocks/saas-product/server` |
| `saas-start`, `saas-secrets` | T012 | 5 fail: no SaaS part and no `system.saas` |
| `saas-answer-key` | T014 | 5 fail: no SaaS results in the key |
| `saas-outbound-filter` | T016 | written in the same step as the filter, so not seen failing before it; with `connectors/saas-product/index.ts` moved aside afterwards the file fails to load |
| `saas-connector`, `saas-connector-read`, `saas-data-class-filter` | T018 | 20 of 20 fail: the factory had no operations |
| `saas-send-requests` | T020 | file fails to load: no `packages/saas-domain/send-requests` |
| `saas-send`, `saas-send-auth`, `saas-changes`, `saas-changes-auth` | T022, T023 | written in the same step as the routes; with the two routes switched off afterwards, 28 of 36 fail |
| `saas-webhook-signature`, `saas-webhook`, `saas-webhook-refusals` | T026, T028 | 22 of 24 fail with no route. The 2 that passed are the TLS tests (regression guard: the server already required TLS 1.2) |
| `saas-outcomes`, `saas-webhook-processing`, `saas-send` (T-SEND-03 extended) | T030, T031 | 3 files fail with no read-back job: 7 of 16 tests fail and the unit file does not load |
| `saas-probe` | T032 | written with the adapter; with the `--webhook-door` option switched off, 5 of 6 fail (the sixth is the no-plan case) |
| `saas-resilience`, `saas-rate-limit` | T035 | 5 of 6 fail: one attempt, no breaker, no limit. They use real time with the real limits, not fake timers (only the breaker's 30 s uses a fake clock) |
| `background-item-alerts` | T037 | 4 of 5 fail (the passing one is the refused caller) |
| `saas-held-aside` | T039 | 12 of 12 fail before the result table (every failure only waited, no alert, no state moved) |
| `saas-health` (both files), `saas-modes`, `saas-telemetry` | T041, T043 | 25 of 32 fail with the TLS file included: no `health`, no disabled connector, no telemetry |
| `saas-tls` (mock and client) | T043 | regression guard; its two mutation cases connect with TLS 1.1, so the checks would catch a lowered minimum |
| `saas-disabled` | T043 | written after the disabled connector; not seen failing |
| `answer-key-isolation` (T-KEY-02) | T014 | regression guard; mutation `packages/saas-domain/zz-mutation.ts` importing the key failed it |
| `saas-seed` T-SEED-08, `saas-deployment` T-SEC-01, `saas-contracts` T-CTR-00 | T002, T006, T012 | regression guard: each file holds the mutation case, which fails the check as intended |

## How to read this change

Read in this order. Each file starts with a comment saying what it is for.

1. **The rules, with no network**: `packages/saas-domain/`. Start with `types.ts` and `ports.ts`, then `send-requests.ts` (asking for a send, and checking everything again at delivery), `outcomes.ts` (one change notice), `item-outcomes.ts` (wait or hold aside).
2. **What may leave**: `connectors/saas-product/outbound-filter.ts`. This is the most important file for safety.
3. **The connector**: `index.ts` (factory, and when it is disabled), `saas-product-connector.ts` (operations), `resilience.ts` (retries, breaker, rate limit), `saas-client.ts` (one HTTPS request).
4. **The backend**: `services/bff/src/saas/`. `administrator-only.ts` guards the three routes. For the entry point read `webhook-route.ts`; the order of its checks matters.
5. **The jobs**: `services/background/src/jobs/saas-send.ts` and `saas-webhook-readback.ts`, then the small additions to `job.ts`, `job-runner.ts` and `held-aside.ts`.
6. **The mock and the test wiring**: `mocks/saas-product/`, `scripts/simulated-saas-services.ts`.

Two ideas explain most of the code:
- **Nothing is sent today.** The catalogue approves no data class. Tests that need a send to arrive pass a test-only list, which the factory refuses outside a test.
- **One connector instance** serves the backend and the jobs, so a breaker opened by a job also stops the backend calling.

## NFR results (T049)

| NFR | Result (simulated, Observed 8 December 2026) |
|---|---|
| NFR-001 (TLS 1.2 or higher) | Met: T-TLS-01 for the mock, the client and the entry point |
| NFR-002 (own limiter, headroom) | **Partial**, as at G3: T-RATE-01 passes with the test-only limit; the headroom sum needs a named product (F-036; owner: architect) |
| NFR-003 (no tenant) | Met locally: T-OFF-01. A CI run is the person's, at the pull request |
| NFR-004 (entry point in the threat model) | Met: element E-01; every row mapped above |
| NFR-INT-03 (nothing lost or doubled) | Met within one process: T-HLD-01, T-HLD-03, T-FLT-06, T-SEND-04, T-WH-05. Not across a restart: the stores are in memory |
| NFR-AVL-11 (hub keeps working, support told) | Met: T-HLD-01, T-HLD-03, T-FLT-03, T-HLT-01, T-HLT-02. Showing it on a screen is F-047 |
| SIM-MCK-14 (mock ready in 5 minutes) | Met: the started system is ready in seconds |
| Q7 time limits | Met: T-FLT-02 |
| NFR-AI-11, NFR-AI-12 | Not triggered: nothing here is written or decided by AI |
| NFR-LIC-02 | No licence charge: no new package or service |

**Quickstart**: steps 1, 7 and 9 were run as commands (`generate`, `validate`, `reconcile` pass with no tracked file changed; `probe` says `webhookDoor=not-run`; build, lint, type check and residency pass). Steps 2 to 6 were not typed by hand; the tests that start the whole system show the same outcomes (`saas-start`, `saas-send`, `saas-changes`, `saas-webhook-processing`, `saas-health`, `saas-probe`).

**Decision records**: DEC-F041-OI01, OI02, REG and DC02 are on this branch (checked again at T049); none contradicts what was built.

**Traceability**: `check_traceability.py --feature 041 --stage implement` passed. Five ids were written as ranges in test headers and are now named. For SIM-SBX-01 to 03 the tests show only the refusal and the secret store; the rest waits for a product.

## Hand-offs

| Hand-off | Who |
|---|---|
| gitleaks scan; Spectral lint of the three contracts (not installed) | A person |
| The data class approval (DC-02) must name `customFields` | Compliance owner |
| Durable stores before any hosted run; a reader of hub records for the send | Architect |
| A way to act for the requesting user at delivery, for the ring-fenced scope read (T050) | Architect |
| Sandbox proof, once a product is named (`sandbox-handoff.md`) | A person |

## Plan documents updated

G3 shows as stale for these; that is expected, and a person re-approves them at the code gate.

| File | Task | What changed |
|---|---|---|
| `contracts/saas-product.openapi.yaml` | T003 | `customFields`: the class is per value; `public` is only the floor |
| `contracts/saas-bff.openapi.yaml` | T003 | `/changes`: a disabled connector or a product 404 or 409 is 503 |
| `contracts/saas-ports.md` | T003, T005 | one shared connector instance; `has(eventId)` on the outcome store |
| `data-model.md` | T003, T015 | §3 step 4 (sensitive and unreadable cases); §7.2 probe plan file; §9 field `saasTests` |
| `mock-specifications/saas-mock.md` | T010, T013 | SM-04 start settings; the control routes; offers are not returned by a read |
| `connector-specifications/CON-23.md` | T047 | error row (any 5xx, 408, breaker open); where the settings come from and what disables the connector |
| `docs/architecture/architecture.md` §15 | T047 | status; the probe takes the webhook address from its plan file; webhook check order; secret unreadable path; rollback wording |

Changed again by convergence feedback 1: `contracts/saas-ports.md` (T050: `requestedBy`), `connector-specifications/CON-23.md` (T051: error row back to FR-013), `data-model.md` §7 (T052: the hub's own limit), `mock-specifications/saas-mock.md` SM-06 (T055), `docs/architecture/architecture.md` §16 sequences S2 and S3.

Also changed: `contracts/saas-bff.openapi.yaml` (T023: `X-Request-Id` is a UUID version 4, as every backend route requires); `contracts/saas-ports.md` (T021: `SendableRecord`).

**For G5, another feature's file**: `specs/006-access-model/contracts/access-bff.openapi.yaml` gained the three problem types of CR-F041-03 (T024). F-006's list is the shared one every backend problem type must be on (an existing test), and F-019 and F-051 added theirs the same way.

**For G5, another feature's file**: `specs/012-background-service-and-scheduled/contracts/job-events.schema.json` is 1.1.0 (T038): `SupportAlert` gained the optional `itemRef` (CR-F041-04, DEC-F041-17).

**For G5**: the data class approval for this feature (DC-02) must name `customFields`.

## Decisions taken by default

- ASSUMPTION: in `sandbox` and `live`, a limit with no `CON23_*` value is a missing setting and disables the connector; only simulated mode has default values (fail closed; data-model §7 records no other values).
- ASSUMPTION: the connector uses F-002's `TargetRateLimiter` directly, not `createTargetRateLimiter`, which refuses an empty approved data class list, as SYS-017 has.
- ASSUMPTION (changed by T052): the breaker counts failed requests (each with its retries) of category `timeout` or `unavailable`; any other reply from the product, `429` included, shows it is answering and resets the count.
- ASSUMPTION: the background service takes a new optional `jobCircuits` setting (`services/background/src/main.ts`, additive), because it reported only CON-09's circuit.

- **Decided** (T053, "Convergence feedback 1" above): DEC-F041-14 set the webhook door's address in `mocks/simulation-settings/sim-local.json` to an `https` one, which F-043's environment guard refuses. The probe takes the address from the plan file (`--webhook-door`), so without a plan the door is "not tested" and never a pass.

- ASSUMPTION: if the webhook secret becomes unreadable while the backend runs, a delivery is refused with 503 and the log reason `webhook_secret_unavailable` (fail closed; the plan covers only start-up).

- ASSUMPTION: `data-model.md` §3 names `ConnectorError.detail`, which F-002's `ConnectorError` does not have. The detail code is carried in the existing `ruleId` field ("the rule that refused the call"), so F-002's interface does not change.
- ASSUMPTION: `SaasWebhookOutcomeStore` has one operation more than `saas-ports.md` lists, `has(eventId)`, because `listUnprocessed` must know which deliveries have an outcome.
- ASSUMPTION: `sendRecord` and `filter` take a `SendableRecord` (an `OutboundRecord` whose title and date may be absent), so a delivery can pass the held fields only and nothing that was not held.
- ASSUMPTION: `SendRequest` keeps `heldDataClass`, because the F-012 work item needs the highest class of the held fields (§4.4) and the job has no outbound gate to work it out again.

## Verification failure, 8 December 2026 (fix-failures, no code changed)

**Observed**: the full run in `.sdd-verify/verify.log` gave 852 files passed and 5 failed (7383 tests passed, 5 failed). No code or test was changed: the evidence points to this Mac, not to F-041, and nothing in the repository should be weakened for it.

| Failed file | Cause seen | Re-run on its own |
|---|---|---|
| `tests/system/start-command.test.ts` (2 tests) | port 3000 already in use | **still fails**, same cause |
| `tests/integration/tls-web-dev-server.test.ts` (suite) | port 5173 already in use | **still fails**, same cause |
| `tests/integration/records-offline.test.ts` | one inner test failed: first a 5 s timeout, on the re-run `timeout` instead of `throttled` | **still fails**; both inner tests pass when run directly |
| `tests/integration/register-offline.test.ts` | one inner test hit the 5 s timeout | passes |
| `tests/unit/shell/use-shell-session.test.tsx` (1 test) | one call more than expected | passes |

The inner tests `records-mock-access-decision`, `record-store-fault-throttled` and `register-archive` pass when run directly (22 of 22).

**Inferred**: another program on this Mac holds ports 3000 and 5173 (these are the local start's fixed ports, so probably a started copy of the app); the other failures depend on timing under load. F-041 changes none of the web app, the record store connector or these tests. Which program holds the ports was **not** checked: this run may not list processes.

**A person does**: stop whatever is listening on ports 3000 and 5173, then run `npm test -- tests/system/start-command.test.ts tests/integration/tls-web-dev-server.test.ts tests/integration/records-offline.test.ts --maxWorkers=1`.
