# Run book: F-034 Administration

**Ready for review.** Source: `specs/034-administration/plan.md` "Cost, run and support impact" and "Rollback" (**Source**).

## What runs
- The admin area for the hub administrator (`apps/web/src/features/admin/`): Reference lists, Settings, Usage, Success measures. The Access report page for the compliance reviewer (`apps/web/src/features/access-report/`) over F-008's existing door.
- Backend-for-frontend code in `services/bff/src/admin/` (settings, usage, measures, manual results, weekly usage marks), the extended reference-value doors in `services/bff/src/api/register-reference-doors.ts`, and `packages/settings-catalogue/`.
- Four new tables and two access-log value columns (see `data-model.md`). In simulated mode they live in the records mock only.
- No new service, queue, schedule, secret, region, licence or Graph permission.

## Monitoring
| Signal | Where | Meaning | Action |
|---|---|---|---|
| `setting_unreadable` | Payload-free diagnostic line from the settings view | One setting row could not be read or failed its checks; the Settings card shows "cannot be read" | Open the card, save a valid value as the hub administrator. The screen keeps working for the other cards. |
| `weekly_activity_unwritten` | Diagnostic line from usage marks (`mark` and `category` only) | A weekly usage mark was not written; the caller was never told | Check the records store. A missed mark is a gap in the Usage report for that week; it is never back-filled. |
| `admin.action` | Security events, outbox to SYS-011 | One event for each admin change (reference value, setting, manual result) | Review in the security log. Production monitoring is F-011's. |
| Access log entries with old and new value | F-006 access log | Configuration and totals only, never a record value | Audit trail for settings changes. |

## Common cases
| Symptom | Likely cause | Action |
|---|---|---|
| Admin item shows "can't open" | The user does not hold the hub administrator role | Correct. Roles are changed through F-006, not here. |
| A reference list shows no Add button (Status scale) | The scale is fixed by the hub, not editable | Correct. |
| A retired value appears on an old record only | Retired values are shown to the hub administrator, and to others only where a record carries one | Correct (FR-009). |
| A measure shows "not measured yet" | The source feature is not merged or has produced no data | Add a manual result if the measure allows one. |
| 503 on an admin screen | Records store down | Restore the store; the screen shows a read error with a retry. |

## Rollback (as `plan.md` states)
1. Revert the feature's merge commit. This removes the admin area, the access-report page, the catalogue, the new doors, the change-request edits and the generator extension together, and restores the navigation item's "not ready yet".
2. Run `npm run generate` to confirm the pack's base version and seeds.
3. No tenant, cloud resource or real store changes in this build; the new tables exist only in the records mock and the contract.
4. If the migration has run in a sandbox: a person (tech lead) un-archives the two scale rows and puts the earlier prose back in `commitment.reminders`. The 14 new setting rows and the new tables can stay unused. Business records are unchanged by the migration. A record given a type or sentiment after the migration is re-coded by a person before the closed enum returns.
5. Not supported: a partial rollback (keeping the pack, removing the pages), because seeds, answer key and tests move together.

## Sandbox checks a person runs
Simulated mode proves none of these. They need the UST tenant (`scripts/migrations/f034-existing-environment.ts` is run only by a person):
1. **No delete on reference rows:** as the hub administrator, try to delete a reference-list row. The store refuses; only retire and restore work.
2. **Create-only measure results and weekly activity:** try to update or delete a `srih_measureresult` row and a `srih_weeklyactivity` row. Both are refused; a wrong result is corrected by adding a later one.
3. **Column permission and totals before archive:** before running `archive`, run `check` as the service identity and confirm the totals-class count-only queries return counts and no record values, and that the hub administrator's column permission on the new value columns is as the plan states.
4. **Parity:** compare the real store's replies for the admin doors with the mock's (status, problem body, field names). Record each difference as a mock change.
5. Record the result of each in `implementation-notes.md` of the sandbox run.
