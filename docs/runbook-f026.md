# Run book: F-026 Accountability view

For the person supporting the hub. Simulated mode only so far. The view only reads: it stores nothing, sends nothing
and changes no record.

## Finding out what happened

| Question | Where to look |
|---|---|
| A user reports the view failed or was slow | Ask for the time. Each door call writes one backend log line with the door (`listAccountabilityItems`, `getAccountabilityBoard` or `listAccountabilityOwners`), the outcome, the problem if any and the **request id**. It holds no title, owner name or filter value. The same request id is on every record-store call the door made |
| Why was someone refused? | F-006's **access log**, by request id. A role that may not see business records (for example the hub administrator) gets 403 on every door and has no "Accountability" item |
| Who read a restricted item, or an item in a ring-fenced team? | F-006's **access log**: one entry per such row the store returned for the request, also rows not on the page shown. If the log cannot be written the door answers 503 `log_unavailable` and shows no row |
| A user says an item is missing | It may be one they may not open, a removed (soft-deleted or archived) item, or a closed item under the default "All open items". A hidden item and an item that does not exist look the same on purpose |
| "One filter could not be applied" | The saved link named a person, organisation, owner or role the user may not see, or one that no longer exists. The view never says which |
| "This list may not show everything" | A table had more than 1,000 rows for that request. A narrower filter helps |

## No new metric or alert

F-026 adds none. It has no queue, no schedule, no background work and no new component: every door call is one request
that answers at once, so F-001's request logging and health checks already show a failure. Store faults show as F-013's
busy or error words with "Try again".

## Settings

None of its own. Which teams are ring-fenced is F-006's setting `access.ringFencedScopes`; the view follows it.

## Rollback

1. Revert the F-026 merge commits, with the five change requests (CR-F026-01 to CR-F026-05) they carry.
2. Run `npm run generate` to rebuild the pack version that preceded F-026's (2.17.0, F-025's) and its seeds.

No data migration: nothing is stored. The navigation item returns to "not ready yet". There is no cloud resource or
tenant change to undo.
