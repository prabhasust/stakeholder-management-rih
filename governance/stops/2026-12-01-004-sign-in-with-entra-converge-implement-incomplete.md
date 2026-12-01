# Stop note: F-004 converge, implement is only 20 of 141 tasks

**Blocked**

## What I was doing
Running `/speckit-converge` for F-004 (`specs/004-sign-in-with-entra/`), branch `sdd/F-004`, non-interactive.

## Checks (Observed, this session)
- G4: `python3 governance/scripts/check_gate.py --feature 004 --gate G4` passed (WVR-001 waiver noted).
- All G5 PRs merged by humans: **fails**. `governance/packs/004-sign-in-with-entra/` holds only G2, G3, G4 and the analysis report. No G5 pack exists, no PR exists, and `git log` shows no feature commit past `e9d5f50` (packages only).
- `tasks.md`: 20 ticked, 121 open (`grep` count). T019 to T035 (identity mock), T036 to T053 (backend), T054 to T056 (local start), T057 to T080 (web app) and everything after are not started.
- `.specify/scripts/bash/check-prerequisites.sh` is not executable and `bash <script>` needs approval in this session, so I read the feature folder directly. This did not change the result.

## Why I stopped
This stop differs from the earlier converge stop (`...-converge-before-implement.md`): the packages block is cleared and T001 to T018, T025 and T026 are done. But the condition that stop describes is still true. Implement has not finished the current `tasks.md`, and the G5 PRs are not merged. Converge now would append about 121 "missing" tasks that duplicate open ones, and add a Convergence phase on an unfinished plan. The skill's governance step says to stop and not run the core step. I wrote nothing to `tasks.md`, `spec.md` or `plan.md`, and no `uat.md` or `G6-pack.md`.

## Options
1. Re-run `/speckit-implement` for F-004 until T141 (it resumes at T019), get the G5 PR reviewed and merged, then re-run converge. Recommended. See `...-implement-partial.md` for the split option (identity mock, backend, web app as separate G5 packs).
2. If you want a converge report on the 20 finished tasks only, say so. It would be nearly all "missing" and of little use.

## Who decides
Tech lead (also product owner under WVR-001).

## Last safe state
Branch `sdd/F-004` at `e9d5f50` plus the uncommitted working-tree changes listed in `...-implement-partial.md`. This run changed nothing but this file.
