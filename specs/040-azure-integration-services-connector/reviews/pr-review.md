# Independent review: pr gate

Pass: 1

Blocking findings: 1

Gate check (G4, run read-only): STALE for `data-model.md`, `plan.md`, `quickstart.md`, `research.md`, `threat-model.md`, `contracts/azure-integration-services.openapi.yaml`, `contracts/messaging-port.md` (G3) and `tasks.md` (G4). The approved tasks told the implementer to update the plan documents, so this is expected. `tasks.md` differs by more than ticks: T046 to T049 ticked, and a new "Phase 12: Convergence" with T050 appended by the converge stage. A person re-approves G3 and G4 at this gate. I ran no check for G5.

## Blocking
- `data/synthetic/seeds/sys-020.json`, `data/synthetic/generated/pack.json`, `implementation-notes.md` "Round 2 stop": T042 (raise the pack version to 2.19.0) and T043 (final run after the seed review records) are not done. `sys-020.json` and the generated files were rewritten at `packVersion` 2.18.0, the version already on the base, so seed content changed with no version raise. Three other features' contracts hold 2.18.0 as a constant, and no approved change request covers them. The agent correctly stopped, but approving the PR as it stands merges a seed change with no version raise and no product-owner review records (`GEN-025`, `GEN-009-R15`). Fix: a person approves a change request to move the three constants (as F-026 did), then T042 and the seed review records, then T043. Alternatively the person records a decision to merge at 2.18.0 and defers T042/T043.

## Worth fixing
- `test-results/register-duplicate-timing.json`: a tracked timing report from another feature (F-014) is modified by the test runs (84 lines of timing noise). It is unrelated to F-040, so restore it from `HEAD` before merging (task-scope check 1).
- `tasks.md` T050 is still open: a stale sentence in `implementation-notes.md` ("Documents against the code (T039)") says `plan.md` "still says" the old held-aside wording. It is a documents-only fix.
- `implementation-notes.md` records one departure from test-first (T019/T020 state and rule modules written before their tests). It was closed afterwards by T046 mutations, and 16 mutations were each seen failing and restored. I accept this, but it is a recorded departure.
- Test evidence for this round is partial. The last full `npm test` was in the earlier G5 round, before the base merge. Round 2 ran only the F-040 suites and the changed set. WVR-E2E-01 asks for one full `npm test` in the round that writes the G5 pack, so run it after T042.
- The pack's G6 text says "Full build, full test run and security scan: not run" for round 2. Five checks are required before "done".

## Checked and found sound
- **Observed in this review:** `npm run type-check` and `npm run lint` pass. Vitest ran 27 files, 325 tests, all passing, covering `tests/unit/con-22*`, `tests/integration/con-22*`, `tests/security/con-22*`, `tests/contract/con-22*`, `all-seeds-pack-version` and `foundation-scan`. Build, the security scan and the full suite were not run by me.
- **Output counts:** the seed file `sys-020.json` holds 2 fault fixtures (`FAULT-SYS-020-DUPLICATE`, `FAULT-SYS-020-MALFORMED`). The 18 messages (6/6/2/1/1/2 under FR-025) are built from `messaging-events.ts`. Tests (`flows-seed-reconcile`, the answer-key comparison with 43 cases) assert the 18 + 2 counts and the answer-key results against what the connector observes. I read these assertions and did not recount the output by hand.
- **Test strength:** `con-22-answer-key-comparison.test.ts` and `tests/helpers/con-22-answer-key.ts` read the key, not the test, to decide what is expected. Six key-copy mutations each fail the comparison. T047's health change (a request limit and a request id) was written test-first, with 3 of 3 failing first.
- **Code change since HEAD:** `messaging-connector.ts` `isReachable` now waits for a slot under the limiter and sends `x-ms-client-request-id`. It returns a typed `Outcome` with `throttled` on failure, and `waitForSlot` is exported from `vendor-call.ts`. The change is small and readable, with comments that say why.
- **Protected files:** `git diff HEAD --stat` shows no change under `.claude`, `AGENTS.md`, `CLAUDE.md`, `prompts/`, or `governance/` apart from the agent-owned `governance/packs/.../G6-pack.md`. Plan-document edits are the wording-only T049.
- **Safety:** no connector set to live, no secret found (`foundation-scan` passes; the earlier lock-token false positive was fixed by renaming values, not by changing the scan). Residency and graph-scope checks were recorded as passing in the notes (not re-run by me). The "How to read this change" note exists in `implementation-notes.md` and matches the file layout.
- **Scope:** changes are limited to F-040 files, the declared change-request files, and the seed/pack regeneration with `seeds-before.json` fingerprints refreshed (the check itself is unchanged).
