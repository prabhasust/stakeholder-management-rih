# Implementation notes — F-026

## Verification failure (fix-failures round) — not fixed, needs a person

**Failing tests** (`.sdd-verify/verify.log`, line 3039-3040), both in `tests/integration/commitment-pack.test.ts` (F-021's test, merged):
- `fr_032 the 34 earlier commitments are unchanged, except that the three stored "overdue" ...`
- `fr_032 every item of earlier features other than those three and the reminder setting is byte-identical`

**Cause (Observed / Inferred):**
- Observed: both tests call `baseSeed()`, which runs `git show a6398ed8:<records seed>` (`BASE_COMMIT`, line 17).
- Observed: in this checkout `git cat-file -t a6398ed8` reports "Not a valid object name". The repository is not shallow, and the commit does not exist in it. F-021 was squash-merged (c729b7c7), so the pre-merge base commit is no longer in history.
- Inferred: `git show` therefore throws, and both tests fail. The log keeps no stack trace, so this is not confirmed.
- Observed: F-026 changes nothing under `data/` and does not touch this test. The failure is not caused by F-026.

**Why I changed nothing:** the fix is to choose a new base for the "earlier items" comparison. Options are a commit that exists on `main`, or a checked-in snapshot of the earlier seed. That is a decision about a merged feature's test. Skipping or weakening the tests is not allowed. I also could not run vitest here (the command needed approval, which I did not bypass), so I could not see the exact error.

**Next human action:** decide the new base for `BASE_COMMIT` (or a snapshot fixture) and raise it as a change to F-021's test.
