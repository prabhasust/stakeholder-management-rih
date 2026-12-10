# Independent review: pr gate

Pass: 2

Blocking findings: 4

Scope note: I read `implementation-notes.md` (rounds 6 to 9), counted ticked tasks in `tasks.md`, and listed `connectors/`, `mocks/`, `services/bff/src/{migration,knowledge,onenote}` and `apps/web/src/features/migration`. I did not run the test suites or the gate check for G5. Test results below are the author's **Observed** claims, not mine. Items counted by me are marked **Observed (reviewer)**.

## Earlier findings (pass 1)
1. Feature mostly unbuilt: **Partly fixed, still blocking.** The two mocks (`mocks/onenote-notes/`, `mocks/excel-workbooks/`) and the workbooks connector read path now exist. Still missing (**Observed (reviewer)**): no notes connector (CON-06; `connectors/` has no notes directory), `services/bff/src/{migration,knowledge,onenote}/routes.ts` still hold the 501 stub, and `apps/web/src/features/migration/` holds only `migration-types.ts` (no screens). Notes say 33 of 107 ticked (my count of `[x] T` lines in `tasks.md` gave 9 ticked and 75 open, so the two counts disagree and the notes' figure is unverified).
2. Blocked storage tasks (CON-08 columns): **Fixed.** Round 6 records the decisions and the F-005 contract and F-003 schema changes (tests passed, author-observed).
3. Earlier test failures not cleared: **Not fixed.** Rounds 8 and 9 report about 430 failures from the missing review record for seed GEN-024 and GEN-009-R14. No `directory-review-GEN-024.yaml` exists (**Observed (reviewer)**). No clean changed-file run and no full `npm test` exists. Round 9 could not run vitest at all.
4. Engager `export` right removed (CR-F033-02 part E) and earlier security tests edited: **Not fixed.** Nothing in the notes shows the security lead's approval.
5. Pack bump and checks: **Partly fixed.** Pack 2.18.0 and the schema pins are done. `check_residency.py`, `check_graph_scopes.py`, gitleaks, Spectral, the full test run, the browser specs and the smoke set did not run in the latest rounds. F-026 also holds 2.18.0, so a renumber is needed.

## Blocking
- `tasks.md`, `implementation-notes.md` Rounds 8 and 9: the notes say no code changed in those rounds and "Every remaining task (T035 onward) has a started-system test". The BFF doors, the notes connector, the knowledge and OneNote doors and every screen are not built, and 24 contract operations still answer 501. Approving builds a fraction of the feature. Fix: finish the implement stage, or have a person decide to split the feature and replan.
- Missing seed review records for GEN-024 and GEN-009-R14 (`governance/approvals/004-sign-in-with-entra/`, human-owned; `governance/stops/2026-12-10-F-033-seed-review-records.md`): every started-system test fails, so nothing built since round 6 is proven against a running system, and no clean test run exists. Fix: a person writes the two review records, then run `npx vitest run --changed <base>` and the full `npm test` and show them clean.
- Access-model change without owner approval (`tests/unit/access-decide-action.test.ts`, `data/synthetic/access-answer-key.ts`, `tests/security/access-role-matrix.test.ts`, `tests/security/access-export-create-log.test.ts`): the engager's `export` right was removed and security tests edited, and `access-export-create-log.test.ts` grants a right inside the test, so no real role covers that path. Fix: the security lead approves part E and the changed coverage in writing, or revert both.
- Required checks not evidenced (A6): `check_residency.py`, `check_graph_scopes.py`, gitleaks, Spectral, full `npm test` and the browser specs are `not run`. Fix: run all five checks plus the residency and graph-scope scripts in the G5 round.

## Worth fixing
- `scratch-summ.mjs` is untracked in the repository root; the notes say to delete it before the PR.
- Notes round 7: T033 failing-first run was only inferred, and T032's code is not proven by a started system (box correctly left open). The workbooks mock accepts any ZIP-signed upload up to 65,536 bytes until the real blank-workbook hash is passed (gap against the mock specification).
- `implementation-notes.md` "Pending contract changes": four missing 403s, ten missing 400s, the `no-text-found` reason and the `editedValues` limits are open; `tests/contract/record-door-conventions.test.ts` carries a list of 7 known gaps. A person must decide each gap and the F-013 owner should confirm the RDC-03 change.
- Assumed defaults (below) need a person to confirm, particularly the prohibited-column list in `services/bff/src/migration/migration-settings.ts`.
- The "How to read this change" note is per-round and interim (T106 completes it); no pull-request note exists yet (E06 check 7).
- The gate check may report G3 STALE for `data-model.md`, `plan.md`, `research.md`, `threat-model.md` and `contracts/notes-workbooks-ports.md` (expected, listed first for re-approval), and G4 STALE if `tasks.md` changed by more than ticks.
- The earlier pass noted `governance/approvals/033-migration-import-and-knowledge/G4.yaml` changed in a commit; I did not re-check the author.

## Checked and found sound
- The new mocks have tests that were seen failing first (T026, T027, T028 per the notes) and have 18, 21, 9 and 4 passing cases (author-observed).
- Pack 2.18.0, schema pins and the earlier-row exemption helper (`tests/support/f033-earlier-rows.ts`) are narrow and documented.
- Area switches fail closed (`services/bff/src/api/area-doors.ts`); no connector set to live; no human-owned file change is visible from the notes apart from the items above.
- The run stopped rather than writing the human-owned review records, which is correct.

## Assumed defaults for the approver
| Item | Default | Where |
|---|---|---|
| Roles holding `session-participant` | engager, relationship_owner, data_steward | T011 |
| Single-condition grant on migration and session tables | `ONLY_CONDITION_ON`, fail closed | T011 |
| Area switch default | on in simulated mode, off elsewhere | T015 |
| Prohibited column list | author's list | T012 |
| Ambiguous duplicate rule | same family name and first initial | Round 5 |
| Header-only file / over-long key / over-wide table | `empty` / `bad_row` / `bad_data` `too_large` | Round 7 |
| Mock key | run-bound token per seeded hub user | Round 7 |

## Verdict
Not ready: 4 blocking.
