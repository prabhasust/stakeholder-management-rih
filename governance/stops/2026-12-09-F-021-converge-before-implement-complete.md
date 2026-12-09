# Stop note — F-021 converge cannot run yet (G01)

**Blocked.**

## What I was doing
Running `/speckit-converge` for F-021 (`specs/021-commitments-and-obligations`). Converge's governance step 2 requires all G5 PRs for the feature to be merged by humans.

## What blocked me (all **Observed** this session)
1. **G5 is not met.** `check_gate.py --feature 021 --gate G5` reports "no approval record at governance/approvals/021-commitments-and-obligations/G5.yaml". There is no G5 pack for F-021 under `governance/packs/021-commitments-and-obligations/` (only G2, G3, G4 and the analysis report). No implement PR has been merged.
2. **Implementation is unfinished.** `tasks.md` has 26 ticked and 77 unticked tasks. Phases 4 to 11 are mostly not started. Converge assesses a finished implement pass, so it would only list work that `tasks.md` already lists.
3. **The earlier implement stop still holds.** `implementation-notes.md` records a stop: the pack is at 2.15.0, and the system refuses to start without these two review records.
   - `governance/approvals/004-sign-in-with-entra/directory-review-GEN-021.yaml`
   - `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R11.yaml`

   Neither file exists now. Both are under `governance/approvals/**`, which no agent may write.

## Not a blocker (carried on per AGENTS.md)
`check_gate.py --gate G4` also reports G3 STALE for `contracts/commitment-bff.openapi.yaml`. T001 told the implementer to fix defects there, and `implementation-notes.md` ("Plan documents updated") lists the change. A person re-approves it at the code gate.

## Options
| Option | Consequence |
|---|---|
| A. The product owner writes the two review records. Then re-run `/speckit-implement` to finish T027 onward, then converge. | Restores the intended order. Recommended. |
| B. Run converge now anyway, with a person overriding the G5 requirement. | Adds little: the 77 open tasks are already in `tasks.md`. The system-dependent findings could not be assessed. |

## Who decides
The product owner (review records) and the tech lead (order of stages).

## Last safe state
Branch `sdd/F-021`, commit `a6398ed8`. Per `implementation-notes.md`, type-check and lint pass for the code written so far, and the system-start tests have not run.

## Changes made by this run
This note only. `tasks.md`, `spec.md`, `plan.md` and code are untouched. No `uat.md` or `G6-pack.md` was written, because the core step did not run.
