# Stop note — F-029 tasks stage

**Blocked**

## What I was doing
Running `/speckit-tasks` for F-029 (`specs/029-assistant-interface-for-other`). The governance step 1 is to confirm G3 is valid.

## What blocked me
**Observed:** `python3 governance/scripts/check_gate.py --feature 029 --gate G3` fails:

```
✘ G1: STALE — .specify/memory/constitution.md changed after approval (re-approve or raise a CR)
```

- `--no-chain` shows G3 itself passes (`GATE CHECK PASSED`). Only the chained G1 is stale.
- **Observed:** the constitution was last changed by commit `707b7868` (T146, "Owner applies the phase 7 rule changes"), after the approvals.
- AGENTS.md allows carrying on only for G3 stale on plan documents the tasks told the implementer to update, or G4 stale because of `tasks.md`. A stale G1 is neither, so under A1 it is a stop condition.

## Options
1. **Re-approve G1** (or the project-level approval it chains to) against the current constitution. Then re-run tasks. Consequence: the clean path, nothing else changes.
2. **Raise a change request** that records the constitution change as accepted for in-flight features. Consequence: slower, but leaves an audit trail.
3. **Confirm the chain check is wrong** (for example, if P11 should accept the owner's apply date for G1). Fix is in `governance/scripts/`, which is human-owned.

## Who decides
The gate owner / code owner (prabhasust under WVR-001).

## Last safe state
Branch `sdd/F-029`, commit `8752bc3a`. No files were changed except this note. `tasks.md` was not generated.
