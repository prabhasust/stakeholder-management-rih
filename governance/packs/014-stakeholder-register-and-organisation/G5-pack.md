# G5 pack: 014-stakeholder-register-and-organisation, prepared by agent for human review

**Blocked**: a partial implementation. 7 of 40 tasks are done. The remaining tasks need generator runs (`npm run generate`), which this session could not run. Nothing is committed, pushed or opened as a PR (`prompts/implement-guardrails.md`).

## 1. What you are approving (first 12 characters of SHA-256)

| File | Hash |
|---|---|
| `specs/014-stakeholder-register-and-organisation/tasks.md` (ticks only) | a51396287a56 |
| `specs/014-stakeholder-register-and-organisation/implementation-notes.md` | 29ba259f5bd2 (before this pack was written) |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (1.3.0) | 1a1c4d33f5b3 |
| `connectors/record-store/record-store-connector.ts` | 5bdc91002042 |
| `connectors/record-store/port.ts` | 4b6aa100b2dc |
| `mocks/record-store/change-set.ts` | df66533cf49c |
| `mocks/record-store/directory-sync.ts` | a8b5999961d3 |
| `packages/access-model/decide-action.ts` | f01ea125f52b |

The full list of changed files is `git status` on `sdd/F-014`. Each file is named in `implementation-notes.md` ("How to read this change", the Progress table, "Changes to another feature's files").

## 2. Summary in five lines

- T001 and T002: the register BFF contract is checked (19 doors). A test helper now handles the recursive tree schema (finding F1). Four plan documents were updated for the audit-context rules.
- T003 and T007 (CR-F014-01): CON-08 and the records mock gain all-or-none change sets, history earlier and new values for a test-only audit context, `Above`/`Under`/`In`, the directory sync's upsert (RS-18), and four organisation fields.
- T005 and T009 (CR-F014-04): no role may create, edit or delete an internal person (`directory_owned`, receipt `action`).
- The tests failed first (Observed) and now pass, except part E (the hidden-middle hierarchy), which waits for pack 2.6.0 (T014) as T007 says.
- T004, T006, T008, T010 to T040 are open: identity seed, answer key and pack 2.6.0 generation could not run here.

## 3. Trace coverage

Covered by tests this run: FR-010, FR-011, FR-012, FR-014, FR-020, FR-021, FR-023, FR-024, FR-025, FR-028, NFR-DAT-01, NFR-SEC-A11, SIM-CON-04, SIM-CON-06, SIM-CON-08, SIM-MCK-05, FS-REG-05, FS-ACC-01, FS-ACC-02 (TS-01, TS-14 unit, TS-15/25/28 history parts, TS-32 store, TS-34, TS-44 store). `check_traceability.py --stage implement`: **FAILED**, with 25 requirements that have no test yet (listed in `implementation-notes.md`). Each is owned by an open task.

## 4. Review results

No E-review has been run on this code. A builder never arranges its own review (A1 rule 11).

## 5. Assumptions and open questions

Seven `ASSUMPTION:` entries are under "Decisions taken by default" in `implementation-notes.md`. Owner: tech lead at G5. The ones to read first:

- The `$filter` limit is now 8,000.
- The audited column list.
- `verified` defaults to true in the mapping.
- The mock does not refuse a user's write of an internal person; the BFF does.

Open for a person (see "For a person" in the notes):

- Install the binaries in the worktree, then run lint and type-check.
- Run the generators.
- Decide on mock-side enforcement (would need a CR).
- Re-approve the four updated plan documents (G3 STALE is expected).

## 6. Changes since last approval

First G5 pack for F-014.

## 7. Agent self-check

| Check | Result (Observed unless noted) |
|---|---|
| build | ✔ (`npm run build`) |
| test | partial: the new and F-005/F-006 suites pass. Expected failures: part E (T014) and `served-contracts` (T016). Environment failures: the offline and boundary suites, because the worktree has no `node_modules/.bin` |
| lint | **not run**: `./node_modules/.bin/eslint` is missing in the worktree |
| type check | **not run**: `./node_modules/.bin/tsc` is missing |
| security scan | not run |
| residency | ✔ (`check_residency.py`: 0 problems, 12 unrecorded locations, warnings only) |
| graph scopes | ✔ (`check_graph_scopes.py`: 0 problems) |

No human-owned file was edited. Rules followed:

- No new dependency.
- No test was deleted or skipped.
- Two pinned contract-version assertions in F-005 tests were updated 1.2.0 → 1.3.0, as F-007 did before.
- Synthetic data only, simulated mode only.

No stop event. No injection suspect.

## 8. Recommendation (agent's recommendation, not a decision)

**Reject G5 for now, as incomplete.** The CR-F014-01 and CR-F014-04 foundations are ready for review now. Install the worktree's dependencies and run the generators, then resume the implement stage from T004.
