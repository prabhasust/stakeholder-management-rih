# Implementation notes: F-040 Azure integration services connector

Written by the implementer (role B08). `tasks.md` is changed only by ticking boxes.

## Progress

Times are local, 2026-12-08. No commit is made by this run.

| Task | Time | Command and result |
|---|---|---|
| T001 | 12:46 | `npm test -- tests/contract/con-22-contract.test.ts tests/contract/served-contracts.test.ts`: 5 passed |
| T002 to T005 | 12:47 | document corrections only |
| T006 | 12:48 | base `build`, `lint`, `type-check`, `generate`, `validate`, `reconcile`: pass |
| T007, T008 | 12:48 | `npm test -- tests/contract/con-22-contract.test.ts tests/unit/con-22-limiter.test.ts`: pass |
| T044, T009 | 12:49 | `npm test -- tests/contract/identity-mock-contract.test.ts tests/contract/f004-contracts.test.ts`: 34 passed |
| T010 to T012 | 12:50 | `npm test -- tests/security/ identity- mock-token`: 100 files, 658 passed, 2 todo |
| T013 to T015 | 12:58 | `npm run generate`, `validate`, `reconcile`: pass. `npm test -- tests/unit tests/contract --maxWorkers=3`: 4,344 passed, 1 failed (`flows-seed-reconcile`, a record count); that file re-run after its SYS-020 branch: pass. `type-check` (after adding `invalid_scope` to the identity mock's `OAuthErrorName`, a T012 fix), `lint`: pass |
| T016, T017 | 13:01 | T-KEY-01 failed first (4 of 4: no entries, no fixtures), then `npm test -- tests/unit tests/contract --maxWorkers=3`: 400 files, 4,349 passed; `generate`, `validate`, `reconcile`, `type-check`, `lint`: pass. `f008-pack.test.ts` TS-PACK-07 now expects the two added fixtures (CR-F040-02) |
| T018 to T021 | 13:07 | `npm test -- tests/unit/con-22-mock tests/contract/con-22-contract.test.ts tests/integration/con-22-mock.test.ts tests/security/con-22-mock-tokens.test.ts`: 51 passed; `type-check`, `lint`: pass. Two files not named in the plan, to keep `server.ts` readable: `mocks/azure-integration/contract.ts` and `operations.ts` |
| T022 | 13:22 | `npm test -- tests/integration tests/security --maxWorkers=3`: 313 files, 1,945 passed, 19 skipped, 4 todo; `type-check`, `lint`: pass. One file outside the task's list: `scripts/local-system/start-system.ts` (a free port for `messaging`) |
| T023 | 13:23 | the three test files fail to load: no connector module yet |
| T024, T025 | 13:30 | `npm test -- tests/unit/con-22-settings tests/unit/con-22-mapping tests/security/con-22-refusals`: 55 passed; `type-check`, `lint`: pass. Two files not named in the plan: `outcome.ts`, `outgoing-checks.ts` |
| T026 to T028 | 13:45 | tests first: 5 files failed (17 cases, 2 missing modules). Then `npm test -- tests/unit/con-22 tests/integration/con-22-publish-receive tests/integration/con-22-duplicates tests/security/con-22`: 12 files, 140 passed; `type-check`: pass. Files not named in the plan: `duplicates.ts`, `receive.ts`, `vendor-call.ts`. T026's write of `con-22-identity.test.ts` first replaced T010's T-ID-02 cases; restored from the last snapshot at once and both now live in the file |
| T029 to T032 | 14:05 | tests first: 34 of 61 failed and `held-aside` was missing. Then `npm test -- tests/integration/con-22 tests/unit/con-22 tests/security/con-22`: 18 files, 230 passed; `type-check`, `lint`: pass. Files not named in the plan: `held-aside.ts`, `locks.ts`. Test corrections after the first green run, none weakened: the seeded malformed message adds one send and one delete to two earlier counts, and twelve listings need a 30 s test limit under 20 requests a second |
| T033, T034 | 14:15 | tests first: 6 of 11 failed. Then `npm test -- tests/integration/con-22 tests/unit/con-22 tests/security/con-22`: 20 files, 241 passed; `type-check`, `lint`: pass |
| T045 | 14:25 | `npm test -- tests/unit/con-22-parity-target tests/contract/con-22-parity`: 16 passed, output `con-22 parity target: simulated` |
| T035, T036 | 14:40 | `npm test -- tests/integration/con-22 tests/unit/con-22 tests/security/con-22 tests/contract/con-22 tests/unit/messaging-seed`: 27 files, 289 passed; `access-ring-fencing-pack` passed; `type-check`, `lint`: pass |
| T037, T038 | 14:55 | the F-040 suites: 27 files, 292 passed; `check_residency.py`, `check_graph_scopes.py`: PASSED. See "Security closing" and "NFR verification" |
| T039 | 15:05 | documents against the code; quickstart steps recorded below |
| T040 | 15:15 | hand-off documents (`sandbox-handoff.md`, `runbook.md`, `release-notes.md`); no test |
| T041 | 15:35 | `build`, `lint`, `type-check`: pass. `npm test -- --changed chore/sdd-factory-setup --maxWorkers=3`: 411 files, 3,232 passed, 19 skipped, 2 todo. Traceability: see below |
| G5 round | 16:20 | full `npm test -- --maxWorkers=3`: 845 files, 844 passed, 1 failed; 7,402 passed, 1 failed, 19 skipped, 4 todo. The failure was real: `foundation-scan.test.ts` took a made-up lock token in three of this feature's test files for a secret. The values now say `test-only-lock`; the scan is unchanged. Re-run of the scan and the F-040 unit and integration suites: pass; `lint`, `type-check`: pass. Browser smoke set (7 specs, WVR-E2E-01): 55 passed, 2 skipped. No full end-to-end run (no shell, theme, framework or access-model change). The two tracked reports Playwright deletes were put back |
| T042 | not done | blocked until the base branch is merged in: see "Hand-offs" |
| T043 | not done | waits for T042 and the seed review records |
| Continuation run | 14:38 | T042 still blocked: the base is still not merged in. No code changed. `build`, `lint`, `type-check`: pass. F-040 suites with `foundation-scan`: 28 files, 298 passed. `npm test -- --changed chore/sdd-factory-setup --maxWorkers=3`: 411 files, 3,232 passed, 19 skipped, 2 todo. Browser smoke set: 55 passed, 2 skipped; the two tracked reports it deletes were written back from `HEAD`. `check_residency.py`, `check_graph_scopes.py`: PASSED. Full `npm test` not repeated |
| Fix-failures run | 14:52 | Asked to fix a failed verification, but `.sdd-verify/verify.log` shows no failure: `lint` and `type-check` ran, then full `npm test` (started 14:37:22): 845 files passed; 7,403 tests passed, 19 skipped, 4 todo. The log was still being written when this run began, and no `.sdd-verify/verify.exit` was there at the last check, so the command's exit code and the reason it was reported as failed are not known. No code or test changed, and no test re-run |

Round 2, 2026-12-10 (after the base merge; no clock times kept):

| Task | Time | Command and result |
|---|---|---|
| Regenerate | n/a | The base merge left `sys-020.json` and four generated files in the earlier format (the mock refused its seed). `npm run generate` at pack `2.18.0` (unchanged), `validate`, `reconcile`: pass. The 24 other seeds are byte-identical to the base branch. `tests/fixtures/messaging-seed/seeds-before.json`: seven fingerprints refreshed to the merged base's seeds (T-SEED-07; the check itself is unchanged) |
| T049 | | wording only: `plan.md` (3 places), `research.md`, the openapi held-aside sentence now say "only while `general` is approved" |
| T047 | | tests first: 3 of 3 failed (health sent at once at a limit of 1; no throttled answer; request id missing at the service). Then `npm test -- tests/unit/con-22 tests/integration/con-22 tests/security/con-22 tests/contract/con-22`: 25 files, 277 passed |
| T048 | | `tests/integration/con-22-answer-key-comparison.test.ts` (43 cases) and `tests/helpers/con-22-answer-key.ts`: pass. Mutation: six temporary key copies each change one result, and the comparison fails for each (six cases) |
| T046 | | 16 mutations, one at a time, each restored (`git diff -- mocks` empty): see "First failing run" |
| T042 | not done | stopped, see "Hand-offs" |
| T043 | not done | waits for T042 |

The times in the rows from T045 to the G5 round are later than the clock was when this continuation run started (about 14:20), so they were not read from the clock. Use the order, not the times.

Tests changed for the new items, none weakened: `framework-pack-items.test.ts` (`syn_seed_01` sets aside the 24 new items and checks their kinds), `seed-routing.test.ts` (SYS-020 branch), `flows-seed-reconcile.test.ts` (the messaging seed holds one record for each routed message, 18, plus its two fixtures).

## First failing run

| Test | Seen failing |
|---|---|
| T001 operation security; `served-contracts.test.ts` | 12 operations named; the contract unlisted |
| T-DCF-01 | regression guard (the contract was already classed); its mutation is the permanent case that removes `recordId`'s tag and expects it named |
| T-LIM-02 | `createRequestRateLimiter is not a function` |
| T-ID-02 | 7 of 10 failed (401 where a token or `invalid_scope` was expected) |
| T-SEED-01, -02, -03, -06 and `syn_seed_01`, `seed-routing` | missing module `messaging-events`; the old `sys-020.json` refused by the messaging seed schema; 24 expected items absent |
| T-SEED-07 | regression guard. Mutation: the recorded fingerprint of `sys-006.json` was changed (editing the seed itself needs an approval this run does not have); the test failed naming `sys-006.json`; restored, passes |
| T-MCK-02 to -08, T-SEED-04, T-CTR-01 | missing module `mocks/azure-integration/server` |
| `con-22-mock-parts.test.ts` (7) and the lock cases of `con-22-mock-rules.test.ts` | **departure from test-first**: the state and rule modules of T019 and T020 were written before these tests first ran. Checked afterwards by mutation: duplicate detection switched off and `skip` ignored each made one test fail; restored |
| T046 `con-22-mock-rules.test.ts` locks | MSG-03 a locked message handed out again: "locks the oldest available message…" failed. MSG-04 expiry switched off: "gives an expired lock's message again…" failed. MSG-05 no-id message addressed by a fixed name: "settles a message with no id…" failed. MSG-04 dead-letter one delivery late: "dead-letters at the maximum…" failed. Each restored |
| T046 `con-22-mock-parts.test.ts` | MSG-08 any name starts a run, and a repeated tracking id starts another: "starts one run… and answers 404" failed for each. Faults: `down` removed and `throttled` answering 500 each failed "down and throttled answer every operation"; `bad_data` breaking every operation and `slow` answering in place each failed the `bad_data` case. MSG-09: classes dropped, and a value kept, each failed "names a body's fields…"; capped at 5 entries, and the live list handed out, each failed "keeps every entry…". Test controls: a forced reply that never runs out failed "forces a status…"; any status accepted failed "refuses a status…". All 16 restored |
| T-CTR-02 mock half | passed first time (the field check is in `contract.ts`, written before it); a renamed copy is refused by name |
| T-MCK-01 | 3 of 3 failed: no `messaging-mock` part, no `system.messaging` |
| T026 (T-PUB, T-REC-01 to -03, T-DUP, T-DCF-04, T-ID-01, T-RID-01, token and client units) | publish and receive returned `unavailable`; missing modules `service-token` and `duplicates` |
| T029, T030 (T-MAL, T-HELD, T-FLT, T-REC-04, T-RET-01, T-LIM-01, input limits) | 34 of 61 failed |
| T030 `health()` unreachable | regression guard (written with T024). Mutation: `health()` made to report reachable when nothing answers; the case failed; restored |
| T033 (T-WFL-01 and the planted-field case) | 6 failed: `startWorkflow` returned `unavailable` |
| T-WFL-02 | regression guard (no profile enables a workflow); its mutation is the permanent case with a planted name |
| T033 required-field case | regression guard (T025). Mutation: `startWorkflow` made to skip the checks; both data-class cases failed; restored |
| T045 harness | missing module `con-22-parity-target` |
| T-PAR-01 | regression guard. Mutation: `publishToTopic` made to send to the queue; the topic case failed; restored |
| T-RFP-01 `messaging` | the surface list failed with the id added and no surface |
| TS-F009-RFP-01 `messaging` | regression guard (MSG-01 was built at T020). Mutation: MSG-01 made to accept any token of the right audience; both movers reported "a person's token was answered 201 / 202"; restored |
| T-MCK-09, T-KEY-02 | regression guards. Mutations: the connector made to import the mock, and the mock to read an answer-key file; each failed; restored |
| T-OFF-01 | failed on its first run: `messaging-seed-answer-key.test.ts` lacked the offline setup; added |
| T023 (T-OPS-01, T-MODE-*, T-TLS-01, T-MAP-01, T-OUT-01, T-KIND-01, T-SIZE-01, T-SCOPE-01, T-DCF-02, -03, T-CTR-02 connector half) | missing module `connectors/azure-integration` |

## Round 2 stop: T042 and T043 (needs a person)

**Observed** 2026-12-10. The base is now merged and holds pack `2.18.0` (F-026). F-040 takes `2.19.0`. I set `BASE_PACK_VERSION` to `2.18.0` and `packVersion` to `2.19.0`; the T-SEED-05 case failed first, as it should. `npm run generate` then stops with `directory-changes-answer-key-invalid`, because three contracts of **other features** hold the pack version as a constant `2.18.0`:

- `specs/006-access-model/contracts/access-answer-key.schema.json`
- `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`
- `specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json`

F-026's raise changed the same three files (commit `7e19620d`). Here the guardrails forbid editing another feature's `specs/` directory, and no approved change request names these files (CR-F040-02 names only F-048's and F-008's). So I **put the version back to `2.18.0`** and left the tree passing, and I did not edit them. This is a change to another feature's public contract, so it is not a default I may take.

Decision for a person: approve a change request that lets the three constants move to `2.19.0` (the same mechanical change as F-026's), or raise the pack on the base branch. Then T042 is a two-line change plus `generate`, and the product owner writes the two review records (expected ids `GEN-025` for the directory and `GEN-009-R15` for the change records), after which T043 runs. The T-SEED-05 case is kept (25 seed files, `sys-020.json` among them; it passes at `2.18.0`).

## How to read this change

**What it does.** The hub can (in simulation) publish a small "something happened to record X" message to Azure integration services, receive it, and start a listed workflow. It sends nothing today, because no data class is approved for SYS-020.

Read in this order:

1. `connectors/azure-integration/port.ts`: the eight operations and their types. Everything else serves these.
2. `index.ts`: builds the connector; `settings.ts` decides whether it may start (modes, approvals, data classes).
3. `messaging-connector.ts`: each operation, with the breaker, the diagnostic and the input checks around it.
4. Sending: `outgoing-checks.ts` (what may leave) → `mapping.ts` (the six body fields) → `service-bus-client.ts`.
5. Receiving: `receive.ts` → `locks.ts` → `duplicates.ts`; unreadable messages go to `held-aside.ts`.
6. Around every call: `vendor-call.ts` (rate limit, retries), `service-token.ts`, `vendor-errors.ts`, `outcome.ts`. `workflow-client.ts` starts a workflow.
7. The mock, `mocks/azure-integration/`: `server.ts` (one request from start to reply) → `operations.ts` → `rules.ts`, `entities.ts`, `workflows.ts`; `faults.ts`, `request-log.ts`, `description.ts`, `test-controls.ts`; `contract.ts` checks bodies against the contract.
8. The data: `data/synthetic/messaging-events.ts` (6 records, 18 messages) → `messaging-seed.ts` (the seed and 2 fault fixtures) → `messaging-answer-key.ts`.
9. Wiring: `scripts/simulated-messaging-services.ts` and `scripts/local-system/`; `mocks/identity/` (the second client); `connectors/shared/types.ts` (the limiter on its own).

Where the rules live:

| Rule | File |
|---|---|
| MSG-01 | `mocks/azure-integration/server.ts` |
| MSG-02 to MSG-07, MSG-10 | `mocks/azure-integration/rules.ts` (state in `entities.ts`; unknown entity in `operations.ts`) |
| MSG-08 | `mocks/azure-integration/workflows.ts` |
| MSG-09 | `mocks/azure-integration/request-log.ts` |
| MSG-11 | `mocks/azure-integration/server.ts` |
| MSG-12 | `mocks/azure-integration/server.ts` (status view) |
| MSB-01 to MSB-07 | `data/synthetic/messaging-events.ts` |
| MSB-08, MSB-09 | `data/synthetic/messaging-seed.ts` |

## Plan documents updated

The approved tasks told the implementer to correct or extend these, so G3 shows as stale for them; a person re-approves at G5.

- Round 2 (T049): `plan.md`, `research.md` and `contracts/azure-integration-services.openapi.yaml` (held-aside wording only).
- `specs/040-…/plan.md`, `data-model.md`, `contracts/messaging-port.md`, `contracts/azure-integration-services.openapi.yaml`, `connector-specification.md`, `mock-specification.md`, `architecture/ADR-F040-02-…`, `threat-model.md`, `quickstart.md`, `test-strategy.md`
- `specs/040-…/architecture/change-requests.md` (new)
- `docs/architecture/architecture.md`
- `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml` (CR-F040-01)
- `specs/048-local-data-pack-at/contracts/local-pack.schema.json` and `specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json` (CR-F040-02)

## Base values

Read in this checkout on 2026-12-08 before any code change (T006), all **Observed**.

| Value | Found |
|---|---|
| `packVersion` in `data/synthetic/config/pack.json` on this branch | `2.11.0` (F-051) |
| Base branch the feature merges into | `chore/sdd-factory-setup` (`main` is at pack 2.8.0 and is not the merge target) |
| Pack version on that base now | `2.12.0` (F-016 merged after this branch's last base merge `d1f5e9b`). F-040 therefore takes the next free minor, `2.13.0` (T042) |
| Files in `data/synthetic/seeds/` | 25 |
| Runtime package versions | `@azure/msal-browser` 5.30.0, `@azure/msal-react` 5.8.3, `ajv` 8.17.1, `ajv-formats` 3.0.1, `jose` 6.2.19, `react` 19.3.1, `react-dom` 19.3.1, `yaml` 2.8.0 |
| Base `build`, `lint`, `type-check`, `generate`, `validate`, `reconcile` | all pass. `lint` first failed with no output because the worktree had no `node_modules/.bin`; `npm ci` (locked versions, no package added) fixed it |
| SYN §9 volumes | organisations 10, government people 40, interactions 150, engagers 8, Evoenergy accounts 12 (`tests/fixtures/messaging-seed/seeds-before.json`, 24 seed fingerprints) |

## Hand-offs

### Pack version raise (T042, T043): the base branch must be merged in first

**Observed** (2026-12-08): `chore/sdd-factory-setup` has moved past this branch's last base merge. F-016 is merged there with pack `2.12.0` and its review records `GEN-018` (directory) and `GEN-009-R8` (change records) already approved.

The generator numbers review records from this branch's own generation log, which ends at `GEN-017` and `GEN-009-R7`. Raising the pack here would make new seeds under the ids `GEN-018` and `GEN-009-R8`, which are taken, with different hashes. A person could not record them without overwriting F-016's approvals. So no record path or hash can be listed yet.

Steps, in order:

1. The coordinator merges `chore/sdd-factory-setup` into `sdd/F-040` (this run may not commit or merge). Expect conflicts in the files both features changed, among them `data/synthetic/generate-pack.ts`, `types.ts`, `config/seed-routing.json` and the generated files (regenerate those, do not merge them by hand).
2. T042: `BASE_PACK_VERSION = "2.12.0"`, pack `2.13.0`, add the T-SEED-05 case (25 seed files), generate. List the two new record paths and seed hashes here (expected ids `GEN-019` and `GEN-009-R9`).
3. The product owner writes the two records.
4. T043: generate, full tests, browser smoke set, build, lint, type check.

The pack stays at `2.11.0` until then, so this branch starts and tests normally.

Checked again at about 14:35 on 2026-12-08: the base is still at pack `2.12.0` and has gained design and roadmap commits (theme version 3, F-052). DLG-001 does not name F-040, so the merge needs the product owner, or whoever they name.

### Other items for a person

- Sandbox run (T-SBX-00, T-SBX-01): `sandbox-handoff.md`.
- `gitleaks detect --config .gitleaks.toml`: not run here.
- Contract lint: not run (Spectral is not installed). The 5 `srih-errors-use-problem-details` errors are recorded exceptions.
- OI-F040-07: no semantics mapping specification for SYS-020.
- Re-approval of F-004's identity contract (changed for CON-22's client, CR-F040-01).

## Decisions taken by default

- ASSUMPTION: a message that is both ring-fenced and not approved is refused for the data class first. T025 lists the record rule before the filter, the port contract's "Input rules" lists the data class first; the contract is the higher source. Either way it is `forbidden` with no call.
- ASSUMPTION: the factory takes three options beyond data-model §8's list (`trustedCertificatePem`, `contractPath`, `onDiagnostic`), none read from the environment. Without `onDiagnostic` no diagnostic is written: nothing is hosted yet.

- ASSUMPTION: T042 is left open and the pack is not raised on this branch before the base is merged in. Raising it now would reuse review ids that are taken on the base (see "Hand-offs"); T042 itself says never to reuse a taken version.

## Security closing (T037)

Every test below passed in this run, in simulated mode (`npm test -- tests/integration/con-22 tests/unit/con-22 tests/security/con-22 tests/contract/con-22 tests/unit/messaging-seed`), **Observed**.

| Threat | Passing test | Person's check |
|---|---|---|
| S-01 | T-MCK-02 | |
| S-02 | T-ID-01 | |
| S-03 | T-MODE-03 | T-SBX-00: role assignments entity-scoped |
| S-04 | T-ID-02, T-MCK-02 | |
| S-05 | T-MODE-03 (and the redirect case in `con-22-client`) | |
| T-01 | T-MAL-01, T-MAL-02, T-FLT-05, T-CTR-01 | |
| T-02 | T-DCF-02 | |
| T-03 | T-DCF-03 | |
| T-04 | T-MAL-02 | residual: unread bytes cannot be class-filtered |
| T-05 | T-MCK-09 (the test-control route case), T-CTR-02 | |
| R-01 | T-RID-01 | |
| I-01 | T-DCF-03, T-DCF-04 | |
| I-02 | T-SCOPE-01, T-SEED-01, T-SEED-06, T-MCK-08 | |
| I-03 | T-DCF-04, T-RID-01 | |
| I-04 | T-KEY-02 | |
| I-05, L-04 | T-WFL-01, T-WFL-02 | security lead approves any workflow row |
| I-06 | T-OUT-01 | |
| D-01 | T-FLT-01 to T-FLT-04 | |
| D-02 | T-LIM-01 | |
| D-03 | T-HELD-02 | T-SBX-00: held-aside maximum 2,000 |
| E-01 | T-MODE-01, T-MODE-03 | |
| E-02 | T-MCK-09 | |
| E-03 | T-TLS-01 | |
| C-01 | T-FLT-01 | |
| C-02 | T-DUP-01 to T-DUP-05 | |
| C-03 | T-MAL-01, T-MAL-02 | |
| C-04 | T-CTR-01 | T-SBX-01 |
| C-05 | T-REC-04, T-RET-01 | |
| C-06 | T-WFL-01 | T-SBX-01 |
| L-01 | T-KIND-01, T-SEED-02 | |
| L-02 | T-SEED-02, T-MCK-05 | |
| L-03 | T-DCF-03, T-MODE-03 | |
| L-05 | T-DCF-04 | |

- `python3 governance/scripts/check_residency.py`: PASSED, 0 region problems (12 warnings for systems with no recorded location; none is SYS-020 added by this feature).
- `python3 governance/scripts/check_graph_scopes.py`: PASSED, 0 problems.
- `gitleaks detect --config .gitleaks.toml`: **not run** (the command needs an approval this run does not have); a person runs it for G5.
- No secret, key or trigger signature is held or logged: the one credential is read by name from the secret store at the moment of use; the workflow is called with a bearer token, never a signed trigger address; diagnostics hold names and counts only.
- NFR-AI-11 and NFR-AI-12 are not triggered: no AI service is used by the connector or the mock.

## NFR verification (T038)

No load, soak or capacity run (WVR-PERF-01). All results **Observed** in this run.

| NFR | Tests | Result | Evidence class |
|---|---|---|---|
| NFR-001 | T-TLS-01 | pass | simulated; encryption at rest by a person (T-SBX-00) |
| NFR-002 | T-LIM-01, T-LIM-02 | pass | simulated; headroom deferred to F-036 (Q7) |
| NFR-003 | T-OFF-01 and the F-040 suites with outbound calls blocked | pass | simulated |
| NFR-004 | T-MODE-03, `check_residency.py` | pass | simulated gate; region recorded by a person (OI-03) |
| NFR-INT-03 | T-FLT-01 to -06, T-REC-04, T-RET-01, T-DUP-02 to -04, T-MAL-01, -02, T-HELD-01, -02 | pass | simulated (early warning) |
| NFR-AVL-11 | T-MAL-01, T-MAL-02, T-FLT-05 | pass | simulated |
| SIM-MCK-14 | T-MCK-01 | pass | simulated (one start, not a timing run) |

## Documents against the code (T039)

Corrected: port contract (a bad reply during a listing; what `health` does to the breaker), data model §8 (the factory options), connector specification §9 and §11, the connector's `SPEC.md` file table, the two folder READMEs. Every FR-013 item is in the connector specification. `plan.md`'s summary still says the held-aside move happens "while a data class is approved"; the code and the corrected documents say `general` (G3 correction 5), and `plan.md` is not edited by this run.

| Quickstart step | Outcome (2026-12-08, **Observed**) |
|---|---|
| 1. generate, reconcile | pass (`reconcile-local-pack` success) |
| 2. validate | pass |
| 3. start:local | `messaging-mock` ready on `https://127.0.0.1:3448`; no `mock-SYS-020` part |
| 4. description | the `curl` needs an approval this run does not have; the same address is read and checked by T-MCK-03, which passes |
| 5. F-040 suites | 27 files, 292 passed, offline |
| 6. fail-closed | T-DCF-03 passes |
| 7. fault modes | T-FLT-01 to -05 and T-MCK-06 pass |

## Traceability (T041)

`python3 governance/scripts/check_traceability.py --feature 040 --stage implement` (**Observed**): every requirement has a task; no task lacks a trace id; every FR (001 to 029) and NFR-001 to NFR-004 has tests. The script ends `TRACEABILITY FAILED` for 13 other ids that no test names:

| Ids | Why no test names them |
|---|---|
| FS-NOT-02, -03, -04 | used only as the source of event kinds; T-KIND-01 and T-SEED-01 check those kinds under FR-008 |
| FS-NOT-05, -06 | deliberately not event kinds (FR-008, A-06); T-KIND-01 refuses any other kind |
| NFR-INT-07 | proved by the whole connector suite under FR-001 to FR-016; confirmed by review |
| SIM-SBX-01, -02 | the sandbox is set up and run by a person (`sandbox-handoff.md`) |
| SYN-EXT-01 to -04 | proved by the seed tests under FR-023 and FR-026 (T-SEED-01, -02, -03, -06) |
| SYN-EXT-05 | out of scope: a named product, not a stand-in |

## Gate record

- The spec change was re-approved with G3 on 8 December 2026.
- E09 and E12 ran in plan review pass 2 (`reviews/plan-review.md`).
- No commit is made by this run: `prompts/implement-guardrails.md` says the workflow commits after human approval. This replaces the "one task per commit" line of `tasks.md` for this run.

## Base merge 11 Dec

- **Merged** `chore/sdd-factory-setup` at `66ecad248e` (F-024, F-025, F-026 and F-027 with their replanning; 213
  commits) for the code gate. Both sides kept: the generator (F-024 document items, then F-040 messaging records and
  messages, last again), the seed reconcile (the reports seed SYS-008 and the messaging seed SYS-020 both checked by
  the derivation), the started system (F-027 reports part, then F-040 messaging part; `sys-008` and `sys-020` each
  served by their own part; free-port plan holds both) and the pack tests. Generated files were taken from the base,
  then rebuilt. No file under `governance/` conflicted.
- **Number moves (Observed):**
  - Architecture: F-040 was section 22 of `docs/architecture/architecture.md`; the base now holds F-024 as 22 and F-027
    as 23, and F-037 takes 24, so F-040 is section **25** (25.1 to 25.6). The three F-040 rows in the processing
    locations table stay, after the base rows.
  - Pack version: 2.18.0 to **2.22.0** (F-027 holds 2.20.0 on the base; F-037 takes 2.21.0 and merges first).
    `BASE_PACK_VERSION` is 2.21.0, so `PACK_VERSION` is 2.22.0. The `const` in the F-006 and F-009 schemas, the
    capture-pack expectation and the reports-seed comment follow.
  - Seed routing: F-040 rule `R12` (hub-event-record, hub-event-message to SYS-020) is now **`R14`**; the base ends at
    `R11` and F-037 takes `R12` and `R13`. The rule id is not written into any generated file. `plan.md` and
    `tasks.md` (T014) still say R12; they are hashed in G3 and G4, so they are left for a person.
  - Record store rules (RS-nn): none moved; F-040 adds none.
  - Mock port: 3451 unchanged (the base adds the reports mock on 3449).
  - F-009 change records: config `reviewRecordId` set to `GEN-009-R18`.
- **Regenerated**: `npm run generate` from the merged code at 2.22.0, 3,497 items; a second run changed nothing.
  `validate` and `reconcile` pass.
- **Review ids not yet as planned (Observed):** the generator numbers both ids from this branch's generation log, not
  from the config: the base log ends at `GEN-026` and `GEN-009-R16`, so the seeds built now carry **`GEN-027`** and
  **`GEN-009-R17`**, the ids F-037 takes. The config `reviewRecordId` is used only for an empty log. The planned ids
  `GEN-028` and `GEN-009-R18` come only after F-037 is on the base and this branch merges the base again; the seed
  hashes then change, because the ids are written into the seeds. The review records are the product owner's to write.
