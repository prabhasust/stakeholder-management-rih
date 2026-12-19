# Stop: F-042 T001 — the base fails type check

**Status: Blocked.** G01 stop note. Feature F-042, task T001, branch `sdd/F-042`, last safe state `dbf79901` (clean tree; nothing was edited by this run apart from this note and `implementation-notes.md`).

## What I was doing
T001 says to run the base checks before any change and "Any failure: stop with a G01 note". I ran them in order and stopped at the first failure.

## What blocked me (Observed, run in this session)
| Command | Result |
|---|---|
| `npm run build` | passed (`foundation: all placeholders build-accepted`) |
| `npm run lint` | passed (`token-use: 0 findings`) |
| `npm run type-check` | **failed, 1 error** |
| `npm test`, `generate`, `validate`, `reconcile`, `probe` | not run (stopped at the failure) |

The one error, on an unmodified checkout:

```
tests/system/record-cursor.test.ts(89,53): error TS2345: Argument of type '{ scopes: RecordScope[]; hubUserId: string; personaKey: string; groupIds: string[]; roles: string[]; clearance: ...; }' is not assignable to parameter of type 'SeededHubUserEntry'.
  Property 'simulated' is missing in type '...' but required in type 'SeededHubUserEntry'.
```

The file belongs to an earlier feature (last touched by F-022 work, `8a300fa8`). F-042 does not touch it. A later change made `simulated` a required field of `SeededHubUserEntry`, and this test's fixture was not updated. F-042's own person-token work (T003) reads `seeded-hub-users.json` and relies on that field, so a red type check on the base would hide any type error F-042 adds.

## Options
1. **A person (or the F-022 owner) fixes the fixture on the base branch** (add `simulated: true` to the object at line 89), then restarts F-042 under G10. Cleanest; no F-042 commit touches another feature's test. *Recommended.*
2. **Authorise a one-line fix inside F-042** as a recorded exception to the "touch only what the tasks require" rule. Faster, but puts another feature's test change in this pull request.
3. **Waive the base type-check for this one error**, recorded as a known base failure. Not recommended: later F-042 type errors could hide in the same red run.

## Who decides
The tech lead / product owner (single-approver waiver WVR-001 in force for the named approver). I did not choose an option myself because every option either changes another feature's file or weakens a base check.

## Also noted for the restart
- T001 other base values (Observed): `packVersion` `2.31.0` (so `2.32.0` at T035); routing ids end at R16; 25 files in `data/synthetic/seeds/`; ports 3443 to 3454 taken, 3455 to 3457 free; SYS-016, SYS-025, SYS-026 still `data_classes: []` with `residency: "<must be Australia>"`, `status: "not_approved"`; `DEC-F042-OI01` and `WVR-PERF-01` are both present in `governance/decisions/DECISIONS.md`.
- T035 will stop again for two version-only directory seed review records (by design, DEC-F042-01).
