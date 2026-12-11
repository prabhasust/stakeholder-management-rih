# Independent review: pr gate

Pass: 2

Blocking findings: 0

Gate check: relied on the earlier pass: G3 STALE for `plan.md`, `data-model.md`, `quickstart.md` (T073 told the implementer to update them) and G4 STALE for `tasks.md` (ticks plus the appended Phase 13 tasks T077, T078). Expected; a person re-approves them here.

## Earlier findings
1. T077 / T-RATE-01 intermittent: **fixed as asked, cause still unknown.** **Observed**: `tests/unit/public-sources-limits.test.ts` passes (7 of 7) in my run, alongside the local-pack contract test. The implementer reports five alone-runs passing and changed no limiter or clock code, so the cause of the earlier 12-arrival failure was not found. The feedback asked for three passing runs and the counts are unchanged, so this is not blocking; see worth fixing.
2. CR-F037-07 local-pack schema: **fixed.** `specs/048-local-data-pack-at/contracts/local-pack.schema.json` diff adds only the four kinds and the two service ids to `serviceIdentityId` (the permittedViewers values). **Observed**: `tests/contract/local-pack.test.ts` 6 of 6 pass. Base `maxItems` 10000 is on another line; confirm at the base merge.
3. Test evidence / scan / traceability: **deferred by the feedback** to the laptop after the base merge (full `npm test`, secret scan, `check_traceability.py` including NFR-INT-01 and T078 trace ids). I did not re-run them. A person must see them at the code gate.

## Blocking
None.

## Worth fixing
- `tests/integration/local-start-simulation.test.ts` (`describe("F-043 local start")`): the `{ timeout: 300_000 }` was removed, so at the 5 s default one case ("FR-030 prints a ready line for each part...") times out (5,043 ms; implementer observed it) because this feature added two parts to the start. A test that passed before the branch fails by default now. A person must choose: a longer limit for this file (as sibling start tests have) or a faster start. The implementer left it undecided, as the feedback told them to; do not merge with it red.
- T077 cause: record in implementation-notes why the 12-arrival case failed earlier, or note that it was load on the full run. An intermittent rate test can fail again in the full suite (the verification run had about 40 five-second timeouts under load).
- T078: notes say `test-results/register-duplicate-timing.json` is identical to the committed version, but the working tree shows it (and `test-results/interaction-store-calls.json`) modified against HEAD (84 and 40 lines changed; present before my run). Restore both with `git checkout -- test-results/` before the commit so the PR carries no churn.
- Verification-failure round: `register-person-page.test.ts` fails on a one-day seed date shift, in files this branch did not touch (Inferred, not confirmed on main). A person or the owning feature should confirm it is not caused by the F-037 seed items before merge.
- The PR body must copy "How to read this change" from implementation-notes (line 207).

## Assumed defaults for the approver
| Item | Default taken |
|---|---|
| Local-start timeout | Left at 5 s default; person decides (see above) |
| Pack version | Not raised this round; F-037 takes the next pack after the base merge (feedback point 5) |

## Checked and found sound
- Observed: the two tests above pass; the schema diff is the minimum asked for; `tasks.md` diff ticks only T077 and T078.
- Implementer reports (Inferred, not re-run by me) build, lint, type-check, residency and graph-scopes passing.
- `local-start-simulation.test.ts` diff adds only the two seed-to-part entries; no assertion removed.
- Earlier-pass soundness points (limiter numbers, credentials only in `Authorization`, simulated mode only, no connector live, threat-to-test mapping) are unchanged by this round's edits.
