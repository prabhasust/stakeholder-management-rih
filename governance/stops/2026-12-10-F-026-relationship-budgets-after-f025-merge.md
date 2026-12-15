# Stop note: F-026 relationship store-call budgets after the F-025 merge

**Needs input.**

## What I was doing
Fixing the full-suite failures that the base merge (cf536c3a1, F-025) showed on `sdd/F-026`. Four of the six are fixed and committed. This note covers one file: `tests/system/relationship-budgets.test.ts` (F-025 TS-33, NFR-001).

## What blocked me
The budgets are performance limits, so I did not raise them. The extra calls can only be removed by changing a read path, and earlier changes of that kind each needed a change request.

Numbers (**Observed**, this session, `npm test -- tests/system/relationship-budgets.test.ts` and a temporary debug test, since removed):
- `listNeedsAttention` (page size 5 and 100): 68 store calls against a budget of 62. The 68 are 39 single-record reads that came back 404, 2 that found an interaction, 26 list reads and 1 access-log write.
- Register list for a holder against a caller without the profile: holder 53, without 48. The difference is 5 against a limit of 3.

Cause (**Observed**):
- `contactOf` (`services/bff/src/register/register-facts.ts`) reads every link of the people. F-006's second check (`draftOwnerOfArtefact` in `services/bff/src/access/access-reads.ts`) then reads `interaction <id>` once for each linked record that is not already known as an interaction. It does this to find out whether the link points at another user's draft (CR-F016-02 A).
- A commitment, issue or risk is never an interaction, so each of those reads returns 404.
- F-026 seeded links from people to its own records: 10 commitments (5eed0005-…61xx), 6 issues (5eed0006-…61xx) and 5 risks (5eed0009-…61xx). The holder sees all of them, which makes 21 of the 39 reads that return 404. The other 18 are base records (F-021 commitments 80xx, F-023 risks 70xx, one 5eed000e).
- Without the F-026 reads the door would make about 47 calls, within its budget.
- F-026 changed no relationship or register code. The calls grow because of its data.

**Inferred:** In the test file, every call after the first counts 68. A first call in a fresh system counted 59, most likely because the mock's request log keeps only the latest 100 entries and start-up traffic pushes this request's earliest entries out. So 68 is the true count.

## Options (each needs a person's decision; 1 and 2 need a change request)
1. **A read option for last-contact reads.** This works like F-021's `artefactsAreCommitmentIds` (CR-F021-12). Needs attention and the register list use links only to match interactions they have already read as the user. They could tell F-006 so, and F-006 would skip the per-link `interaction` read.
   - Saves all 39 reads.
   - Cost: a change to the F-006 read options and to `contactOf` callers, which affects security. A change request against F-006, F-014 and F-025 is needed, with a security review.
2. **Batch F-006's draft check.** Ask the store about all unknown linked ids of one reply in one `listIn("interaction", "id", …)` read, instead of one `readRecord` each.
   - An id that is missing from the reply counts as not found. A failed read still drops every link (fail closed).
   - Saves about 37 reads and helps every door that reads links.
   - Cost: a change to F-006 access-control code. A change request and a security review are needed.
3. **Re-baseline the budgets in `nfr-verification-plan.md` for pack 2.18.0.** This is a human decision on a performance limit, and I recommend against it: the calls grow with every linked commitment, issue or risk that is seeded.
4. **Accept the failure for now**, with a waiver until option 1 or 2 is built.

## Who decides
Tech lead (read path and security review) with the product owner (budget, NFR-001).

## Last safe state
`605d9c3ac1`, the last fix commit on `sdd/F-026`. Root and web type checks pass (exit 0). `relationship-budgets.test.ts` fails 3 of 9 as described above. No change was made for it.
