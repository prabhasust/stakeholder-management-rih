# Stop note: F-004 converge, implement has not finished

**Blocked**

## What I was doing
Running `/speckit-converge` for F-004 (`specs/004-sign-in-with-entra/`), branch `sdd/F-004`.

## Checks (Observed, this session)
- G4: `python3 governance/scripts/check_gate.py --feature 004 --gate G4` passed (WVR-001 waiver noted).
- All G5 PRs merged by humans: **fails**. There is no G5 pack under `governance/packs/004-sign-in-with-entra/` (only G2, G3, G4 and the analysis report), the branch has no feature commits past `d4cd202`, and no PR exists.
- `tasks.md`: 3 of 141 tasks are ticked (T005, T006, T009); 138 are open. T001 (install the eighteen packages) was never done, so almost every later task has not started.
- `.specify/scripts/bash/check-prerequisites.sh` was refused in this session (permission denied), so I read the feature folder directly. This did not change the result.

## Why I stopped
Converge assesses code after implement has run on the current `tasks.md`, and requires the G5 PRs to be merged. Neither is true. Running now would append about 138 "missing" tasks that duplicate the existing ones, and would add a Convergence phase on top of an unfinished plan. The skill's governance step says to stop here and not run the core step. I wrote nothing to `tasks.md`, `spec.md` or `plan.md`, and no `uat.md` or `G6-pack.md`.

## Options
1. Resolve the earlier stop (`2026-12-01-004-sign-in-with-entra-npm-blocked.md`): allow `npm install --save-exact` for the 18 packages, or a person runs T001. Then re-run `/speckit-implement`, get the G5 PR reviewed and merged, then re-run converge. Recommended.
2. If you want a converge report on the 3 finished tasks only, say so. It would be all "missing" and of little use.

## Who decides
Tech lead (also product owner under WVR-001).

## Last safe state
Branch `sdd/F-004` at `d4cd202` plus the uncommitted changes listed in the earlier stop note. This run changed nothing but this file.
