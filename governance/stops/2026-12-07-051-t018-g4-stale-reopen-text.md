# Stop: T018 reopen, G4 stale because of task text (F-051)

**Blocked**

- **Date:** 7 Dec 2026
- **Feature:** 051-design-system-families-for, branch `sdd/F-051`
- **Who stopped:** implementer subagent started by the coordinator (claude-coordinator) under G09 to redo T018
- **Who decides:** the coordinator under DLG-001 (G4 is a delegated gate for F-051), or the product owner

## What I was doing
Starting the reopened T018 (person page to `design/design-system.md` §12.1, per `review/coordinator-review-phase1.md` items 1 to 7). B08 rule 1 and the task brief say: run `check_gate.py --gate G4` before the first edit and stop if it fails.

## What blocked me
Observed, `python3 governance/scripts/check_gate.py --gate G4`, exit 1:

```
✘ G4: STALE — specs/051-design-system-families-for/tasks.md changed after approval (re-approve or raise a CR)
```

The G4 record (`governance/approvals/051-design-system-families-for/G4.yaml`, sha256 `fdbd08b3391f…`) was bound at commit `818fe44`. `git diff 818fe44 HEAD -- tasks.md` shows two kinds of change:

1. Boxes ticked `[ ]`→`[X]` on T039, T040, T008, T009, T016, T017, T019. AGENTS.md lets the implementer carry on past these.
2. **A text change to T018:** `(REOPENED by the coordinator 7 Dec 11:10: fix the person page per review/coordinator-review-phase1.md, then tick and STOP)`. This is not a box tick and was not made by the implementer, so the AGENTS.md exception does not cover it. A1 says a stale approval is a reason to stop.

No file was edited before the stop, apart from this note.

## Options
| Option | What happens |
|---|---|
| A. Coordinator re-approves G4 under DLG-001, bound to the current `tasks.md` hash, recorded as claude-coordinator | The reopen text becomes part of the approved tasks. Restart T018 under G10. Quickest. |
| B. Remove the "(REOPENED …)" text from T018 in `tasks.md` and keep the reopen only in `review/coordinator-review-phase1.md` | The diff becomes ticks only, which AGENTS.md lets the implementer carry on past. No new approval is needed. Restart T018 under G10. |
| C. Product owner re-approves G4 | Same as A, but slower. |

Recommended: A or B.

## Last safe state
`HEAD` of `sdd/F-051` when this note was written (`e9cd66d`, plus the fix agent's uncommitted work, which I did not touch). I made no code change.
