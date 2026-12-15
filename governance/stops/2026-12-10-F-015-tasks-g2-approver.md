# Stop note — F-015 tasks stage

**Blocked**

## What I was doing
Running `/speckit-tasks` for F-015 (015-role-lens). The first step is `check_gate.py --feature 015 --gate G3`.

## What blocked me
Observed, this session:
```
GATE CHECK FAILED
  ✘ G2: approver 'claude-coordinator' looks like a bot or agent account
```
`governance/approvals/015-role-lens/G2.yaml` names "Coordinator agent (claude-coordinator)" as approver. The gate script rejects agent accounts as approvers. The approval files are human-owned, so I cannot change them. The G3 check depends on a valid G2.

## Options
1. A human product owner re-approves G2 under their own name. Tasks can then run. (Recommended.)
2. A human raises a change request or amends the delegation rule if agent approval under DLG-001 is meant to be allowed. This needs its own review, because the script and approval policy are human-owned.

## Who decides
Product owner / tech lead.

## Not done
No tasks.md written. The author-self-check was not run because there was nothing to check. `setup-tasks.sh` was also not executable (permission denied), and I did not work around that.

Last safe state: commit 54ccc44a on `sdd/F-015`. Restart under G10 on a written human decision.
