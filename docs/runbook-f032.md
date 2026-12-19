# Run book: F-032 Notifications (in-hub list, Teams message, Teams mock)

**Ready for review.** Source: `specs/032-notifications/plan.md` "Cost, run and support impact" (**Source**). Simulated mode only: sandbox is run by a person
(`connectors/teams/SANDBOX-HANDOFF.md`); live exists only in a client environment and is refused here.

## What runs
- Six operations on five paths under `/api/v1/notifications` and `/api/v1/me/notification-choices` in the backend-for-frontend
  (`services/bff/src/api/notification-doors.ts`, `services/bff/src/notifications/`), the header control and the profile section
  (`apps/web/src/features/notifications/`).
- The `notification-send` job in the background service (`services/background/src/jobs/notification-send.ts`, with the reminder step in
  `notification-reminders.ts`). It runs every 60 s; each run raises any reminder whose step time has passed, then sends each pending row once.
- CON-04, the Teams connector (`connectors/teams/`): send, health and capabilities only. In simulation it calls the Teams mock
  (`mocks/teams/`, `https://127.0.0.1:3458`), which `npm run start:local` starts with the other mocks.
- Two store tables, `srih_notification` and `srih_notificationchoice`, with rules RS-47 to RS-51 in the records mock.
- No new cloud resource, queue, secret or pipeline. The Teams service token is read at each call and is never in code or settings.

## Start and health
1. `npm run start:local` writes one line per part; `part=teams-mock … result=ready` and `part=background-service … result=ready` must both appear.
2. The job's health is in F-012's job control (`GET /v1/health`); the connector's `health()` reports the mock's state in each fault mode.
3. The mock's status view shows counts only (messages taken, faults served); it never shows a message body.

## Finding a problem
- **Request id:** one id runs from the door through the job and connector to the mock's request log (`requestId`). Logs, telemetry and run history
  hold operation, outcome, duration and retry count, never a notification text and never a recipient id.
- **Run history (F-012):** one entry per run, with counts by outcome (sent, not-sent, held-aside, discarded, outcome-unknown) and the reasons.
- **Row state:** each row's `teamsState` is `pending`, `sending`, `sent`, `not-sent`, `held-aside`, `outcome-unknown` or `discarded`. The in-hub entry exists
  whatever happened to Teams.

## Held-aside rows and send-back (a hub administrator acts)
| Row state | Meaning | Action |
|---|---|---|
| `held-aside` (throttled, unavailable, bad data) | Teams could not take it; the run did not try again by itself and one alert was raised | After the cause is fixed, send it back: `POST /v1/held-aside-items/{itemRef}/send-back` (F-012, audited first) |
| `outcome-unknown` | A timeout after Teams may have accepted it, or a claimed row found at start-up | **Never resent automatically.** An administrator decides; send-back runs every check again |
| `discarded` | A stale reminder (commitment done or cancelled, or access removed): reason `source-record-withdrawn` | None; the in-hub row stays |
| `not-sent` | Muted by the person, Teams not allowed for the record (restricted or a ring-fenced scope), or not a hub user | None; this is the rule working |

On send-back the checks run again: an event row uses the stored decision and the hub-user list (the job reads no record; a stored `no` stays `no`);
a reminder re-reads the commitment's status, sensitivity and scope through the listed reminder read.

## Settings (F-034 catalogue, changed in the admin area)
`notification.reminderTimes` (four step times, 09:00 each by default), `notification.ringFencedScopes` (default `retail-facing`),
`notification.wording.<kind>` for six kinds (placeholders only), `notification.listRetentionDays` (default 30; the window hides, it does not delete),
`notification.countReadLimit` (default 200). A change is audited with the old and new value.

## Common cases
| Symptom | Likely cause | Action |
|---|---|---|
| A person gets the in-hub entry and no Teams message | Restricted record, ring-fenced scope, the person muted that kind, or not a hub user | Correct; see `not-sent` above |
| Risk escalation cannot be turned off | It is fixed on by design | Correct |
| Many `held-aside` rows | Teams down or throttled | Fix the cause, then send each back; the breaker holds 30,000 ms |
| The job is refused at start | The catalogue does not list the notification delivery use | Restore the SYS-006 line; the job never runs without it |
| 503 on the list | The store is down; the list never shows a partial page | Restore the store; the list works on retry |

## Rollback (as `plan.md` states)
1. Revert the F-032 merge commit: it removes the connector, mock, job, doors, screens, rule package, the two tables and RS-47 to RS-51 in the simulated store, and the CR changes made to F-014, F-022, F-023, F-012 and F-034 files.
2. Put back the generic `mock-SYS-003` part and run `npm run generate` to restore pack 2.31.0 and its 25 seeds.
3. F-014, F-022 and F-023 return to writing no notification row.
4. **Data:** in a real store the two tables stay with any rows saved while F-032 was live; nothing refers to them after the revert. **A person decides** whether to drop them: it is a schema change in the client environment, and an agent does not do it.

## Sources used
| Path | Version | Hash |
|---|---|---|
| `specs/032-notifications/plan.md` | as in the feature folder | not computed |
