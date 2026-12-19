# G10 restart decision: F-045 implement (coordinator, under DLG-001)

**Ready for review.** Written 18 Dec 2026 by the coordinator (`claude-coordinator`), under DLG-001. This is the written decision that restarts implement after the stop in run F-045-20261218T122900-a58b (verify-fix: `npm run lint` exit 1, cause not found).

## Why the lint step failed (coordinator's diagnosis)

- The verify log holds only the two `npm run lint` header lines. ESLint printed nothing, and the token-use check printed nothing either, not even its "0 findings" line. When both child steps print nothing, they did not run to completion. A finding would have printed a message. **Inferred**: an environment failure in that job, not a code finding.
- In the same job, the implement step ran `npm run lint` and it passed (**Observed** in the job log).
- F-045 changes no file that lint depends on: `package.json`, `package-lock.json` and the ESLint config are the same as on the base (**Observed** with `git diff`).

Ruling: run `npm run lint` again. If it passes, carry on. If it fails again with no output, record that in `implementation-notes.md` and stop; do not edit code to chase it.

## Rulings for this run

1. **Seed records exist now.** merge-step (commit 33361627351) had the driver write `governance/approvals/004-sign-in-with-entra/directory-review-GEN-035.yaml` and `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R25.yaml`, both version-only under WVR-SEED-01. Build T094 to T104 now, test first.
2. **T035, moved values.**
   - Re-record the six pinned hashes in `tests/unit/messaging-seed.test.ts` from the generated data. This follows the F-039 precedent: first diff the seeds and show that only `packVersion`, `generationId` and `reviewRecordId` moved, then re-record.
   - `tests/unit/f009-pack.test.ts`: regenerate with `npm run generate` so that the committed data says `GEN-009-R25`, matching the generation log and the record.
   - Weaken no assertion.
3. **Store-request budgets (T058 budget cases, T060, `f022-store-budgets`): most restrictive option. Do not raise any budget.**
   - Budget increases are the product owner's decision (DEC-F022-BUDGETS, -2 and -3). They are not the builder's, and not the coordinator's.
   - Build T060's batched reads so that each list makes as few store requests as F-006 reads allow.
   - Record the measured counts for the list, for the item and for a list of 50 rows, and the `listIssues` role-filter count.
   - Leave the budget cases as written. Do not skip them, mark them as expected to fail, or loosen them. Leave T058's budget cases and T060 unticked if they still fail.
   - Name the gap in the G5 pack as open item **OI-F045-BUDGETS** for the product owner, with the counts and the two options: (a) raise the budgets to the measured counts; (b) keep the budgets and cut store calls.
4. **T113 (Spectral) and the secret scan** are a person's. Record them as `not run` and leave T113 unticked.
5. **H7, the size of the 113 tasks:** decided by the coordinator under DLG-001. F-045 is built as one feature of 113 tasks, as approved at G4. Record this under "Base facts" in place of the ASSUMPTION.
6. **Full `npm test`:** do not run it in this round (WVR-E2E-01). The coordinator runs the gate suite at the pr gate. T108 records the full suite as "not run (coordinator gate suite at G5)".
7. **Pack numbering:** F-045 holds packVersion 2.32.0, GEN-035 and GEN-009-R25 on its branch. Other features hold the same numbers on theirs. Do not renumber; the second branch to merge renumbers at merge-step. The record-store rule ids RS-47 to RS-52 may collide in the same way, and that is handled the same way.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
