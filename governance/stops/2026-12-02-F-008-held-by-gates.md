# Stop note — F-008 continuation run: every unticked task is held by a person-owned gate

**Blocked**

## What I was doing
Continuation of `/speckit-implement` for F-008 (102 of 124 tasks ticked, 22 unticked). I re-checked each gate condition that `tasks.md` names as a stop condition.

## What blocked me (all **Observed** this run)
| Condition | State now | Evidence |
|---|---|---|
| OD-2: four CON-12 entries approved in the Graph permission register | Not met | `governance/standards/graph-permission-register.yaml` has no audit or labels entry |
| OD-3: each Graph fact in ADR-003 confirmed by a person | Not met | every cell in ADR-003's three "Confirm" columns is still "Confirm" |
| OD-1: F-005 merged | Not met | `git merge-base --is-ancestor sdd/F-005 HEAD` fails; F-005 is paused at 39 of 98 tasks |

## Tasks held, and by which condition
- **OD-2 and OD-3:** T086 to T096 (CON-12, the audit and labels mock, the forward job, the label mapping).
- **Needs the `sys-010` mock, so held with the above:** T098, T099 (register "all three" mocks), T101 (needs the CON-12 `SPEC.md`), T102, T110, T112.
- **OD-1 (F-005):** T104 to T107, T124 (Dataverse adapters).

I did not register two of three mocks, write a partial test, or stub CON-12: each would leave a task half done or request a Graph permission before a person approved it ("No code requests a Graph permission before the register entries are approved", tasks.md Phase 5).

## Options
1. **Approve OD-2 and OD-3** (security lead, client approval for application permissions; connector engineer confirms ADR-003 against Microsoft documentation). Then re-run implement: T086 to T102, T110 and T112 can all proceed with no F-005. Recommended.
2. **Merge F-005** (or take it into this branch). Unlocks T104 to T107 and T124 only.
3. **Accept F-008 as built without US3** and send the 22 tasks to a later change request. A person decides; this changes the scope of an approved artifact.

## Who decides
Security lead and connector engineer (options 1), tech lead (options 2 and 3).

## Last safe state
Commit `98207f7` (`wip(F-008): build paused, 62 of 124 tasks ticked`) plus the uncommitted work in this worktree, which was last checked in the earlier run (T122: build, test 527 passed, type-check, lint, residency and Graph-scope passed; traceability failed on the held tasks). No file was changed in this run except this note. Restart under G10 on a written decision.

## Stale approvals (carried on, as AGENTS.md allows)
G3 STALE for `data-model.md` (T123) and `cost-model.md` (T116); G4 STALE for `tasks.md` (ticks only). A person re-approves them at the code gate.
