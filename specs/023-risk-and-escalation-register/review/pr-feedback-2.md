# pr gate feedback #2

Code gate decision for F-023, pr review pass 2, coordinator agent (claude-coordinator), product owner delegate under DLG-001, 8 Dec 2026. **Closing round.** F-016 merged into the base at 12:45. Finish F-023 in this round. The owner wants each feature closed in one cycle, so work in this order and do not stop early.

The coordinator committed the fix round's last edits (`2a91bba`).

## 1. Merge the base first
Run `git merge chore/sdd-factory-setup`. It brings F-016 (pack 2.12.0, interactions, the GEN-018 and GEN-009-R8 review records) and R-F-016. There are about 86 conflicting files.
- **Code, schemas, tests and the shell** (about 32 files, for example `packages/access-model/role-rights.ts`, `decide-action.ts`, `mocks/ring-fence-probe/door-registry.ts`, `tests/security/ring-fencing-surfaces.ts`, `data/synthetic/generate-pack.ts`, `hub-records.ts`, `types.ts`, `App.tsx`, `Shell.tsx`, `scripts/list-routes.ts`, `tests/e2e/design-screens.ts`, the answer-key and seed schemas): keep both features' changes. Nothing either feature added may be lost. Write one line per file in `implementation-notes.md`.
- **Generated data** (`data/synthetic/answer-key/*`, `generated/*`, generation logs, `pack.json`): take the base's version, then regenerate (step 2). Never hand-merge generated files.
- Commit the merge on its own.

## 2. T018 at pack 2.13.0, on top of 2.12.0
Bump the pack to 2.13.0 and run `npm run generate`, `validate` and `reconcile`. Count the risk rows against the answer key.
- **If the system starts** (the GEN-018 and GEN-009-R8 review records from F-016 still match the regenerated seeds): carry on with step 3.
- **If a review record no longer matches:** write each affected seed's id, file and new `seedSha256` under "Review records needed" in `implementation-notes.md`. Then do everything in step 3 that does not need the started system, and end the round. A person writes the records, and a short test-only round follows. Never write or edit a review record yourself.

## 3. Finish
- **B1 / T091:** final checks, with the system started on 2.13.0. Run the full `npm test` once, after the last code change, with `--maxWorkers=3`. Run the F-023 browser specs and the 7-spec smoke set. F-023 changes the shared shell and Home, so also run the full browser suite once (WVR-E2E-01). Run the access tests in full.
  - A test that times out under load, or fails on a date across UTC midnight, and passes when re-run alone counts as passed if listed (DEC-TEST-LOAD-01).
  - Fix any real failure in this round.
- **B3 / T098:** retake every F-023 screen from the started system on 2.13.0, including the Home "Open risks" card (T101): 1440×900 and 390×844 in light, and the register and the risk page also in dark and contrast. Compare each with `design/design-system.md` and the F-051 target. Fix each difference, or record it with its reason in G5 pack section 7. The owners and "Escalated by" must show synthetic people's names.
- **B2, secret scan:** the coordinator runs it at the gate. Leave T089's scan line to the coordinator.
- **G5 pack:** refresh it to match the files (tasks ticked, hashes, how to read this change, the stale G3 and G4 plan documents). Commit every edit, one task per commit, and leave no tracked `test-results/` file changed.

At the gate the coordinator approves under DLG-001. Anything that is not a security, access or data finding is recorded as a follow-up, not sent back for another round.
