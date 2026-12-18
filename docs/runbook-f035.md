# Run book: F-035 Activity feed, follow, mention and noted marks

**Ready for review.** Source: `specs/035-activity-feed-and-light/plan.md` "Cost, run and support impact" (**Source**).

## What runs
Ten doors under `/api/v1/activity` in the backend-for-frontend (`services/bff/src/api/activity-*.ts`, `services/bff/src/activity/`), the pages `/feed`, `/feed/following` and `/feed/for/<kind>/<id>` and the "Activity" tab of a person, organisation, commitment and issue page (`apps/web/src/features/activity/`, `apps/web/src/shared/feed/`), and four store tables (`srih_activities`, `srih_follows`, `srih_mentions`, `srih_notedmarks`). The register, owner and commitment doors add one activity entry to the change set they already write. No new service, queue, schedule, secret or cloud resource.

## Finding a problem
- **Request id:** every reply carries `x-request-id`; the backend log lines for the request carry the same id. A user can quote it from the error message.
- **Access log (F-006):** a refusal, and each colleague a mention could not be sent to, writes one entry with who, when, request id and the table, never a name or a value. If the access log cannot be written, `sendMention` answers 503 `log_unavailable` and saves nothing.
- **Change history:** every follow, mention and noted mark is in the record store's change history, as every other row is.
- **Metrics and alerts:** none added. Why: no new component; the existing backend health, error and throttling signals cover the doors, and the access log and change history are the audit trail.

## Common cases
| Symptom | Likely cause | Action |
|---|---|---|
| "We can't find that record" on a record the user expects to see | The user may not open it (the one answer for hidden and missing) | Correct: nothing to fix. Access is changed through F-006, not here. |
| "You follow or own more records than the feed can show at once" | More than 500 followed or owned records | Known limit (M-08); the user stops following records they do not need. |
| A mention shows "can't be sent to" for a colleague | Another scope, no clearance, or the colleague has left | Correct, and the reason is never shown. |
| Mention picker lists nobody | The internal-people sync has not run | Run the sync (F-014) and ask the user to search again. |
| 503 `log_unavailable` | Access log store down | Restore the store; the action works on retry. |
| 429 with `Retry-After` | Per-client limit (120 requests a minute) | Wait the stated seconds. |

## Rollback (as `plan.md` states)
1. If F-022, F-031 or F-032 have merged and call `activityWriteOf` or `feed-words.ts`, **revert them first**.
2. Revert the F-035 merge commits, with the six change requests (CR-F035-01 to -06).
3. Run `npm run generate` to rebuild pack 2.17.0 and its seeds.
4. **Data:** the four tables stay in the store with any rows saved while F-035 was live; nothing reads them after the revert (the read doors, the party-only rule and the rights go with CR-F035-02). **A person decides** whether to drop the tables: it is a schema change in the client environment, and an agent does not do it.
5. The F-014, F-016, F-018 and F-021 doors stop writing activity entries; their behaviour is otherwise unchanged. The F-014 and F-021 pages return to their hard-coded tabs and actions.

## Sources used
| Path | Version | Hash |
|---|---|---|
| `specs/035-activity-feed-and-light/plan.md` | as in the feature folder | not computed |
