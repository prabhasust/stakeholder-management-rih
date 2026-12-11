# G01 stop note: F-037 implement

**Blocked** (waiting on human action H1; everything else is done)

Date: 2026-12-10. Branch `sdd/F-037`. Mode: simulated.

## What stopped the run
`tasks.md` says: if only start-path tasks and tasks that depend on them remain, stop with a G01 note. That is now true. The started system refuses the re-derived identity seed until a person writes its review record. The review check was not turned off.

## Done: 64 of 76 tasks ticked
T001 to T023, T028 to T057, T060 to T062, T067 to T073, T076.

## Not done: 12 tasks (all need the whole system to start, or come last)
T024, T025, T026, T027, T058, T059, T063, T064, T065, T066, T074, T075.

## Human actions needed
1. **H1.** Write two version-only review records under `governance/approvals/` (ids and seed hashes are in `implementation-notes.md`, "Failures left for a person"):
   - `GEN-025`: `governance/approvals/004-sign-in-with-entra/directory-review-GEN-025.yaml`
   - `GEN-009-R15`: `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R15.yaml`
2. Decide the F-048 `contracts/local-pack.schema.json` change: it needs four new `kind` values and two persona ids (G3 change request, as CR-F037-05). `tests/contract/local-pack.test.ts` fails until then.
3. Confirm three version-only edits (pack version 2.18.0 to 2.19.0) in other features' contracts: `specs/006-access-model/contracts/access-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json`. `npm run generate` failed without them.
4. Restore `test-results/interaction-store-calls.json` and `test-results/register-duplicate-timing.json` (rewritten by test runs; `git checkout` was refused to the agent).
5. Review and commit the regenerated data and seeds (nothing is committed).
6. Re-approve G3 for the plan documents corrected in T073 (listed in `implementation-notes.md`, "Plan documents updated").
7. Then restart the implement stage: T024 to T027, T058, T059, T063 to T066, T074 (full suite, quickstart, residency and graph-scope checks) and T075 (threat-to-test table, secret scan H3).

## Open questions
- "A position of another organisation" (T035) cannot be checked, because `readDirectoryChanges` receives only a position; what was meant?
- A limiter wait uses up one of the three tries (T051), because `connectors/shared/` may not change. Accept, or change shared code?

## Not run
Security scan, `check_residency.py`, `check_graph_scopes.py`, full `npm test`, browser specs.
