Ready for review

# G4 pack — F-021 Commitments and obligations — prepared by agent for human review

**Approver**: tech lead. Under WVR-001 the product owner holds the role. `/speckit-analyze` output is in `analysis.md`; its Critical Issues Count is 0 (§6). The agent did not start the implement stage.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/021-commitments-and-obligations/tasks.md` | `2970caa2c65f78e20b3844801311a08a25444f77443d2bb0ebb93e39acdfcdcc` |

(Hash from `sha256sum` on the file as left, **Observed**. This pack is not hashed.)

## 2. Summary

- 103 tasks in 11 phases, built test first (T098, T099 and T106 to T109 were added by feedback 1; T100 to T105 are not used).
- Tasks gate feedback 2 applied: T053 (failing TS-17 test with its unreadable-schedule alert part) now comes before T052; T085 (failing logging test) and T106 (its build) moved after T076, the last door, to the start of Phase 11; T108 added to the FR-029 coverage row; the Dependencies section states both orders.
- Every requirement id of `spec.md` has a task (39 of 39).
- MVP: Phases 1 to 4 (US1, with the pack and the rules package).

## 3. Decisions for you

1. **DEC-F021-01 is listed** in `integration-catalogue.yaml` SYS-006 (two-step, read only). T049 to T052 are unblocked. `plan.md` (DEC-F021-01) and `test-strategy.md` (TS-18) still carry the older "blocked" wording. They are deliberately not edited; the catalogue governs, and `tasks.md` has a note for the implementer.
2. **WVR-PERF-01** is approved (expiry F-036 G4 or 31 Mar 2027). T083 runs quick checks only; the 95th percentile measures are T107's hand-off.
3. **Task count.** 103 follows from 36 FRs, 10 change requests and a generator extension.

## 4. Sandbox and people's items (not marked passed)

OI-F021-01 to -03 and -06 (sandbox, T090), OI-F021-04, -05, -07, -09, -10 (owners, T096). No task claims them as met.

## 5. Checks

| Check | Result |
|---|---|
| Build, test, lint, type check, scan | not run (no code changed at this stage) |
| `check_gate.py` G3, traceability | not run again after feedback 2; the last passing run is recorded in `analysis.md` |

## 6. Analysis result

Full report: `governance/packs/021-commitments-and-obligations/analysis-report.md` (a copy of `specs/021-commitments-and-obligations/analysis.md`). The Critical Issues Count of 0 is stated in its Metrics section. One low finding is open (N1, the plan wording above).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/021-commitments-and-obligations/tasks.md` | tasks gate feedback 2 | `2970caa2c65f` |
| `specs/021-commitments-and-obligations/analysis.md` | tasks gate feedback 2 | this stage |
| `specs/021-commitments-and-obligations/review/tasks-feedback-2.md` | reviewer feedback | this stage |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
