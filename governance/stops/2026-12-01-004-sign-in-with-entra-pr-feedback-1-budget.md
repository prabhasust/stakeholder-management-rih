# Stop note: F-004, pr feedback #1, run budget used up

**Blocked** (not by a rule or a design problem: the session's run budget ran out before the task list was finished).

STAGE: implement (applying pr gate feedback #1)  FEATURE: 004-sign-in-with-entra

## What I was doing

Applying `specs/004-sign-in-with-entra/review/pr-feedback-1.md`: the seven findings from `reviews/pr-review.md`, then continuing implement from T019 in order, test first, as the feedback asks.

## What is done (Observed in this session)

- **All seven findings fixed**, each with a test that failed first or a recorded failing run:
  1. T013 secret store: code removed, test failed (missing module); a stub that never throws failed 3 of 5 tests; code restored, 5 passed. Recorded in `implementation-notes.md`.
  2. `environment-profile.ts`: strict Ajv; schema path from `__dirname`; plain `ProfileError` for a missing or non-JSON file.
  3. `create-local-certificate.ts`: replaces a certificate with under 7 days left or one openssl cannot read; plain message on a folder or openssl error.
  4. `run-manager.ts`: refuses with an error when at the limit and holding only the default run.
  5. `mock-token-verifier.ts`: header comment says any audience is accepted and each caller judges it.
  6. `implementation-notes.md`: the `architecture.md` change is attributed to the plan stage; the second half of T017 is stated and is now closed by T022, T028 and T029.
  7. `vitest.config.ts` excludes `.sdd/**`; a probe test failed first.
- **Tasks ticked: 55 of 141**: T001 to T043 and T045 to T056. T044 is half done (the backend TLS test exists) and is not ticked.
- Checks run in this session: build, type-check, lint, `npm test` (66 files, 282 tests), residency and graph-scopes all passed.

## What is not done

T044 (its web dev server half is written with T070), T057 to T141: the web app and its tests, the fault modes beyond `throttled`, CON-01 and its tests, the generated seed and the answer key, the NFR and security evidence, the pipeline proposals, the architecture update (T133), the "How to read this change" note (T138) and the G5 pack. Neither required stop has been reached: T104 (waits for F-048 to be merged and this branch to take the base branch) and T125 (waits for the named reviewer's directory review).

## Options

1. **Restart implement from T057** (recommended). The branch builds and tests pass, so it restarts from where it stands. Under G10, the written decision can be the same as pr feedback #1.
2. Split the feature at this point, as the earlier implement stop note offered: the identity mock, the backend and the one-command start (T001 to T056 less T044) are a usable unit. This needs the tech lead's decision and a re-scoped G5 pack; I did not take it.

## Who decides

The product owner, who also holds the tech lead role under WVR-001.

## Branch state

Builds and passes all checks listed above. **Nothing is committed**: the sdd driver commits when the feature is merged, as the feedback says. The last committed state is `e9d5f50`; every change from this and earlier sessions is in the working tree. Restart from the working tree; do not reset it.

## Things a restart should know

- `implementation-notes.md` lists the files each task changed, and the deviations (T037 to T044 were written code-first; four of those tests were proved able to fail by deliberate breakage, four were not).
- `npm run start:local` without the test-only `--identity-seed` still stops on the old F-003 seed until T120 to T125 regenerate it. That is intended.

STATUS: stopped
