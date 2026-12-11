# Independent review: pr gate

Pass: 2

Blocking findings: 4

Gate check (G4, run this session): G3 STALE for `data-model.md`, `plan.md`, `contracts/admin-answer-key.schema.json`, `contracts/cross-feature-deltas.md`; G4 STALE for `tasks.md`. Expected per AGENTS.md (tasks told the implementer to update the plan files; later tasks were added). A person re-approves them at this gate. I relied on the G0 to G4 records for earlier gates. No other stale approval.

Human-owned files: no change by the run found in `AGENTS.md`, `CLAUDE.md`, `.github/**`, `prompts/**`. Not re-diffed against the base ref in this pass (the environment variables were not available to me).

Tests run (Observed, this session, narrowed per WVR-E2E-01): `admin-contract-deltas` (10 of 10 pass), `interaction-types-topics` (all pass), `accountability-pack` (2 fail), `f009-record-not-exposed` (1 fails), `ai-capture-pack-safety` (5 fail). I did not run build, lint, type check, the security scan, the browser specs or the full `npm test`. The implementer's notes say the full suite and the full e2e have not run either.

## Earlier findings (Pass 1)
| # | Finding | Now |
|---|---|---|
| 1 | 23 of 40 tasks not built | Fixed in the main: 40 of 43 are ticked; admin screens, BFF routes, runbook and 11 browser specs exist. T039, T040, T043 are still open (see blocking 1). |
| 2 | `admin-contract-deltas` 4 failures | Fixed (10 of 10 pass). |
| 3 | Full-suite result unknown (T043) | **Not fixed** (blocking 1). |
| 4 | `commitment.reminders` form | Fixed: the coordinator's feedback 2 records "A-T015-01: F-021 reminder format" as decided. |
| 5 | `interaction-types-topics` fr_026 503 | Fixed (the whole file passes). |

## Blocking
- `specs/034-administration/tasks.md` T039, T040, T043 (unticked): the close-out is not done. `specs/034-administration/evidence/` does not exist, so the P21 picture check and the comparison table (T039) are not met. The full `npm test`, the full `npm run test:e2e` and the security scan are `not run` (`implementation-notes.md`, rounds 2 to 4). Nothing proves the build is green, and the stale-record stop "converge not ready" asked for exactly this run. Fix: a person runs `ADMIN_SHOTS=1 npm run test:e2e -- admin-screenshots`, the full suite in pieces, and the scan; then the implementer ticks T039, T040, T043 and records the results.
- `tests/security/f009-record-not-exposed.test.ts` (P-01) fails: `services/bff/src/admin/usage-marks.ts` line 18 imports `MembershipRecord`, so a third file reaches the membership record outside the two the test allows. This weakens an access control that a security test guards. The implementer correctly did not widen the allowlist. Fix: a person decides, either to move the read behind `directory-access` (preferred, keeps the test as it is) or to approve the wider allowlist with a recorded reason.
- `tests/integration/accountability-pack.test.ts` (fr_018 "138 issues" and "base seed byte for byte") fails: the seed now has 139 issues and the extra `PACK-ADM-0001` to `PACK-ADM-0030` rows are counted as part of the base. F-034's seed rows break an earlier feature's pinned test, and the notes list it as "not fixed". A merged feature's test going red because of this branch is a regression. Same cause likely behind `tests/unit/messaging-seed.test.ts` fingerprints and `all-hub-users-sign-in` (listed by the implementer; I did not confirm them). Fix: make these tests separate F-034 rows by the `PACK-ADM-` prefix (the plan's stated reason for that prefix), or have a person approve re-recording each fixture.
- `check_traceability.py --feature 034 --stage implement` fails on NFR-OPS-07 (no test) and `npm run probe` is `incomplete` (notes, run 2). T040 (e) lists NFR-OPS-07 as "out of scope and not built", but no approved change request or baseline decision says so. A person must decide: approve the cut in a G3 change request, or build it. Fix: record that decision, then make the traceability check pass or name the exception.

## Worth fixing
- `tests/unit/ai-capture-pack-safety.test.ts`: pins `F020_PACK_VERSION = "2.23.0"` and fails 5 cases (fr_038, syn_saf_01, syn_tim_01, syn_saf_02). Mostly caused by the base moving to 2.26.0, not F-034, but the notes say three cases are untraced. Use `tests/helpers/pack-version.ts` and trace the rest.
- The working tree is not clean: uncommitted edits to `tests/integration/admin-log-values.test.ts`, `record-validation-reference.test.ts`, `tests/system/commitment-links.test.ts`, `tests/unit/admin-access-report-page.test.tsx` and `implementation-notes.md`, and generated files under `test-results/` (some deleted, some modified). Feedback 2 asked for a clean tree. Commit the test fixes as a task commit, and restore or leave out the `test-results/` files.
- Test edits that change expected values (`commitment-links` bru_09 now only checks "a retired role"; `record-validation-reference` leaves out `measure.target.*` and `notification.*` from the defaults check) loosen assertions. Each reason is plausible, but the approver should confirm them.
- `implementation-notes.md` says feedback 2 saw 17 of 43 ticked while the file shows 40; the run history is long and partly contradictory. Replace the round notes with one "How to read this change" and one not-built list at G5.
- Carried from Pass 1: Rule ids and pack versions (2.26.0 now) in the plan files should match the code; `build-state-scan.ts` relaxation for `features/admin/` needs approver confirmation; commits are not in the `T### [FR-###]` form.

## Checked and found sound
- Contract deltas (D-03, D-06, D-15) are now met: `admin-contract-deltas` passes 10 of 10 (Observed).
- FR-026: the interaction types come from one source and the F-016 setting door writes through; `interaction-types-topics` passes unchanged (Observed), matching the product owner's point in feedback 2.
- Accessibility and speed browser specs passed 85 of 85 per the notes (Inferred from the notes; not rerun by me).
- The implementer's stops are honest: no test skipped, no approval written, no protected file edited, and unresolved reds are listed rather than hidden.
- No secret, real data, live connector or non-Australian region seen in what I opened (Inferred; the security scan did not run).

## Assumed defaults for the approver
| Item | Default taken | Note |
|---|---|---|
| `commitment.reminders` form | F-021 object form | Decided by the coordinator in feedback 2 |
| Rule ids | RS-32 to RS-35 | Plan files should match |
| Item ids | `PACK-ADM-NNNN` | Lets tests separate F-034 rows |

Verdict: Not ready, 4 blocking. The feature is built; what remains is evidence (full suite, scan, pictures) and four decisions or fixes: the membership-record read, the earlier-feature pack tests, NFR-OPS-07, and the close-out tasks.
