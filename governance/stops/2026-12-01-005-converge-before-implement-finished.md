# Stop note: F-005 converge run before implement has finished

**Blocked.** Feature 005-record-store-connector-and, stage converge, branch `sdd/F-005`. Written under G01.

## What I was doing

Running `/speckit-converge` for F-005. The G4 gate check passed (**Observed**: `GATE CHECK PASSED`, waiver WVR-001 noted).

## What blocked me

The converge governance step 2 requires all G5 PRs for the feature to be merged by humans, and the skill requires `/speckit-implement` to have run to completion on the current `tasks.md`. Neither is true (**Observed**):

- `tasks.md` has 28 tasks ticked (T001 to T028) and 70 unticked (T029 to T098). The wip commit message "89 tasks ticked" does not match the file.
- There is no `governance/packs/005-record-store-connector-and/G5-pack.md` and no merged G5 PR.
- `mocks/record-store/`, `connectors/record-store/` and `services/bff/src/` do not exist, so Stories 1, 2, 4, 5 and 6 and most of Story 3 are unbuilt.
- The earlier stop `governance/stops/2026-12-01-005-seed-names-vs-isolation-test.md` is still open. I found no written G10 decision, and T029 is still unticked.

Appending a Convergence phase now would only restate 70 tasks already in `tasks.md` under new IDs. I did not do that. I changed no file except this note. `tasks.md` is unchanged and no `uat.md` or `G6-pack.md` was written, because a G6 pack over an unbuilt feature would claim evidence that does not exist.

## Options

1. **Record a decision on the open stop (Option 1, 2 or 3 and the `foundation-scan` regex), then re-run `/speckit-implement` to finish T029 to T098 (recommended).** Run converge after the G5 PRs are merged.
2. Re-run converge anyway as a status check. Every finding would be `missing` and would duplicate existing tasks; not recommended.

**Decider:** the tech lead, with the product owner informed.

## State of the branch

- **Last safe state:** `f579ddd` plus an uncommitted edit to `specs/005-record-store-connector-and/implementation-notes.md` (not mine).
- **Building:** not confirmed in this run. The earlier stop note says type-check fails on purpose and `npm test` is red for the unbuilt mock.

## To restart (G10)

Written human decision on the earlier stop, then `/speckit-implement` for F-005, then G5 review and merge, then `/speckit-converge`.

## Closed on 1 December 2026 (G10 restart decision)

**Closed.** Decided by the product owner, who also holds the tech lead role under WVR-001, and already done in this branch:
- Option 1 is chosen: `tests/unit/answer-key-isolation.test.ts` compares JSON keys, not raw text.
- `tests/security/foundation-scan.test.ts` flags only a string literal assigned to a secret-like name.
- The base branch is merged in. The generator is F-048's, and the pack is `srih-local-pack` 2.1.0, not 1.1.0.
What this note describes is no longer true. Do not stop for it again; continue from T029.
