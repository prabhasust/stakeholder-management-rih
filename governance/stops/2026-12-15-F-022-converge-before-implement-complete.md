# Stop note — F-022 converge run before implement is complete

**Ready for review** (status: Blocked)

## What I was doing
Running `/speckit-converge` for F-022 (non-interactive).

## What blocked me
- **Observed**: `tasks.md` has 85 tasks; 18 are ticked (T001, T002, T004 to T019) and 67 are open, including T003 and every task in Phases 3 to 10.
- **Observed**: `governance/packs/022-issues-positions-and-message/` holds G2, G3 and G4 packs and the analysis report. There is no G5 pack and no merged G5 pull request. Converge requires every G5 PR to be merged first.
- **Observed**: `check_gate.py --gate G4` reports G3 STALE for three contract files: `contracts/issues-positions-bff.openapi.yaml`, `contracts/record-store-f022.openapi.yaml` and `contracts/message-library-answer-key.schema.json`. T002 and T021 told the implementer to edit these files, so this staleness is expected and I did not stop for it. A person re-approves them at the code gate.

## Why I did not append tasks
Every remaining piece of work is already an open task in `tasks.md`. A Convergence phase now would only repeat those tasks under new IDs, so I changed nothing. `tasks.md` is unchanged. No `uat.md` or `G6-pack.md` was written, because there is no finished implementation to assess.

## Options
1. **Continue `/speckit-implement`** until T003 and T020 to T085 are done, get the G5 PRs merged, then re-run converge. I recommend this.
2. **Accept a partial feature**, with the owner choosing which stories move to a follow-up feature (OI-F022-TASKS-01). Converge would then run against the reduced task list.

## Who decides
The F-022 owner, or the coordinator under DLG-001.

## Last safe state
Commit `1aefdba7` on `sdd/F-022`. The working tree already held uncommitted changes when this run began. I made none of them.
