# Stop note — F-030 — directory review records missing

**Blocked.** Feature 030-one-click-briefing-pack, stage implement, task T011 and every later task that starts the whole system.

## What I was doing
Continuation run. T009 and T010 are done and ticked. T011 built pack 2.31.0 (25 seed files, all stamped 2.31.0). `npm run generate`, `validate` and `reconcile` pass (**Observed**, by the implementer; I re-ran the T009 tests, seed-routing and the seal tests myself and they pass).

## What blocked me
The new pack changes `sys-001`, so the directory generation becomes GEN-034. Every test that calls `startSystem()` now stops with (**Observed**):

`The seed GEN-034 has no review record yet. A person must review it and write the record at governance/approvals/004-sign-in-with-entra/directory-review-GEN-034.yaml.`

The generator also logs `change-records-review-GEN-009-R24` as pending (`data/synthetic/config/directory-changes.json` now says R24, as F-015 did for R23). Both paths are under `governance/approvals/**`, which is human-owned. I did not write them.

Effect: T011's test ("`npm test` passes") cannot pass, so T011 stays unticked. T012 to T040 run through `startSystem()`, so their tests cannot fail or pass for the right reason until the records exist. T018 to T020 were already blocked by DEC-F030-03.

## Options
1. A person reviews the GEN-034 directory seed and the R24 change records and writes both YAML files, as for GEN-033 and R23. Recommended: it is the control this rule exists for.
2. Re-plan so the pack does not change `sys-001`. This changes the approved plan (FR-029) and scope. Not recommended.

## Who decides
The tech lead or the code owner who holds the directory review role.

## Other things found in this run
- Fixed `services/bff/src/briefings/seal.ts` (a T008 file). A signature with a changed last character could still open a seal, because the last base64url character of a 32-byte signature carries two spare bits. It now requires the canonical text. The test `refuses a wrong signature` was flaky for that reason and is now stable (24 seal tests pass).
- `npm test` on the base is still not green for reasons outside F-030 (implementation-notes.md, T001).
- `tests/contract/served-contracts.test.ts` fails until T013 lists `briefing-bff.openapi.yaml`.
- Plan documents changed by tasks are listed in implementation-notes.md. G3 and G4 may show stale for those; a person re-approves at the code gate.

## Last safe state
Last commit `0ef6deb4`. Everything since is uncommitted in this worktree (T009 to T011 files and the seal fix). Lint passed. Type-check printed no errors (exit code not read). Start-up tests fail as above, so the branch is not fully green.

## To restart (G10)
Write the two review records, then run `/speckit-implement` for F-030 again. Start at T011, then T012.
