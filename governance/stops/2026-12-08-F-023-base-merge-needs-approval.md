# Blocked: F-023 closing round cannot run `git merge`

**Needs:** the coordinator (product owner delegate, DLG-001). Written 8 Dec 2026.

## What I was doing

pr feedback 2, step 1: `git merge chore/sdd-factory-setup` (base head `b97e7df`) into `sdd/F-023`.

## What blocked it

**Observed**: the command answered "This command requires approval". `.claude/settings.json` does not list `git merge`
in `allow`, and this run has no one to approve it. A second form (`--no-commit --no-ff`) and a read-only conflict
preview (`git merge-tree`) got the same answer. I did not rebuild the merge from other git commands.

## What was not done

| Point | State | Waits for |
|---|---|---|
| 1. Merge the base | not done | approval to merge |
| 2. T018, pack 2.13.0 on 2.12.0 | not done | step 1 (2.12.0 is only on the base) |
| 3. B1 / T091 final checks | not run | step 2 |
| 3. B3 / T098 screenshots | not taken | step 2 |
| 3. B2 secret scan | the coordinator's | - |
| 3. G5 pack refresh | not done | steps 1 to 3 |

## State left behind

- Last safe state: `a994fab`. No merge is in progress. No source, test, data or pack file changed in this round.
- **Observed** at that state: build, lint, type check, residency (12 locations unrecorded) and Graph scopes pass.
  Tests were not run. The system does not start at pack 2.13.0 on this branch (see `implementation-notes.md`).
- `test-results/debug-t016.txt` is untracked and was left alone.

## Options

1. **Recommended.** A person runs `git merge chore/sdd-factory-setup` in `.sdd/worktrees/F-023`, leaves the conflicts
   unresolved, and starts the round again. The agent resolves them as pr feedback 2 says and finishes steps 2 and 3.
   Stop the snapshot commits until the merge is committed, so that none records conflict markers.
2. A person allows `git merge chore/sdd-factory-setup` for this run and starts it again. This changes what an agent may
   do, so it is the owner's choice.
3. A person does the whole merge. The round then starts at step 2, but the "keep both features" notes for each file
   fall to that person.
