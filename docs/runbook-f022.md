# Run book: F-022 Issues, positions and message library

For the person supporting the hub. Simulated mode only so far. Issues and positions are changed through the hub's doors; the three position store actions
(`srih_ChangePositionState`, `srih_PositionOpenVersionState`, `srih_DiscardOpenDraft`) make every approval step and write their own access log entry.

## Finding out what happened

| Question | Where to look |
|---|---|
| Who submitted, approved, returned, retired or discarded a position version, and when? | F-006's **access log**, entries with `positionEvent=` in the detail: `submitted`, `approved`, `returned`, `returned_to_draft`, `discarded`, `retired`, `approver_changed`. The entry names the version (the position for `retired` and `approver_changed`), the user and the time. Never the title, wording or comment. |
| A user says a change was refused | The access log, by request id: a `refused` entry. A 409 the hub gave before any write (a version already open, a locked version, a retired position) is a `refused` entry of the door's action; a business rule of the store is a `refused` entry written by the store. |
| A user says "this position has a change in progress" | A version they may not see is open (a Draft, or one In review, of other authors). The reply says only that. An S&E Lead with scope and clearance is offered the blind discard (`discardPossible`); it writes a `discarded` entry. |
| A user cannot find a position or version | A Draft, In review or Discarded version, and a never-approved position, are shown only to their audience; anyone else gets the same "not found" as a missing id. |
| Why does the Ask pane not quote a position? | SCK-08 quotes only the current approved version of an approved position. A Draft, In review, Discarded or never-approved one is left out, and so is a retired position. |
| Who read a restricted position? | The access log: one `read` entry for each restricted row returned (the position, its version, link and linked people). General reads are not logged (AM-14). |

## Faults and what to do

| What the user sees | What it is | What to do |
|---|---|---|
| "Someone changed this first. Nothing was changed." | The If-Match version was stale (412). | Open the page again and repeat the change. |
| "The hub could not make this change. Nothing was changed." | A refusal with a reason the screens have no words for, or a store fault. | Look up the request id in the access log and the backend log; nothing was written. |
| The reply is lost after an approval (`outcome_unknown`) | The store may have approved. | Open the position again: it shows the true state. Never repeat an approval without looking. |
| 503 on every door | The backend is not in simulated mode: outside it, no access services are built, so every door fails closed. | Expected until the real store has RS-20 to RS-26 (see `sandbox-handoff.md`). |
| 503 `log_unavailable` | The access log could not be written, so nothing was changed. | Fix the log first. |

## No new metric, alert or queue

F-022 adds none. Every door call is one request that answers at once. F-001's request logging and health checks show a failure.

## Settings

None of its own. The review reminder window and the clearance rules are F-006's and F-034's settings.

## Rollback

Revert the feature's merge commit. `npm run generate` rebuilds the base pack version. There is no tenant or data migration. Revert in this order if later work
was built on it: **F-016, F-026, F-028's SCK-08 and F-030 first** (they read issues, positions or the SCK-08 rule), then F-022. After a revert the records
mock holds no position tables, so any scenario step that uses the position actions (showcase step 7) must be removed with it.
