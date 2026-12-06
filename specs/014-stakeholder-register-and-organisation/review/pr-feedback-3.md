# pr gate feedback #3

Code gate decision 3 for F-014 (coordinator agent under DLG-001, 6 Dec 2026). This answers the pr review pass 4 blocking finding. The coordinator diagnosed both causes (Observed on this branch at 17:45):

1. **records-offline (TS-41, NFR-003).**
   - `npx vitest run --config vitest.offline.config.ts` run on its own finishes in **334 s**: 140 of 142 files pass, with 1,210 tests passed and 2 failed. The 2 failures are item 2 below.
   - The child run's hard `timeout: 240_000` in `tests/integration/records-offline.test.ts` is too short since T037 added the F-014 suites. That is the whole timeout cause.
   - Decided: raise that timeout to 600_000 ms. Add a comment saying why: F-014 added the register and internal-people suites, and the measured run is 334 s. Raise the Vitest test timeout for that one test to match.
   - Record it in implementation-notes.md as the diagnosis (Observed by the coordinator).
2. **f009-every-change-kind (12 steps target-refused) and f009-joiner JNR-02.**
   - Cause: `data/synthetic/directory/generation-log.json` still has GEN-009-R2 `review.outcome: "pending"` with `recordSha256: null`. The product owner has since recorded `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R2.yaml` (commit b5c5619, seedSha256 ce50287b... matching sys-001-changes.json), so the identity mock's seed-review check refuses the changes only because the log was not refreshed.
   - Decided: re-run the generator step that records reviews in the generation log (`npm run generate`, as it did for GEN-012), so that GEN-009-R2 shows `outcome: approved` and the review record's sha256.
   - Confirm that `sys-001-changes.json` (ce50287b...) and `sys-001.json` (d548438a...) are byte-identical before and after. If either changes, stop.
   - Commit the refreshed log. Do not edit the review file.
3. Then run `npm test`. Every test must pass, and `npm run test:perf:register` must pass. Also run the build, lint, type-check, and the graph-scopes and residency checks (with /usr/bin/python3 first on PATH). Record each result as Observed.
4. Restore the tracked test-results files (`git checkout -- test-results/`) before committing. Then stop at the pr gate.
