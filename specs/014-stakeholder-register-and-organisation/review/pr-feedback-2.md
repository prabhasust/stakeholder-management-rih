# pr gate feedback #2

Code gate decision 2 for F-014 (coordinator agent under DLG-001, 6 Dec 2026). This answers the pr review pass 3 blocking findings and the stop note `governance/stops/2026-12-06-014-pr-list-budget-needs-contract.md`, which it clears.

1. **TS-39 list store-call budget.** The requirement is NFR-001 (at least 95% of list and record page loads in 3 s or less, at least 95% of searches in 5 s or less). The store-call counts are this feature's own plan proxy, set in nfr-verification-plan.md. Decided: option 2, a recorded plan change.
   - **CR-F014-10:** the list budget becomes **at most 24 store calls**, the measured 22 plus a margin of 2. The person budget stays at 8 and the organisation budget at 16.
   - The coordinator accepts it under DLG-001, for re-approval by a person at G5. Update TS-39 in test-strategy.md and nfr-verification-plan.md, list CR-F014-10 under "Plan documents updated", and keep the batching from round 1.
   - **Condition:** `npm run test:perf:register` must pass in full, including the NFR-001 timing assertions, not only the store-call counts. If the timing fails, stop and say so.
   - Option 1 (a multi-id `listUnderMany` on CON-08, aiming for the original 6) goes as a PROPOSAL to the F-005 owner in sandbox-handoff.md and replanning-items. Do not build it here.
   - Option 3 (dropping last contact from the list cards) is rejected: it changes FR-002 and A-06 behaviour.
2. **F-009 files (finish item 3 of decision 1).**
   - (a) Set `reviewRecordId` in `data/synthetic/config/directory-changes.json` to `GEN-009-R2`, under CR-F014-07 (extended).
   - (b) Run `npm run generate`, then `npm run validate`. Commit every regenerated file. `npm run generate` rewriting the generated files is expected and approved here.
   - (c) Record in implementation-notes.md (Observed): the sha256 of `data/synthetic/seeds/sys-001-changes.json`, and a statement that its 14 changes (CHG-SIM-001 to 014, the same ids and kinds as GEN-009-R1) are unchanged apart from the version fields. Show the diff command used.
   - (d) Check that `data/synthetic/seeds/sys-001.json` is still sha256 d548438a6e28... (GEN-012). If it changed, stop.
   - (e) `governance/approvals/004-sign-in-with-entra/directory-review-GEN-012.yaml` **exists** on this branch (Observed by the coordinator; commit 7beb4a1). Re-run f009-joiner JNR-02 and give its real cause if it still fails.
   - (f) After this, the only tests allowed to fail are those refused because `change-records-review-GEN-009-R2.yaml` is not yet recorded by the product owner. Name each one. Do not write that file.
3. **records-offline.** Re-run it on its own, not in the full suite. If it passes alone, record it as load timing (Observed). If it fails alone, diagnose it.
4. Run the build, `npm test`, and the graph-scopes and residency checks (with /usr/bin/python3 first on PATH), and record the results. Restore the tracked test-results files with `git checkout -- test-results/` before committing.

Then stop at the pr gate.
