# Impact of the spec changes (feedback 2)

**Ready for review.** Applies to feedback 1 as well (its notes below stay valid). No plan, tasks or analysis exist for F-032, so nothing downstream needs rework.

## What changed in feedback 2

- The notification entry now holds "Teams allowed: yes or no" (B10). The plan's data model and contract must carry it, with the rule that the request that reclassifies a record or moves it into a ring-fenced scope sets pending entries for that record to "no". F-006 / the record-change requests of F-021, F-022, F-023 and F-014 therefore need a hook to do this as the user making the change.
- The notification job stays record-blind for event-driven items; for reminders it uses the SYS-006 step 1 read already listed.
- Reminder entries are stored in the hub's own notification store (FR-002).
- Tests the plan must schedule: Story 5 scenario 12 (reclassified before send), Story 7 scenario 12 (send-back), Story 8 scenario 9 (in-hub entry only for the permitted viewer).

## What changed in feedback 3

- Consulted users are recipients of commitment notifications under the same rules as informed users (A-03, FR-001, FR-002; Story 1 scenarios 9 and 10). The plan's recipient list for the SYS-006 step 1 read must carry both the consulted and the informed relationships. F-021's RACI record must expose both.
- F-032 wires the "set to no" step in the access model's change path (F-006) (FR-046, A-01). The plan must name that hook in `packages/access-model/` and plan its tests, which also puts the access-model tests in the full run. F-021, F-022, F-023 and F-014 need no separate hook.
- Ring-fencing test pack (FR-041) gains Story 5 scenario 13 (moved into a ring-fenced scope after the event).
- Reminder: the job sets "Teams allowed" from SYS-006 step 1 in the same run that sends it (FR-002); the plan has no second path to design.
- For the plan, not the spec: the stored-decision check and the Teams call must meet at a single decision point (read the stored decision in the same step that sends), or the plan states the accepted window in plain words with a test. The most restrictive design wins.

## Artefacts in this feature

| Artefact | Impact |
|---|---|
| `checklists/requirements.md` | Iteration 4 added, counts updated (94 scenarios) |
| `clarifications-pending.md` | Header cites A-03 (no longer a Proposal) and the feedback 3 rulings |
| `governance/packs/032-notifications/G2-pack.md` | Human-owned path; not edited here. Needs a refresh (hashes, counts, A-03 now follows FS-COM-02, FS-COM-02 Covered) |
| `plan.md`, `data-model.md`, `contracts/` | Not started; see above |

## Earlier impact (feedback 1)

See the feedback 1 version in git history; its items (F-017 Decision Q4, F-008 security alert, F-043 `teams.meeting`, hand-over from F-014/F-021/F-022/F-023/F-018, F-034 settings screen, catalogue open items, ring-fencing test pack, synthetic pack version) still apply.
