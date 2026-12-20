# Run book: F-025 Priority, relationship status and heat map

**Ready for review.** Source: `specs/025-priority-relationship-status-and/plan.md` "Cost, run and support impact" (**Source**).

## What runs
Thirteen doors under `/api/v1/relationships` in the backend-for-frontend (`services/bff/src/api/relationship-*.ts`), four screens and page parts in `apps/web/src/features/relationships/`, and the Home row "Needs your attention". No new service, queue, schedule, secret or cloud resource.

## Finding a problem
- **Request id:** every reply carries `x-request-id`; the backend log lines for the request carry the same id. A user can quote it from the error message.
- **Access log (F-006):** each read that returns opinion fields writes one entry with the caller, time, field names and count, never a value. A read of a restricted record writes the user, time and record. Refusals are logged. If the access log cannot be written, the door answers 503 `log_unavailable` and returns nothing from an assessment.
- **Change history:** every assessment and every settings change is in the record store's change history.
- **Metrics and alerts:** none added. Why: no new component; existing backend health, error and throttling signals cover the doors, and the access log is the audit trail.

## Common cases
| Symptom | Likely cause | Action |
|---|---|---|
| "Hidden" and M-06 or M-07 on every screen | The user does not hold the column profile | Correct: nothing to fix. Access is changed through F-006, not here. |
| M-12 "setting missing" | Stale days or attention statuses not set | The hub administrator sets them in the settings doors. |
| 503 `log_unavailable` | Access log store down | Restore the store; the screens recover on retry. |
| 429 with `Retry-After` | Per-client limit (120 requests a minute) | Wait the stated seconds. |
| Needs attention or Home slow | Contact data is read for every stakeholder (see `implementation-notes.md`, T090) | Known; carried to a person's decision. |

## Rollback (as `plan.md` states)
1. **A person decides first** whether F-006's earlier rights on assessments may return: the append-only rule goes with CR-F025-01.
2. If F-027, F-030 or F-034 have merged, revert them first: they read `relationship-status.ts` and the settings doors.
3. Revert the F-025 merge commits, with the seven change requests (CR-F025-01 to -07).
4. Run `npm run generate` to rebuild the pack version that preceded F-025's and its seeds.
5. **No data migration:** no table or column was added. Assessments saved through F-025 stay as ordinary `srih_assessment` rows (append-only rows are business records and are not deleted). The two new setting rows stay and are read by nothing, or the hub administrator removes them.
6. F-014's list returns to the record-status chip.
