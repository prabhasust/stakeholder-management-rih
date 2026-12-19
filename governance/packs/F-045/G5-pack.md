# G5 pack: F-045 Policy and consultation watch

**Needs input.** 110 of 113 tasks are ticked. Behaviour is built and proved in simulation. T035, T060 and T113 stay open, and each waits on a person. The full test run and the scans also wait for a person.

## What changed
Policy watch list and item screens, suggestions (accept, reject, link, unlink), receipt recording and refresh, the watch read job with failure handling and read health, the approved-source rule, the start path, docs. Read `specs/045-policy-and-consultation-watch/implementation-notes.md` ("How to read this change", "Security close", "Plan documents updated").

## Evidence (Observed, this session, 2026-12-19)
- Gate check: `check_gate.py --feature 045 --gate G4` reports G3 STALE for `plan.md` only. T112 told the implementer to update `plan.md`, so this is expected. A person re-approves it at this gate.
- `npm run build` ✔, `npm run lint` ✔ ("token-use: 0 findings"). `npm run type-check` printed no error lines; I did not capture its exit code.
- `check_residency.py` ✔ (0 region problems, 12 unrecorded locations, existing). `check_graph_scopes.py` ✔.
- `npx vitest run tests/integration/policy-watch/store-budgets.test.ts tests/unit/f022-store-budgets.test.ts`: **5 failed**, the known budget conflict (below).
- Tests run this round: the two budget files only. Not re-run: `--changed`, browser specs, the smoke set and the full `npm test`. The full `--changed` run needs an idle machine (it took 4,846 s last time) and was not repeated. The earlier rounds' results are in `implementation-notes.md`.
- Security scan, secret scan, Spectral: **not run** (no scan command; the secret scan and Spectral are a person's, per the coordinator's ruling 4).

## Open item OI-F045-BUDGETS (for the product owner)
Budgets are not raised (DEC-F022-BUDGETS; coordinator ruling 3). The reads are batched through F-006 as the user.

| Case | Budget | Measured |
|---|---|---|
| list, 1 row | 10 | 11 |
| list, 50 rows | same as 1 row, within 10 | 21 |
| item page, 50 people and 50 issues | 9 | 18 |

Causes: the settings read, the one access-log entry, and the store's 30-value limit on a non-id `whereIn` (`SHARED_VALUE_BATCH_SIZE`), which splits 50 values into two requests.
Options: (a) raise the budgets to the measured counts; (b) keep the budgets and cut store calls (for example by changing F-006's reads, which is another feature's interface).
T060 and the budget cases of T058 stay unticked.

## Needs a person
- T035: a clean full `npx vitest run --changed main` on an idle machine. Nine failures from the last 233-file re-run were never named.
- Not fixed earlier: `record-door-conventions` sc_010 (14 findings on `policy-watch-bff.openapi.yaml`, RDC-12 and RDC-06), and the 5000 ms timeouts in `generation-log.test.ts` and `generate-directory.test.ts`.
- T113: Spectral findings (H4), then CR-F045-13.
- H6: re-approve the plan documents listed under "Plan documents updated".

## Human gate
A person reviews this pack and approves or rejects G5. The agent does not approve, merge or mark the gate passed.

## Sources used
| Path | Version | Hash |
|---|---|---|
| specs/045-policy-and-consultation-watch/tasks.md | as in branch | not computed |
| specs/045-policy-and-consultation-watch/implementation-notes.md | as in branch | not computed |
| specs/045-policy-and-consultation-watch/review/coordinator-g10-decision.md | 2026-12-18 | not computed |
