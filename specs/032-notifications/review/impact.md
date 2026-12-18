# Impact of the spec changes (feedback 2)

**Ready for review.** Applies to feedback 1 as well (its notes below stay valid). No plan, tasks or analysis exist for F-032, so nothing downstream needs rework.

## What changed in feedback 2

- The notification entry now holds "Teams allowed: yes or no" (B10). The plan's data model and contract must carry it, with the rule that the request that reclassifies a record or moves it into a ring-fenced scope sets pending entries for that record to "no". F-006 / the record-change requests of F-021, F-022, F-023 and F-014 therefore need a hook to do this as the user making the change.
- The notification job stays record-blind for event-driven items; for reminders it uses the SYS-006 step 1 read already listed.
- Reminder entries are stored in the hub's own notification store (FR-002).
- Tests the plan must schedule: Story 5 scenario 12 (reclassified before send), Story 7 scenario 12 (send-back), Story 8 scenario 9 (in-hub entry only for the permitted viewer).

## Artefacts in this feature

| Artefact | Impact |
|---|---|
| `checklists/requirements.md` | Iteration 3 added, counts updated (91 scenarios) |
| `clarifications-pending.md` | Q2 and the header cite B10 and A-03 |
| `governance/packs/032-notifications/G2-pack.md` | Refreshed (hashes, counts, B10 and A-03 listed) |
| `plan.md`, `data-model.md`, `contracts/` | Not started; see above |

## Earlier impact (feedback 1)

See the feedback 1 version in git history; its items (F-017 Decision Q4, F-008 security alert, F-043 `teams.meeting`, hand-over from F-014/F-021/F-022/F-023/F-018, F-034 settings screen, catalogue open items, ring-fencing test pack, synthetic pack version) still apply.
