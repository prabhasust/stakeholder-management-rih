# Independent review: pr gate

Pass: 1

Blocking findings: 5

Scope note: I read `implementation-notes.md`, `tasks.md`, the directory listings of `services/bff/src/{migration,knowledge,onenote}`, `connectors/`, `mocks/` and `apps/web/src/features/migration`, and the diff of the last commit. I did not re-run the test suites. Test results below are the author's own **Observed** claims, not mine. I did not run the gate check for G5.

## Blocking
- `tasks.md` and `implementation-notes.md` (Round 4 stop point, Round 5): only 16 of 107 tasks are ticked. The notes say "Nothing else is built" beyond Phase 1 to 3 groundwork. Missing on the branch:
  - Connectors CON-06 (notes) and CON-07 (workbooks): `connectors/` has no such directory.
  - Their mocks: `mocks/` has no notes or workbooks mock.
  - Any working BFF door: `services/bff/src/{migration,knowledge,onenote}/routes.ts` hold only the 501 stubs.
  - Any screen: `apps/web/src/features/migration/` holds only `migration-types.ts`.
  Merging this builds a fraction of the specified feature (24 contract operations, all answering 501). Fix: do not approve G5 as a feature delivery. Continue the implement stage until the tasks are done, or have a person decide to split the feature and replan.
- `implementation-notes.md` "BLOCKED": T005, T009, T010 and every task that stores a batch, row, session or proposal (T041 onward) are blocked. CON-08 refuses new fields because the F-005 contract file lacks the columns and the `srih_sessionproposal` table. A person must decide option A or B, and a G3 change request is needed. Fix: record the decision and change request, then build the blocked tasks.
- `implementation-notes.md` "Test results not cleared" and Round 5: earlier suites fail and are not cleared.
  - Round 5 reports 24 failures in the pack, seed and contract files. At least the following are listed as "likely caused by this work":
    - `local-pack` (2 cases)
    - `seed-routing`
    - `commitment-pack` fr_032
    - `relationship-pack` fr_027
    - `framework-pack-items` syn_seed_01
    - `earlier-features-on-pack-2-8`
    - `all-seeds` version cases
  - `access-mock-parity` "mock fields" also fails, and the cause is not proven.
  - `access-probe-records` times out at 600,000 ms, also unproven.
  - No full `npm test` completed, so regressions are unbounded. The `.sdd-verify` log was cut off with no summary.
  - Fix: show a clean `npx vitest run --changed <base>` and a full `npm test` in the G5 round. Run `access-mock-parity` and `access-probe-records` on the base branch to settle whether they are pre-existing. Fix or deliberately exempt each regression.
- `implementation-notes.md` "Earlier tests changed because CR-F033-02 part E" (`tests/unit/access-decide-action.test.ts`, `data/synthetic/access-answer-key.ts`, `tests/security/access-role-matrix.test.ts`, `tests/security/access-export-create-log.test.ts`): the run removed the engager's `export` right, which changes the access model, and edited earlier security tests to match. The notes say part E "is not delegated and is for the security lead". `access-export-create-log.test.ts` now grants a right inside the test to keep the partial-export tests alive, so no real role covers that path. Fix: the security lead explicitly approves part E and the weakened coverage, or part E and the test edits are reverted.
- Pack bump and checks:
  - Pack version: T024 and T025 (pack 2.18.0) are not done. The pack stays at 2.17.0 while seeds, answer keys and `pack.json` were regenerated and carry new item kinds. The F-003 contract schemas do not accept those kinds.
  - Checks run: `gitleaks`, Spectral, the browser specs, the smoke set and the full test run did not run. The A6 status needs `scan`, `test` and the rest to pass, and none of this was evidenced.
  - Fix: complete the bump (needs a person for the other features' pins) and run all five checks.

## Worth fixing
- `implementation-notes.md` Round 3, T008: the test's first failing run was not observed ("Inferred failing"). That breaks the rule that a test must be seen failing first. Record a real failing run (for example against a stub).
- `implementation-notes.md` T007: two "exactly at the limit" cases pass vacuously until the routes exist. Check that they now assert something once T015 and the door tasks land.
- `implementation-notes.md` T013: the probe door ids were removed because of a timeout, and the "each read door has a probe door id" case is an `it.todo`. T013 is ticked for the surface list only, and the ring-fence probe covers none of the new doors. Do not tick T013 until T096.
- `implementation-notes.md` "Pending contract changes": the four missing 403s, ten missing 400s, the `no-text-found` reason and the `editedValues` limits are open. `tests/contract/record-door-conventions.test.ts` now carries a named list of 7 known gaps, so F-013's convention test tolerates them. This is a visible, self-checking exemption, but a person must decide each gap.
- `tests/contract/record-door-conventions.test.ts` RDC-03 changed (references resolve against the file where the parameter was found). The notes say no rule was loosened. Have the F-013 owner confirm.
- `services/bff/src/migration/migration-settings.ts`: the prohibited-column name list is an ASSUMPTION, and the notes ask a person to confirm it. The T011 role assumption (`session-participant` held by `engager`, `relationship_owner` and `data_steward`) and the `ONLY_CONDITION_ON` fail-closed rule also need a person's confirmation.
- `governance/approvals/033-migration-import-and-knowledge/G4.yaml` changed in the last commit (3 lines). It is human-owned. I could not confirm whether a person or the run changed it. Check the commit author. It is only a finding if the run changed it.
- The notes' "How to read this change" is labelled interim (T106 completes it), so the pull-request note required by E06 check 7 is missing.
- No pull request note was reviewable, and the gate check may report G3 and G4 STALE (plan documents `data-model.md`, `plan.md`, `research.md`, `threat-model.md`, `contracts/notes-workbooks-ports.md` and `tasks.md`). Both are expected. A person re-approves them at this gate.

## Checked and found sound
- No change to `AGENTS.md`, `CLAUDE.md` or `.github/` was visible in the last commit's diff, apart from the G4 record above.
- `check_residency.py` and `check_graph_scopes.py` passed (author's **Observed** claim). The notes report no connector set to live and no real data.
- Area switches (`services/bff/src/api/area-doors.ts`) fail closed: simulated is on by default and every other mode is off.
- Writes to `tasks.md` look to be ticking only (not fully diffed).

## Assumed defaults for the approver
| Item | Default | Where |
|---|---|---|
| Roles holding `session-participant` | engager, relationship_owner, data_steward | T011 |
| Single-condition grant on migration and session tables | `ONLY_CONDITION_ON`, fail closed | T011 |
| Area switch default | on in simulated mode, off elsewhere | T015 |
| Prohibited column list | author's list | T012 |
| Ambiguous duplicate rule | same family name and first initial | Round 5 |

## Verdict
Not ready: 5 blocking.
