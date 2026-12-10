# Stop note — F-033 implement, round 8

**Needs input**

## What I was doing
Continuation run of `/speckit-implement` for F-033. First unticked tasks: T003, T025, T029, T032, then T035 onward (Phase 5).

## What blocked me
Pack 2.18.0 (T025) re-derived the directory seed and the F-009 change-record seed. Their review records do not exist, and `mocks/shared/seed-review-check.ts` refuses to load a generated seed without an approved record. This is the control for FR-033 / threat T-30, so I did not work around it.

- `GEN-024` (directory seed, pack 2.18.0): `governance/approvals/004-sign-in-with-entra/directory-review-GEN-024.yaml` is missing (log: `pending`).
- `GEN-009-R14` (change-record seed, pack 2.18.0): `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R14.yaml` is missing (log: `pending`).

Both paths are under `governance/approvals/**`, which is human-owned. Earlier packs were reviewed by the product owner (see `b9ef798d`, `0881e697`).

**Observed:** `npm test -- tests/system/notes-workbooks-started.test.ts` fails with `The seed GEN-024 has no review record yet` before any F-033 part starts.

## Tasks affected
- T029 is written, and fails for this reason only. T032's code is written but cannot be proven, so both stay unticked.
- T025's `npm test` on the new version and its "every mock's start-up test" step cannot run.
- T035 to T037, and every later task whose test starts the system (most of Phases 5 to 11), cannot be seen failing or passing. I did not write that code unproven, because the guardrails require each test to fail first and pass after.
- T003: `npm ci` is refused by the permission rules, and the full `npm test` does not finish within the run limit, so no baseline count exists.

## Options
1. A person reviews both generated seeds and writes the two review records, then re-runs `npm run generate` so the log holds their hashes. Consequence: unblocks T025, T029, T032 and Phase 5 onward. **Recommended.**
2. Revert pack 2.18.0 to 2.17.0. Consequence: contradicts T025 and the answer key; not recommended.

## Who decides
Product owner (the reviewer of earlier seed generations).

## Last safe state
HEAD `b433f99c` plus the uncommitted working-tree changes from rounds 6 and 7. `npm run type-check`, `npm run lint` and `npm run build` passed in round 7. I ran no checks in this round, because I made no code change.
